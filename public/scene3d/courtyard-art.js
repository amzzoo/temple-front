// 新院落（temple-front#143）：两间讲堂的立面、大殿的山墙和室内、山门、林荫树和花草、远山、花粉。
// 占地照 shared/world.js（林荫树 shadeTree… 是障碍）；这里只管画面。第一帧画出来以后一帧建一件，全部建好才一起换上。
import {bodhi} from './bodhi.js'
import {foothills} from './ridges.js'
import * as T from '../vendor/three.module.min.js'

import {pollen} from './morning.js'
import {onApron} from './paving.js'
import {createGlowPoints} from './lamp-glow.js'
import {canopyMap,beams,hall,hallLamps,outerLamps,lectureLamps,lampPools,daylight} from './interior.js'
import {patchLampLight} from './lamp-light.js'
const TAU = 2 * Math.PI
export const TREE_HEIGHT = 1.32 // 树高「参天」：比原来画的高三成二（维护者看过预览）
// 夜里殿里、讲堂里的灯光再加多少（temple-front#146 维护者「晚上灯光亮一些」）；白天不受影响
const HALL_NIGHT = 14, SUNWASH_NIGHT = 9
const EDGE_SOUTH = 69           // 四座院落时寺的南边界；院落更多、更少，寺外的树和远山跟着往南、往北移
const {sin,cos} = Math
function randomSequence(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

// A single small atlas for the courtyard. Variable stone chips, soft occlusion at
// seams and occasional fine veins retain the broad, flat colors at a distance.
function paving() {
  const canvas = document.createElement('canvas')
  canvas.width=768; canvas.height=512
  const ctx=canvas.getContext('2d'), rand=randomSequence(319)
  ctx.fillStyle='#f7f7f7'; ctx.fillRect(0,0,768,512)
  for(let n=0;n<16;n++){
    ctx.save(); ctx.translate(n%4*192,Math.floor(n/4)*128)
    ctx.beginPath(); ctx.rect(0,0,192,128); ctx.clip()
    for(let j=0;j<195;j++){
      let x=192*rand(),y=128*rand(),w=j<18?10+rand()*37:rand()*2.5
      ctx.fillStyle=rand()<.55?'#753e1611':'#ffffff9c'
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y-w*.13)
      ctx.lineTo(x+.85*w,y+w*.17);ctx.lineTo(x-w*.16,y+w*.28);ctx.fill()
    }
    if(n%3===1){
      ctx.beginPath();let x=rand()*192
      ctx.moveTo(x,0)
      for(let k=0;k<6;k++){x+=rand()*24-12;ctx.lineTo(x,(k+1)*6)}
      ctx.strokeStyle='#80532b33';ctx.lineWidth=.95;ctx.stroke()
    }
    ctx.strokeStyle='#855b3836';ctx.lineWidth=3;ctx.strokeRect(0,0,192,128)
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
function shadowTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64
  const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff9');g.addColorStop(.5,'#fff6');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  return new T.CanvasTexture(canvas)
}
// Folded, tapered leaves with a lit midrib. Local +Y follows the stem.
function blade(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, -.5,.51,.06, 0,.54,.17, .5,.51,.06, 0,1,.39
  ],3))
  g.setIndex([0,2,1,0,3,2,1,2,4,2,3,4])
  g.setAttribute('color',new T.Float32BufferAttribute([.4,.44,.31,.84,.83,.73,1,1,1,.71,.74,.66,1.1,1.1,.89],3))
  g.computeVertexNormals()
  return g
}
function litSides(geometry){
  const vs=geometry.attributes.position
  const rgb=[]
  for(let i=0;i<vs.count;i++){
    let t=.82+.36*vs.getY(i)
    rgb.push(t,t,t)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return geometry
}
// region：讲堂（院落少的时候可能没有）；grove：东边的林下精舍，连山门一起画；另一边连大殿、林荫树、寺外的树一起画。
function* court(scene,region,grove,effects,world){
  const {x,z,nx}=region?.door??{x:0,z:0,nx:1}
  const env=new T.Group();scene.add(env)
  const depth=region?Math.max(...region.poly.map(([a])=>(x-a)*nx)):8,extra=depth-8
  env.position.set(x,0,z)
  env.rotation.y=nx*Math.PI/2
  const upper=new T.Group()
  env.add(upper)
  const rand=randomSequence(grove?714:393)
  const pick=a=>a[Math.floor(rand()*a.length)]
  const red=()=>pick([0xaf5538,0xbb6243,0xc36b4a,0xac5039,0xbd6140,0xba5738])
  const green=()=>pick([0x566f36,0x788f3c,0x9dad48,0x43613a,0x567843])
  const sand=0xe2a768, wood=0x804226, shade=0x532b20, ochre=0xc37d47
  const stoneMap=paving(), aoMap=shadowTexture()
  const solid=new T.MeshLambertMaterial()
  const mat={
    crown:new T.MeshLambertMaterial({map:canopyMap(),color:0xfffee6}),
    tile:new T.MeshLambertMaterial({map:stoneMap,vertexColors:true}),
    leaf:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    lantern:new T.MeshBasicMaterial(),  // 灯笼、火焰自己会亮，不靠太阳照（temple-front#146）
    clay:new T.MeshLambertMaterial({vertexColors:true}),
    shadow:new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false,color:0x44240e})
  }
  const geo={

    crown:new T.IcosahedronGeometry(.5,0),
    shadow:new T.PlaneGeometry().rotateX(-Math.PI/2),
    box:new T.BoxGeometry(),clay:litSides(new T.BoxGeometry()),
    rock:new T.DodecahedronGeometry(.5),bud:new T.IcosahedronGeometry(.5),
    bark:new T.CylinderGeometry(.42,.5,1,6,1,true),
    post:new T.CylinderGeometry(.42,.5,1,9),ring:new T.CylinderGeometry(.5,.5,1,16),
    dome:new T.SphereGeometry(.5,16,7,0,TAU,0,Math.PI/2),
    cone:new T.CylinderGeometry(.035,.5,1,10),leaf:blade()
  }
  // 院子的铺地也接远处灯火照明那张图（lamp-light.js）：外墙壁灯照到脚下的光，和旁边的地面接得上
  const lampLight=effects.lampLightMap?.uniforms
  if(lampLight){
    mat.tile.onBeforeCompile=shader=>patchLampLight(shader,lampLight)
    mat.tile.customProgramCacheKey=()=>'court-tile-lamp'
  }
  mat.ember=mat.flame=mat.lantern
  geo.lantern=geo.post;geo.ember=geo.bud;geo.flame=geo.cone
  let baseY=0,batch={},adjustable=false,flames=[]
  const glows=[]
  const ob=new T.Object3D(),stretch=new T.Matrix4()
  function put(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    ob.position.set(x,y+baseY,z);ob.rotation.set(rx,ry,rz,'YXZ');ob.scale.set(w,h,d);ob.updateMatrix()
    const m=ob.matrix.clone()
    if(adjustable&&shape!=='shadow')m.premultiply(stretch.makeScale(1,TREE_HEIGHT,1).setPosition(0,baseY*(1-TREE_HEIGHT),0)) // 从脚下往上拉高
    ;(batch[shape]??=[]).push([m,new T.Color(c).multiplyScalar(.9+rand()*.17)])
  }
  const box=(...a)=>put('box',...a),clay=(...a)=>put('clay',...a)
  const rod=(...a)=>put('post',...a),rock=(...a)=>put('rock',...a)
  const bud=(...a)=>put('bud',...a),leaf=(...a)=>put('leaf',...a)
  const ring=(c,x,y,z,w,h)=>put('ring',c,x,y,z,w,h,w)
  const ao=(x,z,w,d=w,y=.019)=>put('shadow',0xffffff,x,y,z,w,1,d)
  function grass(x,y,z,size,count){
    for(let i=0;i<count;i++){
      let a=i*2.4,h=(.46+rand()*.74)*size
      leaf(green(),x+.06*size*sin(a),y,z+.06*size*cos(a),.27*h,h,.46*h,.17+rand()*.95,a)
    }
  }
  function tree(...args){
    adjustable=true
    drawTree(...args)
    adjustable=false
  }
  function drawTree(x,z,s,near=false){
    const bud=(...v)=>put('crown',...v)
    const trunk=(u,v,w,r,h,tilt,yaw=0)=>put('bark',0x60432c,x+u*s,v*s,z+w*s,r*s,h*s,r*s,tilt,yaw)
    trunk(0,1.45,0,.54,3,.04)
    if(!near){
      trunk(0,3.31,0,.26,1.53,0)
      for(let i=0;i<3;i++){
        const a=i*TAU/3
        trunk(.51*sin(a),2.94,.51*cos(a),.2,1.72,.78,a)
      }
      bud(0x647735,x,3.86*s,z,2.45*s,1.99*s,2.51*s)
    }
    if(near){
      ao(x,z,1.76*s)
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4
        trunk(.26*sin(a),.195,.26*cos(a),.17,.76,-.97,a)
        grass(x+.54*s*sin(a),-.012,z+.54*s*cos(a),.29,7)
      }
      for(let j=0;j<5;j++){
        const a=j*2.4
        trunk(.49*sin(a),2.13,.49*cos(a),.19,1.67,.79,a)
        trunk(1.29*sin(a),2.71,1.29*cos(a),.114,1.19,.98,a)
        for(let k=0;k<4;k++){
          const u=1.48*sin(a)+rand()-.45,w=1.48*cos(a)+rand()-.45
          bud(green(),x+u*s,(2.95+rand()*.52)*s,z+w*s,1.51*s,.81*s,1.31*s,0,a)
          for(let q=0;q<9;q++){
            const b=q*2.4
            leaf(green(),x+(u+.62*sin(b))*s,2.94*s,z+(w+.51*cos(b))*s,.17*s,.31*s,.26*s,1.67+rand()*.82,b)
          }
        }
      }
    }
    for(let j=0;j<(near?22:10);j++){
      const a=rand()*TAU,r=rand()*2.12
      bud(green(),x+cos(a)*r*s,(4.01-.29*r+rand()*.8)*s,z+sin(a)*r*s,(1.62+rand())*s,1.64*s,2.04*s,.12,a)
    }
  }
  // Tall sal-like trees with tapered straight boles, high side limbs and layered crowns.
  function sal(x,z,s){
    const h=s*(5.05+rand()*.84),r=Math.min(1.26,s*.458)
    const limb=(u,y,v,w,d,a=0,b=0)=>put('bark',0x694830,x+u,y,z+v,w,d,w,a,b)
    limb(0,h*.5,0,r,h+.17)
    limb(0,h*1.11,0,r*.84,h*.26)
    ao(x,z,2.6*s)
    for(let k=0;k<6;k++){
      const a=k*TAU/6,dx=sin(a),dz=cos(a)
      limb(dx*.47,.31,dz*.47,r*.44,1.5,-1.01,a)
      // Keep the lower half of each trunk completely free of branches.
      const reach=s*(.96+rand()*.54),rise=s*(.83+rand()*.66),y=h*(.60+k*.064)
      limb(reach*dx/2,y+rise/2,reach*dz/2,r*.31,Math.hypot(reach,rise)+.16,Math.atan2(reach,rise),a)
      const xx=x+dx*reach,zz=z+dz*reach
      for(let m=0;m<3;m++){
        const l=s*(1.49+rand()*.63)
        put('crown',green(),xx+(rand()-.5)*s,y+rise+m*.4,zz+(rand()-.5)*s,l,.52*l,.92*l,.07,a)
      }
      for(let m=0;m<4;m++)leaf(green(),xx+(rand()-.5)*s,y+rise-.59*s,zz+(rand()-.5)*s,.29,.49,.48,2.07,a+m*.42)
    }
    for(let j=0;j<9;j++){
      const b=j*2.4,w=s*(1.52+rand()*.91)
      put('crown',pick([0x75893a,0x879644,0xacb952,0x567538]),x+s*cos(b),h*1.23+s*.88*rand(),z+s*sin(b),w,w*.69,w,.16,b)
    }
  }
  function pot(x,z,r){
    ao(x,z,2.25*r)
    ring(0x8e4428,x,r*.07,z,.77*r,.14*r)
    rod(0xb15d32,x,r*.33,z,.99*r,.47*r,.99*r,Math.PI)
    rod(0xd38047,x,r*.64,z,r,.28*r,r)
    ring(0x914229,x,r*.82,z,.89*r,.095*r)
    ring(0x542c13,x,r*.879,z,.73*r,.025*r)
  }
  function plant(x,z,s){
    const y=s*.49
    {
      ao(x,z,2.1*s)
      clay(0x8b3725,x,.2*s,z,s,.40*s,s)
      clay(0xce7846,x,.42*s,z,1.14*s,.11*s,1.14*s)
      box(0x694129,x,.48*s,z,.94*s,.04*s,.94*s)
    }
    grass(x,y,z,.93*s,14)
    for(let j=0;j<5;j++){
      const a=j*2.4,u=x+.28*s*sin(a),w=z+.28*s*cos(a),h=(.59+rand()*.37)*s
      rod(0x738639,u,y+h*.5,w,.012,h,.012)
      bud(j%2?0xfabe36:0xef691c,u,y+h,w,s*.26,s*.21,s*.26)
      bud(0xffcd54,u,y+h+s*.077,w,s*.13,s*.075,s*.13)
    }
  }
  function lamp(x,z,s=1){
    ao(x,z,.76*s)
    for(const [y,w,h,c] of [[.06,.36,.12,0x834328],[.14,.29,.05,ochre],[.29,.17,.26,wood],[.435,.24,.056,sand],[.485,.33,.06,0x8c4527],[.528,.22,.034,shade]])
      ring(c,x,y*s,z,w*s,h*s)
    fire(x,.602*s,z,s)
  }
  function fire(x,y,z,s){
    put('ember',0xff8d14,x,y,z,.087*s,.174*s,.087*s)
    put('flame',0xffe068,x,y+.058*s,z,.059*s,.122*s,.059*s,.09)
    flames.push({x,y:y+.058*s+baseY,z})
  }
  function lantern(c,x,y,z,...size){put('lantern',c,x,y,z,...size);flames.push({x,y:y+baseY,z})}
  function stupa(x,z,s){
    const base=(h,w,d,c)=>ring(c,x,h*s,z,w*s,d*s)

    for(const [i,y,w] of [[0,.10,2.78],[1,.26,2.63],[2,.41,2.48],[3,.56,2.29],[4,1.05,2.24],[5,1.17,2.34],[6,1.28,2.18]])
      clay(i===4?ochre:red(),x,y*s,z,w*s,(i===0?.2:.155)*s,w*s)
    clay(0x8c402a,x,.8*s,z,2.14*s,.51*s,2.14*s)
    for(let side=0;side<4;side++){
      let a=side*Math.PI/2
      const face=(u,y,f,w,h,d,col)=>clay(col,x+(u*cos(a)+f*sin(a))*s,y*s,z+(f*cos(a)-u*sin(a))*s,w*s,h*s,d*s,0,a)
      for(let j=-3;j<=3;j++){
        face(j*.319,.81,1.088,.071,.385,.074,ochre)
        face(j*.319,.94,1.095,.12,.068,.09,sand)
        if(j!==3)face(j*.319+.159,.78,1.076,.193,.262,.045,0x672f21)
      }
    }
    base(1.405,2.04,.123,ochre);base(1.56,1.79,.22,0x974428)
    base(1.69,1.88,.075,sand);base(1.77,1.75,.096,0xaa5435)
    put('dome',0xf5cd8d,x,1.804*s,z,1.695*s,1.87*s,1.695*s)
    for(let i=0;i<24;i++){
      let a=i*TAU/24
      leaf(0xd4853c,x+.86*s*sin(a),1.8*s,z+.86*s*cos(a),s*.18,s*.24,s*.06,-.10,a)
    }
    clay(wood,x,2.76*s,z,.54*s,.18*s,.54*s)
    clay(sand,x,2.88*s,z,.65*s,.078*s,.65*s)
    base(3.33,.087,.94,wood)
    for(let i=0;i<3;i++)base(3.04+i*.227,.86-i*.18,.065,0xd59040)
    bud(0xedb757,x,3.82*s,z,.129*s,.25*s,.129*s)
  }
  // Tile vertices follow the original uneven support surface, even after a terrain preset change.
  let fitFloor,version
  function floor(parent,list){
    const g=new T.BufferGeometry(),coords=[],uv=[],colors=[],indices=[]
    for(const [m,c] of list){
      const a=Math.floor(rand()*4),b=Math.floor(rand()*4),i=coords.length/3
      for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
        const p=new T.Vector3(u-.5,0,v-.5).applyMatrix4(m)
        coords.push(p.x,p.y,p.z)
        uv.push((a+.01+u*.98)/4,(b+.01+v*.98)/4)
        colors.push(c.r,c.g,c.b)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    const pos=new T.Float32BufferAttribute(coords,3)
    g.setAttribute('position',pos)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    fitFloor=()=>{
      for(let i=0;i<pos.count;i++){
        const h=effects.groundAt(x+nx*pos.getZ(i),z-nx*pos.getX(i))
        pos.setY(i,h+.016)
      }
      pos.needsUpdate=true
      g.computeVertexNormals()
      g.computeBoundingSphere()
      version=effects.supportVersion
    }
    fitFloor()
    const mesh=new T.Mesh(g,mat.tile)
    mesh.receiveShadow=true
    parent.add(mesh)
  }
  function emit(parent){
    for(const [k,list] of Object.entries(batch)){
      if(k==='tile'){floor(parent,list);continue}
      const mesh=new T.InstancedMesh(geo[k],mat[k]||solid,list.length)
      list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
      mesh.receiveShadow=k!=='shadow'
      mesh.castShadow=!['shadow','tile','leaf','bud','ring','cone','rock','lantern','ember','flame'].includes(k)
      mesh.userData.canCast=mesh.castShadow
      mesh.userData.shape=k
      parent.add(mesh)
    }
    batch={}
    if(flames.length)glows.push(createGlowPoints(parent,flames))
    flames=[]
  }

  const tools={box,rod,ring,lantern,fire},pools=[]
  if(region){
  // Local +Z faces the open courtyard. Preserve the full 5 m opening.
  const plaster=0xe1ad72, cedar=0x74391f
  function windowBay(u){
    const w=grove?1.6:1.23
    clay(shade,u,1.65,.389,w+.36,1.88,.07)
    box(0x351d19,u,1.66,.427,w,1.66,.034)
    for(let i=-4;i<=4;i++)box(grove?ochre:0x74412a,u+w*i/10,1.65,.46,.042,1.62,.065)
    for(const t of [-1,1]){
      clay(wood,u+t*(w/2+.04),1.65,.48,.12,1.86,.135)
      box(ochre,u+t*(w/2+.035),1.65,.554,.033,1.73,.016)
      clay(grove?wood:red(),u,1.65+t*.94,.455,w+.55,.135,.235)
      clay(grove?cedar:sand,u,1.65+t*1.043,.454,w+.75,.074,.26)
      box(wood,u,1.65+t*.43,.5,w,.07,.086)
    }
    if(!grove){
      for(let j=0;j<3;j++)clay(j===1?ochre:red(),u,2.77+j*.1,.45,1.6-j*.43,.102,.21)
      clay(sand,u,2.8,.55,.19,.19,.12,0,0,.785)
    }
  }
  function pilaster(u){
    const c=grove?cedar:0x983d24
    clay(c,u,1.64,.419,.37,3.2,.257)
    box(grove?wood:0xd97846,u,1.57,.55,.179,2.41,.038)
    for(let k=0;k<4;k++){
      for(const h of [.099+k*.117,3.16-k*.117]){
        clay(k===2?sand:k%2?c:ochre,u,h,.44,.756-k*.112,.118,.36-k*.048)
      }
    }
    ao(u,.55,1.5,1.28)
  }
  for(let side of [-1,1]){
    clay(grove?plaster:0xa84f32,side*7.75,1.56,.304,10.5,3.12,.115)
    for(let j=0;j<7;j++)clay(j===3?ochre:grove?wood:red(),side*7.75,.05+j*.089,.378,10.48,.086,.112)
    for(let j=0;j<4;j++){
      const u=side*(4.11+j*2.47)
      windowBay(u)
      if(!grove)for(let t of [-1,1])for(let i=0;i<14;i++){
        const l=i%2?.27:.42
        clay(red(),u+t*(.77+l/2),.714+i*.168,.361,l-.008,.163,.069)
      }
    }
    for(let k=0;k<5;k++)pilaster(side*(2.9+2.47*k))
    for(let j=0;j<2;j++)box(j?ochre:wood,side*2.564,1.52,j?.466:.335,j?.032:.126,3.04,j?.046:.24)
    plant(side*5.94,.53,.66)
    plant(side*9.12,.48,.58)
    pot(side*6.66,.49,.54)
    grass(side*6.66,.46,.49,.64,21)
    lamp(side*2.905,.67,1.39)
    for(let j=0;j<5;j++)grass(side*(7.1+j*.36),.015,.49,.31+rand()*.42,13)
    // Roots sit along existing boundary walls, out of the central walk.
    tree(side*12.96,grove?7.4:6.2,grove?2.15:2.03,true)
    tree(side*9.47,-depth-.08,grove?2.77:2.23)
    if(grove){
      tree(side*12.97,3.6,2.84,true)
      tree(side*12.95,12,1.78)
      tree(side*5.22,15.96,2.42,true)
    }
  }
  const tiles=grove?[0xc99562,0xd5ab78,0xe3bf87,0xc69463]:[0xcc885b,0xda9e68,0xe4ab76,0xd49861]
  for(let j=0;j<23;j++){
    const z=.54+j*.66
    for(let i=-11;i<=11;i++){
      const x=i*1.01
      if(!onApron(Math.abs(x)+.5,z+.33))continue
      const trim=Math.abs(x)>2.7&&z>4.3
      put('tile',trim?ochre:pick(tiles),x,.012,z,1.003,1,.653)
    }
  }
  ao(0,.45,28,4.9)
  for(let t of [-1,1]){
    ao(t*9,3.3,9.5,8.5)
    for(let i=0;i<60;i++){
      const x=t*(3.25+rand()*8), z=rand()*9
      leaf(pick([0xbc6724,0xcc8836,0x82913f]),x,.033+effects.heightAt(region.door.x+nx*z,region.door.z-nx*x),z,.092,.169,.019,1.57,rand()*TAU)
    }
  }
  // Recessed timber screen behind the existing lecture seat.
  for(let i=-3;i<=3;i++){
    const u=i*2.1
    clay(grove?0x9a552b:0x8b3926,u,1.38,-extra-7.645,2.08,2.69,.102)
    clay(wood,u,1.49,-extra-7.566,1.84,2.08,.081)
    clay(grove?0xd19556:0xb65432,u,1.49,-extra-7.515,1.7,1.94,.046)
    for(let j=-2;j<=2;j++)box(ochre,u+j*.314,1.49,-extra-7.483,.036,1.91,.049)
    for(let j of [-1,1])box(sand,u,1.49+j*.85,-extra-7.471,1.62,.04,.053)
  }
  for(let i=0;i<3;i++)clay(i===1?ochre:wood,0,2.69+i*.085,-extra-7.562,14.88,.082,.275)
  for(let s of [-1,1])plant(s*2.14,-extra-7.496,.82)
  beams(box,depth,grove)
  pools.push(lampPools(env,aoMap,[...lectureLamps(tools,depth,-extra-7.43,grove),...outerLamps(tools,world,region,l=>[(z-l.z)*nx,(l.x-x)*nx,0,1])]))
  emit(env)
  yield

  // Raised cornice and carved entrance. Only these parts cut away indoors.
  box(shade,0,3.171,.39,26,.28,.35)
  for(let j=0;j<5;j++)clay(j%2?shade:grove?wood:red(),0,3.085+j*.112,.37+j*.054,5.96+j*.28,.114,.41+j*.09)
  for(let i=-6;i<=6;i++)clay(i===0?sand:ochre,i*.395,3.33,.811,.134,.134,.063,0,0,.785)
  for(let i=-25;i<=25;i++){
    box(wood,i*.508,3.628,.716,.138,.178,1.35)
    if(i%2===0)box(cedar,i*.508,3.413,.72,.121,.783,.136,.95)
  }
  box(shade,0,3.786,1.276,26.47,.194,.187)
  if(grove){
    // The hermitage's pitched tiled roof, extended to span the old hall.
    for(let side of [-1,1]){
      const end=depth/2+1.73, joint=end-2.38
      // A short, steeper eave covers the original masonry cornice on both layouts.
      for(const [start,top,run,rise] of [[0,8.55,joint,2.4],[joint,6.15,2.38,2.34]]){
        const angle=Math.atan2(rise,run),n=Math.ceil(run/.35)
        for(let j=0;j<n;j++){
          const t=(j+.5)/n
          clay(pick([0x9e482e,0xb55c36,0x964126]),0,top-rise*t,-depth/2+side*(start+t*run),26.83,.168,Math.hypot(run,rise)/n+.06,side*angle)
        }
        for(let j=-44;j<=44;j++)box(0xcd7942,j*.303,top+.12-rise/2,-depth/2+side*(start+run/2),.058,.087,Math.hypot(run,rise),side*angle)
      }
      for(let j=-44;j<=44;j++)box(wood,j*.303,3.667,-depth/2+side*end,.159,.149,.39)
      box(shade,0,3.773,-depth/2+side*(end-.18),27,.226,.272)
    }
    box(wood,0,8.662,-depth/2,27,.244,.267)
  }else{
    for(let i=0;i<4;i++)clay(i===2?sand:red(),0,3.906+i*.139,.57,26.79-i*.15,.144,1.9-i*.37)
    for(let i=-29;i<=29;i++)clay(red(),i*.44,4.426,1.045,.429,.16,.366)
    for(let i=0;i<7;i++)clay(i===5?ochre:red(),0,4.49+.2*i,-depth/2,26.39-i*.407,.212,depth+1.42-i*.397)
    baseY=5.89
    stupa(0,-3.58,1.13)
    for(let t of [-1,1])stupa(8.96*t,-3.58,.6)
  }
  emit(upper)
  yield
  }
  const accent=new T.Group()
  scene.add(accent)
  baseY=0
  if(!grove){
    // Hall front: retain the full entrance, burner and original ritual props.
    const hz=world.regions.hall.door.z
    hall(box,rod,lantern,ring,lamp,hz)
    pools.push(lampPools(accent,aoMap,[...hallLamps(tools,hz),...outerLamps(tools,world,world.regions.hall)]))
    for(let t of [-1,1]){
      for(let i=0;i<4;i++){
        clay(i===1?sand:red(),t*6.52,.13+i*.16,hz+.38,.93-i*.114,.17,.44)
        clay(i===1?sand:wood,t*6.52,4.52-i*.157,hz+.43,1.08-i*.16,.169,.52)
      }
      clay(wood,t*6.52,2.27,hz+.389,.49,3.57,.29)
      clay(ochre,t*6.52,2.27,hz+.548,.114,3.32,.045)
      for(let k=-2;k<=2;k++)clay(ochre,t*6.52,2.27+k*.482,hz+.589,.218,.218,.07,0,0,.785)
      for(let i=0;i<4;i++)plant(t*(7.72+i*1.17),hz+.49,.72+i%2*.24)
    }
    for(let i=0;i<4;i++)clay(i===1?ochre:wood,0,4.71+i*.175,hz+.57,14.47+i*.61,.176,.69+i*.32)
    for(let i=-14;i<=14;i++)clay(i%2?sand:ochre,i*.479,4.997,hz+1.212,.205,.205,.152,0,0,.785)
  }else{
    const gz=world.spawn.z+3.4
    for(let side of [-1,1]){
      for(let k=0;k<5;k++){
        box(k%2?ochre:wood,side*4.8,.36+k*.14,gz,.93-.068*k,.138,.93-.068*k)
        box(k%2?sand:wood,side*4.8,6.74-k*.14,gz,.94-.064*k,.139,.94-.064*k)
      }
      for(let i=0;i<6;i++)plant(side*(5.75+.94*i),gz-.14,.64+rand()*.39)
      tree(side*9.6,gz+.66,2.11,true)
      tree(side*15.04,gz+.62,2.61,true)
      for(let k=0;k<12;k++)grass(side*(5.26+.71*k),0,gz-.13,.47+rand()*.53,11)
    }
    for(let i=-11;i<=11;i++)clay(ochre,i*.444,6.806,gz-.18,.126,.213,.45)
    // Distant silhouettes and a tapering earth road, beyond the playable boundary.
    for(let j=0;j<27;j++)box(0x758446,0,-.205,gz+1.78+j*2,85,.4,2.003)
    for(let i=0;i<12;i++){
      const t=i%2?1:-1, dz=4+rand()*42
      const tx=t*(7.6+rand()*19)
      tree(tx,gz+dz,1.6+rand()*.77)
      for(let k=0;k<4;k++)bud(green(),tx+rand()*2-.96,.34,gz+dz+rand()*2-1,2.55,1.25+rand(),2.5)
    }
    for(let i=-5;i<=5;i++)if(Math.abs(i)>1)rock(pick([0x6e875e,0x8a9574,0x666f5b]),i*12,-2,gz+52+rand()*25,38,21+rand()*15,32)
    for(let i=0;i<28;i++){
      box(0xc09462,0,-.003,gz+1.8+2*i,5.8+rand()*.33,.019,2.01)
      for(let t of [-1,1])grass(t*(3.14+rand()),-.02,gz+1.8+2*i,.7+rand()*.56,9)
    }
  }
  emit(accent)
  yield
  // Isolated clusters outside the walk boundary. Keep broad gaps for the mountains.
  const edge=new T.Group();edge.name='edge'
  scene.add(edge)
  if(!grove){
    const south=Math.max(...world.walk.map(p=>p[1]))-EDGE_SOUTH
    for(const [x,z,s] of [[-71,-42,2.7],[-76,-46,1.91],[-70,-3,2.39],[-79,38,2.95],
      [-81,43,1.87],[-78,63,2.61],[72,55,2.54],[77,51,1.76],[72,10,2.88],[70,-26,2.12],
      [77,-32,2.77],[69,-66,2.43],[-39,-81,2.45],[-46,-85,2.88],[33,-82,2.61],
      [-44,78,2.53],[-50,80,1.7],[42,76,2.8]])tree(x===-70&&z>world.objects.bell.z+4?x-4:x,z>30?z+south:z,s) // 院落少时石栏往北移，西边多出来的那条地（绕塔，#360）会碰到 -70 的那棵，往外挪 4 米
    emit(edge)
    for(const o of edge.children)o.castShadow=false
    yield
  }
  const gardens=[]
  if(!grove)for(let segment=0;segment<3;segment++){
    const chunk=new T.Group()
    scene.add(chunk)
    const trees=Object.entries(world.blocks).filter(([k,poly])=>{
      if(!k.startsWith('shadeTree'))return false
      const z=poly[0][1]
      return (z< -27?0:z< -10?1:2)===segment
    })
    for(const [k,poly] of trees){
      const x=(poly[0][0]+poly[2][0])/2,z=(poly[0][1]+poly[2][1])/2
      const s=[2.29,2.91,2.46,2.67,2.24,2.87,2.53,2.43,2.69,2.35][Number(k.slice(-1))]+rand()*.13
      baseY=effects.heightAt(x,z)
      adjustable=true
      if(k==='shadeTreeW0'){
        bodhi(put,x,z)
        ao(x,z,6.4)
      }else sal(x,z,s)
      adjustable=false
      for(let k=0;k<4;k++){
        const a=k*1.41+rand(),w=.49+.86*rand()
        rock(pick([0x8d8265,0xb8a079,0x9a8868]),x+cos(a)*2.01,.106,z+sin(a)*2.01,w,.87*w,.84*w,.14,a,.19)
      }
      // Leave a dark core under the spreading canopy, with paler leaves at the edge.
      for(let i=0;i<16;i++){
        const a=i*2.4,r=1.3+rand()*1.77,dx=Math.cos(a)*r,dz=Math.sin(a)*r
        put('crown',pick([0x697a35,0x536739,0x919837,0x465b33]),x+dx,.21+rand()*.29,z+dz,.93+rand(),.45+rand()*.63,1.29,0,a)
        grass(x+dx*1.23,.02,z+dz*1.23,.39+rand()*.33,8)
        for(let j=0;j<3;j++)bud(j===0?0xffc832:0xe98537,x+dx*1.23+rand()*.32,.37+rand()*.23,z+dz*1.23+rand()*.3,.16,.16,.155)
      }
      ao(x,z,8.4,7.6,.041)
      for(let i=0;i<36;i++){
        const a=i*2.4,r=2+rand()*3.7
        leaf(pick([0xda9232,0xc58539,0xa0a239]),x+r*Math.cos(a),.036,z+r*Math.sin(a),.09,.16,.03,1.59,a)
      }
    }
    // Soft grass along the walk, leaving openings for the two courts.
    for(let t of [-1,1])for(let j=0;j<62;j++){
      const z=-39+segment*18+j*.29,x=t*(4.1+rand()*1.46)
      if(Math.abs(z+35)<2.4||Math.abs(z+4)<2.4||z<-37||z>world.objects.bell.z+2)continue // 院落少的时候钟楼以南是说法场
      baseY=effects.heightAt(x,z)
      grass(x,.005,z,.17+rand()*.34,7)
      if(j%4===0)bud(pick([0xec9738,0xffca3d]),x,.26,z,.124,.107,.129)
    }
    baseY=0
    // Keep canopy silhouettes. Sample small leaf blades and flower heads only.
    for(const k of ['leaf','bud'])if(batch[k])batch[k]=batch[k].filter((v,i)=>i%3===0)
    emit(chunk)
    gardens.push(chunk)
    yield
  }
  // 灯直接挂在最外层、一直算在内（远了只把亮度调成 0）：挂在会藏起来的组里，走近时灯的盏数一变，所有材质都要重新编译、画面卡一下
  const sunwash=region?new T.PointLight(0xffd395,0,17,1.1):null
  if(sunwash){sunwash.position.set(x-nx*depth*.40,3.35,z);scene.add(sunwash)}
  const inner=grove?null:new T.PointLight(0xffd192,0,29,1.06)
  if(inner){inner.position.set(0,6.3,world.regions.hall.door.z-20);scene.add(inner)}
  const windows=region?daylight(env,depth):null,shrine=grove?null:daylight(accent,28,true)
  // look：{on 新院落开着, distance 小东西（花草、落叶、接地的影子）画到几米}。关掉只剩林荫树：它们是障碍，一定要看得见
  return (p,sky,look)=>{
    const day=sky.day,near=look.distance
    for(let j=0;j<gardens.length;j++){
      const d=Math.hypot(p.x,p.z+34-18*j)
      for(const item of gardens[j].children){
        const k=item.userData.shape
        item.visible=k==='crown'||k==='bark'||look.on&&(d<near*.8||!['leaf','bud','shadow','rock'].includes(k))
        item.castShadow=d<33&&(k==='crown'||k==='bark')
      }
    }
    edge.visible=look.on
    // 大殿、讲堂不看距离：一进山门就要看得到（amzzoo/temple#638），看不见的由视锥剔除；山门走远了才收
    accent.visible=look.on&&(!grove||p.z>world.spawn.z-92)
    env.visible=look.on&&!!region
    if(sunwash)sunwash.intensity=env.visible?.82+day*4.9+sky.glow*SUNWASH_NIGHT*(sky.power??1):0
    if(inner)inner.intensity=accent.visible?2+day*19+sky.glow*HALL_NIGHT*(sky.power??1):0
    mat.lantern.color.setScalar(.72+.5*sky.glow)
    for(const g of glows)g.update(look.on?sky.glow:0,sky.halo,sky.focal,sky.tms)
    if(!look.on)return
    windows?.(sky);shrine?.(sky);for(const p of pools)p(sky)
    const range=Math.hypot(p.x-x,p.z-z)
    for(const group of [env,upper,accent]){
      const d=group===accent?Math.hypot(p.x,p.z-(grove?world.spawn.z:world.regions.hall.door.z-9)):range
      for(const o of group.children){
        const k=o.userData.shape
        if(!k)continue
        o.castShadow=o.userData.canCast&&d<(group===accent&&!grove?41:k==='crown'||k==='bark'?38:33)
        if(k==='leaf'||k==='bud'||k==='shadow'||k==='cone'||k==='ring')o.visible=d<near
      }
    }
    if(region&&version!==effects.supportVersion)fitFloor()
  }
}

