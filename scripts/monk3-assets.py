"""把原来的 1000 Mesh 小和尚改成成年僧人，烘焙成 public/models/monk3-*（temple-front#146：寺里的僧人）。

来源：私有仓库 amzzoo/temple 提交 4bffca60 的 experiments/temple-prototype/monk-handoff-v6.7.28
（tools/bake_monk.py、tools/publish_sit.py、assets/monk-1000mesh.glb；授权见 public/models/README.md，没有新买素材）。
做法：照骨头各自拉长、加粗（头小、腿长，约 1.73 米），头型改成成年人；贴图换绛红色袈裟、垂眼、青头皮；
腰以下的裤子拿掉，换成一圈长袍（袍子跟着两条腿走，坐下时摊开盖住盘腿）。
片段：idle 站 1 帧、walk 经行 32 帧（一圈 4 步，走 2.152 米；从两脚并拢开始，接得上站姿）、sit 打坐 8 帧（呼吸）、
rise 起身 24 帧（坐 → 站；坐下时倒着播）、hold 站姿再存一次（紧挨着扫地的第一帧，前端拿这两帧过渡）、sweep 扫地 12 帧。
坐着的帧已经抬高 5 公分（坐垫的厚度）。
手上的东西（扫帚、经卷）由前端另外画，每一帧的位置、方向存在顶点后面空着的格子里：第 verts 个「顶点」= 扫帚（位置是帚尖，
法线是往帚柄的方向），第 verts+1 个 = 经卷（位置是中心，法线是长边的方向），第 verts+2 个 = 脖子（转头、点头绕着它；法线是脖子往上的方向）。

执行（Windows，Python 3.12 + numpy + scipy + Pillow + numba；输出的 SHA-256 记在 public/models/README.md）：
  PYTHONUTF8=1 python scripts/monk3-assets.py <monk-handoff-v6.7.28 文件夹> <输出文件夹> [--preview 预览图.png]
"""
import sys
SRC=sys.argv[1].rstrip('/\\')+'/'
sys.path.insert(0,SRC+'tools')
from bake_monk import *
from publish_sit import corrected
m=Model(SRC+'assets/monk-1000mesh.glb')
TEX=np.array(Image.open(io.BytesIO(m.image)).convert('RGB'))
def shot(p,n,az,size=420,ppu=330,tex=TEX,base=.93,phi=math.radians(6)):
    th=math.radians(az); r=np.array([math.cos(th),0,-math.sin(th)]); u=np.array([-math.sin(th)*math.sin(phi),math.cos(phi),-math.cos(th)*math.sin(phi)])
    xy=np.column_stack((size/2+ppu*(p@r),size*base-ppu*(p@u)))
    im=Image.fromarray(raster(xy*2,p@np.cross(r,u),m.uv,n,m.idx,tex,size*2)).resize((size,size),Image.Resampling.BOX)
    bg=Image.new('RGBA',(size,size),(205,200,188,255)); bg.alpha_composite(im); return bg.convert('RGB')
def sheet(rows,out):
    w,h=rows[0][0].size; s=Image.new('RGB',(w*len(rows[0]),h*len(rows)))
    for y,r in enumerate(rows):
        for x,i in enumerate(r): s.paste(i,(x*w,y*h))
    s.save(out)
# 贴图上连在一起的每一块（衣服、头、手、脚……）
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
_t=m.idx.reshape(-1,3)
_,isl=connected_components(coo_matrix((np.ones(len(_t)*3),(np.r_[_t[:,0],_t[:,1],_t[:,2]],np.r_[_t[:,1],_t[:,2],_t[:,0]])),shape=(len(m.pos),)*2),directed=False)

# ---------- 贴图 ----------
from scipy.ndimage import gaussian_filter, binary_dilation, binary_erosion, distance_transform_edt, map_coordinates
H=1024
def posmap(ids):
    M=np.full((H,H,3),np.nan); t=m.idx.reshape(-1,3); 
    for a,b,c in t[np.isin(isl[t[:,0]],ids)]:
        A,B_,C=[m.uv[i]*H for i in (a,b,c)]; x0,x1=int(max(0,min(A[0],B_[0],C[0])-2)),int(min(H-1,max(A[0],B_[0],C[0])+2)); y0,y1=int(max(0,min(A[1],B_[1],C[1])-2)),int(min(H-1,max(A[1],B_[1],C[1])+2))
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); det=(B_[1]-C[1])*(A[0]-C[0])+(C[0]-B_[0])*(A[1]-C[1])
        if abs(det)<1e-9: continue
        s=((B_[1]-C[1])*(X-C[0])+(C[0]-B_[0])*(Y-C[1]))/det; q=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/det; r=1-s-q
        ok=(np.minimum(np.minimum(s,q),r)>-.04); P=s[...,None]*m.pos[a]+q[...,None]*m.pos[b]+r[...,None]*m.pos[c]
        sub=M[y0:y1+1,x0:x1+1]; w=ok&np.isnan(sub[...,0]); sub[w]=P[w]
    return M
