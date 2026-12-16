import {greatRoof} from './gable.js'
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
export function hall(box,lantern,ring,lamp,z){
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
 greatRoof(box,lantern.rod,ring,z)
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
