// Sacred fig by the western side of the main shrine. The roots and lower
// buttresses use an existing tree footprint. Split bole and broad lateral boughs.
export function bodhi(put,x,z){
  let seed=7901
  const r=()=> (seed=seed*16807%2147483647)/2147483647
  const {cos,sin,hypot,atan2,PI}=Math
  function limb(a,b,w,c=0x674631){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    put('bark',c,x+(a[0]+b[0])/2,(a[1]+b[1])/2,z+(a[2]+b[2])/2,
      w,hypot(dx,dy,dz)+w*.2,w,atan2(hypot(dx,dz),dy),atan2(dx,dz))
  }
  limb([0,0,0],[.08,5.4,0],1.28)
  limb([.08,5.1,0],[-.63,10.7,.34],1.08)
  limb([-.63,10.4,.34],[.2,16.24,0],.72)
  for(let i=0;i<9;i++){
    const a=i*2.4,ux=sin(a),uz=cos(a)
    limb([ux*.57,.47,uz*.57],[ux*1.71,-.16,uz*1.71],.5)
    limb([ux*.5,.04,uz*.5],[ux*.41,4.9+r(),uz*.41],.353,i%2?0x795337:0x563623)
  }
  for(let i=0;i<16;i++){
    const a=i*2.4,dx=sin(a),dz=cos(a)
    // Leave a clear view of the dharma wheel on the central axis.
    const h=4.1+i*.61,len=(7.9-3.52*i/16+r()*.72)*(1-.36*Math.max(0,dx))
    const knee=[dx*len*.55,h+2.16+r(),dz*len*.55]
    limb([h<6?0:-.4,h,0],knee,.65-i*.016)
    for(let t of [-1,1]){
      const b=a+t*.27,tip=[sin(b)*len,h+3.7+r()*1.4,cos(b)*len]
      limb(knee,tip,.31)
      for(let k=0;k<3;k++){
        const w=3.68+r()*2.06
        const color=[0x416639,0x567734,0x819439,0x9cad41,0xadba52][Math.min(4,Math.floor(i/6)+k)]
        put('crown',color,x+tip[0]+(r()-.5)*3,tip[1]+k*.84,z+tip[2]+(r()-.5)*3,w,2.16+r(),w*.88,.117,b)
      }
      for(let k=0;k<6;k++){
        const alpha=b+(k-3)*.054
        put('leaf',k%2?0xb3bc51:0x84963b,x+tip[0]+1.4*sin(alpha)+r(),tip[1]-.63+r()*.25,z+tip[2]+1.6*cos(alpha)+r(),.34,.52,.24,2.51,alpha)
      }
    }
  }
  for(let i=0;i<8;i++)put('crown',i%2?0x8eac43:0xb6c955,x+2.2*sin(i*2.4),18+r()*1.62,z+2.2*cos(i*2.4),5.6,3.1,5.4,0,i)
}