T=TEX.astype(float).copy()
pm=posmap([8,13])
# --- 布料换色
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
mx=T.max(2); mn=T.min(2); body_fix=1; sat=(mx-mn)/np.maximum(mx,1); hue=60*(T[...,1]-T[...,2])/np.maximum(mx-mn,1)
body=np.zeros((H,H),bool); bm=posmap([3,4]); other=~np.isnan(posmap([0,1,6,7,8,9,10,11,12,13,14,15])[...,0]); body=binary_dilation(~np.isnan(bm[...,0]),iterations=26)&~other
for cx,cy,r in [(632,545,26),(300,880,30),(460,424,10),(508,396,60)]:
    yy,xx=np.mgrid[0:H,0:H]; body&=~((xx-cx)**2+(yy-cy)**2<r*r)
body[376:426,392:470]=True; body[972:,98:245]=False; body[900:,0:98]=True; cloth=smooth(.68,.78,sat)*body; trim=smooth(27,33,hue)
ROBE=np.array([126,36,32.]); TRIM=np.array([158,92,34.])
k=(mx/235.)[...,None]; new=(ROBE*(1-trim[...,None])+TRIM*trim[...,None])*np.clip(k,0,1.1)
T=T*(1-cloth[...,None])+new*cloth[...,None]
# 腰带的蝴蝶结（小孩的样子）盖掉：照旁边的布和腰带
def patch(x0,x1,y0,y1,dx):
    w=np.zeros((H,H)); w[y0:y1,x0:x1]=1; w=gaussian_filter(w,2.5)[...,None]; return T*(1-w)+np.roll(T,-dx,axis=1)*w
T=patch(70,152,556,704,90); T=patch(70,140,700,756,84)
# --- 脸
def inpaint(T,mask):
    out=T.copy(); out[mask]=np.nan; ok=~mask&~np.isnan(pm[...,0])
    W=ok.astype(float); V=np.where(ok[...,None],T,0)
    res=T.copy(); todo=mask.copy()
    for s in (3,6,12,24,48):
        g=gaussian_filter(W,s); a=np.stack([gaussian_filter(V[...,c],s) for c in range(3)],-1)/np.maximum(g,1e-9)[...,None]; w=todo&(g>.12); res[w]=a[w]; todo&=~w
    soft=gaussian_filter(mask.astype(float),3)[...,None]; bl=np.stack([gaussian_filter(res[...,c],5) for c in range(3)],-1)
    return np.where(mask[...,None],bl,res)


ax=np.abs(pm[...,0]); y=pm[...,1]; z=pm[...,2]; front=(z>.02)
eye=front&(((ax-.047)/.034)**2+((y-.851)/.034)**2<1); brow=front&(ax>.016)&(ax<.092)&(y>.876)&(y<.922)
T=inpaint(T,np.nan_to_num(eye|brow).astype(bool))
def paint(T,a,col): a=np.nan_to_num(a)[...,None]; return T*(1-a)+np.array(col,float)*a
def band(d,w,f): return 1-smooth(w-f,w+f,np.abs(d))
# 肤色晒深一点；剃过的头皮发青；下巴淡淡的胡茬
skin=1-cloth[...,None]*1.0; tan=np.array([.87,.78,.70]); T=T*(1-skin)+T*tan*skin
hair=.925-.05*smooth(.04,.085,ax)-.055*smooth(.02,-.05,z); hl=smooth(-.012,.022,y-hair)
T=paint(T,.34*hl,(104,92,84)); T=paint(T,.10*front*smooth(.795,.775,y),(96,74,62))
u=(ax-.047)/.0205; inside=1-smooth(.92,1.08,np.abs(u))
lid=.8515-.0075*(1-np.clip(u,-1,1)**2)-.0015*np.clip(u,-1,1)
T=paint(T,.16*front*inside*(y>lid)*(1-smooth(.012,.020,y-lid)),(120,70,48))
T=paint(T,.45*front*inside*band(y-lid-.0145,.0006,.0012),(110,62,42))
slit=front*inside*band(y-lid+.0012,.0026*(1-.55*np.clip(u,-1,1)**2),.0010); T=paint(T,.95*slit,(40,24,18))
T=paint(T,.28*front*inside*band(y-lid+.0095,.0007,.0016),(120,70,50))
b=(ax-.050)/.029; bi=1-smooth(.80,1.05,np.abs(b)); by=.8835+.0055*(1-np.clip(b-.15,-1.2,1)**2)
T=paint(T,.80*front*bi*band(y-by,.0030*(1-.35*np.clip(b,0,1)),.0022),(58,42,34))
# 法令纹
n=(y-.800)/.018; T=paint(T,.26*front*(1-smooth(.75,1.1,np.abs(n)))*band(ax-(.034-.006*n),.0007,.0020),(120,68,46))
# 脸的左右两半在贴图上是分开的两块：头皮、眉眼只画在块里，块外还是原来的肤色，左边离袈裟只有 4 像素；缩小时都会渗进来，额头正中就有一条线。
# 两块各绕自己的中心缩 6%（贴图、UV 一起），和旁边隔开，再把边上的颜色往外补 24 像素（补到别的块为止）
others=~np.isnan(posmap([i for i in range(isl.max()+1) if i not in (8,13)])[...,0])
def bleed(T,face,keep):
    d,(iy,ix)=distance_transform_edt(~face,return_indices=True); g=(d>0)&(d<=24)&~keep; T=T.copy(); T[g]=T[iy[g],ix[g]]; return T
