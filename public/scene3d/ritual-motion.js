import * as T from '../vendor/three.module.min.js'
import {part,merge,flatMaterial} from './build.js'
import {pileOffset} from './sweep.js'
import {VAT,FILES} from './monk-vat.js'

const up=new T.Vector3(0,1,0)
const url=name=>new URL('../court/'+name,import.meta.url)
const bytes=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.arrayBuffer()}

function rod(a,c,x,y,r,b,h,rz=0){a.push(part(new T.CylinderGeometry(r,b,h,9),c,{x,y,rz}))}
// 扫帚：帚尖在原点，帚柄往 +y，长 1.02；寺里的僧人扫地也用这一把（temple-monks.js）
export function broomGeometry(){
  const broom=[]
  rod(broom,0xb27137,0,.57,.011,.013,.9)
  for(let i=-7;i<=7;i++)rod(broom,[0xd9a24d,0x9e551c,0xf7c464][(i+9)%3],i*.009,.083,.0055,.012,.17,i*.084)
  for(const y of [.119,.15,.35,.67,.925])rod(broom,0x733324,0,y,y<.2?.033:.013,y<.2?.041:.013,.016)
  return merge(broom)
}
function stickGeometry(){
  const sticks=[]
  for(let i=-1;i<=1;i++){
    rod(sticks,0x9b4224,.012*i,.078,.003,.003,.275)
    rod(sticks,0xff8121,.012*i,.219,.004,.003,.012)
  }
  return merge(sticks)
}

