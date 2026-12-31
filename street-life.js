'use strict';

// The additional walkers use stable ids independent of the original routes and poles.
// Positions are sampled from a common time, not streamed actor by actor.
const StreetLife=(()=>{
 let centers=[],previous='',next=0,focus=[];
 const root=()=>campusActive?campusScene:scene;
 function impacts(){return root()?.userData.impacts;}
 function receive(list){if(list)centers=list;}
 function setup(){
  centers=[];previous='';next=0;
  const parent=root(),actors=group(parent);
  const world=parent.userData.impacts=activeDrive()||new PedestrianImpacts(walkers,{alt:elevation,walkable});
  const saved=seed;seed=220537;
  const count=world.people.length;
  for(let i=0;i<count;i++){
   const model=person(false,null,actors,parent);
   model.root.scale.setScalar(rand(.86,1.04));
   const base=world.people[i];
   const p=base.timedRoute&&base.track?base.track(0):base.homePose;
   const a={netId:World.firstExtra+i,model,timedRoute:true,phase:rand(0,tau),speed:rand(.94,1.48)};
   a.track=t=>{
    const q=t*a.speed/a.length+a.phase;
    return {x:a.x+a.dx*Math.sin(q),z:a.z+a.dz*Math.sin(q),angle:a.heading+(Math.cos(q)<0?pi:0)};
   };
   a.base=path(world,p.x,p.z,i,5,16);
   for(let j=1;!a.base&&j<=count;j++){
    const other=world.people[(i+j)%count].homePose;
    a.base=path(world,other.x,other.z,i,4,22);
   }
   place(a,a.base);
   world.extra.push(a);
  }
  seed=saved;
  parent.userData.updateExtra=batch(actors,true,parent);parent.remove(actors);
 }
 function path(world,x,z,id,min,max){
  const safe=(a,b)=>world.walkable(a,b,.42);
  for(let j=0;j<20;j++){
   const angle=id*2.39996+j*1.753;
   const radius=min+(max-min)*((id*71+j*31)%97)/97;
   const u=x+radius*Math.sin(angle),v=z+radius*Math.cos(angle);
   if(!safe(u,v))continue;
   const heading=j%2?angle+.7:angle+pi/2;
   const s=Math.sin(heading),c=Math.cos(heading);
   let n=0;
   for(let d=.4;d<=7;d+=.4){
    if(!safe(u+d*s,v+d*c)||!safe(u-d*s,v-d*c))break;
    n=d;
   }
   if(n>=1.6)return {x:u,z:v,dx:n*s,dz:n*c,heading,length:n};
  }
  return null;
 }
 function place(a,line){
  if(a.fall){a.pending=line;return;}
  a.line=line;
  if(line)Object.assign(a,line);
  a.model.root.visible=!!line;a.model.shadow.visible=false;
 }
 function update(dt,t){
  const world=impacts();
  if(!world)return;
  if(t>=next||!previous){
   next=t+.75;
   focus=Online.active()?centers:[[Math.round(pos.x/24)*24,Math.round(pos.z/24)*24]];
   const key=JSON.stringify(focus);
   if(key!==previous){
    previous=key;
    const n=Math.min(Math.floor(world.extra.length*.54),focus.length*18);
    for(let i=0;i<world.extra.length;i++){
     const a=world.extra[i];
     if(i>=n){if(a.line!==a.base)place(a,a.base);continue;}
     const [x,z]=focus[i%focus.length];
     if(a.cx===x&&a.cz===z&&a.line!==a.base)continue;
     a.cx=x;a.cz=z;
     place(a,path(world,x,z,i,11,39)||a.base);
    }
   }
  }
  const range=HUD.actorRange(),alt=world.alt;
  for(const a of world.extra){
   const m=a.model;
   if(world.recover(a,dt,t))continue;
   if(a.pending){place(a,a.pending);a.pending=null;}
   if(!a.line)continue;
   const close=Math.abs(pos.x-a.x)<range+8&&Math.abs(pos.z-a.z)<range+8;
   if(!close&&t<(a.nextTick||0)){m.shadow.visible=false;continue;}
   a.nextTick=t+.32;
   const q=a.track(t);
   m.root.position.set(q.x,alt(q.x,q.z),q.z);m.root.rotation.y=q.angle;
   m.shadow.visible=close&&Math.abs(pos.y-m.root.position.y)<25;
   if(close)pose(m,a.speed,dt,t);
  }
  root().userData.updateExtra();
 }
 return {setup,receive,update,impacts};
})();