def shrink(T,k,s=.94):
    v=isl==k; uv=m.uv[v]*H; c=(uv.min(0)+uv.max(0))/2; m.uv[v]=(c+(uv-c)*s)/H; new=~np.isnan(posmap([k])[...,0])
    yy,xx=np.mgrid[0:H,0:H]+.5; at=[c[1]+(yy-c[1])/s-.5,c[0]+(xx-c[0])/s-.5]
    return np.stack([map_coordinates(T[...,i],at,order=1,mode='nearest') for i in range(3)],-1),new
face=~np.isnan(pm[...,0]); m.uv=np.array(m.uv)
C=bleed(T,binary_erosion(face,iterations=3),np.zeros_like(face)) # 只给缩小时取样：最外 3 像素沾了袈裟的红色，用里面的颜色盖掉
for k in (8,13): C_,new=shrink(C,k); T=np.where(new[...,None],C_,T); face=new if k==8 else face|new
gap=distance_transform_edt(~others)[face].min(); assert gap>=4,gap # 和旁边的块至少隔 4 像素
T=bleed(T,face,others)
# 新下裙的布：借裤子空出来的那一块 (4..340, 104..440)；u 绕一圈，v 从腰到下摆
U0,U1,V0,V1=4,340,104,440; h,w=V1-V0,U1-U0; vv,uu=np.mgrid[0:h,0:w]; vv=vv/h; uu=uu/w; rng=np.random.default_rng(7)
fold=sum(a*np.cos(2*np.pi*(k*uu+p+.03*np.sin(5*vv))) for k,a,p in [(7,.35,.1),(11,.3,.37),(17,.22,.7),(23,.13,.2)]); fold*=.25+.75*smooth(.02,.5,vv)
shade=1+.17*fold-.10*smooth(.75,1,vv); cl=ROBE*.97*shade[...,None]
seam=np.zeros_like(uu)
for k in range(9): seam=np.maximum(seam,band((uu*9-k-.5),.02,.02))
for r_ in (.36,.66): seam=np.maximum(seam,band(vv-r_-.02*np.cos(2*np.pi*3*uu),.004,.004))
seam=np.maximum(seam,band(vv-.925,.004,.004)); cl=cl*(1-.30*seam[...,None]); cl+=rng.normal(0,1.6,cl.shape)
T[V0:V1,U0:U1]=cl

TEX3=np.clip(T,0,255).astype('u1')

# ---------- 骨架 ----------
from publish_sit import world as nodeworld
N=[m.g['nodes'][j]['name'].split(':')[-1] for j in m.joints]; ID={n:i for i,n in enumerate(N)}
RW=np.linalg.inv(m.ibm); RP=RW[:,:3,3].copy(); RR=RW[:,:3,:3].copy()
for k in range(len(RR)):
    u,_,v=np.linalg.svd(RR[k]); RR[k]=u@v
PAR=[m.joints.index(m.parents[j]) if m.parents[j] in m.joints else -1 for j in m.joints]
ORDER=[];
def _o(k):
    ORDER.append(k); [ _o(c) for c in range(len(N)) if PAR[c]==k ]
_o(0)
# (粗细, 长, 粗细) 按骨头自己的轴，y 沿骨头
S=np.ones((len(N),3))
def sc(names,t,l,t2=None):
    for n in names: S[ID[n]]=(t,l,t2 or t)
sc(['Hips'],1.28,1.5,1.5)
sc(['Spine'],1.24,1.5,1.48); sc(['Spine1'],1.22,1.5,1.50); sc(['Spine2'],1.2,1.35,1.46)
sc(['Neck'],1.0,1.35); 
sc(['LeftShoulder','RightShoulder'],1.25,1.5)
sc(['LeftArm','RightArm'],1.3,2.15); sc(['LeftForeArm','RightForeArm'],1.2,1.95); sc(['LeftHand','RightHand'],1.25,1.2)
for n in N:
    if 'Hand' in n and n[-1].isdigit(): S[ID[n]]=(1.2,1.2,1.2)
sc(['LeftUpLeg','RightUpLeg'],1.2,1.95); sc(['LeftLeg','RightLeg'],1.15,1.65); sc(['LeftFoot','RightFoot','LeftToeBase','RightToeBase'],1.22,1.22)
HEAD=.80; sc(['Head'],HEAD,HEAD)
# 头在原始姿势里先改形：孩子的大额头、低耳朵 → 成年的脸
def head_shape(p):
    p=p.copy(); t=np.clip((p[:,1]-.757)/.243,0,1); isle=isl; h=np.isin(isle,[8,13,9,14])
    t2=np.interp(t,[0,.43,1],[-.06,.46,1]); w=np.interp(t,[0,.18,.45,.75,1],[1.12,1.08,.95,.88,.86]); d=np.interp(t,[0,.2,.5,1],[1.05,1.0,.92,.9])
    q=p.copy(); cz=.006; q[:,1]=.757+.243*t2; q[:,0]*=w; q[:,2]=cz+(p[:,2]-cz)*d
    ear=np.isin(isle,[9,14]); sgn=np.sign(p[:,0]); q[ear,0]=(sgn*.086+(p[:,0]-sgn*.086)*.55*1.0)[ear]
    inner=np.abs(p[:,0])<.0; 
    return np.where(h[:,None],q,p)
