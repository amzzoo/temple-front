import * as T from '../vendor/three.module.min.js'

// One continuous mesh for four mountain ridges, with an open valley at the gate.
// Keep this behind the outermost walkable corner, including the western stupa.
// south：寺的南边界比四座院落时多几米；北边的山不动，南边的山跟着移，走不进山里。
export function foothills(parent,sky,south=0){
  const pos=[],rgb=[],ids=[],mid=south/2,deep=119+mid+Math.max(0,south)*.2 // 山圈的中心和南北半径
  let seed=1238
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const {sin,cos,PI}=Math
  const point=(x,y,z,tone)=>{
    pos.push(x,y,z);rgb.push(tone.r,tone.g,tone.b)
    return pos.length/3-1
  }
  const triangle=(a,b,c)=>ids.push(a,b,c)
  const vPass=(v,u,i)=>v>0&&i<2 ? .23+.77*Math.min(1,Math.abs(u)*3.6):1
  const colors=[0x72835c,0x688079,0x7d8786,0xa89a90]
  for(let band=0;band<4;band++){
    const count=164-band*14,levels=[]
    for(let i=0;i<count;i++){
      const a=2*PI*i/count,r=band*25+rand()*4
      const x=sin(a)*(114+r),z=cos(a)*(deep+r),at=(x,y,k,tone)=>point(x,y,z*k+mid,tone)
      const t=a+band*1.37
      const profile=.51+.225*sin(t*7)+.125*cos(t*17)+.08*sin(t*31)+.12*rand()
      const pass=vPass(cos(a),sin(a),band)
      const top=pass*([8,16,25,31][band]+[8,23,43,56][band]*profile)
      const step=i%8===0?1.05:1
      const color=new T.Color(colors[band]).multiplyScalar(.91+.17*rand())
      const foot=color.clone().lerp(new T.Color(0xeac492),.18)
      levels.push([
        at(x*.88,-4,.9,foot),
        at(x*(.926+.02*rand()),top*.35,.94,color.clone().multiplyScalar(.78)),
        at(x*.976,top*.81,.975,color),
        at(x,top*step,1,color.clone().multiplyScalar(1.1))
      ])
    }
    for(let i=0;i<count;i++){
      const a=levels[i],b=levels[(i+1)%count]
      for(let j=0;j<3;j++){
        triangle(a[j],b[j],b[j+1]);triangle(a[j],b[j+1],a[j+1])
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ids)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  // A lower haze band softens the foot of the hills without washing out the roofline.
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying float ridgeHeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridgeHeight=position.y;')
    s.fragmentShader='varying float ridgeHeight;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        float ridgeFog=smoothstep(0.,max(85.,fogFar*1.63),vFogDepth);
        float veil=(1.-smoothstep(2.,29.,ridgeHeight))*.23;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(.075+ridgeFog*.91+veil,.0,.992));
      #endif`)
  }
  const m=new T.Mesh(g,mat)
  m.name='ridge';parent.add(m)
  return (day,on=true)=>{m.visible=on;if(on)mat.color.copy(sky).lerp(new T.Color(0xfff5dd),day*.69).multiplyScalar(.53+.54*day)}
}
