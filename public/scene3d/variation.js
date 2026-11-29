// 复用原始顶点色，可来回调节而不累计变暗。
export function varyGeometry(g,strength=0){
  const c=g.attributes.color,p=g.attributes.position;if(!c)return;
  const base=g.userData.baseColors ||= c.array.slice();
  for(let i=0;i<c.count;i++){const x=p.getX(i),z=p.getZ(i),v=1+strength*(Math.sin(x*.31+Math.sin(z*.17))*.45+Math.sin(z*.73+x*.11)*.25);
    for(let j=0;j<3;j++)c.array[i*3+j]=Math.min(1,base[i*3+j]*v);
  }c.needsUpdate=true;
}