BP=head_shape(m.pos)
def rotof(clip,t):
    d={k:v.copy() for k,v in m.defaults.items()}
    for i,k,typ,ts,vs in m.channels[clip]:
        if k!='rotation': continue
        j=max(0,min(int(np.searchsorted(ts,t,side='right')-1),len(ts)-1)); a=vs[j].astype(float)
        if j+1<len(ts):
            f=float(np.clip((t-ts[j])/(ts[j+1]-ts[j]),0,1)); b=vs[j+1].astype(float); b=b if a@b>=0 else -b; a=(1-f)*a+f*b; a/=np.linalg.norm(a)
        d[k][i]=a
    w=nodeworld(m,d)[m.joints][:,:3,:3].copy()
    for k in range(len(w)):
        u,_,v=np.linalg.svd(w[k]); w[k]=u@v
    return w
def fk(WR,hip):
    P=np.zeros((len(N),3)); P[0]=hip
    for k in ORDER[1:]:
        p=PAR[k]; P[k]=P[p]+WR[p]@(S[p]*(RR[p].T@(RP[k]-RP[p])))
    return P
def skin(WR,P):
    M=np.zeros((len(N),3,3)); NM=np.zeros_like(M)
    for k in range(len(N)): M[k]=WR[k]@np.diag(S[k])@RR[k].T; NM[k]=WR[k]@np.diag(1/S[k])@RR[k].T
    out=np.zeros_like(BP,dtype=float); no=np.zeros_like(out)
    for c in range(4):
        k=m.j[:,c]; w=m.w[:,c:c+1]
        out+=w*(P[k]+np.einsum('nij,nj->ni',M[k],BP-RP[k])); no+=w*np.einsum('nij,nj->ni',NM[k],m.norm)
    return out,no/np.maximum(np.linalg.norm(no,axis=1,keepdims=True),1e-9)
def frame(y,hint):
    y=y/np.linalg.norm(y); h=hint-(hint@y)*y; h/=np.linalg.norm(h); return np.stack([np.cross(y,h),y,h],1)
def aim(k,dr,hr,d,h):  # 把原始姿势里的方向 dr / hr 转到 d / h
    return frame(np.array(d,float),np.array(h,float))@frame(np.array(dr,float),np.array(hr,float)).T@RR[k]
def arm(WR,hip,side,wrist,pole,fing,palm):
    """两节手臂：手腕放到 wrist，手肘朝 pole，手指朝 fing、手心朝 palm"""
    s=1 if side=='Left' else -1; a,b,h=ID[side+'Arm'],ID[side+'ForeArm'],ID[side+'Hand']
    P=fk(WR,hip); A=P[a]; l1=np.linalg.norm(S[a]*(RR[a].T@(RP[b]-RP[a]))); l2=np.linalg.norm(S[b]*(RR[b].T@(RP[h]-RP[b])))
    v=np.array(wrist,float)-A; D=min(np.linalg.norm(v),(l1+l2)*.999); v/=np.linalg.norm(v); c=(l1*l1+D*D-l2*l2)/(2*l1*D); q=np.array(pole,float); q-=(q@v)*v; q/=np.linalg.norm(q)
    E=A+v*l1*c+q*l1*math.sqrt(max(0,1-c*c)); W=A+v*D
    nrm=np.cross(E-A,W-E); nrm=nrm/np.linalg.norm(nrm)
    up=(E-A); fo=(W-E); elbow_out=q
    # 原始姿势：手臂沿 ±x，手肘向后（-z）、手背向上
    WR[a]=aim(a,RP[b]-RP[a],[0,0,-1],up,elbow_out); WR[b]=aim(b,RP[h]-RP[b],[0,0,-1],fo,elbow_out*.5-np.cross(np.array(fing,float),np.array(palm,float))*.0+elbow_out*.5)
    WR[h]=aim(h,[s,0,0],[0,-1,0],fing,palm); R=WR[h]@RR[h].T
    for k in range(len(N)):
        if N[k].startswith(side+'Hand') and k!=h: WR[k]=R@RR[k]
    return l1+l2,D

# ---------- 袍子、姿势 ----------
NC,NR=26,9; tri=m.idx.reshape(-1,3)
low=np.isin(isl,[3,4])&(m.pos[:,1]<.50); drop=np.isin(isl,[2,5])|low
keep=~drop[tri].any(1)
nv=len(m.pos); grid=lambda r,c: nv+r*(NC+1)+c
rt=[]
for r in range(NR-1):
    for c in range(NC): a,b,d,e=grid(r,c),grid(r,c+1),grid(r+1,c),grid(r+1,c+1); rt+=[(a,d,b),(b,d,e)]
IDX=np.concatenate([tri[keep],np.array(rt)]).ravel()
th=np.linspace(0,2*np.pi,NC+1); vr=np.linspace(0,1,NR)
UV=np.concatenate([m.uv,np.array([[(5+334*c/NC)/1024,(105+334*v)/1024] for v in vr for c in range(NC+1)])])
def gnorm(G):
    dc=np.roll(G[:,:-1],-1,1)-np.roll(G[:,:-1],1,1); dc=np.concatenate([dc,dc[:,:1]],1); dr=np.gradient(G,axis=0); n=np.cross(dc,dr); return n/np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-9)
def belt(p):   # 腰带下沿那一圈：中心和两个半径
    l,r,f,b=p[173],p[684],p[648],p[1019]; c=(l+r)/2; mid=(f+b)/2; cc=np.array([c[0],(l[1]+r[1]+f[1]+b[1])/4+.004,mid[2]]); return cc,np.linalg.norm(r-l)/2*.985,np.linalg.norm(f-b)/2*.985
