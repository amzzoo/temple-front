import * as THREE from '../vendor/three.module.min.js';
import {part,merge} from './build.js';
import {worldUV} from './materials.js';
import {bounds,seeded} from './effects-config.js';
import {reliefNormal} from './relief.js';
import {patchLampLight} from './lamp-light.js';

// 中轴（amzzoo/temple#73 第 2 步，那烂陀原型）：殿前到山门一条 4.8 m 的石板路，两旁是 17 m 宽的夯土带（只是画面，能不能走照旧看 WORLD）
export const AXIS={road:4.8,earth:17};
// 讲堂 1、2 门前的铺石（temple-front#143）：along 沿立面离门中心几米，out 往院里几米。铺砖（courtyard-art.js）和撒草、碎石、落叶（scatter.js）都照这一份
export const onApron=(along,out)=>out>0&&(Math.abs(along)<11.75&&out<4.65||Math.abs(along)<3.7&&out<15.5);
export const lecturePaved=(x,z,world)=>['lecture1','lecture2'].some(k=>{const d=world.regions?.[k]?.door;return !!d&&onApron(z-d.z,(x-d.x)*d.nx);});
const ROAD_WIDTH=AXIS.road, COLUMNS=7, BEVEL=.003;
// 夯土带：压实的黄土，带一点斑驳（每格颜色略有不同）；跟着地势起伏，比地面高一点点，不和地面打架
// 两边的边缘不是直线（amzzoo/temple#74，原型的"道路边缘不规则过渡"）：最外两列顶点照沿路方向的平滑噪声往里收 0–EDGE_WOBBLE 米，
// 两边各用各的噪声；只往里收，草（scatter.js 只在 17 m 外长）和夯土带不重叠
export const EDGE_WOBBLE=1.4;
function wobble(seed){ // 一维平滑噪声，0–1，大约每 3 m 起伏一次
  const r=seeded(seed),knots=Array.from({length:256},()=>r());
  return z=>{const p=z/3+128,i=Math.floor(p),f=p-i,s=f*f*(3-2*f),k=n=>knots[((n%256)+256)%256];return k(i)+(k(i+1)-k(i))*s;};
}
function earthBand(start,length,heightAt,lampLight){
  const hw=AXIS.earth/2,step=1,nx=Math.ceil(AXIS.earth/step),nz=Math.max(1,Math.ceil(length/step));
  const geo=new THREE.PlaneGeometry(AXIS.earth,length,nx,nz);geo.rotateX(-Math.PI/2);geo.translate(0,0,start+length/2);
  const pos=geo.attributes.position,color=new Float32Array(pos.count*3),random=seeded(733),base=new THREE.Color(0x9a8160),c=new THREE.Color();
  const sides=[wobble(811),wobble(812)];
  for(let i=0;i<pos.count;i++){
    const x0=pos.getX(i),z=pos.getZ(i),edge=Math.max(0,(Math.abs(x0)-(hw-1.2))/1.2); // 两边 1.2 m 往外淡（颜色往地面靠）
    const outer=Math.abs(x0)>hw-.01?1:Math.abs(x0)>hw-step-.01?.5:0; // 最外一列收满，第二列收一半，不会折过去
    const x=x0-Math.sign(x0)*outer*EDGE_WOBBLE*sides[x0<0?0:1](z);
    pos.setX(i,x);pos.setY(i,heightAt(x,z)+.006);
    c.copy(base).multiplyScalar(.9+random()*.16).lerp(new THREE.Color(0x7d7a5a),Math.min(1,edge)*.55);
    color.set([c.r,c.g,c.b],i*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(color,3));geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  if(lampLight){ // 远处灯火照明（amzzoo/temple#74，维护者 2026-12-05 20:52）：和地面、石板同一张光照图、同一组 uniform，夯土带边上不会把暖光截断
    mat.onBeforeCompile=shader=>patchLampLight(shader,lampLight);mat.customProgramCacheKey=()=>'axis-earth-lamp';
  }
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;mesh.name='axis earth';
  return mesh;
}
const UP=new THREE.Vector3(0,1,0);

function slab(width,length,thickness,cuts){
  const w=width/2,d=length/2;
  const [a,b,c,e]=cuts;
  const corners=[[-w+a,-d],[w-b,-d],[w,-d+b],[w,d-c],[w-c,d],[-w+e,d],[-w,d-e],[-w,-d+a]];
  const bottom=corners.map(([x,z])=>[x,-thickness,z]);
  const top=corners.map(([x,z])=>[x*(1-BEVEL/w),0,z*(1-BEVEL/d)]);
  const positions=[];
  for(let i=0;i<corners.length;i++){
    const next=(i+1)%corners.length;
    positions.push(...bottom[i],...top[i],...top[next],...bottom[i],...top[next],...bottom[next]);
  }
  for(let i=1;i<top.length-1;i++)positions.push(...top[0],...top[i+1],...top[i]);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createPaving(scene,world,material,options,heightAt=()=>0,lampLight=null){
  const area=bounds(world.walk),north=world.regions?.hall?.door.z??area.z0;
  let mesh=null,earth=null;
  function dispose(){
    if(earth){scene.remove(earth);earth.geometry.dispose();earth.material.dispose();earth=null;}
    if(!mesh)return;
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh=null;
  }
  function configure(o){
    dispose();
    const start=north+.04,length=area.z1-1-start;
    if(!o.on||length<=0||!world.regions?.hall)return; // 中轴（殿前到山门）只有那烂陀寺有；竹林精舍（#414）没有大殿，不画
    const random=seeded(731),parts=[];
    const rows=Math.ceil(length/o.size),rowLength=length/rows,columnWidth=ROAD_WIDTH/COLUMNS;
    const rotation=new THREE.Quaternion(),normal=new THREE.Vector3();
    for(let row=0;row<rows;row++){
      const z=start+(row+.5)*rowLength;
      const left=-ROAD_WIDTH/2,cuts=[left],offset=columnWidth*(row%2===0?-.16:.24);
      for(let i=1;i<COLUMNS;i++)cuts.push(left+i*columnWidth+offset+(random()-.5)*.12);
      cuts.push(-left);
      for(let i=0;i<COLUMNS;i++){
        const x=(cuts[i]+cuts[i+1])/2,gap=.025+random()*.018;
        const corners=Array.from({length:4},()=>.035+random()*.045);
        const raw=slab(cuts[i+1]-cuts[i]-gap,rowLength-gap,.025+random()*.012,corners);
        const tint=new THREE.Color(0xa59a86).multiplyScalar(.84+random()*.28);
        const stone=worldUV(part(raw,tint));
        raw.dispose();
        // 每块石板的贴图独立偏移及旋转，颜色、法线等通道使用同一组 UV。
        const uv=stone.attributes.uv, angle=Math.floor(random()*4)*Math.PI/2;
        const cos=Math.cos(angle),sin=Math.sin(angle),u0=random()*3,v0=random()*3;
        for(let n=0;n<uv.count;n++){
          const u=uv.getX(n),v=uv.getY(n);
          uv.setXY(n,u0+u*cos-v*sin,v0+u*sin+v*cos);
        }
        // 以中心的坡度转动整块石板。石面平整，铺装随地势变化。
        normal.fromArray(reliefNormal(heightAt,x,z));
        rotation.setFromUnitVectors(UP,normal);
        stone.applyQuaternion(rotation);
        stone.translate(x,heightAt(x,z)+.014+random()*.007,z);
        parts.push(stone);
      }
    }
    const geometry=merge(parts),uv=new Float32Array(geometry.attributes.position.count*2);
    let cursor=0;
    for(const stone of parts){
      const values=stone.attributes.uv.array;
      uv.set(values,cursor);
      cursor+=values.length;
      stone.dispose();
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    mesh=new THREE.Mesh(geometry,material);
    mesh.receiveShadow=true;mesh.name='axis paving';
    scene.add(mesh);
    earth=earthBand(start,length,heightAt,lampLight);scene.add(earth); // 夯土带在石板路之后加（scene.children[0] 照旧是石板路）
  }
  configure(options);
  return {configure,dispose,meshes:()=>[mesh,earth].filter(Boolean)}; // meshes：脚下光圈贴地用（support.js）
}