// 只有那烂陀寺有（竹林精舍没有大殿、香炉）：别的地图回 null。
export function createCourtyards(scene,world,effects){
  if(!world.regions.hall||!world.objects.burner||!world.objects.bell)return null
  let root,steps,parts,mountains,dust,relief
  function* build(){
    mountains=foothills(root,scene.fog.color,Math.max(...world.walk.map(p=>p[1]))-EDGE_SOUTH)
    dust=pollen(root)
    yield
    for(const [key,grove] of [['lecture1',false],['lecture2',true]])parts.push(yield* court(root,world.regions[key],grove,effects,world))
  }
  function clear(){
    root.traverse(o=>{
      o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()
      if(o.isInstancedMesh||o.isLight)o.dispose()
    })
    scene.remove(root)
  }
  function start(){
    relief=effects.relief;parts=[];root=new T.Group();root.visible=false;scene.add(root);steps=build()
  }
  start()
  return {
    get ready(){return !steps},
    // 每一帧叫一次：还没建完就建下一件；地势改了，树和花草的高度跟着变，重建一次
    step(){
      if(relief!==effects.relief){clear();start()}
      if(steps?.next().done)steps=null
      root.visible=!steps
    },
    // look：{on, distance, ridges 远山, pollen 花粉多少（0 = 关）}；sky：{dir 太阳方向, day 白天的程度, clear 晴天, glow 夜里亮度, halo 光晕设定, lampLight 灯火照明设定, power 后台的灯光倍数, focal、tms 给光晕用}
    update(p,sky,look){
      if(steps)return
      mountains(sky.day,look.ridges);dust(p,sky,look.pollen)
      for(const part of parts)part(p,sky,look)
    },
    debug:()=>({ready:!steps,parts:parts.length}),
    dispose:clear,
  }
}
