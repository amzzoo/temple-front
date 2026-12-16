import {greatRoof} from './gable.js'
import {SCONCE,wallLamps} from './lamps.js'
import * as T from '../vendor/three.module.min.js'
export function canopyMap(){
 const c=document.createElement('canvas');c.width=c.height=256
 let seed=4193
 const ctx=c.getContext('2d'),r=()=> (seed=seed*16807%2147483647)/2147483647
 ctx.fillStyle='#e4e5cb';ctx.fillRect(0,0,256,256)
 for(let i=0;i<900;i++){
   const x=r()*256,y=r()*256,a=r()*Math.PI*2,l=4+r()*13
   ctx.fillStyle=['#a3ad80','#faffd9','#dedeb5','#c4c693','#fffbe5'][i%5]
   for(const dx of [-256,0,256])for(const dy of [-256,0,256]){
     if(x+dx< -20||x+dx>276||y+dy< -20||y+dy>276)continue
     ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(a)
     ctx.beginPath();ctx.moveTo(-l,0);ctx.quadraticCurveTo(0,-l*.88,l,0);ctx.quadraticCurveTo(0,l*.65,-l,0);ctx.fill()
     ctx.restore()
   }
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1)
 return tex
}
const wood=0x70301d,edge=0xca813d,gold=0xf7c163
export function beams(box,depth,grove){
 if(grove){
   for(let t of [-1,1]){
     const mid=-depth/2
     box(wood,0,3.54,mid+t*(depth/2),26,1.12,.69)
     const run=depth/2,angle=Math.atan2(3.77,run)
     for(let i=-6;i<=6;i++){
       box(wood,i*2.065,6.086,mid+t*run/2,.177,.26,Math.hypot(3.77,run),t*angle)
       if(i%2===0)box(edge,i*2.065,4.26,mid,.187,.17,depth)
     }
     box(wood,12.93*t,3.93,mid,.52,2.34,depth)
     for(let j=0;j<18;j++)box(j%2?0x984d2d:0xa04e2b,12.93*t,5.13+j*.185,mid,.45,.189,Math.max(.42,depth*(1-j/18)+1.41))
   }
   box(wood,0,8.13,-depth/2,26.97,.405,.424)
 }else{

 for(let k=-5;k<=5;k++){
   const x=k*2.39
   box(wood,x,4.02,-depth/2,.193,.31,depth)
   box(edge,x,3.85,-depth/2,.096,.049,depth)
   for(const z of [-.51,.51-depth]){
     box(wood,x,3.43,z,.25,.91,.32)
     box(edge,x,3.75,z,.52,.155,.54)
   }
 }
 for(let i=0;i<depth;i++){
   box(i%2?0x955338:0x88432a,0,4.16,-.5-i,26,.086,1.01)
   box(0xa56037,0,4.078,-.5-i,26,.09,.085)
 }
 }
 for(let t of [-1,1]){
   for(let j=0;j<5;j++){
     const x=t*(3.96+j*1.93)
     box(wood,x,1.75,-.35,1.54,1.71,.138)
     box(0xe0a864,x,1.75,-.43,1.35,1.5,.039)
     for(let l=-3;l<=3;l++)box(wood,x+l*.174,1.75,-.49,.057,1.5,.058)
   }
   for(let k=1;k<depth;k+=2){
     box(wood,t*12.62,1.82,-k,.16,3.62,.226)
     box(edge,t*12.52,3.35,-k,.29,.25,.61)
   }
 }
}
export function hall(box,rod,lantern,ring,lamp,z){
 for(let i=0;i<6;i++)box([wood,edge,wood,0x99401d,gold,wood][i],0,[.085,.194,.313,.57,.877,.972][i],z-21.791,7.88,[.152,.052,.174,.52,.066,.082][i],.084)
 for(let i=-8;i<=8;i++)box(gold,i*.43,.585,z-21.73,.182,.182,.05,0,0,.785)
 // Woven runner only in the clear aisle between the two banks of cushions.
 for(let j=0;j<20;j++){
   box(j%2?0x963729:0x943727,0,.031,z-1.5-j,2.92,.009,1.001)
   for(let t of [-1,1]){
     box(0xe4a650,t*1.314,.037,z-1.5-j,.038,.004,1)
     box(0x652818,t*1.185,.037,z-1.5-j,.103,.004,1)
     box(0xda9754,t*1.185,.04,z-1.5-j,.064,.003,.064,0,.785)
   }
 }
 for(const end of [-1.25,-20.75])box(edge,0,.037,z+end,2.63,.004,.054)
 greatRoof(box,rod,ring,z)
 for(let j=-4;j<=4;j++){
   const x=j*4.55
   box(0x783123,x,2.6,z-27.83,4.52,5.15,.25)
   for(let side of [-1,1]){
     box(wood,x+side*2.09,2.55,z-27.61,.19,5.1,.22)
     box(edge,x+side*1.94,2.55,z-27.58,.057,4.64,.158)
     box(edge,x,2.56+side*2.25,z-27.57,3.86,.09,.14)
   }
   if(j)for(let a=0;a<5;a++)box(a%2?wood:edge,x,2.56,z-27.55+a*.032,1.46-.275*a,1.46-.275*a,.08,0,0,Math.PI/4)
 }
 for(let i=0;i<56;i++){
   const a=i*Math.PI/28
   box(i%2?gold:0xe19b38,2.026*Math.sin(a),2.68+2.026*Math.cos(a),z-27.19,.239,.13,.082,0,0,-a)
   box(i%2?edge:gold,1.66*Math.sin(a),2.68+1.66*Math.cos(a),z-27.27,.055,.54,.078,0,0,-a)
 }
 for(let t of [-1,1]){
   for(let j=0;j<5;j++){
     const x=t*(4.55+j*3.66)
     box(wood,x,6.36,z-24.34,.055,5.08,.055)
     lantern(0xf2ad49,x,3.68,z-24.34,.384,.4,.69)
     for(let s of [-1,1])ring(wood,x,3.68+s*.34,z-24.34,.43,.084)
     lamp(x,z-26.91,1.78)
   }
   for(let j=0;j<6;j++){
     const x=t*(8.38+j*2.22)
     box(wood,x,2.46,z+.377,1.56,2.95,.174)
     box(0xa64927,x,2.46,z+.486,1.32,2.67,.076)
     for(let k=-3;k<=3;k++)box(edge,x+.161*k,2.46,z+.55,.042,2.36,.083)
     for(let y of [1.23,3.69])box(gold,x,y,z+.52,1.66,.142,.183)
   }
 }

}

