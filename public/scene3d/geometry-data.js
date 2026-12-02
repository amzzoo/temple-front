// Versioned mesh payload shared by the generated assets, Worker and renderer.
const ATTRIBUTES={position:3,normal:3,color:3,uv:2};
const KINDS=new Set(['wood','brick','stone','paving']);
const encoder=new TextEncoder();
const decoder=new TextDecoder();
const align=value=>Math.ceil(value/4)*4;

export function geometryOptions(options){
  return {smooth:{on:options.smooth.on,detail:options.smooth.detail},
    bevel:{on:options.bevel.on,amount:options.bevel.amount},
    bamboo:{on:options.bamboo.on,density:options.bamboo.density}};
}

export async function geometryKey(world,options){
  const data=encoder.encode(JSON.stringify([world,geometryOptions(options)]));
  const digest=await globalThis.crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}

export function packGeometry(records){
  const metadata=records.map(({kind,roof,geometry})=>({kind,roof,count:geometry.attributes.position.count}));
  const header=encoder.encode(JSON.stringify(metadata));
  const offset=align(4+header.length);
  const size=metadata.reduce((sum,r)=>sum+r.count*44,offset);
  const buffer=new ArrayBuffer(size);
  new DataView(buffer).setUint32(0,header.length,true);
  new Uint8Array(buffer,4,header.length).set(header);
  let cursor=offset;
  for(const {geometry} of records)for(const name of Object.keys(ATTRIBUTES)){
    const array=geometry.attributes[name].array;
    new Float32Array(buffer,cursor,array.length).set(array);
    cursor+=array.byteLength;
  }
  return buffer;
}

export function unpackGeometry(buffer){
  const header=new DataView(buffer).getUint32(0,true);
  if(header>65536||header>buffer.byteLength-4)throw new Error('Invalid geometry header');
  const metadata=JSON.parse(decoder.decode(new Uint8Array(buffer,4,header)));
  if(!Array.isArray(metadata)||metadata.length>512)throw new Error('Invalid geometry mesh list');
  let offset=align(4+header);
  const records=metadata.map(({kind,roof,count})=>{
    if(!KINDS.has(kind)||(roof!=null&&!/^(hall|lecture\d+)$/.test(roof))||
        !Number.isSafeInteger(count)||count<0||count%3!==0||count>(buffer.byteLength-offset)/44){
      throw new Error('Invalid geometry mesh');
    }
    const attributes={};
    for(const [name,width] of Object.entries(ATTRIBUTES)){
      attributes[name]=new Float32Array(buffer,offset,count*width);
      offset+=attributes[name].byteLength;
    }
    return {kind,roof,attributes};
  });
  if(offset!==buffer.byteLength)throw new Error('Invalid geometry payload length');
  return records;
}
