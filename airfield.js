'use strict';

// Map-specific surface queries stay here. No separate flight simulation per map.
const Airfield=(()=>{
 const ground=(x,z)=>campusActive?Umuttepe.alt(x,z):elevation(x,z);
 function top(x,z){
  const y=ground(x,z);
  if(campusActive)return Umuttepe.roofAt(x,z,y);
  let high=y;
  for(const b of obstacleCells.get(cellAt(x,z))||[]){
   if(Math.abs(x-b.x)<=b.w&&Math.abs(z-b.z)<=b.d)high=Math.max(high,b.h);
  }
  return high;
 }
 function surface(x,z){
  let high=top(x,z);
  for(const [a,b] of samples)high=Math.max(high,top(x+a,z+b));
  return high;
 }
 const samples=[[1,0],[-1,0],[0,1.37],[0,-1.37],[.83,1],[.83,-1],[-.83,1],[-.83,-1]];
 function land(x,z){
  return campusActive||(Regions.current()==='seka'?Sekapark.land(x,z):x<=150.25);
 }
 function clearing(x,z,wide=false){
  const y=ground(x,z);
  if(!land(x,z)||!allowed(x,z))return false;
  for(const [a,b] of circle){
   const r=wide?5:2.35,u=x+r*a,v=z+r*b;
   if(!land(u,v)||!allowed(u,v)||Math.abs(top(u,v)-y)>(wide?.5:.85))return false;
  }
  return surface(x,z)<y+.68;
 }
 const circle=Array.from({length:16},(_,i)=>[Math.sin(i*Math.PI/8),Math.cos(i*Math.PI/8)]);
 function find(x,z,wide=false){
  const limit=wide?90:18;
  for(let r=0;r<=limit;r+=wide?4:2)for(const [a,b] of circle){
   const u=x+a*r,v=z+b*r;
   if(clearing(u,v,wide))return {x:u,z:v,y:surface(u,v)};
   if(!r)break;
  }
 }
 function exit(x,z){
  for(let r=2.6;r<70;r+=1.6)for(const [a,b] of circle){
   const u=x+a*r,v=z+b*r;
   if(allowed(u,v)&&top(u,v)-ground(u,v)<.6)return vec(u,ground(u,v),v);
  }
 }
 // Extend the edge grade of the surveyed terrain. A few strips replace invisible
 // boundary collisions without streaming another scene or generating scenery.
 function outskirts(parent){
  const vertices=[];
  function strip(a,b,c,d){vertices.push(...a,...b,...c,...c,...b,...d);}
  const far=1000000;
  let sea;
  if(campusActive){
   const [x,z,w,d]=Umuttepe.extent;
   for(const k of [0,1]){
    const u=x+k*w,v=z+k*d,end=k?far:-far;
    for(let i=0;i<330;i++){
     const a=x+i*w/330,b=x+(i+1)*w/330,h=ground(a,v),j=ground(b,v);
     strip([a,h,v],[b,j,v],[a,h,end],[b,j,end]);
    }
    for(let i=0;i<240;i++){
     const a=z+i*d/240,b=z+(i+1)*d/240,h=ground(u,a),j=ground(u,b);
     strip([u,h,a],[u,j,b],[end,h,a],[end,j,b]);
    }
    for(const dz of [z,z+d]){
     const h=ground(u,dz),f=dz===z?-far:far;
     strip([u,h,dz],[end,h,dz],[u,h,f],[end,h,f]);
    }
   }
  }else{
   const coast=Regions.current()==='seka'?Sekapark.shore.map(([u,v])=>SekaSpace.point(u,v)):[[150.65,0]];
   coast.unshift([coast[0][0],far]);coast.push([coast.at(-1)[0],-far]);
   for(let i=1;i<coast.length;i++){
    const [a,b]=coast[i-1],[x,z]=coast[i];
    strip([a,-.08,b],[x,-.08,z],[-far,-.08,b],[-far,-.08,z]);
   }
   sea=new T.Mesh(new T.PlaneGeometry(5200,5200),new T.MeshBasicMaterial({color:0x236c80}));
   sea.rotation.x=-pi/2;sea.position.y=-.88;parent.add(sea);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const skirt=new T.Mesh(g,new T.MeshBasicMaterial({color:0x809757,side:T.DoubleSide}));
  skirt.frustumCulled=false;parent.add(skirt);
  // Keep triangles near the viewer. Extremely long triangles can cross the
  // depth buffer in front of the aircraft on mobile GPUs.
  let cx=Infinity,cz=Infinity;
  parent.userData.extendGround=(x,z)=>{
   if(Math.abs(cx-x)<340&&Math.abs(cz-z)<340)return;
   cx=x;cz=z;
   if(sea)sea.position.set(x,-.88,z);
   const a=g.attributes.position;
   for(let i=0;i<a.count;i++){
    a.setX(i,clamp(vertices[3*i],x-2400,x+2400));
    a.setZ(i,clamp(vertices[3*i+2],z-2400,z+2400));
   }
   a.needsUpdate=true;
  };
  parent.userData.extendGround(0,0);
 }
 function setup(parent){
  if(campusActive)Umuttepe.open();
  outskirts(parent);
  const start=campusActive?Umuttepe.stop.go:Regions.current()==='seka'?SekaSpace.point(310,3):[134,-41];
  const pad=find(...start.slice(0,2),true)||find(...start.slice(0,2));
  if(!pad)return;
  const base=group(parent,pad.x,pad.y+.057,pad.z);
  rod(base,0x374e54,0,-.34,0,5.8,.68);
  rod(base,0xe7bc59,0,.013,0,5.49,.022);
  rod(base,0x405b5c,0,.032,0,5.31,.02);
  for(const s of [-1,1])box(base,0xfff9e4,1.28*s,.055,0,.65,.02,4.8);
  box(base,0xfff9e4,0,.055,0,2.4,.02,.64);
  for(const [a,b] of circle)rod(base,0xffba39,5.65*a,.076,5.65*b,.105,.16);
  MotorCar.pack(base);
  return pad;
 }
 return {ground,top,surface,land,find,exit,setup};
})();