def robe_stand(WR,P,p,hem=.13):
    R=WR[0]@RR[0].T; c0,bx,bz=belt(p)
    G=np.zeros((NR,NC+1,3)); chain={s:[P[ID[s+'UpLeg']],P[ID[s+'Leg']],P[ID[s+'Foot']]] for s in('Left','Right')}
    def at(s,y):
        a,b,c=chain[s]
        if y>a[1]: return a
        if y>b[1]: return a+(b-a)*(a[1]-y)/max(1e-6,a[1]-b[1])
        return b+(c-b)*min(1,(b[1]-y)/max(1e-6,b[1]-c[1]))
    fwd=R@np.array([0,0,1.]); fwd[1]=0; fwd/=np.linalg.norm(fwd); rt_=np.array([fwd[2],0,-fwd[0]])
    top=c0[1]
    for r,v in enumerate(vr):
        y=top+(hem-top)*v; L,Q=at('Left',y),at('Right',y); k=min(1,v/.22); k=k*k*(3-2*k)
        rx=np.interp(v,[0,.12,.3,.7,1],[bx,.139,.108,.096,.108]); rz=np.interp(v,[0,.12,.3,.7,1],[bz,.114,.118,.110,.122]); sep=abs((L-Q)@fwd); rz+=.17*sep*smooth(.35,1,v)  # 迈步时前后襟放开，小腿不戳出来
        for c in range(NC+1):
            cs,sn=math.cos(th[c]),math.sin(th[c]); w=np.clip(.5+.75*cs,0,1); w=w*w*(3-2*w)
            leg=Q+(L-Q)*w; cen=c0*(1-k)+leg*k; rip=1+(.045*math.cos(7*th[c]+.6)+.03*math.cos(11*th[c]+2.3))*smooth(.15,.9,v)
            g=cen+rt_*cs*rx*rip+fwd*sn*rz*rip; g[1]=y; G[r,c]=g
    return G
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def robe_sit(WR,P,p):
    R=WR[0]@RR[0].T; c0,bx,bz=belt(p); G=np.zeros((NR,NC+1,3)); top=c0[1]
    for c in range(NC+1):
        cs,sn=math.cos(th[c]),math.sin(th[c])
        # 盘腿的外形：两膝在侧前方，前面是交叠的小腿，后面收到臀部
        knee=math.exp(-((math.atan2(sn,abs(cs))-.42)/.42)**2); foot=.170+.205*knee+.030*max(0,sn)**2-.015*max(0,-sn)
        kh=.122+.040*knee-.045*max(0,sn)**3
        rows=[(0,bx,bz,top),(.12,bx*1.10,bz*1.16,top-.06),(.27,None,.50,max(kh+.045,.17)),(.42,None,.74,kh+.022),(.56,None,.91,kh-.012),(.70,None,.995,kh-.055),(.84,None,1.0,.030),(1,None,.93,.0)]
        vs=[q[0] for q in rows]
        pts=[]
        for q in rows:
            if q[1]: pts.append((q[1]*cs,q[3],q[2]*sn))
            else: pts.append((foot*q[2]*cs,q[3],foot*q[2]*sn))
        pts=np.array(pts)
        for r,v in enumerate(vr):
            G[r,c]=[np.interp(v,vs,pts[:,0])+c0[0],np.interp(v,vs,pts[:,1]),np.interp(v,vs,pts[:,2])+c0[2]*.6]
            rip=.006*math.cos(9*th[c]+1)*smooth(.2,.6,v); G[r,c]+=[rip*cs,rip*.6*(v<.95),rip*sn]
    return G
def full(p,n,G): return np.concatenate([p,G.reshape(-1,3)]),np.concatenate([n,gnorm(G).reshape(-1,3)])
def ry(a): return Rotation.from_euler('y',a,degrees=True).as_matrix()
def rx(a): return Rotation.from_euler('x',a,degrees=True).as_matrix()
HIPY=.742
def folded(WR,hip):   # 叉手：两手叠在小腹前
    P=fk(WR,hip); c=P[ID['Spine']]; f=(WR[ID['Spine']]@RR[ID['Spine']].T)
    for s,sg,dz in (('Right',-1,.155),('Left',1,.180)):
        w=c+f@np.array([sg*.085,.045+(.012 if s=='Left' else 0),dz-.02]); arm(WR,hip,s,w,f@np.array([sg*.55,-1.,-.75]),f@np.array([-sg*1.,-.12,.12]),f@np.array([0,.0,-1.]))
def narrow(WR,a=3.4):
    for s,sg in (('Left',1),('Right',-1)):
        R=Rotation.from_euler('z',-sg*a,degrees=True).as_matrix()
        for q in ('UpLeg','Leg'): WR[ID[s+q]]=R@WR[ID[s+q]]
def stand():
    WR=RR.copy(); hip=np.array([0,HIPY,0.]); narrow(WR)
    
    WR[ID['Head']]=rx(7)@RR[ID['Head']]; folded(WR,hip); P=fk(WR,hip); p,n=skin(WR,P); used=np.unique(IDX[IDX<nv]); dy=p[used,1].min(); p[:,1]-=dy; P[:,1]-=dy; return full(p,n,robe_stand(WR,P,p))
