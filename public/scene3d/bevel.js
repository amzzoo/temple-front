import * as THREE from '../vendor/three.module.min.js';
// 外轮廓尺寸保持不变，装饰倒角不改变 WORLD 的碰撞占地。
export function beveledBox(w,h,d,amount=0){
  const r=Math.min(amount,w/4,h/4,d/4);
  if(r<=0)return new THREE.BoxGeometry(w,h,d);
  const shape=new THREE.Shape(),x=w/2-r,y=h/2-r;
  shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:r,bevelThickness:r,curveSegments:1});
  g.translate(0,0,-d/2+r);return g;
}
