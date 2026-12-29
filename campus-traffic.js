'use strict';
// Shared by the server and offline game. Progress is in metres, with short
// layovers between trips. Only the slot's distance travels over the network.
const CampusTraffic=(()=>{
 const roads=new Set(['trunk','trunk_link','tertiary_link','secondary','service','residential','unclassified','primary','tertiary','track']);
 const street=([kind])=>roads.has(kind);
 function curve(T,pts){
  const c=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)));
  c.arcLengthDivisions=Math.max(80,pts.length*16);
  return c;
 }
 function build(T,world,map,plan){
  const slots=[];
  for(const [k,c] of world.rings(T,map).entries()){
   const length=c.getLength();
   for(let i=0;i<2;i++)slots.push({length,speed:7.6+k*.4,d:length*(i+.26+.32*k)/2,
    trips:[{c,start:0,end:length,offset:0,span:length,ramp:0}]});
  }
  // Balance total trip time, not road count, so short side streets also get served.
  const pool=Array.from({length:12},()=>({trips:[],length:0,speed:7.8}));
  const segments=[];
  for(const [id,pts,cuts] of plan){
   const c=curve(T,pts);
   for(const [start,end] of cuts)segments.push({c,id,start,end});
  }
  segments.sort((a,b)=>(b.end-b.start)-(a.end-a.start));
  for(const trip of segments){
   const slot=pool.reduce((a,b)=>a.length<=b.length?a:b);
   trip.offset=slot.length;
   trip.ramp=Math.min(7,(trip.end-trip.start)/2);
   trip.span=trip.end-trip.start+2*trip.ramp;
   slot.length+=trip.span+14;
   slot.trips.push(trip);
  }
  for(const [i,slot] of pool.entries()){
   slot.d=slot.length*((.22+i*.618034)%1);
   slots.push(slot);
  }
  return slots;
 }
 function sample(slot,d){
  const trip=slot.trips.find(t=>d<t.offset+t.span);
  if(!trip||d<trip.offset)return null;
  // Match the acceleration and braking slopes to cruising speed.
  const {c,start,offset,ramp,span}=trip,s=d-offset,remaining=span-s;
  let travel=s-ramp;
  if(s<2*ramp)travel=s*s/(4*ramp);
  else if(remaining<2*ramp)travel=span-2*ramp-remaining*remaining/(4*ramp);
  const u=Math.min(1,(start+travel)/c.getLength());
  const p=c.getPointAt(u),dir=c.getTangentAt(u);
  return {x:p.x,z:p.z,angle:Math.atan2(dir.x,dir.z),dir,trip,travel};
 }
 function advance(slots,dt,blocked){
  for(const slot of slots){
   const d=(slot.d+slot.speed*dt)%slot.length;
   const p=sample(slot,d);
   if(p){
    const {x,z,dir}=p;
    let yieldToCar=false;
    for(const other of slots){
     const q=other.p;
     if(!q||other===slot||Math.abs(q.x-x)>7||Math.abs(q.z-z)>7)continue;
     const dx=q.x-x,dz=q.z-z,front=dx*dir.x+dz*dir.z;
     if((!slot.p&&dx*dx+dz*dz<25)||(front>0&&front<6.5&&Math.abs(dx*dir.z-dz*dir.x)<2.1)){
      yieldToCar=true;break;
     }
    }
    if(yieldToCar||blocked(p,slot.p))continue;
   }
   slot.p=p;slot.d=d;
  }
 }
 return {street,curve,build,sample,advance};
})();
if(typeof module!=='undefined')module.exports=CampusTraffic;
