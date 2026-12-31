'use strict';

// Only the shoreline, solid geometry and spawn candidates are specific to SEKA.
function createSekaparkDrive(scene,people){
 return new PlayerDrive(scene,people,{
  alt:Sekapark.height,
  noEntry:p=>scene.userData.explore.indoor(p)||scene.userData.explore.riding||scene.userData.transport.on(p),
  cameraClear:Sekapark.land,
  starts:Sekapark.vehicleStarts,
  fallback:Sekapark.toWorld(0),
  walkable,
  clear
 });
 function clear(x,z,angle){
  const car=World.carBox(x,z,angle);
  for(const side of [-car.w,0,car.w])for(const along of [-car.d,0,car.d]){
   const px=x+side*car.c+along*car.s,pz=z-side*car.s+along*car.c;
   if(!Sekapark.drivable(px,pz)||scene.userData.transport.railAt(px,pz,.12))return false;
  }
  const checked=new Set();
  for(let i=Math.floor((x-car.ex)/8);i<=Math.floor((x+car.ex)/8);i++){
   for(let j=Math.floor((z-car.ez)/8);j<=Math.floor((z+car.ez)/8);j++){
    for(const obstacle of obstacleCells.get(i*1000+j)??[]){
     if(checked.has(obstacle))continue;
     checked.add(obstacle);
     if(World.gap(car,World.box(obstacle.x,obstacle.z,obstacle.w*2,obstacle.d*2))<=0)return false;
    }
   }
  }
  return true;
 }
}
