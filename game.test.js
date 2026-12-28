'use strict';
// Use the real map, scene graph and simulation without a GPU or audio device.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm'),THREE=require('./three.min.js'),fake=()=>{};
const ctx=new Proxy({getImageData:()=>({data:[]}),createRadialGradient:()=>({addColorStop:fake}),createLinearGradient:()=>({addColorStop:fake})},{get:(t,k)=>t[k]??fake});
const el=()=>({firstElementChild:{style:{}},value:29,classList:{add:fake,remove:fake,toggle:fake},querySelector:()=>({}),play:()=>Promise.resolve(),append:fake,replaceChildren:fake,showModal:fake,close:fake,getContext:()=>ctx,addEventListener:fake,querySelectorAll:()=>[],setAttribute:fake,removeAttribute:fake,setPointerCapture:fake,hasPointerCapture:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),style:{}});
function client(){
const elements=new Map();
THREE.WebGLRenderer=class {shadowMap={};capabilities={getMaxAnisotropy:()=>1};setPixelRatio=fake;setSize=fake;render=fake};
const context=vm.createContext({Math,assert,THREE,document:{body:el(),addEventListener:fake,getElementById:id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)},createElement:el,querySelector:q=>q.startsWith('dialog')?null:el()},window:el(),requestAnimationFrame:fake,innerWidth:1280,innerHeight:720,devicePixelRatio:1,performance,console});
for(const [,file] of fs.readFileSync('izmit.html','utf8').matchAll(/<script (?:data-)?src="([^"]+)"/g)){
 if(file!=='three.min.js')vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}

return context;
}

test('Peron, walls, car clearance, pedestrian recovery and return to city',()=>{
 const context=client();
 vm.runInContext(`
  switchCampus();
  render(last+22);
  assert(campusActive);
  assert(TransitWP07.near(pos));
  assert(pos.z<Umuttepe.walls[0].at(-1)[1]);
  const drive=campusScene.userData.drive;
  for(const b of Umuttepe.destinations)assert(Umuttepe.allowed(...b.go),b.n);
  const shopRoads=campusRoadClear(Umuttepe.roads);
  const gateShops=Umuttepe.buildings.filter(b=>b.shop);
  assert.equal(gateShops.length,7);
  for(const store of gateShops){
   assert(!Umuttepe.allowed(...store.c),store.n+' footprint');
   assert(store.r[0].every(p=>shopRoads(...p,.4)),store.n+' road clearance');
   campusMove(store);
   assert(Math.hypot(pos.x-store.go[0],pos.z-store.go[1])<.01,store.n+' fast travel');
  }
  campusMove(Umuttepe.stop);
  for(const wall of Umuttepe.walls)for(let i=1;i<wall.length;i++){
   const [x,z]=wall[i-1],[a,b]=wall[i];
   for(let k=0;k<=100;k++)assert(!Umuttepe.allowed(x+(a-x)*k/100,z+(b-z)*k/100));
  }
  for(const gate of [59,67,368,379])for(let i=-4;i<=4;i++){
   assert(drive.clear(gate*Umuttepe.scale,(gate>100?87:-1)*Umuttepe.scale+i,0));
  }
  const actor=drive.people[0],ref=actor.model.root.position,saved=ref.clone();
  drive.toggle();
  ref.set(pos.x+Math.sin(drive.heading)*4,pos.y,pos.z+Math.cos(drive.heading)*4);
  keys.add("KeyW");
  for(let i=0;i<65;i++)drive.step(.02);
  assert(actor.fall);
  assert(drive.speed>8);
  const {x:fromX,z:fromZ}=actor.fall;
  assert(campusScene.userData.fixtures.length>5);
  const clear=campusRoadClear(Umuttepe.roads);
  for(const [x,z,r] of campusScene.userData.fixtures)assert(clear(x,z,r+.55));
  for(const item of Umuttepe.furniture)assert(clear(item.x,item.z,.65),item.name);
  drive.recover(actor,.54);
  assert(actor.model.body.position.y<-.6);
  drive.recover(actor,.15);
  const displacement=Math.hypot(ref.x-fromX,ref.z-fromZ);
  assert(displacement>=2&&displacement<=3);
  drive.recover(actor,1.4);
  assert(actor.model.body.position.y>-.1);
  drive.recover(actor,1.5);
  assert(!actor.fall);
  assert(actor.model.body.position.y>-.1);
  ref.copy(saved);
  drive.toggle();
  for(const curve of new Set(drive.traffic.map(v=>v.curve))){
   for(let i=0;i<1000;i++){
    const p=curve.getPointAt(i/1000);
    const dir=curve.getTangentAt(i/1000);
    assert(drive.clear(p.x,p.z,Math.atan2(dir.x,dir.z)));
   }
  }
  for(const b of Umuttepe.destinations.filter(b=>/Teknoloji|Kütüphane|Yemekhane|A Kapısı|Peron/.test(b.n))){
   campusMove(b);
   drive.toggle();
   const before=pos.clone();
   keys.add('KeyW');
   for(let i=0;i<60;i++)drive.step(.03);
   assert(drive.driving&&pos.distanceTo(before)>2,b.n);
   drive.toggle();
   assert(!drive.driving);
  }
  campusMove(Umuttepe.stop);
  drive.toggle();
  const start=pos.clone(),a=drive.heading;
  function accelerate(boost){
   pos.copy(start);drive.heading=a;drive.speed=0;keys.clear();
   keys.add("KeyW");
   if(boost)keys.add("ShiftLeft");
   for(let i=0;i<30;i++)drive.step(.025);
   return drive.speed;
  }
  assert(accelerate(true)>accelerate(false)+3);
  resetMovementInput();
  drive.speed=0;
  $('boost').onpointerdown({pointerId:21});
  drive.step(.04);
  assert(drive.speed>0);
  $('run').onpointerdown({pointerId:22});
  drive.step(.05);
  assert.equal(drive.speed,0);
  // The stick, camera and pedals must not cancel each other's pointer.
  resetMovementInput();
  stick.onpointerdown({pointerId:1,clientX:50,clientY:16});
  $('boost').onpointerdown({pointerId:2});
  view.onpointerdown({pointerId:3,pointerType:'touch',clientX:300,clientY:250});
  assert(joystick.y>.95&&touchBoost&&cameraPointers.size===1);
  $('boost').onpointercancel({pointerId:2});
  assert(!touchBoost&&joystick.y>.95);
  $('run').onpointerdown({pointerId:4});
  assert(running&&joystick.y>.95);
  resetMovementInput();
  assert(!running&&!touchBoost&&joystick.y===0&&cameraPointers.size===0);
  // Floating touch control starts neutral, follows the first finger, and can move between gestures.
  stickZone.onpointerdown({currentTarget:stickZone,pointerId:8,clientX:61,clientY:354});
  assert.equal(joystick.y,0);
  stickZone.onpointermove({pointerId:8,clientX:61,clientY:299});
  assert(joystick.y>.95);
  stickZone.onpointercancel({pointerId:8});
  assert(!stickOrigin&&!joystick.y);
  stickZone.onpointerdown({currentTarget:stickZone,pointerId:9,clientX:126,clientY:312});
  assert.equal(stickOrigin.x,126);
  assert.equal(joystick.x,0);
  resetMovementInput();
  // The diagonal bench on the bend opposite Kampüs Mescit used to stop W
  // despite a visible gap between the kerb and the car.
  const mescitBench=[93.25157456278956,321.44231835775156];
  const heading=Math.atan2(16.2504,-13.1184),u=Math.sin(heading),v=Math.cos(heading);
  function beside(d,space){
   return [mescitBench[0]+u*d+v*space,mescitBench[1]+v*d-u*space];
  }
  // Procedural scenery can move when buildings are added. Recheck the
  // original bank's footprint independently of the current planting.
  const benchFootprint=World.box(...mescitBench,2.02,.68,heading-Math.PI/2);
  for(let i=-50;i<=50;i++){
   assert(World.gap(World.carBox(...beside(i/10,1.62),heading),benchFootprint)>0);
  }
  assert(World.gap(World.carBox(...beside(0,1.2),heading),benchFootprint)<0);
  const [x,z]=beside(-4,1.62);
  pos.set(x,Umuttepe.alt(x,z),z);
  drive.speed=drive.steer=0;drive.heading=heading;
  keys.clear();keys.add('KeyW');
  for(let j=0;j<85;j++)drive.step(.02);
  assert(Math.hypot(pos.x-x,pos.z-z)>10);
  assert(drive.speed>10);
  drive.reset();
  switchCampus();
  assert(!campusActive);
  assert(!campusScene&&!Umuttepe&&!KOUDEM);
  assert(scene&&obstacleCells.size&&walkers.length);
  render(last+16);
  showPlaces(true);
  assert.equal(atlasPins.length,6);
  selectFloor(0);
  openLift();
  selectFloor(-1);
  assert.equal(floorIndex,-1);
 `,context);
});