// 扫地、上香的细动作（temple-front#143）：只照服务器确认过的动作（p.anim）和它的时钟画，不送任何消息。
// 资料约 1.2 MB，入寺以后才下载（不拖慢第一次入寺，amzzoo/temple#588）；没载到、载不到就照原来的动作。
export function createMotion(scene,world,ground){
  const slots=[],clips={},direction=new T.Vector3(),tmp=new T.Object3D()
  let assets,dead=false,count=0,asked=false
  const broomGeo=broomGeometry(),stickGeo=stickGeometry(),mat=flatMaterial()
  const leafGeo=new T.OctahedronGeometry(1),leafMat=new T.MeshLambertMaterial()
  const load=async()=>{
    const [index,uv,desc,texture]=await Promise.all([
      bytes(FILES.index),bytes(FILES.uv),fetch(url('actions.json')).then(r=>r.json()),
      new T.TextureLoader().loadAsync(FILES.color)])
    if(dead){texture.dispose();return}
    texture.flipY=false;texture.colorSpace=T.SRGBColorSpace
    const material=new T.MeshLambertMaterial({map:texture,side:T.DoubleSide})
    assets={index:new T.BufferAttribute(new Uint16Array(index),1),uv:new T.BufferAttribute(new Float32Array(uv),2),material,texture}
    await Promise.all(['sweep','incense'].map(async key=>{
      const data=new Int16Array(await bytes(url(key+'.bin')))
      if(data.length!==desc[key].n*VAT.verts*3)throw Error(key+' frame size')
      if(!dead)clips[key]={...desc[key],data}
    }))
  }
  function makeSlot(){
    const root=new T.Group(),g=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(VAT.verts*3),3).setUsage(T.DynamicDrawUsage)
    g.setIndex(assets.index);g.setAttribute('uv',assets.uv);g.setAttribute('position',v)
    const actor=new T.Mesh(g,assets.material),broom=new T.Mesh(broomGeo,mat),sticks=new T.Mesh(stickGeo,mat)
    const leaves=new T.InstancedMesh(leafGeo,leafMat,18)
    for(let j=0;j<18;j++)leaves.setColorAt(j,new T.Color([0xd88e25,0xa55820,0xf0b644][j%3]))
    root.add(actor,broom,sticks,leaves)
    root.scale.setScalar(VAT.scale)
    for(const o of root.children){
      o.frustumCulled=false;o.castShadow=o!==leaves;o.receiveShadow=true;o.userData.dynamicCaster=true
    }
    scene.add(root)
    return {root,g,v,actor,broom,sticks,leaves}
  }
  function play(p,x,z,yaw,t){
    const a=p.anim,clip=clips[a?.type]
    if(!clip||count>=4||p.sitting||p.away||p.leaving||Math.hypot(p.dx-x,p.dz-z)>.04)return false
    const u=(t-a.t0)/a.dur
    if(!(u>=0&&u<1))return false
    const sweep=a.type==='sweep',target=world.objects[sweep?'leaf'+a.spot:'burner']
    if(!target)return false
    const [dx,dz]=sweep?pileOffset(a.pile):[0,0]
    const tx=target.x+dx-x,tz=target.z+dz-z
    const slot=slots[count]??=makeSlot()
    count++
    const {root,g,v,broom,sticks,leaves}=slot
    root.visible=true;root.position.set(x,ground(x,z),z)
    root.rotation.y=Math.hypot(tx,tz)>.05?Math.atan2(tx,tz):yaw
    // The 5-second demonstration has two complete sweeps. Use one for 2.5s.
    const f=u*clip.n*(sweep ? .5 : 1),i=Math.floor(f),j=(i+1)%clip.n,q=f-i
    const n=v.array.length
    for(let k=0;k<n;k++)v.array[k]=(clip.data[i*n+k]*(1-q)+clip.data[j*n+k]*q)/20000
    v.needsUpdate=true;g.computeVertexNormals()
    slot.action=a.type;slot.frame=i
    const prop=clip.props[i].map((a,k)=>a+(clip.props[j][k]-a)*q)
    sticks.visible=!sweep;broom.visible=leaves.visible=sweep
    if(sweep){
      broom.position.fromArray(prop)
      direction.fromArray(prop,3).sub(broom.position)
      const lift=Math.max(0,.098*Math.abs(direction.x)/direction.length()-.012)
      broom.position.y+=lift;direction.y-=lift
      broom.scale.y=direction.length()
      broom.quaternion.setFromUnitVectors(up,direction.normalize())
      const pass=Math.min(1,Math.max(0,(u-.16)*1.85))
      for(let k=0;k<18;k++){
        const b=k*2.4,r=.04+(k%5)*.032,fade=Math.min(1,Math.max(0,(.94-u)*5))
        tmp.position.set(Math.cos(b)*r-.34*pass,.022+.042*Math.sin(pass*Math.PI)*(k%4),.42+Math.sin(b)*r-.05*pass)
        tmp.rotation.set(0,b+pass*2,.16)
        tmp.scale.set(.047,.005,.02).multiplyScalar(fade)
        tmp.updateMatrix();leaves.setMatrixAt(k,tmp.matrix)
      }
      leaves.instanceMatrix.needsUpdate=true
    }else sticks.position.fromArray(prop)
    return true
  }
  return {
    // plain(id)：这个人是不是第一套外观。资料照第一套的网格录的，第二套的人照旧用原来的动作，不会扫一下地就换了样子
    frame(on,S,me,actors,t,plain=()=>true){
      for(const s of slots)s.root.visible=false
      count=0
      if(!on)return false
      const own=S.people.get(S.me)
      if(own&&!asked){asked=true;load().catch(e=>console.warn('[3d] 新动作没有载到，照原来的动作画',e))}
      const playing=own&&me.visible&&plain(S.me)&&play(own,me.position.x,me.position.z,me.rotation.y,t)
      for(let i=actors.length-1;i>=0;i--){
        const a=actors[i],p=S.people.get(a.proxy?.userData.id)
        if(p&&a.opacity>.98&&plain(a.id)&&Math.hypot(a.x-me.position.x,a.z-me.position.z)<14&&play(p,a.x,a.z,a.yaw,t))actors.splice(i,1)
      }
      return playing
    },
    debug:()=>[Object.keys(clips).length,count,slots[0]?.action,slots[0]?.frame],
    dispose(){
      dead=true
      for(const o of slots){scene.remove(o.root);o.leaves.dispose();o.g.dispose()}
      for(const m of [broomGeo,stickGeo,mat,leafGeo,leafMat,assets?.material,assets?.texture])m?.dispose()
    }
  }
}
