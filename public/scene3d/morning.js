import * as T from '../vendor/three.module.min.js'

// A sparse field of drifting pollen. One draw call, no lights or shadow passes.
export function pollen(parent){
  const n=540,g=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(n*3),3)
  const base=new Float32Array(n*3)
  let state=1517
  const r=()=> (state=state*16807%2147483647)/2147483647
  for(let j=0;j<n;j++){
    base[3*j]=r()*40-20
    base[3*j+1]=r()*6+.32
    base[3*j+2]=r()*61-43
  }
  g.setAttribute('position',v)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const ctx=canvas.getContext('2d'),a=ctx.createRadialGradient(16,16,0,16,16,16)
  a.addColorStop(0,'#ffffffff');a.addColorStop(.24,'#ffffffe0');a.addColorStop(.5,'#fffffe50');a.addColorStop(1,'#ffffff00')
  ctx.fillStyle=a;ctx.fillRect(0,0,32,32)
  const mat=new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:.094,depthWrite:false,transparent:true,color:0xffdd8a,blending:T.AdditiveBlending})
  const cloud=new T.Points(g,mat)
  cloud.frustumCulled=false;parent.add(cloud)
  return (p,sky,density=1)=>{
    cloud.visible=density>0&&sky.clear&&sky.day>.35&&Math.abs(p.x)<32&&p.z>-49&&p.z<32
    if(!cloud.visible)return
    const count=Math.round(n*Math.min(1,density))
    g.setDrawRange(0,count)
    const t=performance.now()*.00042
    mat.opacity=.66*sky.day
    for(let j=0;j<count;j++)v.setXYZ(j,base[3*j]+.5*Math.cos(j+t),base[3*j+1]+.31*Math.sin(j*1.7+t),base[3*j+2]+Math.sin(t*.61+j))
    v.needsUpdate=true
  }
}
