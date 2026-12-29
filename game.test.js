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


// Rebuild after road or obstacle changes with REBUILD_TRAFFIC_PLAN=1.
// Generate the passable intervals once against the real scenery. The same
// compact route file runs on Render without loading the GPU scene or the DEM.
function trafficPlan(T,roads,traffic,drive){
 const plan=[];
 const rings=new Set([298548293,298548297,298548298,298548300]);
 for(const [,path,id] of roads.filter(traffic.street)){
  if(rings.has(id))continue;
  const pts=path.map(p=>p.map(q=>+q.toFixed(3)));
  const c=traffic.curve(T,pts),length=c.getLength();
  const cuts=[];
  let start=null;
  for(let j=0;j<=Math.ceil(length*10);j++){
   const d=Math.min(length,j/10),u=d/length;
   const p=c.getPointAt(u),a=c.getTangentAt(u);
   const clear=drive.clear(p.x,p.z,Math.atan2(a.x,a.z));
   if(clear&&start===null)start=d;
   if((!clear||d===length)&&start!==null){
    const from=start?start+.35:0,to=clear?Math.floor(d*1000)/1000:d-.35;
    if(to-from>1.5)cuts.push([+from.toFixed(3),+to.toFixed(3)]);
    start=null;
   }
  }
  if(cuts.length)plan.push([id,pts,cuts]);
 }
 return plan;
}

