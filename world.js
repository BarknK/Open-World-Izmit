'use strict';
// Shared coordinates, lane geometry and timetable. Only the server advances traffic online.
const World=(()=>{
 const scale=.72,wrap=(n,m)=>(n%m+m)%m;
 // Local X is across the car and local Z is forward, as in Three.js.
 function box(x,z,width,depth,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle),w=width/2,d=depth/2;
  return {x,z,w,d,c,s,ex:w*Math.abs(c)+d*Math.abs(s),ez:w*Math.abs(s)+d*Math.abs(c)};
 }
 function carBox(x,z,angle){return box(x,z,1.95,4.14,angle);}
 // Signed separation on the axes of both rectangles. The axis-aligned
 // extents only select candidates and never decide an actual collision.
 function gap(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s);
  return Math.max(
   Math.abs(x*a.c-z*a.s)-a.w-b.w*c-b.d*s,
   Math.abs(x*a.s+z*a.c)-a.d-b.w*s-b.d*c,
   Math.abs(x*b.c-z*b.s)-b.w-a.w*c-a.d*s,
   Math.abs(x*b.s+z*b.c)-b.d-a.w*s-a.d*c);
 }
 function touchesCircle(b,x,z,r){
  const dx=x-b.x,dz=z-b.z;
  const u=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.w);
  const v=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.d);
  return u*u+v*v<r*r;
 }
 function blockedByCar(next,other,previous){
  if(Math.abs(next.x-other.x)>next.ex+other.ex||Math.abs(next.z-other.z)>next.ez+other.ez)return false;
  const separation=gap(next,other);
  if(separation>=0)return false;
  if(!previous)return true;
  // A moving neighbour can touch us between ticks. Allow separating motion.
  const old=gap(previous,other);
  if(old>=0||separation<old-1e-8)return true;
  return separation<=old&&
   (next.x-previous.x)*(previous.x-other.x)+(next.z-previous.z)*(previous.z-other.z)<=0;
 }
 function rings(T,map){
  const route=id=>map.roads.find(r=>r[2]===id)[1];
  return [
   [...route(298548298),...route(298548293),[72.66,16.26],[67.61,13.79],[58.63,14.17],[53.04,19.27]],
   [...route(298548300),[61.85,41.02],[71.15,39.46],[74.85,36.45],...route(298548297)]
  ].map(row=>{
   const c=new T.CatmullRomCurve3(row.map(([x,z])=>new T.Vector3(x*scale,0,z*scale)),true);
   c.arcLengthDivisions=1300;
   return c;
  });
 }
 function tram(t,direction){
  const elapsed=t<8?0:t<29?t-8:t-50,s=Math.abs(elapsed);
  return -14+direction*Math.sign(elapsed)*(s<4?1.5*s*s:24+12*(s-4));
 }
 // Interpolate server samples on a short delay so motion advances each frame.
 function transitAt(samples,time){
  if(!samples.length)return null;
  const index=samples.findIndex(sample=>sample.at>=time);
  if(index<=0)return samples[index===0?0:samples.length-1];
  const older=samples[index-1],newer=samples[index];
  const fraction=(time-older.at)/(newer.at-older.at);
  if(fraction>=1)return newer;
  const trams=older.trams.map((tick,i)=>{
   const delta=wrap(newer.trams[i]-tick+25,50)-25;
   return wrap(tick+delta*fraction,50);
  });
  const bus={...older.bus};
  if(older.bus.phase!=='reset'&&newer.bus.phase!=='reset'){
   bus.z+=(newer.bus.z-older.bus.z)*fraction;
  }
  return {trams,bus};
 }
 function vehicleAtTime(samples,time){
  if(!samples.length)return null;
  const index=samples.findIndex(sample=>sample.at>=time);
  if(index===0)return samples[0];
  const newer=samples[index<0?samples.length-1:index];
  if(index<0)return newer;
  const older=samples[index-1];
  const distance=Math.hypot(newer.x-older.x,newer.z-older.z);
  if(distance>12||newer.at-older.at>.55)return newer;
  const blend=(time-older.at)/(newer.at-older.at);
  const turn=wrap(newer.angle-older.angle+Math.PI,2*Math.PI)-Math.PI;
  return {
   x:older.x+(newer.x-older.x)*blend,
   z:older.z+(newer.z-older.z)*blend,
   speed:older.speed+(newer.speed-older.speed)*blend,
   angle:older.angle+turn*blend
  };
 }
 function stepBus(bus,dt,clearance,spawnClear){
  if(bus.phase==='stop'){
   bus.wait=Math.max(0,bus.wait-dt);
   if(!bus.wait)bus.phase='depart';
   return;
  }
  if(bus.phase==='reset'){
   if(spawnClear){bus.z=-12;bus.phase='approach';}
   return;
  }
  const end=bus.phase==='approach'?-45:-115;
  const remaining=bus.z-end;
  const target=Math.min(4,Math.max(0,clearance)*1.4,Math.sqrt(4*Math.max(0,remaining)));
  bus.speed+=(target-bus.speed)*(1-Math.exp(-4*dt));
  bus.z-=Math.min(remaining,Math.max(0,clearance),bus.speed*dt);
  if(bus.z<=end+.02){
   bus.z=end;bus.speed=0;
   if(bus.phase==='approach'){bus.phase='stop';bus.wait=18;}
   else bus.phase='reset';
  }
 }
 // Absolute distance along a path. All observers can seek to any server tick.
 function path(points,start,forward,speed,pause=1){
  const lengths=[0];
  for(let i=1;i<points.length;i++){
   lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  }
  const length=lengths.at(-1),duration=length/speed+pause;
  const offset=forward?lengths[start]/speed:duration+(length-lengths[start])/speed;
  return t=>{
   const clock=wrap(t+offset,duration*2),reverse=clock>=duration;
   const progress=(clock%duration)*speed;
   const d=reverse?Math.max(0,length-progress):Math.min(length,progress);
   let i=1;
   while(i<lengths.length-1&&lengths[i]<d)i++;
   const [x,z]=points[i-1],[b,c]=points[i],q=(d-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
   return {x:x+(b-x)*q,z:z+(c-z)*q,angle:Math.atan2(b-x,c-z)+(reverse?Math.PI:0),speed:progress>=length?0:speed};
  };
 }
 const zones=['city','seka','campus','bus'];
 function driveArea({zone,floor}){
  return floor===-1&&(zone==='campus'||zone==='seka')?zone:null;
 }
 function hasTraffic(zone){return zone==='city'||zone==='campus';}
 const amphitheatre={x:290,z:350,axis:-2.28};
 function nearCinema({x,z}){
  return Math.hypot(x-amphitheatre.x*scale,z-amphitheatre.z*scale)<=46;
 }
 // The shared flight clock also determines the start of a pedestrian reaction.
 function airTime(seat,distance){
  return seat===0?Math.min(1.42,.088+distance/175):Math.min(.32,.047+distance/960);
 }
 return {airTime,zones,hasTraffic,driveArea,amphitheatre,nearCinema,firstPole:400,firstExtra:2048,poleLifetime:20,rings,scale,wrap,tram,transitAt,vehicleAtTime,stepBus,path,box,carBox,gap,touchesCircle,blockedByCar};
})();
if(typeof module!=='undefined')module.exports=World;