// 一盏吊灯：灯心在 y，绳子一直到 top
function hanging({box,rod,ring,lantern},x,y,v,s,top){
 lantern(0xf2ad49,x,y,v,.5*s,.62*s,.5*s)
 for(const t of [-1,1]){
   ring(wood,x,y+t*.34*s,v,.57*s,.09*s)
   ring(gold,x,y+t*.405*s,v,.31*s,.05*s)
 }
 rod(0xa8321f,x,y-.6*s,v,.08*s,.35*s,.08*s)
 const from=y+.42*s
 box(wood,x,(from+top)/2,v,.05,top-from,.05)
}
// 一盏壁灯：钉在 (x, z) 的墙面上，墙面朝 (nx, nz)，灯盘在 y；hood：上面一片挡雨的小檐（外墙）
function sconce({box,ring,fire},x,y,z,nx,nz,hood=false){
 const a=Math.atan2(nx,nz),u=x+nx*SCONCE.out,v=z+nz*SCONCE.out
 const at=(c,d,h,...size)=>box(c,x+nx*d,y+h,z+nz*d,...size.slice(0,3),0,a,size[3]||0)
 at(wood,0,.23,.36,1.02,.12)
 at(gold,.07,.45,.2,.2,.05,Math.PI/4)
 at(edge,.2,0,.06,.06,.34)
 if(hood){at(wood,.26,.8,.64,.07,.62);at(edge,.26,.755,.5,.03,.5)}
 ring(wood,u,y,v,.16,.07);ring(gold,u,y+.06,v,.28,.07)
 fire(u,y+SCONCE.flame,v,1.5)
}
// 大殿多放的灯（temple-front#146，维护者 2026-12-16「都放上」）：红毯两边各 4 盏吊灯、佛像两侧的灯树、
// 殿门屋檐下两盏大灯笼、左右两面墙的壁灯。只是画面，不挡路：吊灯、壁灯都比人高，灯树立在佛座上（佛座本来就走不进去）。
// 回每盏灯照亮的一圈 [x, y, z, 宽, 贴在哪：null = 地面；墙 = 墙面朝哪边（绕 y 轴的角度，0 朝 +z）]，给 lampPools 画。
export function hallLamps(tools,z){
 const {box,rod,ring,fire}=tools,pools=[],hang=(...a)=>hanging(tools,...a)
 for(const t of [-1,1]){
   // 挂在屋顶的 4 根横梁下（greatRoof：每 6 米一根，梁底 8.2 米）
   for(let k=0;k<4;k++){
     hang(t*2.9,4.2,z-2-6*k,1,8.24)
     pools.push([t*2.9,.046,z-2-6*k,7,null])
   }
   hang(t*4.9,3.5,z+1.35,1.5,4.97)
   pools.push([t*4.9,.06,z+1.35,6.4,null])
   // 灯树：佛座（高 1 米）的前角，两层各 4 盏、顶上 1 盏
   const x=t*3.4,v=z-22.5
   ring(wood,x,1.07,v,.64,.14);ring(gold,x,1.17,v,.47,.07)
   rod(wood,x,2.08,v,.1,1.86,.1)
   for(const [y,r,n] of [[1.85,.46,4],[2.42,.33,4],[3,0,1]]){
     ring(gold,x,y-.05,v,.19,.08)
     for(let i=0;i<n;i++){
       const a=(i+.5)*Math.PI/2,u=x+r*Math.sin(a),w=v+r*Math.cos(a)
       if(r)box(edge,(x+u)/2,y,(v+w)/2,.045,.045,r,0,a)
       ring(gold,u,y+.04,w,.19,.06)
       fire(u,y+.14,w,1)
     }
   }
   pools.push([x,.046,z-20.4,5.6,null])
   // 壁灯：钉在墙边的柱子上（柱子内侧在 20.43 米），每 4 米一盏
   for(let k=0;k<6;k++){
     const w=z-3-4*k
     box(wood,t*20.4,2.5,w,.08,1.02,.36)
     box(gold,t*20.34,2.72,w,.06,.2,.2,.785)
     box(edge,t*20.2,2.27,w,.34,.06,.06)
     ring(wood,t*20.06,2.27,w,.16,.07);ring(gold,t*20.06,2.33,w,.28,.07)
     fire(t*20.06,2.46,w,1.5)
     pools.push([t*18.8,.046,w,4.6,null],[t*20.37,2.46,w,3.5,-t*Math.PI/2])
   }
 }
 return pools
}
// 一座殿外墙上的壁灯（位置在 lamps.js 的 wallLamps，灯光也照那里算）。local：世界坐标换成这一组的坐标，回 [x, z, nx, nz]
export function outerLamps(tools,world,region,local=l=>[l.x,l.z,l.nx,l.nz]){
 const pools=[]
 for(const l of wallLamps(world)){
   if(l.of!==region)continue
   const [x,z,nx,nz]=local(l)
   sconce(tools,x,l.y,z,nx,nz,true)
   pools.push([x+nx*l.wash,l.y+SCONCE.flame,z+nz*l.wash,3.9,Math.atan2(nx,nz)])
 }
 return pools
}
// 左右两座讲堂多放的灯（temple-front#146，维护者 2026-12-16「左右大殿也加多点灯」）：门口屋檐下两盏灯笼，
// 堂里两排吊灯、两面侧墙和讲座后面屏风上的壁灯。坐标照讲堂自己的：+z 朝院子，门在 0，back 是屏风前面。
export function lectureLamps(tools,depth,back,grove){
 const pools=[],top=grove?4.2:3.84
 for(const t of [-1,1]){
   hanging(tools,t*2.1,2.74,1.2,.9,3.6)
   pools.push([t*2.1,.06,1.4,4.4,null])
   for(let k=0;k<3;k++){
     const v=-2.2-k*(depth-5)/2
     hanging(tools,t*4.4,3.02,v,.8,top)
     pools.push([t*4.4,.046,v,5.6,null])
   }
   for(let v=-3;v>-depth;v-=4){ // 侧墙的柱子每 2 米一根（beams），隔一根钉一盏
     sconce(tools,t*12.5,2.15,v,-t,0)
     pools.push([t*11.3,.046,v,4,null],[t*12.43,2.34,v,3.2,-t*Math.PI/2])
   }
   for(const u of [3.15,7.35]){
     sconce(tools,t*u,2.1,back,0,1)
     pools.push([t*u,2.29,back+.07,3,0])
   }
 }
 return pools
}
// 墙上的光影：灯后面的墙最亮、往四周暗下去；灯盘挡住往下的光，正下方一道边缘柔和的影子。
function washMap(){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),r=g.createRadialGradient(64,58,0,64,60,62)
 r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffffc4');r.addColorStop(.55,'#ffffff4a');r.addColorStop(1,'#fff0')
 g.fillStyle=r;g.fillRect(0,0,128,128)
 g.globalCompositeOperation='destination-out'
 for(let i=0;i<5;i++){
   g.fillStyle='#00000040';g.beginPath()
   g.moveTo(60-i,69);g.lineTo(68+i,69);g.lineTo(76+i*5,128);g.lineTo(52-i*5,128);g.fill()
 }
 return new T.CanvasTexture(c)
}
// 灯照在地面、墙上的暖光：地面、墙面各一个 InstancedMesh，夜里才画；跟着「灯火照明」的开关和强度（effects-config.js 的 lampLight）。
export function lampPools(parent,map,pools){
 const o=new T.Object3D(),parts=[]
 for(const [name,list,tex,power] of [['lamp-pools',pools.filter(p=>p[4]===null),map,.34],['lamp-wash',pools.filter(p=>p[4]!==null),null,.62]]){
   if(!list.length)continue
   const material=new T.MeshBasicMaterial({color:0xffa055,map:tex??washMap(),transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending})
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,list.length)
   list.forEach(([x,y,z,w,yaw],i)=>{
     o.position.set(x,y,z);o.rotation.set(yaw===null?-Math.PI/2:0,yaw??0,0);o.scale.set(w,w,1);o.updateMatrix()
     mesh.setMatrixAt(i,o.matrix)
   })
   mesh.name=name;mesh.renderOrder=1;mesh.visible=false
   parent.add(mesh);parts.push({mesh,material,power})
 }
 return ({glow,lampLight})=>{
   const v=lampLight?.on?glow*Math.min(1.5,lampLight.strength):0
   for(const {mesh,material,power} of parts){mesh.visible=v>.02;material.opacity=power*v}
 }
}