test('Joining late produces the same NPC locations and seated landing',()=>{
 const positions=late=>vm.runInContext(`
  if(${late}){for(let i=0;i<4;i++)render(last+33);seed=1;}
  let tick=43;
  Online.active=()=>true;
  Online.clock=()=>tick;
  const city=walkers.map(w=>{w.update(.03,tick);return [w.p.x,w.p.z]});
  switchCampus();
  const sim=campusScene.userData,driver=sim.drive;
  if(!${late})sim.updateCrowd(.02,20);
  sim.updateCrowd(.02,tick);
  const before=driver.people.map(a=>a.model.root.position.toArray());
  const [x,,z]=before[0];
  driver.receive([{id:0,at:43,x,z,dx:2.4,dz:.5}]);
  if(!${late}){tick=43.25;sim.updateCrowd(.025,tick);}
  tick=43.8;
  sim.updateCrowd(.016,tick);
  assert(driver.people[0].model.body.position.y<-.6);
  const landing=driver.people[0].model.root.position;
  assert(Math.abs(landing.x-x-2.4)<.001);
  JSON.stringify([city,before,landing.toArray()]);
 `,client());
 assert.equal(positions(true),positions(false));
});

test('A rear contact allows separation but still blocks further overlap',()=>{
 const {blockedByCar,carBox}=require('./world.js');
 const behind=carBox(0,-4,0),me=carBox(0,0,0);
 assert(blockedByCar(me,behind));
 assert(!blockedByCar(carBox(0,.03,0),behind,me));
 assert(blockedByCar(carBox(0,-.03,0),behind,me));
 assert(blockedByCar(carBox(0,.03,0),carBox(0,4.15,0),me));
});

test('Line 33 makes the trip in five seconds in both directions',()=>{
 const transit=require('./transit');
 for(const area of ['city','campus']){
  const route=transit.start(area);
  transit.step(route,4.99);
  assert.equal(route.arrived,false);
  transit.step(route,.01);
  assert.equal(route.arrived,true);
  assert.equal(route.elapsed,5);
  assert.equal(transit.info(route).p,1);
 }
});
