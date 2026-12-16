// Keep an uninterrupted line of sight. Through an open door the camera can
// stay outside. Otherwise shorten the orbit before it reaches a wall or beam.
export function roomCamera(c,p,regions){
  for(const [key,r] of Object.entries(regions)){
    if(!r.door || !(key==='hall'||/^lecture\d+$/.test(key)))continue
    const {x,z,nx,nz,w}=r.door
    const u=(a,b)=>(a-x)*nz-(b-z)*nx,v=(a,b)=>(x-a)*nx+(z-b)*nz
    const s=u(p.x,p.z),t=v(p.x,p.z)
    if(t<-.7)continue
    const half=Math.max(...r.poly.map(([a,b])=>Math.abs(u(a,b))))
    const depth=Math.max(...r.poly.map(([a,b])=>v(a,b)))
    if(Math.abs(s)>half||t>depth)continue
    const a=u(c.x,c.z)-s,b=v(c.x,c.z)-t,h=c.y-p.y
    let f=1
    if(h>0)f=Math.min(f,((key==='hall'?(Math.abs(s+a)<9?7.65:4.75):key==='lecture2'?3.92:3.29)-p.y)/h)
    if(a!==0)f=Math.min(f,(Math.sign(a)*(half-.58)-s)/a)
    if(b>0)f=Math.min(f,(depth-.63-t)/b)
    if(b<0&&t+b<.48){
      const crossing=Math.max(0,-t/b)
      if(Math.abs(s+crossing*a)>w/2-.36||p.y+crossing*h>(key==='hall'?4.15:2.78))f=Math.min(f,(.51-t)/b)
      else if(h>0)f=Math.min(f,((key==='hall'?4.15:2.72)-p.y)/h)
    }
    if(f<1){
      f=Math.max(.025,f)
      c.x=p.x+(c.x-p.x)*f;c.y=p.y+h*f;c.z=p.z+(c.z-p.z)*f
    }
    return
  }
}