// Low-cost projection of the clerestory pattern onto the floor. Position and
// length follow the sun. It disappears in rain, at night or on the shady side.
export function daylight(parent,depth,main=false){
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const material=new T.MeshBasicMaterial({color:0xffc079,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const mesh=new T.InstancedMesh(geo,material,2*5*7)
 const m=new T.Matrix4()
 mesh.frustumCulled=false
 parent.add(mesh)
 let last=null
 return ({dir,day,clear})=>{
   if(dir===last)return
   last=dir
   const face=main?dir.z:dir.x*Math.sin(parent.rotation.y)
   const cross=main?dir.x:-dir.z*Math.sin(parent.rotation.y)
   mesh.visible=clear&&day>.4&&face>.05&&dir.y>.1
   if(!mesh.visible)return
   let count=0
   const rise=main?6.96:3.24
   const h=rise/dir.y, length=Math.min((depth-1),h*face*1.12)
   material.opacity=.34*day*Math.min(1,face*2.7)
   for(let side of [-1,1])for(let bay=0;bay<5;bay++)for(let slat=-3;slat<=3;slat++){
     const u=side*(main?8.38+bay*2.22:3.96+bay*1.93)+slat*.173
     const offset=-cross*h*.82
     if(Math.abs(u+offset)>(main?20:12.45))continue
     const w=.126
     m.set(w,0,cross/face*length*.64,u+offset,0,1,0,.033,0,0,length*.64,(main?-46:0)-length*.72,0,0,0,1)
     mesh.setMatrixAt(count++,m)
   }
   mesh.count=count
   mesh.instanceMatrix.needsUpdate=true
 }
}
