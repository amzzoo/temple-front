// Artistic reconstruction. Transverse trusses, longitudinal ridge, lower aisles.
// All dimensions are in game metres. The nave centreline points at the altar.
const dark=0x54251c,teak=0x773421,clay=0xa6472b,amber=0xdd8b3b,gold=0xffca66
const {cos,sin,atan2,hypot,PI}=Math
export function greatRoof(box,rod,ring,z){
 const mid=z-14
 // Raking members in the facade plane.
 function beam(c,x0,h0,x1,h1,v,d,w){
   box(c,(x0+x1)/2,(h0+h1)/2,v,hypot(x1-x0,h1-h0),d,w,0,0,atan2(h1-h0,x1-x0))
 }
 // South facing gable, repeated over the shrine on the north wall.
 function wheel(y,v,r){
   for(let i=0;i<40;i++){
     const a=i*PI/20
     box(i%2?gold:amber,r*sin(a),y+r*cos(a),v,r*.163,r*.096,.16,0,0,-a)
     if(i%5===0){
       beam(gold,0,y,.92*r*sin(a),y+.92*r*cos(a),v,.095,.125)
       box(gold,r*1.15*sin(a),y+1.15*r*cos(a),v,.189,.24,.12,0,0,-a+.785)
     }
   }
   box(amber,0,y,v+.07,.46,.46,.153,0,0,.785)
   box(gold,0,y,v+.16,.268,.268,.091)
 }
 for(const e of [1,-1]){
   const v=mid+e*14
   box(0x8b3827,0,6.89,v,21.6,4.64,.54)
   for(let row=0;row<27;row++){
     const h=9.25+row*.26
     box(row%2?0x9d422b:0x993e27,0,h,v,Math.max(.32,2*(16.25-h)/.643),.263,.38)
   }
   for(let t of [-1,1]){
     box(0x863b27,15.94*t,5.42,v,10.6,1.66,.49)
     for(let i=0;i<10;i++)box(clay,t*(10.65+(i+.5)*.534),7.035-i*.085,v,1.08+i*1.068,.178,.42)
   }
   for(const side of [-1,1]){
     const b=v+side*.36
     for(let i=0;i<4;i++)box(i%2?dark:amber,0,8.68+.168*i,b,22,.17,.38)
     for(let k=-6;k<=6;k++){
       const x=k*1.534
       box(dark,x,7.04,b,1.37,2.44,.21)
       box(0xedac58,x,7.04,b+side*.125,1.22,2.17,.086)
       for(let j=-2;j<=2;j++)box(teak,x+j*.216,7.04,b+side*.209,.096,2.21,.11)
       for(let j of [-1,1])box(teak,x,7.04+j*.63,b+side*.244,1.34,.088,.096)
     }
     for(let t of [-1,1]){
       beam(dark,0,15.71,t*10.74,8.8,b,.54,.31)
       beam(amber,0,15.48,t*10.59,8.67,b+side*.19,.097,.142)
       beam(amber,t*2.42,11.61,t*5.67,9.61,b,.15,.24)
       for(let j=0;j<7;j++){
         const x=t*(2.58+j*.71),h=(7-j)*.347
         box(j%2?teak:dark,x,9.52+h*.5,b,.34,h,.21)
         box(gold,x,9.5+h,b+side*.12,.22,.22,.126,0,0,.785)
       }
       box(teak,10.32*t,7.15,b,.58,5.23,.52)
       for(let i=0;i<4;i++)box(i===2?gold:teak,10.32*t,8.15+i*.145,b,.69+i*.22,.151,.78)
     }
     wheel(11.96,b+side*.32,1.847)
   }
 }
 // Exposed ridge, sloping tile courses, fascia and luminous side screens.
 box(dark,0,15.62,mid,.55,.58,32)
 box(teak,0,16.37,mid,.63,.36,32.4)
 for(const t of [-1,1]){
   const slope=.643,end=12.42
   beam(0x9b462a,0,16.14,t*end,16.14-slope*end,mid,.32,31.86)
   for(let j=0;j<24;j++){
     const a=j*end/24,b=(j+1)*end/24
     beam(j%3===0?0xac4f30:0xbb5a36,t*a,16.38-slope*a,t*b,16.38-slope*b,mid,.135,31.91)
   }
   beam(0x9a402a,10.37*t,7.93,22.68*t,5.77,mid,.27,31.05)
   for(let j=0;j<16;j++){
     const x=10.39+j*.767
     box(j%2?clay:0xad4c2d,t*x,8.06-.1345*j,mid,.83,.12,31.1,0,0,-t*.1734)
   }
   box(teak,t*21,5.41,mid,.49,1.77,28.28)
   box(dark,t*10.56,8.02,mid,.35,1.98,28.4)
   box(amber,t*10.56,7.57,mid,.48,.14,29.5)
   for(let j=0;j<15;j++){
     const v=mid-14+j*2
     box(teak,t*10.48,8.37,v,.56,1.36,.29)
     beam(woodColor(j),t*10.51,7.59,t*22.51,5.48,v,.23,.2)
     beam(teak,t*.03,15.74,t*12.39,7.78,v,.295,.215)
   }
   for(const e of [-1,1]){
     const v=mid+16*e
     beam(dark,t*.02,16.14,t*12.58,8.08,v,.61,.26)
     beam(gold,t*.02,16.03,t*12.59,7.97,v+.16*e,.098,.11)
     beam(dark,t*10.38,7.84,t*22.8,5.66,v-.43*e,.45,.352)
     beam(amber,t*10.4,7.78,t*22.83,5.6,v-.23*e,.11,.103)
   }
   for(let k=0;k<5;k++){
     const v=mid-12+k*6
     beam(amber,t*.06,15.43,t*10.74,8.57,v,.101,.39)
     beam(teak,t*.06,15.62,t*10.74,8.76,v,.42,.37)
     beam(teak,t*6.9,8.44,t*10.5,11.19,v,.28,.28)
     box(dark,0,8.4,v,21.48,.32,.33)
     box(edgeColor(k),0,8.19,v,21.29,.08,.36)
     box(teak,0,11.883,v,.292,6.91,.33)
     box(amber,t*10.3,8.36,v,.66,.33,.8)
   }
   for(let j=0;j<14;j++){
     box(woodColor(j),t*20.61,3.04,z-1-2*j,.357,6.08,.414)
     box(amber,t*20.49,5.64,z-1-2*j,.522,.23,.844)
   }
 }
 // A lotus border and bracket capitals flanking the open entry.
 for(let t of [-1,1]){
   const x=t*6.48
   for(let i=0;i<4;i++){
     box(i===1?gold:teak,x,3.85+i*.18,z+.71,.78+i*.43,.165,.47+i*.18)
   }
   beam(teak,x,3.25,x-t*1.68,4.69,z+1.02,.25,.28)
   beam(amber,x,3.42,x-t*1.42,4.68,z+1.18,.069,.05)
   for(let k=0;k<9;k++){
     const u=t*(10.92+k*1.23)
     box(dark,u,5.21,z+.57,1.19,.84,.26)
     box(clay,u,5.21,z+.73,.9,.65,.093)
     for(let j=-1;j<=1;j++)box(j===0?gold:amber,u+j*.143,5.21,z+.82,.107,.45,.076,0,0,-j*.59)
   }
   for(let j=0;j<6;j++){
     const u=t*(2.6+j*1.41)
     box(woodColor(j),u,4.96,z+1.67,.035,.62,.036)
     rod(amber,u,4.61,z+1.67,.159,.26,.251)
     ring(edgeColor(j),u,4.46,z+1.67,.289,.066)
   }
 }
 for(const v of [mid-15.63,mid+15.63]){
   ring(amber,0,16.78,v,.66,.29)
   rod(gold,0,17.23,v,.046,.41,.73)
 }
}
const woodColor=i=>i%2?teak:dark
const edgeColor=i=>i%2?gold:amber