if(process.env.REBUILD_TRAFFIC_PLAN==='1'){
 const context=client();
 vm.runInContext('switchCampus()',context);
 const roads=vm.runInContext('Umuttepe.roads',context);
 const drive=vm.runInContext('campusScene.userData.drive',context);
 const plan=trafficPlan(THREE,roads,require('./campus-traffic'),drive);
 fs.writeFileSync('traffic-plan.js',"'use strict';\n// Generated from Umuttepe.roads and the driving collision model.\nconst TrafficPlan=[\n"+
  plan.map(p=>JSON.stringify(p)).join(',\n')+"\n];\nif(typeof module!=='undefined')module.exports=TrafficPlan;\n");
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
  // Door normals and traversable approaches follow the square and car park.
  for(const [id,side] of [[299203728,-1],[299033668,1]]){
   const b=Umuttepe.buildings.find(b=>b.id===id);
   const [,a,c,u,v]=b.door;
   assert(u*side>.35&&v<-.45);
   for(let d=1.5;d<=4;d+=.25)assert(Umuttepe.allowed(a+u*d,c+v*d),b.n);
  }
  for(const id of [299335476,299335477,299335478,299335480]){
   const [,path]=Umuttepe.roads.find(r=>r[2]===id);
   for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[a,c]=path[j];
    let last=Umuttepe.alt(x,z),level=0;
    for(let i=1;i<=100;i++){
     const px=x+(a-x)*i/100,pz=z+(c-z)*i/100,y=Umuttepe.alt(px,pz);
     if(id!==299335478||Math.hypot(px-path.at(-1)[0],pz-path.at(-1)[1])>2.1)
      assert(Umuttepe.allowed(px,pz),'path '+id+' at '+i);
     assert(Math.abs(y-last)<.6,'step '+id+' at '+i+' rise '+(y-last));
     if(y===last)level++;
     last=y;
    }
    if(id!==299335480)assert(level>50,'missing treads');
   }
  }
  // Check the linked meshes and collision shapes for every new breakaway post.
  {
   const all=drive.poles.items;
   const signs=all.filter(p=>p.type==='sign');
   const lamps=all.filter(p=>p.type==='lamp'||p.type==='dorm-lamp');
   assert.equal(signs.length,4);
   assert(lamps.some(p=>p.type==='dorm-lamp'));
   for(const pole of signs.concat(lamps)){
    const hit=Array.from({length:16},(_,i)=>i*Math.PI/8).some(a=>{
     const contacts=[];
     const box=World.carBox(pole.x-1.95*Math.sin(a),pole.z-1.95*Math.cos(a),a);
     return Umuttepe.carClear(box,contacts)&&contacts.includes(pole);
    });
    assert(hit,'inaccessible '+pole.type+' '+pole.id);
   }
   const saved=pos.clone();
   pos.set(0,0,0);
   for(const pole of signs.concat(lamps.filter(p=>p.type==='dorm-lamp'))){
    drive.poles.strike(pole,0,1);
    drive.poles.update(.23);
    assert(pole.broken);
    for(const {mesh,start} of pole.panels)assert(!mesh.matrix.equals(start));
    drive.poles.update(2);
    assert(pole.panels.every(p=>!p.mesh.visible));
    drive.poles.update(World.poleLifetime);
    assert(!pole.broken&&pole.panels.every(p=>p.mesh.visible&&p.mesh.matrix.equals(p.start)));
   }
   pos.copy(saved);
   for(const stop of [Umuttepe.stop,Umuttepe.last]){
    assert(!Umuttepe.carClear(World.carBox(stop.go[0]+3.5,stop.go[1]-2,0),[]));
   }
  }
  {
   const get=id=>Umuttepe.destinations.find(b=>b.id===id);
   const lib=get(298540231),hall=get(299033352);
   const [,x,z,nx,nz]=lib.door;
   assert((hall.c[0]-x)*nx+(hall.c[1]-z)*nz>0);
   for(const b of [lib,get('cigkofte'),get(702394846)]){
    assert(!Umuttepe.allowed(...b.c));
    const [,a,c,u,v]=b.door;
    for(let d=1.4;d<5;d+=.2)assert(Umuttepe.allowed(a+d*u,c+d*v),b.n);
   }
   const amfi=get('amfi'),[cx,cz]=amfi.c;
   const angle=amfi.view-Math.PI-1.33/3;
   const stage=Umuttepe.alt(cx,cz);
   let last=stage;
   for(let i=0;i<137;i++){
    const x=cx+Math.sin(angle)*i/10,z=cz+Math.cos(angle)*i/10;
    assert(Umuttepe.allowed(x,z),'amphitheatre aisle');
    const y=Umuttepe.alt(x,z);
    assert(y>=last&&y-last<.19);last=y;
   }
   assert(last-stage>3);
  }
  // Probe a real streetlight without breaking it, then drive through and restore.
  {
   const pole=drive.poles.items.find(p=>p.type==='lamp'&&drive.clear(p.x,p.z-2.32,0)&&
    Umuttepe.carClear(World.carBox(p.x,p.z-1.7,0),[])&&!drive.vehicleAt(p.x,p.z-2,0));
   assert(pole);
   const {x,z}=pole;
   assert(!drive.clear(x,z-1.7,0)&&!pole.broken&&!Umuttepe.allowed(x,z));
   drive.toggle();
   pos.set(x,Umuttepe.alt(x,z-2.32),z-2.32);
   drive.heading=0;drive.speed=12;
   drive.step(.05);
   assert(pole.broken&&drive.speed>11&&Umuttepe.allowed(x,z)&&drive.clear(x,z-1.7,0));
   const {mesh,index,start}=pole.parts[0],matrix=new THREE.Matrix4();
   drive.poles.update(.25);
   mesh.getMatrixAt(index,matrix);
   assert(Math.abs(matrix.elements[6])>1);
   pos.set(Umuttepe.spawn.x,389,Umuttepe.spawn.z);
   drive.poles.update(World.poleLifetime);
   mesh.getMatrixAt(index,matrix);
   assert(!pole.broken&&Math.abs(matrix.elements[5]-start.elements[5])<.001);
   drive.reset();
   campusMove(Umuttepe.stop);
  }
  const shopRoads=campusRoadClear(Umuttepe.roads);
  // The peron-facing arcade is reachable through the middle of the screens.
  {
   const store=Umuttepe.destinations.find(b=>b.id===912683467);
   assert.equal(store.n,'KOÜ Store');
   const [,x,z,nx,nz]=store.door;
   assert(nx<0&&nz<-.8);
   const at=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
   let rises=0,last=Umuttepe.alt(...at(0,2));
   for(let j=0;j<=105;j++){
    const v=7-j*.1,p=at(0,v);
    assert(Umuttepe.allowed(...p),'blocked store entry '+v);
    if(v>2)continue;
    const h=Umuttepe.alt(...p);
    if(h-last>.09)rises++;
    assert(Math.abs(h-last)<.2,'store tread too high');
    last=h;
   }
   assert.equal(rises,4);
   assert(!Umuttepe.allowed(...store.c));
   for(const u of [-6,6]){
    assert(!Umuttepe.allowed(...at(u,.05)));
    assert(Umuttepe.allowed(...at(u,-1.5)));
   }
   campusMove(store);
   assert(Math.hypot(pos.x-store.go[0],pos.z-store.go[1])<.01);
   for(const wall of Umuttepe.walls.slice(0,-2))for(let i=1;i<wall.length;i++){
    const [a,c]=wall[i-1],[b,d]=wall[i];
    for(let j=0;j<=100;j++)
     assert(shopRoads(a+(b-a)*j/100,c+(d-c)*j/100,1.25),'wall on hospital approach');
   }
  }
  // B–C perimeter: keep the shop/dorm strip on the boulevard side and
  // test the physical vehicle footprint near both edges of the road.
  {
   const wall=Umuttepe.walls.at(-1),s=Umuttepe.scale;
   for(let i=1;i<wall.length;i++){
    const [x,z]=wall[i-1],[a,c]=wall[i];
    for(let j=0;j<=100;j++)assert(shopRoads(x+(a-x)*j/100,z+(c-z)*j/100,1.6),'B–C wall on road');
   }
   for(const id of [1050366774,1050366773,1050366985,629463921,298531523,299203730]){
    const b=Umuttepe.buildings.find(b=>b.id===id);
    const outside=id!==298531523&&id!==299203730;
    for(const [x,z] of b.r[0]){
     const j=wall.findIndex(p=>p[0]>x);
     const [a,c]=wall[j-1],[u,v]=wall[j];
     const dz=z-(c+(x-a)*(v-c)/(u-a));
     assert(outside?dz<-.75:dz>.75,'wrong side of B–C wall '+id);
    }
   }
   for(const [kind,path,id] of Umuttepe.roads){
    const hospitalRoad=[298548302,48578105,1058312485,1058393287,1058534710,1058534755,
     1032614704,1032614705,1544731164,298548298,299337811,1058534502,'gate-walk',298541042].includes(id);
    if(!hospitalRoad&&![48578103,228871591,369727009,629092675,588869411,588869412,1032615212].includes(id))continue;
    const margin=kind==='trunk'?3.35:kind==='footway'?.32:1.35;
    for(let i=1;i<path.length;i++){
     const [x,z]=path[i-1],[a,c]=path[i],angle=Math.atan2(a-x,c-z);
     const dx=Math.sin(angle),dz=Math.cos(angle);
     for(let d=0;d<Math.hypot(a-x,c-z);d+=.5)for(const offset of [-margin,0,margin]){
      const px=x+d*dx+offset*dz,pz=z+d*dz-offset*dx;
      if(hospitalRoad?(px< -210*s||px>65*s||pz>94*s):(px<330*s||px>780*s))continue;
      assert(kind==='footway'?Umuttepe.allowed(px,pz):drive.clear(px,pz,angle),'blocked road '+id+' at '+px+','+pz);
     }
    }
   }
  }
  // New freestanding structures must leave the full road and the bridge steps clear.
  for(const b of Umuttepe.buildings.filter(b=>b.street&&typeof b.id==='string')){
   const ring=b.r[0];
   for(const [i,[x,z]] of ring.entries()){
    const [a,c]=ring[(i+1)%ring.length];
    for(let q=0;q<=50;q++)assert(shopRoads(x+(a-x)*q/50,z+(c-z)*q/50,.4),b.id+' road clearance');
   }
  }
  for(const [,path] of Umuttepe.roads.filter(r=>r[2]===505401265)){
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,c]=path[i],angle=Math.atan2(a-x,c-z);
    for(let d=0;d<Math.hypot(a-x,c-z);d+=.5){
     const px=x+d*Math.sin(angle),pz=z+d*Math.cos(angle);
     if(px>197*Umuttepe.scale)assert(drive.clear(px,pz,angle),'blocked shop access road');
    }
   }
  }
  // The same XZ must support two different heights on this crossing.
  {
   const bridge=Umuttepe.bridge,walk=(points)=>{
    const [x,z]=points[0];
    pos.set(x,Umuttepe.alt(x,z),z);
    for(const [a,c] of points.slice(1)){
     const count=Math.ceil(Math.hypot(a-pos.x,c-pos.z)/.14);
     const dx=(a-pos.x)/count,dz=(c-pos.z)/count;
     for(let i=0;i<count;i++){
      const prev=pos.y;
      bridge.move(pos,dx,dz,.024,Umuttepe.alt,Umuttepe.allowed);
      assert(Math.abs(pos.y-prev)<.22,'abrupt step at bridge');
     }
     assert(Math.hypot(pos.x-a,pos.z-c)<.01,'blocked bridge');
     if(a===bridge.head[0]||a===bridge.turn[0])assert(bridge.on(pos));
    }
    assert(Math.abs(pos.y-Umuttepe.alt(pos.x,pos.z))<.01);
   };
   const path=[[bridge.start[0]-1,bridge.start[1]],bridge.turn,bridge.head,bridge.foot,bridge.at(17,0)];
   walk(path);walk(path.reverse());
   for(const [lane,dir] of [[.67,-1],[1.37,1]]){
    const [x,z]=bridge.at(8,lane);
    pos.set(x,bridge.stepY(8),z);
    for(let i=0;i<60;i++)bridge.move(pos,0,0,.02,Umuttepe.alt,Umuttepe.allowed);
    assert((bridge.local(pos.x,pos.z)[0]-8)*dir>.8,'escalator direction');
   }
   const [px,pz]=bridge.at(0,12);
   pos.set(px,Umuttepe.alt(px,pz),pz);
   bridge.move(pos,.06,0,.02,Umuttepe.alt,Umuttepe.allowed);
   assert(bridge.deck-pos.y>5&&!bridge.on(pos));
   campusMove(bridge.destination);
   assert(bridge.on(pos));
   const [lx,lz]=bridge.at(-.86,.23);
   pos.set(lx,bridge.deck,lz);
   assert(bridge.ride(pos,Umuttepe.alt)&&Umuttepe.allowed(pos.x,pos.z)&&!bridge.on(pos));
   assert(bridge.ride(pos,Umuttepe.alt)&&bridge.on(pos));
   for(let i=0;i<6;i++){
    const actor=new BridgeWalker({root:new THREE.Object3D()},bridge,i);
    for(let j=0;j<140;j++){
     actor.locate(j*.77);
     assert(bridge.on(actor.model.root.position),'student below deck');
    }
   }
   const dorm=Umuttepe.destinations.find(b=>b.id==='gazi');
   campusMove(dorm);
   assert(Umuttepe.allowed(pos.x,pos.z)&&!Umuttepe.allowed(...dorm.c));
   assert(Umuttepe.alt(...bridge.foot)-Umuttepe.alt(...dorm.go)>17,'missing descent to dorm');
   for(const [,r,id] of Umuttepe.roads.filter(r=>[911231443,'gazi-loop','gazi-east'].includes(r[2]))){
    for(let i=1;i<r.length;i++){
     const [a,b]=r[i-1],[x,z]=r[i],angle=Math.atan2(x-a,z-b);
     for(let j=0;j<=50;j++)assert(drive.clear(a+(x-a)*j/50,b+(z-b)*j/50,angle),'blocked dorm road '+id);
    }
   }
  }
  const gateShops=Umuttepe.destinations.filter(b=>b.shop);
  assert.equal(gateShops.length,22);
  assert.equal(new Set(gateShops.map(s=>s.id)).size,gateShops.length);
  for(const [id,names] of [[911231449,['helva','komagene','baydem']],[1149497090,['cajun','king','espresso']],['bridge-buffet',['hope','adiyaman']]]){
   const bays=gateShops.filter(s=>s.parent===id&&names.includes(s.shop)).sort((a,b)=>a.mid-b.mid);
   assert.equal(bays.map(s=>s.shop).join(),names.join());
   for(let i=1;i<bays.length;i++)assert(Math.abs(bays[i].mid-bays[i-1].mid-(bays[i].width+bays[i-1].width)/2)<.01);
  }
  for(const store of gateShops){
   const [,x,z,nx,nz]=store.door;
   assert(!Umuttepe.allowed(x-nx*.4,z-nz*.4),store.n+' shared wall');
   assert(shopRoads(...store.go,.13),store.n+' pavement');
   for(let v=.5;v<=2.21;v+=.1)assert(Umuttepe.allowed(x+nx*v,z+nz*v),store.n+' door');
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
  assert(drive.slots.length<24);
  const covered=new Set();
  for(const slot of drive.slots)for(const {c:curve,id,start,end} of slot.trips){
   if(id)covered.add(id);
   for(let d=start;d<end;d+=.45){
    const u=d/curve.getLength(),p=curve.getPointAt(u),dir=curve.getTangentAt(u);
    assert(drive.clear(p.x,p.z,Math.atan2(dir.x,dir.z)),'blocked traffic '+id+' at '+d);
   }
  }
  for(const id of [298548293,298548297,298548298,298548300])covered.add(id);
  for(const [,,id] of drive.streets)assert(covered.has(id),'unserved road '+id);
  assert(drive.people.length<World.firstPole);
  for(const type of [Reader,Guitarist,Exerciser,BasketballPlayer,Photographer]){
   const actors=drive.people.filter(a=>a instanceof type);
   assert(actors.length>=4);
   for(const actor of actors)assert(clear(actor.homePose.x,actor.homePose.z,.95));
  }
  assert(drive.people.some(a=>a.route&&a.speed>3.5));
  assert(drive.people.filter(a=>Math.hypot(a.homePose.x-Umuttepe.spawn.x,a.homePose.z-Umuttepe.spawn.z)<60).length<15);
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
  // Interior visibility is seat-specific. Departing riders leave a hole.
  {
   const {vehicle}=drive;
   vehicle.occupy([0x147777,0x135855,0x659312,0x443667],2);
   assert(vehicle.seats.every(s=>s.mount.visible));
   assert.equal(vehicle.seats.filter(s=>s.model.head.visible).length,3);
   vehicle.occupy([0x147777,null,0x659312,0x443667]);
   assert(!vehicle.seats[1].mount.visible&&vehicle.seats[2].mount.visible);
   toggleCamera();
   drive.step(0);
   assert(drive.inside&&!vehicle.seats[0].model.head.visible&&camera.fov>60);
   assert(camera.position.distanceTo(vehicle.root.position)<1.6);
   vehicle.controls(.28,-4,true);
   assert(vehicle.back.visible&&vehicle.brake.visible&&vehicle.wheel.rotation.z<-.5);
   toggleCamera();drive.step(0);
   assert(!drive.inside&&vehicle.seats[0].model.head.visible&&camera.fov===59);
  }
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