CALM=.86
def walk(ph):
    WR=rotof('walk.001',2.375*ph%2.375); base=RR
    for k in range(len(N)):   # 经行走得慢、步子小：往站姿收一些
        q=Rotation.from_matrix(WR[k]@RR[k].T).as_rotvec(); f=CALM if 'Leg' in N[k] or 'Foot' in N[k] or 'Toe' in N[k] else .5; WR[k]=Rotation.from_rotvec(q*f).as_matrix()@RR[k]
    narrow(WR); WR[ID['Head']]=rx(7)@RR[ID['Head']]; hip=np.array([0,HIPY,0.]); folded(WR,hip); P=fk(WR,hip); p,n=skin(WR,P)
    used=np.unique(IDX[IDX<nv]); dy=p[used,1].min(); p[:,1]-=dy; P[:,1]-=dy; return full(p,n,robe_stand(WR,P,p))
def sit(breath=0):
    WR=RR.copy(); hip=np.array([0,.105,0.])
    for s,sg in (('Left',1),('Right',-1)):   # 大腿往侧前方，小腿收回来（都盖在袍子里）
        WR[ID[s+'UpLeg']]=aim(ID[s+'UpLeg'],[0,-1,0],[0,0,1],[sg*.8,.02,.6],[0,1,0]); WR[ID[s+'Leg']]=aim(ID[s+'Leg'],[0,-1,0],[0,0,1],[-sg*.95,-.05,.25],[0,1,0])
        for q in ('Foot','ToeBase','Toe_End'): WR[ID[s+q]]=WR[ID[s+'Leg']]@RR[ID[s+'Leg']].T@RR[ID[s+q]]
    WR[ID['Head']]=rx(9)@RR[ID['Head']]
    for s,sg,y,z in (('Left',1,.172,.150),('Right',-1,.190,.146)):   # 禅定印：右手叠在左手上，手心向上
        arm(WR,hip,s,[sg*.095,y,z-.01],[sg*.6,-.8,-.7],[-sg*1.,-.06,.14],[0,1.,.05])
    P=fk(WR,hip); p,n=skin(WR,P); legs=np.isin(isl,[0,1,10,11]); p[legs]=[0,.06,.02]
    return full(p,n,robe_sit(WR,P,p))
def shot3(p,n,az,size=560,ppu=360,base=.95,el=6,key=(.45,.75,.55)):
    t=math.radians(az); phi=math.radians(el); r=np.array([math.cos(t),0,-math.sin(t)]); u=np.array([-math.sin(t)*math.sin(phi),math.cos(phi),-math.cos(t)*math.sin(phi)]); vw=np.cross(r,u)
    xy=np.column_stack((size/2+ppu*(p@r),size*base-ppu*(p@u)))*2
    # 法线 → 明暗：主光 + 天光，离线预览用
    k=np.array(key)/np.linalg.norm(key); L=k[0]*r+k[1]*np.array([0,1,0])+k[2]*vw
    g=np.clip(.62+.42*np.clip(n@L,0,1)+.10*n[:,1],.4,1.12)
    n2=np.zeros_like(n); s=np.clip((g/1.0-.90)/.10,-6,1.6)
    im=raster(xy,p@vw,UV,n,IDX,TEX3,size*2); sh=rast_scalar(xy,p@vw,g,IDX,size*2)
    a=im.astype(float); a[...,:3]=np.clip(a[...,:3]*sh[...,None],0,255); im=Image.fromarray(a.astype('u1')).resize((size,size),Image.Resampling.BOX)
    bg=Image.new('RGBA',(size,size),(205,200,188,255)); bg.alpha_composite(im); return bg.convert('RGB')
@njit(cache=True)
def rast_scalar(xy,z,g,idx,size):
    out=np.ones((size,size)); depth=np.full((size,size),-1e20)
    for i in range(0,len(idx),3):
        a,b,c=idx[i],idx[i+1],idx[i+2]; ax,ay=xy[a]; bx,by=xy[b]; cx,cy=xy[c]; det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(det)<1e-9: continue
        for y in range(max(0,int(math.floor(min(ay,by,cy)))),min(size,int(math.ceil(max(ay,by,cy)))+1)):
            for x in range(max(0,int(math.floor(min(ax,bx,cx)))),min(size,int(math.ceil(max(ax,bx,cx)))+1)):
                s=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det; t=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det; r=1-s-t
                if min(s,t,r)<-1e-7: continue
                zz=s*z[a]+t*z[b]+r*z[c]
                if zz<=depth[y,x]: continue
                depth[y,x]=zz; out[y,x]=s*g[a]+t*g[b]+r*g[c]
    return out

# ---------- 烘焙 ----------
import hashlib, json, sys, pathlib
OUT=pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True,exist_ok=True)
WALK,SIT,RISE,SWEEP=32,8,24,12; SCALE=1.3*.94; LIFT=.05/SCALE  # 坐垫顶面比地面高约 5 公分
LEGS=np.isin(isl,[0,1,10,11]); HID=np.array([0,.06,.02])
def pose_stand():
    WR=RR.copy(); hip=np.array([0,HIPY,0.]); narrow(WR); WR[ID['Head']]=rx(7)@RR[ID['Head']]; folded(WR,hip); return WR,hip
def pose_sit():
    WR=RR.copy(); hip=np.array([0,.105,0.])
    for s,sg in (('Left',1),('Right',-1)):
        WR[ID[s+'UpLeg']]=aim(ID[s+'UpLeg'],[0,-1,0],[0,0,1],[sg*.8,.02,.6],[0,1,0]); WR[ID[s+'Leg']]=aim(ID[s+'Leg'],[0,-1,0],[0,0,1],[-sg*.95,-.05,.25],[0,1,0])
        for q in ('Foot','ToeBase','Toe_End'): WR[ID[s+q]]=WR[ID[s+'Leg']]@RR[ID[s+'Leg']].T@RR[ID[s+q]]
    WR[ID['Head']]=rx(9)@RR[ID['Head']]
    for s,sg,y,z in (('Left',1,.172,.150),('Right',-1,.190,.146)): arm(WR,hip,s,[sg*.095,y,z-.01],[sg*.6,-.8,-.7],[-sg*1.,-.06,.14],[0,1.,.05])
    return WR,hip
USED=np.unique(IDX[IDX<nv])
def slerp(A,B,k): return np.stack([a@Rotation.from_rotvec(Rotation.from_matrix(a.T@b).as_rotvec()*k).as_matrix() for a,b in zip(A,B)])
A,ha=pose_sit(); B,hb=pose_stand()
ps,_=sit(); pt,nt=stand(); GS=ps[nv:].reshape(NR,NC+1,3); GT=pt[nv:].reshape(NR,NC+1,3)
_P=fk(B,hb); _p,_=skin(B,_P); DY=_p[USED,1].min()
def rise(u):
    k=smooth(0,1,u); lean=22*math.sin(math.pi*min(1,u*1.15))**2*(1 if u<.87 else 0)
    WR=slerp(A,B,k); hip=ha+(hb-np.array([0,DY,0])-ha)*k
    L=rx(lean); hip=hip+np.array([0,0,-.05*math.sin(math.pi*k)])
    for n in N:
        if not any(q in n for q in ('UpLeg','Foot','Toe','Hips')) and n not in ('LeftLeg','RightLeg'): WR[ID[n]]=L@WR[ID[n]]
    P=fk(WR,hip); p,n=skin(WR,P); leg=smooth(.6,.88,u); foot=pt[:nv][LEGS]; p[LEGS]=np.where(leg>0,foot*[1,1,0]+(foot-foot*[1,1,0])*leg-np.array([0,0,.04])*(1-leg),HID); n[LEGS]=nt[:nv][LEGS]  # 脚就站在站姿的位置，从下摆里露出来
    G=GS*(1-k)+GT*k; c,bx,bz=belt(p); top=np.stack([c[0]+bx*np.cos(th),np.full(NC+1,c[1]),c[2]+bz*np.sin(th)],1)
    d=top-G[0]; w=(1-smooth(0,.75,vr))[:,None,None]; G=G+d[None]*w; G[:,:,1]-=.13*(k-smooth(.8,1,u))*(vr**2)[:,None]  # 脚站稳以前下摆拖到地上，盖住脚
    return full(p,n,G)
TORSO=np.isin(m.j,[ID[q] for q in N if not any(z in q for z in ('Leg','Foot','Toe','Hips'))]); TW=(m.w*TORSO).sum(1)
def breathe(a):   # 呼吸：胸口起伏几毫米
    p,n=sit(); b=.5-.5*math.cos(2*math.pi*a); q=np.zeros(len(p)); q[:nv]=TW*np.clip((p[:nv,1]-.16)/.25,0,1); p=p.copy(); p[:,1]+=.0055*b*q; p[:,2]+=.0035*b*q*np.sign(p[:,2]); return p,n
# 扫地、手上拿的东西
STICK,GRIP=1.04,.195   # 扫地时帚尖到上面那只手多长、两手相距多远（模型单位，× SCALE 是米）
HANDS=[np.isin(m.j[np.arange(nv),m.w.argmax(1)],[ID[q] for q in N if q.startswith(s+'Hand')]) for s in ('Left','Right')]
NECK=(np.array([0,1.49,.02])/SCALE,np.array([0,1.,0]))   # 站着时转头、点头的中心（米 → 模型单位）
def unit(v): return v/np.linalg.norm(v)
def sweep(a):
    """扫一下：a 0..1。帚尖从右边贴着地扫到左边（前六成），提起来回到右边。回传顶点、法线、扫帚、脖子"""
    k=float(smooth(0,.6,a) if a<.6 else 1-smooth(.6,1,a)); lift=.07*math.sin(math.pi*(a-.6)/.4)**2 if a>.6 else 0.
    WR=RR.copy(); hip=np.array([0,HIPY-DY,0.]); narrow(WR); L=ry(-10+21*k)@rx(13)
    for n in N:
        if not any(q in n for q in ('Leg','Foot','Toe','Hips')): WR[ID[n]]=L@RR[ID[n]]
    H=ry(-5+10*k)@rx(19); WR[ID['Head']]=H@rx(7)@RR[ID['Head']]
    t=math.radians(-40+76*k); tip=np.array([.50*math.sin(t),.015+lift,.07+.44*math.cos(t)]); g=fk(WR,hip)[ID['Spine']]+L@np.array([.045,.145,.185]); d=unit(g-tip); g=tip+d*STICK
    for s,sg,g in (('Left',1,g),('Right',-1,g-d*GRIP)):   # 左手在上、右手在下，握着同一根帚柄
        f=np.array([-sg*.75,0,.66]); f=unit(f-(f@d)*d); pl=np.cross(d,f); pl*=-sg*np.sign(pl[0])
        l,D=arm(WR,hip,s,g-.062*f-.012*pl,[sg*.8,-.8,-.5],f,pl); assert D<l*.99,(a,s,D,l)   # 手够得到
    P=fk(WR,hip); p,n=skin(WR,P); h=ID['Head']; return (*full(p,n,robe_stand(WR,P,p)),(tip,d),(P[h]+H@(NECK[0]-_P[h]+[0,DY,0]),H[:,1]))
def carry(p):   # 两手叠在小腹前时：扫帚斜拿着，帚尖在右下方；经卷横放在手上
    c=(p[:nv][HANDS[0]].mean(0)+p[:nv][HANDS[1]].mean(0))/2; d=unit(np.array([.55,.80,-.06])); return (c-.75*d,d),(c+[0,.045,.012],np.array([1.,0,0]))
# 一圈从两脚并拢的那一刻开始，接得上站姿
feet=[]; 
for i in range(96):
    WR=rotof('walk.001',2.375*i/96); 
    for k in range(len(N)):
        q=Rotation.from_matrix(WR[k]@RR[k].T).as_rotvec(); f=CALM if 'Leg' in N[k] or 'Foot' in N[k] or 'Toe' in N[k] else .5; WR[k]=Rotation.from_rotvec(q*f).as_matrix()@RR[k]
    narrow(WR); P=fk(WR,np.array([0,HIPY,0.])); p,_=skin(WR,P); low=p[USED,1].min(); feet.append([P[ID['LeftToeBase']][2],P[ID['RightToeBase']][2],P[ID['LeftToeBase']][1]-low,P[ID['RightToeBase']][1]-low])
feet=np.array(feet); gap=np.abs(feet[:,0]-feet[:,1]); i0=int(gap.argmin())
# 步幅：着地的那只脚每帧往后退多少，一圈加起来就是身体走了多远
v=[]
for i in range(96):
    j=(i+1)%96; s=0 if feet[i,2]+feet[j,2]<feet[i,3]+feet[j,3] else 1; v.append(feet[i,s]-feet[j,s])
stride=sum(v)*SCALE
print('phase0',i0/96,'gap',gap[i0].round(4),'stride m/cycle',round(stride,4),'max step',round(gap.max()*SCALE,3))
frames=[stand()]+[walk(i0/96+i/WALK) for i in range(WALK)]+[breathe(i/SIT) for i in range(SIT)]+[rise(i/(RISE-1)) for i in range(RISE)]
f0=1+WALK
for f in range(f0,f0+SIT): frames[f][0][:,1]+=LIFT
for i in range(RISE): frames[f0+SIT+i][0][:,1]+=LIFT*(1-smooth(.5,1,i/(RISE-1)))
held=[(*carry(p),NECK) for p,_ in frames]; held.append(held[0]); frames.append(frames[0])
for i in range(SWEEP): p,n,broom,neck=sweep(i/SWEEP); frames.append((p,n)); held.append((broom,held[0][1],neck))
use=np.unique(IDX); back=np.full(len(UV),-1); back[use]=np.arange(len(use)); idx=back[IDX].astype('<u2'); uv=UV[use].astype('<f4'); V=len(use)
rowsper=-(-V*2//1024); vat=np.zeros((len(frames),rowsper*1024,4),'<f2')
for f,(p,n) in enumerate(frames): n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); vat[f,0:2*V:2,:3]=p[use]; vat[f,1:2*V:2,:3]=n[use]; vat[f,2*V:2*V+6,:3]=np.concatenate(held[f])
assert np.isfinite(vat).all()
(OUT/'monk3-vat.bin').write_bytes(vat.tobytes()); (OUT/'monk3-uv.bin').write_bytes(uv.tobytes()); (OUT/'monk3-index.bin').write_bytes(idx.tobytes())
Image.fromarray(TEX3).save(OUT/'monk3-color.jpg',quality=90,subsampling=0,optimize=True)
meta=dict(width=1024,rows=rowsper*len(frames),rowsPerFrame=rowsper,verts=V,tris=len(idx)//3,scale=round(SCALE,3),stride=round(stride,3),clips=[dict(name='idle',start=0,frames=1),dict(name='walk',start=1,frames=WALK),dict(name='sit',start=f0,frames=SIT),dict(name='rise',start=f0+SIT,frames=RISE,oneShot=True),dict(name='hold',start=f0+SIT+RISE,frames=1),dict(name='sweep',start=f0+SIT+RISE+1,frames=SWEEP)])
print(json.dumps(meta)); 
for q in sorted(OUT.glob('monk3-*')): print(q.name,q.stat().st_size,hashlib.sha256(q.read_bytes()).hexdigest())
if '--preview' in sys.argv:
    pick=[f0+SIT+i for i in (6,10,13,15,17,19,21,23)]
    sheet([[shot3(*frames[f],a,360,235) for f in pick] for a in (35,90)]+[[shot3(*frames[f],60,360,235) for f in (3,7,9,11,15,19,23,27)]]+[[shot3(*frames[-SWEEP+f],60,360,235) for f in (0,2,3,4,5,7,9,10)]],sys.argv[sys.argv.index('--preview')+1])
