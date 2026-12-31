'use strict';
// Use the real map, scene graph and simulation without a GPU or audio device.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm'),THREE=require('./three.min.js'),fake=()=>{};
const ctx=new Proxy({measureText:text=>({width:text.length*10}),getImageData:()=>({data:[]}),createRadialGradient:()=>({addColorStop:fake}),createLinearGradient:()=>({addColorStop:fake})},{get:(t,k)=>t[k]??fake});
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
   const ada=get('gate-shop-ada');
   assert.equal(Umuttepe.destinations.filter(b=>b.shop==='ada').length,1);
   for(let d=1.15;d<=3;d+=.2){
    const [,a,c,u,v]=ada.door;
    assert(Umuttepe.allowed(a+u*d,c+v*d),ada.n);
   }
   const lib=get(298540231),hall=get(299033352);
   const [,x,z,nx,nz]=lib.door;
   assert((hall.c[0]-x)*nx+(hall.c[1]-z)*nz>0);
   for(const b of [lib,get('cigkofte'),get(702394846)]){
    assert(!Umuttepe.allowed(...b.c));
    const [,a,c,u,v]=b.door;
    for(let d=1.4;d<5;d+=.2)assert(Umuttepe.allowed(a+d*u,c+d*v),b.n);
   }
   const amfi=get('amfi'),[cx,cz]=amfi.c;
   const angle=amfi.view-1.04/3;
   assert(!Cinema.near());
   campusMove(amfi);
   assert(Cinema.near());
   const tv=campusScene.userData.cinema;
   for(const radius of [9,13,19])for(const a of [-1,0,1]){
    const seat=vec(cx+radius*Math.sin(amfi.view+a),0,cz+radius*Math.cos(amfi.view+a));
    assert(seat.sub(tv.surface.position).dot(tv.normal)>10);
   }
   const stage=Umuttepe.alt(cx,cz);
   let last=stage;
   for(let i=0;i<193;i++){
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
  assert.equal(gateShops.length,21);
  assert(!Umuttepe.destinations.some(b=>b.n==='Cafe Park'||b.n==='Packet Burger'));
  const law=Umuttepe.buildings.find(b=>b.id===298531522);
  assert(law.door[4]<-.99&&law.go[1]<law.c[1]);
  for(const name of ['Black No 1','Umut Cafe','Burger Schön','Meydan Kafe']){
   const b=Umuttepe.destinations.find(b=>b.n===name);
   assert(b&&Umuttepe.allowed(...b.go),name);
  }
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
  for(const [,path,id] of Umuttepe.roads){
   if(![905892155,905892156,48578103,228871591,505401265,911231443,'gazi-east','gazi-loop'].includes(id))continue;
   const checkpoint=id===905892155||id===905892156;
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,b]=path[i],angle=Math.atan2(a-x,b-z);
    const dx=Math.sin(angle),dz=Math.cos(angle);
    for(let d=0;d<Math.hypot(a-x,b-z);d+=.4){
     const px=x+d*dx,pz=z+d*dz;
     if(checkpoint){
      if(Math.hypot(px+414.84*.72,pz-143.24*.72)>10)continue;
      for(const v of [-1,0,1])assert(drive.clear(px+dz*v,pz-dx*v,angle),'blocked D lane '+id);
     }else if(px>300*.72&&px<710*.72){
      const slope=Math.abs(Umuttepe.alt(px+.5*dx,pz+.5*dz)-Umuttepe.alt(px-.5*dx,pz-.5*dz));
      assert(slope<.205,'road grade '+id+' '+slope);
     }
    }
   }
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
  // The same stretch of boulevard at full boost, with several steering inputs.
  {
   const [x,z]=[394*.72,62.8*.72],angle=Math.atan2(95.73,26.77);
   for(const steer of [0,.5,1,-1]){
    drive.speed=34;drive.steer=drive.yawRate=0;drive.heading=angle;
    pos.set(x,Umuttepe.alt(x,z),z);
    joystick.x=steer;keys.add('KeyW');keys.add('ShiftLeft');
    for(let i=0;i<12;i++)drive.step(.02);
    assert(drive.speed>33);
    assert(Math.abs(drive.yawRate+.68*steer)<.055,'analog steering at 122 km/h');
   }
   resetMovementInput();drive.yawRate=drive.steer=0;
  }
  {
   const angle=Math.atan2(95.73,26.77);
   const runTurn=(brake)=>{
    const x=394*.72,z=62.8*.72;
    pos.set(x,Umuttepe.alt(x,z),z);drive.heading=angle;drive.speed=23;
    drive.steer=drive.slide=drive.yawRate=0;keys.clear();keys.add('KeyD');
    if(brake)keys.add('Space');
    for(let i=0;i<15;i++)drive.step(.02);
    return Math.abs(drive.heading-angle);
   };
   const normal=runTurn(false),drift=runTurn(true);
   assert(drift>normal*1.4&&drive.speed>15&&Math.abs(drive.slide)>.25);
   resetMovementInput();
   for(let i=0;i<10;i++)drive.step(.02);
   assert(Math.abs(drive.slide)<.23);
   drive.steer=drive.slide=drive.yawRate=0;
  }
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
  assert(joystick.y===0&&touchBoost&&cameraPointers.size===1);
  stick.onpointermove({pointerId:1,clientX:70,clientY:0});
  assert(joystick.x>.45&&joystick.x<.55&&joystick.y===0);
  $('boost').onpointercancel({pointerId:2});
  assert(!touchBoost&&joystick.y===0);
  $('run').onpointerdown({pointerId:4});
  assert(running&&joystick.y===0);
  pos.copy(start);drive.heading=a;drive.speed=2;
  for(let i=0;i<4;i++)drive.step(.03);
  assert.equal(drive.speed,0);
  assert.equal($('run').textContent,'Geri');
  for(let i=0;i<9;i++)drive.step(.03);
  assert(drive.speed<0);
  drive.reset();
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
  drive.toggle();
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

test('City and SEKA unload each other, with all park stops, piers and hill reachable',()=>{
 const context=client();
 vm.runInContext(`
  const city=scene;
  assert.equal(Regions.current(),'city');
  pos.set(146,0,56);
  render(last+20);
  assert(walkable(146,56)&&walkable(146,58));
  drawAtlas(true);
  assert(!activeDrive()&&scene===city&&walkers.length&&trams.length);
  const before=seed;
  visit(6);
  assert.equal(before,seed);
  assert.equal(Regions.current(),'seka');
  assert(!city.children.length&&scene!==city&&!walkers&&!trams&&!cars&&!traffic&&!bus33Visual);
  assert(!shops.length&&!schoolPeople.length&&!boats.length&&!gulls.length);
  assert(walkable(146,56)&&!beginTransit('city'));
  const parkScene=scene,parkDrive=activeDrive();
  // The museum props and congress portal block movement at their bases only.
  const {point,k:ratio}=SekaSpace;
  const parkWalk=(u,v)=>walkable(...point(u,v));
  for(const [u,v] of [[594,-105],[627,-105],[606,-110],[193.48,-80],[222,-73]])assert(!parkWalk(u,v));
  for(const [u,v] of [[612,-105],[612,-110],[206,-80],[206,-73],[610,-114]])assert(parkWalk(u,v));
  for(let i=0;i<32;i++){
   const t=i*tau/32;
   assert(parkWalk(600+3*Math.sin(t),-105+1.7*Math.cos(t)));
  }
  assert.equal(Sekapark.location(...point(600,-115)),'Kocaeli Bilim Merkezi');
  assert.equal(Sekapark.location(...point(624,-115)),'SEKA Kâğıt Müzesi');
  // Flood the source grid, checking the actual world collision map at each cell.
  const encode=(x,z)=>Math.round(x/ratio)*2048+Math.round(z/ratio);
  // Surface flood fill cannot change elevation. Traverse both flights and
  // the full deck in each direction before adding an edge between stair feet.
  const crossings=new Map(),transport=scene.userData.transport;
  assert.equal(SekaTransit.bridges.length,5);
  for(const [x,n,s,,dir] of SekaTransit.bridges)for(const [a,b] of [[n,s],[s,n]]){
   const u=x+dir*13,foot=vec(SekaSpace.x(a),.03,SekaSpace.z(u));
   const walk=(dx,dz,count)=>{
    dx*=ratio;dz*=ratio;
    for(let j=0;j<count;j++){
     if(transport.move(foot,dx,dz))continue;
     assert(walkable(foot.x+dx,foot.z+dz),'Blocked stair '+x);
     foot.x+=dx;foot.z+=dz;
    }
   };
   assert(walkable(foot.x,foot.z));
   walk(0,dir*.1,130);
   assert(foot.y>5&&transport.on(foot)&&parkDrive.area.noEntry(foot));
   walk(Math.sign(b-a)*.1,0,Math.abs(b-a)*10);
   assert(foot.y>5);
   walk(0,-dir*.1,130);
   assert(!transport.on(foot)&&foot.y===.03);
   assert(foot.distanceTo(vec(SekaSpace.x(b),.03,SekaSpace.z(u)))<.001);
   crossings.set(encode(...point(u,a)),encode(...point(u,b)));
  }
  const start=encode(pos.x,pos.z);
  const connected=new Set([start]);
  for(const cell of connected){
   if(crossings.has(cell))connected.add(crossings.get(cell));
   for(const offset of [1,-1,2048,-2048]){
    const n=cell+offset,z=n%2048;
    if(z>=56&&!connected.has(n)&&walkable(Math.floor(n/2048)*ratio,z*ratio))connected.add(n);
   }
  }
  drawAtlas(true);
  assert.equal(atlasPins.length,6+Sekapark.stops.length);
  for(let i=0;i<Sekapark.stops.length;i++){
   visit(i+6);
   assert(connected.has(encode(pos.x,pos.z)),Sekapark.stops[i][2]);
   assert(allowed(pos.x,pos.z));
   render(last+17);
  }
  assert(connected.has(encode(...point(504,20))));
  assert(!parkWalk(497,20));
  assert(connected.has(encode(...point(279,-15))));
  assert(elevation(...point(279,-15))>7);
  assert(elevation(...point(279,-15))>elevation(...point(279,7)));
  drawAtlas(false);
  assert.equal(atlasPins.length,6);
  assert(scene===parkScene&&activeDrive()===parkDrive);
  visit(0);render(last+17);
  assert(!parkScene.children.length&&!activeDrive()&&walkable(pos.x,pos.z));
  assert(trams.length&&walkers.length&&shops.length&&Regions.current()==='city');
  selectFloor(0);render(last+17);
  assert(!activeDrive()&&floorIndex===0);
  visit(8);render(last+17);
  assert(floorIndex===-1&&Regions.current()==='seka'&&scene!==parkScene);
  $('go33').onclick();render(last+17);
  assert(Regions.current()==='city'&&pos.x===5.4&&pos.z===-46.3);
  assert(!activeDrive()&&bus33Visual);
 `,context);
});


test('Click enables mouse look without holding a button when pointer lock fails', async()=>{
 const context=client();
 await vm.runInContext(`(async()=>{
  const mouse={pointerId:1,pointerType:'mouse',button:0,buttons:1,clientX:80,clientY:60};
  const original=yaw;
  let attempts=0;
  view.requestPointerLock=()=>{attempts++;return Promise.reject({name:'SecurityError'});};
  view.onpointerdown(mouse);
  view.onpointerup(mouse);
  await Promise.resolve();
  resetMovementInput();
  view.onpointermove({...mouse,clientX:130,buttons:0});
  assert(yaw<original);
  const after=yaw;
  HUD.unlock();
  view.onpointermove({...mouse,clientX:210,buttons:0});
  assert.equal(yaw,after);
  view.onpointerdown(mouse);
  assert.equal(attempts,2);
  document.pointerLockElement=view;
  view.onpointerdown(mouse);
  view.onpointermove({...mouse,clientX:175,buttons:0});
  assert.equal(yaw,after);
 })()`,context);
});

test('Akçaray boards only at open doors, supports both directions, transfers and cancellation',()=>{
 vm.runInContext(`
  visit(1);
  const fevziye=scene.userData.akcaray;
  render(last+20);
  assert(!fevziye.platforms[1].open&&walkable(pos.x,pos.z));
  cityInteract();
  assert(!journey);
  cityInteract();
  const west=trams[1];
  west.time=.7;render(last+20);
  assert(!journey&&west.open===1);
  assert(fevziye.platforms[1].open);
  assert(fevziye.people.some(m=>m.root.visible));
  const passenger=fevziye.people[2],waitX=passenger.root.position.x;
  west.time=1.4;render(last+20);
  assert(passenger.root.position.x<waitX);
  west.time=2.04;render(last+20);
  assert(!passenger.root.visible&&!passenger.shadow.visible);
  west.time=3;render(last+20);
  assert(passenger.root.visible&&passenger.root.position.x>52);
  west.time=12;render(last+20);
  cityInteract();
  west.time=2;render(last+20);
  assert(journey?.tram&&journey.index===4&&journey.dir===-1);
  assert(!scene&&cabin&&Regions.current()==='bus');
  assert(!finishTransit());
  render(last+5200);
  assert(journey.arrived&&!$('tramNext').hidden);
  assert(finishTransit());
  assert(Regions.current()==='seka'&&!journey&&!cabin&&allowed(pos.x,pos.z));
  const service=scene.userData.transport,rail=scene.userData.akcaray;
  for(const p of rail.platforms){
   const x=p.x+p.nx*2.16,z=p.z+p.nz*2.16;
   assert(walkable(x,z));
   pos.set(x,.03,z);
   const v=p.vehicles[0],arrival=v.schedule.arrivals[p.index]-v.offset;
   for(const age of [-1,.8,2.3,4.2,5.5]){
    service.update(arrival+age);rail.update(.016,arrival+age);
    assert.equal(p.open,age>0&&age<5);
    assert.equal(v.open,p.open?1:0);
   }
  }
  for(const [u] of SekaTransit.stations){
   const x=u+13.8,z=SekaTransit.stopZ(x);
   for(let i=-30;i<=40;i++)assert(walkable(...SekaSpace.point(x,z+i/10)),'crossing '+u);
   assert(Sekapark.drivable(...SekaSpace.point(x,z)));
  }
  // Board at the first SEKA stop and continue to the city without loading
  // intermediate maps or duplicating the cabin.
  visit(26);render(last+20);
  assert(rail.atPlatform()&&$('action').textContent.includes('İzmit Çarşı'));
  const east=rail.platforms.find(p=>p.dir===1&&p.index===0);
  pos.set(east.x+2.2,.03,east.z);
  const v=east.vehicles[0],t0=v.schedule.arrivals[0]-v.offset+1;
  service.update(t0);rail.update(.02,t0);
  cityInteract();
  assert(journey?.tram&&journey.dir===1);
  const tramCabin=cabin;
  for(let i=0;i<3;i++){
   render(last+5100);
   assert(journey.arrived&&journey.index===i);
   $('tramNext').onclick();
   assert(!journey.arrived&&cabin===tramCabin);
  }
  render(last+5200);
  assert($('tramNext').hidden&&finishTransit());
  assert(Regions.current()==='city'&&!journey&&!bus33.boarded&&allowed(pos.x,pos.z));
  assert(!cabin&&scene.userData.akcaray);
  render(last+20);
 `,client());
});

test('SEKA projects its plan once at campus scale and preserves real vehicle dimensions and speed',()=>{
 vm.runInContext(`{
  visit(6);
  const {point,east,south,k,scale}=SekaSpace;
  const near=(a,b)=>assert(Math.abs(a-b)<.0005,a+' vs '+b);
  near(scale,.72);near(scale,World.scale);
  near(k,1.8);
  const [x,z]=point(612,-132);
  near(east(z),612);near(south(x),-132);
  const [a,b]=point(1012,268);
  near(a-x,720);near(z-b,720);
  for(const [i,[u,v]] of Sekapark.stops.entries()){
   const [x,z]=Sekapark.toWorld(i);
   near(east(z),u);near(south(x),v);
  }
  // The main hall's rendered shell must match the actual collision record.
  const hall=obstacleCells.get(cellAt(x,z)).find(o=>Math.abs(o.x-x)<.01&&Math.abs(o.z-z)<.01);
  near(hall.d*2,78*k);near(hall.w*2,30*k);near(hall.h,10.25*k);
  const transform=new T.Matrix4(),dimensions=new T.Vector3();
  let match=false;
  const batches=[];
  scene.traverseVisible(m=>{if(m.isInstancedMesh)batches.push(m)});
  for(const mesh of batches){
   if(!mesh.isInstancedMesh||mesh.geometry!==cube)continue;
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,transform);
    const m=transform.elements;
    if(Math.abs(m[12]-x)>.01||Math.abs(m[14]-z)>.01)continue;
    dimensions.setFromMatrixScale(transform);
    if(Math.abs(dimensions.x-hall.d*2)<.001&&Math.abs(dimensions.z-hall.w*2)<.001){
     near(dimensions.y,hall.h);match=true;
    }
   }
  }
  assert(match);
  const fleet=scene.userData.transport;
  fleet.update(0);
  const car=fleet.cars[0].root,first=car.position.clone();
  near(car.scale.x,1);near(car.scale.z,1);
  fleet.update(.01);
  near(first.distanceTo(car.position),.088);
  for(const train of [...fleet.trains,...fleet.trams]){
   const parts=train.parts,gap=fleet.trams.includes(train)?7:13;
   for(let i=1;i<parts.length;i++){
    assert(Math.abs(parts[i-1].position.distanceTo(parts[i].position)-gap)<.13);
   }
  }
 }`,client());
});

test('SEKA vehicles use a common clock, dwell on both tracks and clear the street and railway',()=>{
 vm.runInContext(`
  visit(6);
  const transit=scene.userData.transport,drive=activeDrive();
  assert.equal(drive.traffic,transit.cars);
  assert(transit.parked>=20&&transit.cars.length>=10);
  const snapshot=t=>{
   transit.update(t);
   return [...transit.cars.map(c=>c.root),...[...transit.trams,...transit.trains].flatMap(v=>v.parts)]
    .map(root=>[...root.position.toArray(),root.rotation.y]);
  };
  const synced=snapshot(1723456789.43);
  snapshot(1.2);
  assert.deepEqual(snapshot(1723456789.43),synced);
  const stops=[new Set(),new Set()],priorX=[-1,-1];
  const reps=[transit.trams.find(v=>v.dir===-1),transit.trams.find(v=>v.dir===1)];
  const bodies=[...new Set([...obstacleCells.values()].flat())];
  const train=transit.trains[0].parts[2];
  let travelled=0;
  for(let i=0;i<Math.ceil(reps[0].schedule.total*10);i++){
   transit.update(i*.1);
   for(const dir of [-1,1]){
    const root=transit.cars.find(c=>c.dir===dir).root,p=root.position;
    const u=SekaSpace.east(p.z);
    if(u>=-32&&u<=855){
     assert(drive.clear(p.x,p.z,root.rotation.y),'road '+u);
     assert(transit.carAt(p.x,p.z)&&drive.vehicleAt(p.x,p.z,root.rotation.y));
    }
   }
   for(const [j,vehicle] of reps.entries()){
    const x=SekaSpace.east(vehicle.parts[1].position.z);
    if(x>=-35&&x<=858&&x===priorX[j])stops[j].add(Math.round(x));
    priorX[j]=x;
   }
   for(const root of [train,reps[0].parts[1],reps[1].parts[1]]){
    const p=root.position,x=SekaSpace.east(p.z);
    if(x< -35||x>858)continue;
    if(root===train)travelled++;
    assert(Sekapark.drivable(p.x,p.z)&&transit.railAt(p.x,p.z));
    const b=World.box(p.x,p.z,root===train?2.65:2.22,root===train?13:7,root.rotation.y);
    for(const a of bodies){
     if(Math.abs(p.x-a.x)>a.w+b.ex||Math.abs(p.z-a.z)>a.d+b.ez)continue;
     assert(World.gap(b,World.box(a.x,a.z,a.w*2,a.d*2))>=0,'rail '+x);
    }
   }
  }
  for(const set of stops)assert.deepEqual([...set].sort((a,b)=>a-b),[70,232,402,705]);
  assert(travelled>300);
 `,client());
});

test('Sekapark car can start at all map stops and uses the shared driving controls',()=>{
 const context=client();
 vm.runInContext(`
  for(let i=0;i<Sekapark.stops.length;i++){
   visit(i+6);
   toggleDrive();
   const drive=activeDrive();
   assert(drive.driving,Sekapark.stops[i][2]);
   const start=pos.clone();
   keys.add('KeyW');keys.add('ShiftLeft');
   for(let j=0;j<24;j++)drive.step(.03);
   assert(pos.distanceTo(start)>1,Sekapark.stops[i][2]);
   toggleCamera();assert(drive.inside);
   visit(i===Sekapark.stops.length-1?0:6);
   assert(!drive.driving&&player.root.visible&&camera.fov===59);
  }
 `,context);
});

test('SEKA raised lawns, coastal paths and both curved piers match ground and collision geometry',()=>{
 vm.runInContext(`
  visit(6);
  for(const [kind,pts] of sekaWays)if(kind==='road'){
   for(let j=1;j<pts.length;j++){
    const [u,v]=pts[j-1],[x,z]=pts[j];
    for(let i=0;i<=10;i++)assert.equal(elevation(...SekaSpace.point(u+(x-u)*i/10,v+(z-v)*i/10)),.03);
   }
  }
  for(const [u,v] of [[279,-15],[118,-35],[298,-54],[333,-36],[367,-24],[417,-29]])assert(elevation(...SekaSpace.point(u,v))>1);
  for(const [x,z,r,a,span] of [[288.3,32,12,3.33,-2.46],[373.6,20.9,23.2,-.41,1.52]]){
   for(let i=0;i<100;i++){
    const u=x+r*Math.cos(a+span*i/100),v=z+r*Math.sin(a+span*i/100);
    assert(walkable(...SekaSpace.point(u,v)));
    if(i>10)assert(!Sekapark.drivable(...SekaSpace.point(u,v)));
   }
   assert(!walkable(...SekaSpace.point(x,z+3)));
  }
  assert(!walkable(...SekaSpace.point(372,6)));
  assert(walkable(...SekaSpace.point(367,6)));
 `,client());
});

test('SEKA activities keep stable IDs, sample unobstructed routes and recover after an impact',()=>{
 vm.runInContext(`
  visit(6);render(last+30);
  const drive=activeDrive(),roles=new Set();
  assert.equal(drive.people.length,80);
  drive.people.forEach((a,i)=>{
   assert.equal(a.netId,i);
   if(a.activity)roles.add(a.activity.kind);
   if(!a.track)return;
   for(let n=0;n<600;n++){
    const p=a.track(n*.2);
    assert(walkable(p.x,p.z),'Blocked actor '+i);
   }
   const {x,z}=a.track(12.5);
   a.track(40);
   assert.equal(a.track(12.5).x,x);assert.equal(a.track(12.5).z,z);
  });
  for(const role of ['skate','fish','volley','football','tennis','basket','photo','run'])assert(roles.has(role));
  const a=drive.people.find(a=>a.activity?.kind==='skate');
  visit(16);Sekapark.update(.02,10);
  assert(a.activity.item.visible);
  const {x,z}=a.model.root.position;
  a.fall={x,z,dx:1,dz:0,elapsed:0};
  Sekapark.update(.05,10.05);
  assert(!a.activity.item.visible);
  for(let n=2;n<=72;n++)Sekapark.update(.05,10+.05*n);
  assert(!a.fall&&a.activity.item.visible);
  assert.equal(a.model.root.position.x,a.track(13.6).x);
 `,client());
});

test('SEKA driving hides the walking instances and restores the walker after leaving the cabin',()=>{
 vm.runInContext(`
  visit(6);render(last+16);
  const drive=activeDrive();
  assert.equal(drive.people.length,80);
  assert(!drive.vehicle);
  toggleDrive();render(last+16);
  const seat=drive.vehicle.seats[0];
  assert(!player.root.visible&&!player.shadow.visible&&seat.mount.visible&&seat.model.head.visible);
  // A visibility flag alone used to leave every part of the on-foot avatar in the GPU batch.
  const count=()=>{
   updateActors();
   return scene.children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:0),0);
  };
  const hidden=count();
  player.root.visible=true;
  assert(count()>hidden+10);
  player.root.visible=false;
  assert.equal(count(),hidden);
  toggleCamera();render(last+16);
  assert(!seat.model.head.visible&&!player.root.visible);
  toggleDrive();render(last+16);
  assert(!drive.driving&&player.root.visible&&player.shadow.visible&&!drive.vehicle.root.visible);
  assert(walkable(pos.x,pos.z));
  toggleCamera();toggleDrive();render(last+16);
  assert(drive.inside&&!seat.model.head.visible);
  toggleDrive();
  assert(firstPerson&&player.root.visible&&!player.shadow.visible);
 `,client());
});

test('SEKA real promenade walkers yield to impact, land, stand and smoothly rejoin the timed path',()=>{
 vm.runInContext(`
  visit(6);render(last+20);
  const drive=activeDrive();
  for(const sign of [1,-1]){
   const actor=drive.people.find(a=>{
    if(!a.promenade||a.cooldown>0)return false;
    const {x,z}=a.model.root.position;
    return walkable(x,z)&&[0,1,2,3,4,5].every(d=>drive.clear(x,z-d,0))&&
      drive.pedestrianAt(x,z-2.3,0,1)===a;
   });
   assert(actor);
   const p=actor.model.root.position;
   drive.enter({x:p.x,z:p.z-2.55,angle:sign>0?0:pi});
   drive.speed=sign*7;
   render(last+50);
   assert(actor.fall&&drive.speed*sign>6);
   const {x,z}=actor.fall;
   for(let i=0;i<13;i++)render(last+50);
   assert(actor.model.body.position.y<-.6&&actor.model.limbs[0].leg.rotation.x<-1);
   const distance=Math.hypot(p.x-x,p.z-z);
   assert(distance>=2&&distance<=3&&walkable(p.x,p.z));
   drive.reset();
   for(let i=0;i<55;i++)render(last+50);
   assert(!actor.fall&&actor.cooldown>0);
   assert(actor.model.body.position.y>-.1);
   const sample=actor.track(time);
   assert(Math.hypot(sample.x-p.x,sample.z-p.z)<.001);
  }
 `,client());
});

test('Two game clients share seats, impact playback and dismount through the real sync endpoint',async t=>{
 const {once}=require('node:events');
 let now=10000;
 // Scene construction in this test runs on the same thread as Node's load monitor.
 const clients=[client(),client()];
 for(const context of clients)vm.runInContext('visit(6)',context);
 const server=require('./server').createServer(()=>now);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 async function connect(name){
  const context=clients.shift(),run=code=>vm.runInContext(code,context);
  let done;
  Object.assign(context,{
   location:{protocol:'http:'},URL,AbortSignal,performance:{now:()=>now},
   fetch:(url,options)=>fetch(base+url,options),clearTimeout:fake,
   setTimeout:(callback,delay)=>{if(delay===70||delay>=1500)done(delay);}
  });
  // Advance polls explicitly while retaining the game's request, delta and rendering logic.
  async function poll(code='Online.refresh()'){
   const ready=new Promise(resolve=>{done=resolve;});
   run(code);
   assert.equal(await ready,70,run("$('connectionStatus').textContent"));
   await new Promise(resolve=>setImmediate(resolve));
  }
  run(`
   const originalElement=document.createElement;
   document.createElement=()=>{const e=originalElement();e.style.setProperty=()=>{};return e;};
   $('joinTitle').focus=()=>{};
   $('playerNames').parentElement={scrollTop:0};
   $('worldChatLog').children=[];
   Online.init(()=>{});
   $('playerName').value='${name}';
  `);
  await poll("$('joinForm').onsubmit({preventDefault(){}})");
  delete context.location;
  return {run,poll};
 }
 const a=await connect('Ada'),b=await connect('Can');
 // Both clients see the same emote, throw and impact. Aim along an open path at spawn.
 await a.poll("Social.choose(2)");await b.poll();
 b.run("assert.equal([...Online.targets()][0].dance,2);render(last+20)");
 const [ax,ay,az,angle]=a.run(`(()=>{
  const a=Array.from({length:16},(_,i)=>i*pi/8).find(a=>[.45,.8,1.1,1.4,1.7,2,2.3,2.6,2.9,3].every(r=>allowed(pos.x+Math.sin(a)*r,pos.z+Math.cos(a)*r)));
  assert(Number.isFinite(a));yaw=a-pi;
  return [pos.x+3*Math.sin(a),pos.y,pos.z+3*Math.cos(a),a];
 })()`);
 b.run('pos.set('+ax+','+ay+','+az+')');
 await b.poll();await a.poll();await a.poll('Social.toss()');await b.poll();
 b.run("assert.equal([...Online.targets()][0].dance,undefined)");
 now+=260;
 for(const client of [a,b])client.run("render(last+20);assert(scene.children.some(m=>m.isInstancedMesh&&m.count===6&&m.geometry.type==='IcosahedronGeometry'))");
 now+=350;
 await a.poll();await b.poll();
 a.run("assert.match($('tomatoResult').textContent,/İsabet/)");
 b.run("assert.match($('tomatoResult').textContent,/Domates/)");
 for(const campus of [false,true]){
  if(campus){
   await a.poll('switchCampus()');await b.poll('switchCampus()');
  }
  a.run('toggleDrive();assert(activeDrive().driving)');
  await a.poll();
  const [x,y,z]=a.run('pos.toArray()');
  b.run(`pos.set(${x+2.5},${y},${z})`);
  await b.poll();
  b.run('render(last+20);Online.mount()');
  await b.poll();await a.poll();
  b.run('render(last+20);assert(Online.riding()&&!player.root.visible);toggleCamera();render(last+20);assert(activeDrive().inside)');
  a.run('render(last+20);assert(activeDrive().vehicle.seats[1].mount.visible)');
  a.run(`{
   const d=activeDrive(),p=d.people[0].model.root.position;
   p.set(pos.x,pos.y,pos.z);d.speed=9;d.sit(d.people[0]);assert(d.people[0].fall);
  }`);
  await a.poll();await b.poll();
  now+=750;
  b.run('render(last+20);assert(activeDrive().people[0].model.body.position.y<-.6)');
  b.run('Online.dismount();assert(!Online.riding()&&player.root.visible&&camera.fov===59)');
  await b.poll();await a.poll();
  a.run('render(last+20);assert(!activeDrive().vehicle.seats[1].mount.visible);leaveVehicle()');
 }
 // Exercise the host controls and the viewer through two actual sync loops.
 for(const peer of [a,b])peer.run(`
  campusMove(Umuttepe.destinations.find(place=>place.id==='amfi'));
  window.location=globalThis.location={origin:'http://localhost'};
  Cinema.init();delete globalThis.location;
 `);
 a.run("cityInteract();assert(Cinema.seated());$('cinemaURL').value='https://youtu.be/abcde123456'");
 await a.poll("$('cinemaForm').onsubmit({preventDefault(){}})");
 await b.poll();
 b.run(`
  render(last+20);assert(Online.nearby().some(s=>s.sitting));
  Cinema.open();assert.match($('nowShowing').textContent,/Ada/);
  assert($('cinemaTimeline').hidden);
 `);
 a.run("Cinema.open();assert(!$('cinemaTimeline').hidden)");
 await a.poll("$('cinemaPause').onclick()");
 await a.poll("$('cinemaNext').onclick()");
 await b.poll();
 b.run("Cinema.open();assert.match($('nowShowing').textContent,/Duraklatıldı/)");
 assert.equal(b.run('Cinema.request().cinemaVersion'),a.run('Cinema.request().cinemaVersion'));
 a.run("cityInteract();assert(!Cinema.seated())");
 await a.poll("$('cinemaPause').onclick()");
 await b.poll();
 b.run("Cinema.open();assert.match($('nowShowing').textContent,/Yayında/);assert(!Online.nearby().some(s=>s.sitting))");
 // The quick return from campus restores SEKA before the first network snapshot.
 await a.poll('switchCampus()');await b.poll('switchCampus()');
 for(const peer of [a,b])peer.run(`
  assert(Regions.current()==='seka'&&activeDrive().people.length===80);
  assert(activeDrive().people[0].fall);
  render(last+20);
 `);
 await a.poll('visit(0)');
 await b.poll();
 a.run("toggleDrive();assert(!activeDrive()&&player.root.visible&&Online.traffic().city)");
 b.run("assert(!Online.nearby().length&&!Online.traffic())");
 // Exercise the real session delta stream, not a local vehicle mock.
 await b.poll('visit(0)');
 await a.poll('Flight.toggle()');
 await b.poll();
 b.run('render(last+20);assert([...Online.targets()].some(p=>p.air&&p.landed))');
 const heli=a.run('pos.toArray()');
 b.run('pos.set('+heli.join(',')+')');
 await b.poll('Flight.toggle()');await a.poll();
 b.run("assert(Flight.active()&&Flight.request()&&!player.root.visible)");
 a.run("keys.add('Space');for(let i=0;i<70;i++)Flight.step(.05,false);keys.clear()");
 await a.poll();await b.poll();
 b.run('for(let i=0;i<15;i++)Flight.step(.05,false);assert(pos.y>10)');
 await a.poll("Flight.go('seka')");await b.poll();
 await b.poll('render(last+20)');
 b.run("assert(Regions.current()==='seka'&&Flight.active()&&pos.y>15)");
 await a.poll();await b.poll();
 await b.poll("AirTools.choose(2)");await a.poll();
 b.run("Flight.step(.04,false);assert($('airStats').textContent.includes('Sol minigun'))");
 now+=510;
 await b.poll("AirTools.choose(0)");await a.poll();
 await a.poll("AirTools.choose(2)");await b.poll();await a.poll();
 a.run("Flight.step(.04,false);assert(Flight.request()&&$('airStats').textContent.includes('Sol minigun'))");
 b.run("Flight.step(.04,false);assert(Flight.pose().air&&!Flight.request()&&pos.y>15)");
 a.run("Flight.disconnect();for(let i=0;i<140&&Flight.active();i++)Flight.step(.05,false);assert(!Flight.active()&&player.root.visible&&pos.y<2)");

});

test('SEKA place pins, lawn steps and upper-floor library stay accessible',()=>{
 vm.runInContext(`
  visit(6);render(last+24);
  drawAtlas(true);
  const start=Sekapark.firstPlace+6;
  assert.equal(SekaPlaces.stops.length,11);
  for(const [i,[u,v,name]] of SekaPlaces.stops.entries()){
   const [x,y]=atlasPins[start+i];
   const hit=atlasPins.findIndex(([a,b,w])=>w?Math.abs(x-a)<w&&Math.abs(y-b)<16:Math.hypot(a-x,b-y)<21);
   assert.equal(hit,start+i,name);
   visit(start+i);render(last+24);
   assert.equal(Sekapark.location(pos.x,pos.z),name);
   assert(allowed(pos.x,pos.z),name);
  }
  const door=pos.clone();
  assert(!$('action').hidden&&$('action').textContent.includes('Kütüphane'));
  cityInteract();render(last+24);
  assert(SekaPlaces.inside(pos));
  assert(SekaPlaces.cameraClear(camera.position.x,camera.position.z,camera.position.y));
  assert.equal(activeDrive().button.style.visibility,'hidden');
  toggleDrive();assert(!activeDrive().driving);
  const before=pos.clone();
  keys.add('KeyW');
  for(let i=0;i<40;i++)render(last+25);
  keys.clear();
  assert(pos.x<before.x-2&&pos.y===SekaPlaces.floor);
  assert(!allowed(pos.x,pos.z+3)); // reading table
  assert(!allowed(pos.x-6,pos.z)); // north wall
  cityInteract();render(last+24);
  assert(pos.distanceTo(door)<.001&&allowed(pos.x,pos.z));
  assert.equal(activeDrive().button.style.visibility,'');
  const ray=new T.Raycaster(vec(),vec(0,-1,0),0,4);
  scene.updateMatrixWorld(true);
  const lawns=[];
  scene.traverseVisible(m=>{if(m.geometry?.attributes.color&&m.material.vertexColors&&!m.isInstancedMesh)lawns.push(m)});
  for(let j=0;j<6;j++){
   const [x,z]=SekaSpace.point(130.17,-102+8.1+j*2.2);
   const y=elevation(x,z);
   assert(Math.abs(y-(.03+.27*(j+1)))<.001&&walkable(x,z));
   ray.ray.origin.set(x,3,z);
   assert(ray.intersectObjects(lawns,false).some(hit=>Math.abs(hit.point.y-y)<.001));
  }
  visit(start+10);cityInteract();assert(SekaPlaces.inside(pos));
  visit(0);render(last+24);
  assert.equal(Regions.current(),'city');
  assert.equal(pos.y,elevation(pos.x,pos.z));
 `,client());
});

test('SEKA facade doors, halls, experiment, KOBİS and east landing',()=>{
 vm.runInContext(`
  visit(6);render(last+16);drawAtlas(true);
  const explore=scene.userData.explore;
  const start=6+Sekapark.stops.length-SekaExplore.stops.length;
  for(let i=0;i<4;i++){
   const [x,y]=atlasPins[start+i];
   assert.equal(atlasPins.findIndex(([u,v,r])=>r?Math.abs(u-x)<r&&Math.abs(v-y)<16:Math.hypot(u-x,v-y)<21),start+i);
  }
  for(const x of [595.125,602.625,625.125]){
   // Empty portico in front of the actual entrance. Nothing blocks the columns' midpoint.
   for(let j=0;j<=35;j++)assert(walkable(...SekaSpace.point(x,-112.3-j*.1)));
   assert(!walkable(...SekaSpace.point(x,-116.4)));
  }
  for(let i=0;i<3;i++){
   visit(start+i);render(last+20);
   const outside=pos.clone();
   assert(explore.hint(pos).includes('Gir'));
   cityInteract();render(last+20);
   const hall=explore.indoor(pos);
   assert(hall&&hall.root.visible&&allowed(pos.x,pos.z));
   assert(hall.cameraClear(camera.position.x,camera.position.z,camera.position.y));
   toggleDrive();assert(!activeDrive().driving);
   assert(!allowed(hall.cx+16,hall.cz));
   if(i===1){
    pos.set(hall.cx-2,hall.floor,hall.cz);
    assert(allowed(pos.x,pos.z)&&explore.hint(pos).includes('döndür'));
    cityInteract();render(last+34);assert(hall.experiment.wheel.rotation.z>0);
    cityInteract();assert(!hall.experiment.spinning);pos.x=hall.cx+6;
   }
   cityInteract();render(last+20);
   assert(pos.distanceTo(outside)<.001&&!hall.root.visible);
   cityInteract();assert.equal(explore.indoor(pos),hall);
   cityInteract();
  }
  visit(start+3);render(last+20);
  cityInteract();assert(explore.riding);toggleDrive();assert(!activeDrive().driving);
  const begin=pos.clone();
  keys.add('KeyS');for(let n=0;n<12;n++)render(last+40);keys.clear();
  assert(pos.distanceTo(begin)>2.9);
  cityInteract();assert(!explore.riding);
  visit(start+3);cityInteract();assert(explore.riding);visit(6);assert(!explore.riding);
  for(let u=666;u<=690;u+=.25)assert(walkable(...SekaSpace.point(u,-2)),u);
  assert(!walkable(...SekaSpace.point(679,2)));
  assert(elevation(...SekaSpace.point(234,-22.5))<0);
 `,client());
});

test('All three map tabs preview destinations and transfer only after selection',async()=>{
 const context=client();
 await vm.runInContext(`
  const queueMicrotask=fn=>Promise.resolve().then(fn);
  document.querySelectorAll=()=>[]; // campus data already installed by the test client
  (async()=>{
   for(const id of ['places','campusPlan']){
    const d=$(id);
    d.showModal=()=>{d.open=true};
    d.close=()=>{d.open=false;queueMicrotask(()=>d.onclose?.())};
   }
   visit(6);render(last+20);
   const park=scene,drive=$('drive').onclick;
   showPlaces(true);await $('atlasCampus').onclick();
   assert($('campusPlan').open&&!$('places').open&&scene===park);
   assert.equal(Regions.current(),'seka');
   assert(!Umuttepe&&!campusScene&&$('kouMark').hidden);
   $('kouCity').onclick();await Promise.resolve();
   assert($('places').open&&!$('campusPlan').open);
   assert.equal($('atlasTitle').textContent,'İzmit Çarşı');
   assert.equal($('drive').onclick,drive);
   await $('atlasCampus').onclick();
   $('kouGo').onclick();await Promise.resolve();render(last+20);
   assert.equal(Regions.current(),'campus');
   assert(!$('kouMark').hidden&&Umuttepe.allowed(pos.x,pos.z));
   showPlaces(true);$('kouSeka').onclick();
   assert.equal($('atlasTitle').textContent,'Sekapark');
   assert.equal(Regions.current(),'campus');
   visit(6);render(last+20);
   assert.equal(Regions.current(),'seka');
   assert(!Umuttepe&&allowed(pos.x,pos.z));
  })()
 `,context);
 assert(!fs.readFileSync('izmit.html','utf8').includes('campusPreview'));
});

test('All five dances animate and clear on foot, and tomatoes work in every region',()=>{
 vm.runInContext(`
  for(const moveTo of [()=>{},()=>visit(6),()=>switchCampus()]){
   moveTo();render(last+20);
   const signatures=new Set();
   for(let i=1;i<=5;i++){
    Social.choose(i);render(last+60);render(last+60);
    assert.equal(Social.dance(),i);
    assert(player.socialPose);
    signatures.add(player.limbs[1].arm.rotation.toArray().join());
    keys.add('KeyW');render(last+20);keys.clear();
    assert(!Social.dance()&&!player.socialPose);
    assert.equal(player.head.rotation.x,0);assert.equal(player.limbs[0].arm.rotation.z,0);
   }
   assert.equal(signatures.size,5);
   Social.toss();render(last+60);render(last+60);render(last+60);
   const parent=campusActive?campusScene:scene;
   const fruit=parent.children.find(m=>m.isInstancedMesh&&m.count===6&&m.geometry.type==='IcosahedronGeometry');
   assert(fruit&&fruit.visible);
   for(let i=0;i<35;i++)render(last+60);
   assert(!fruit.visible);
  }
 `,client());
});

test('Amphitheatre seats, music and shared playback survive pauses, late entry and drift',async()=>{
 const context=client(),run=code=>vm.runInContext(code,context);
 run(`
  switchCampus();
  const amph=Umuttepe.destinations.find(b=>b.id==='amfi');
  campusMove(amph);render(last+25);
  assert.equal(song.volume,0);assert(song.muted);
  assert.equal($('cinemaControls').hidden,false);
  const tv=campusScene.userData.cinema;
  pos.copy(tv.surface.position).addScaledVector(tv.normal,65);
  assert(!Cinema.near());
  camera.position.copy(pos);camera.lookAt(tv.surface.position);
  Cinema.draw();assert(song.muted);assert($('cinemaControls').hidden);
  camera.lookAt(pos.clone().add(tv.normal));Cinema.draw();assert(!song.muted);
  campusMove(amph);render(last+25);
  assert.match($('action').textContent,/Otur/);
  const spot=Cinema.seat();
  assert(spot&&amph.audience.every(([x,z])=>Math.hypot(x-spot[0],z-spot[1])>=.75));
  const other=amph.findSeat(pos.x,pos.z,[{sitting:true,x:spot[0],z:spot[1]}]);
  assert(!other||Math.hypot(other[0]-spot[0],other[1]-spot[1])>=.75);
  cityInteract();render(last+25);
  assert(Cinema.seated());assert.match($('action').textContent,/Kalk/);
  assert.equal(player.body.position.y,-.63);
  assert.equal(player.limbs[0].leg.rotation.x,-pi/2);
  toggleDrive();assert(!activeDrive().driving);
  cityInteract();assert(!Cinema.seated());
  assert.equal(player.limbs[0].leg.rotation.z,0);
  cityInteract();assert(Cinema.seated());
  keys.add('KeyW');render(last+25);keys.clear();assert(!Cinema.seated());
  cityInteract();assert(Cinema.seated());
 `);
 let ms=15000;
 Object.assign(context,{performance:{now:()=>ms},location:{origin:'http://localhost'},setTimeout:fake,clearTimeout:fake});
 await run(`(async()=>{
  Online.clock=()=>performance.now()/1000;
  window.YT={Player:class {
   constructor(node,{events}){window.screenPlayer=this;this.events=events;this.state=-1;this.at=0;}
   getDuration(){return 120;}getCurrentTime(){return this.at;}
   getPlayerState(){return this.state;}
   mute(){this.muted=true;}unMute(){this.muted=false;}isMuted(){return this.muted;}
   setVolume(v){this.volume=v;}getVolume(){return this.volume;}destroy(){}
   seekTo(t){this.at=t;}
   playVideo(){this.state=1;this.events.onStateChange({data:1});}
   pauseVideo(){this.state=2;this.events.onStateChange({data:2});}
  }};
  Cinema.init();
  const settings=$('cinemaDialog');
  settings.showModal=()=>settings.open=true;
  settings.close=()=>settings.open=false;
  $('cinemaMenu').onclick();assert(settings.open);
  $('cinemaClose').onclick();assert(!settings.open);
  window.broadcast={video:'abcde123456',owner:7,id:1,at:0,offset:0,paused:false};
  Cinema.receive({uid:8,cinemaVersion:1,show:window.broadcast});
  $('cinemaWatch').onclick();Cinema.beforeRender();Cinema.draw();
  await Promise.resolve();
  const p=window.screenPlayer;p.events.onReady({target:p});
  assert.equal(p.at,15);assert.equal(p.state,1);
 })()`);
 ms+=3000;
 run(`
  const screenPlayer=window.screenPlayer;
  Cinema.draw();assert.equal(screenPlayer.at,18);
  Cinema.receive({uid:8,cinemaVersion:2,show:{...window.broadcast,paused:true,offset:12,at:18}});
  Cinema.draw();assert.equal(screenPlayer.at,12);assert.equal(screenPlayer.state,2);
  assert.equal(Cinema.request().cinema,undefined);
  assert(song.muted);
 `);
 ms+=5000;
 run(`
  Cinema.draw();assert.equal(screenPlayer.at,12);
  Cinema.receive({uid:7,cinemaVersion:3,show:{...window.broadcast,offset:48,at:21}});
  Cinema.draw();assert.equal(screenPlayer.at,50);assert.equal(screenPlayer.state,1);
  assert.equal(window.screenPlayer,screenPlayer);
  screenPlayer.state=3;
 `);
 ms+=4500;
 run(`
  Cinema.draw();assert.equal(screenPlayer.at,50);
  screenPlayer.state=1;
 `);
 ms+=500;
 run(`
  Cinema.draw();assert.equal(screenPlayer.at,55);
  $('cinemaMenu').onclick();Cinema.draw();
  assert($('cinemaDialog').open&&$('cinemaControls').hidden);
  assert(!$('cinemaTimeline').hidden&&!$('cinemaExit').hidden);
  assert.equal(screenPlayer.state,1);
  $('cinemaAudio').onclick();assert(!screenPlayer.isMuted());
  $('cinemaVolume').oninput({target:{value:'42'}});
  assert.equal(screenPlayer.getVolume(),42);assert.equal($('cinemaLevel').textContent,'%42');
  $('cinemaAudio').onclick();assert(screenPlayer.isMuted());
  assert.equal(Cinema.request().cinema,undefined);
  $('cinemaPause').onclick();
  const cmd=Cinema.request().cinema;
  assert(cmd.paused&&cmd.offset===55&&cmd.version===3);
  Cinema.receive({uid:7,cinemaAck:{seq:cmd.seq},cinemaVersion:4,show:{...window.broadcast,paused:true,offset:55,at:28}});
  $('cinemaPin').onchange({target:{checked:true}});Cinema.draw();
  assert(Cinema.pinned()&&!Cinema.watching()&&!$('cinemaDialog').open);
  campusMove(Umuttepe.stop);Cinema.draw();
  assert(!$('screenProjection').hidden&&!$('cinemaControls').hidden);
  Cinema.leaveCampus();campusActive=false;Cinema.draw();
  assert(Cinema.request().cinemaFollow&&Cinema.pinned());
  Cinema.receive({uid:7,cinemaVersion:5,show:{...window.broadcast,offset:15,at:28}});
  Cinema.draw();assert.equal(screenPlayer.at,15);assert.equal(screenPlayer.state,1);
  $('cinemaMenu').onclick();assert($('cinemaTimeline').hidden&&$('cinemaForm').hidden);
  $('cinemaPin').onchange({target:{checked:false}});
  assert(!Cinema.pinned()&&$('screenProjection').hidden&&$('cinemaControls').hidden&&!song.muted);
  campusActive=true;campusMove(amph);Cinema.draw();
  assert(!Cinema.watching()&&!$('cinemaDialog').open&&!$('cinemaControls').hidden);
  $('cinemaMenu').onclick();campusMove(Umuttepe.stop);Cinema.draw();
  assert(!$('cinemaDialog').open&&$('cinemaControls').hidden);
  $('cinemaMenu').onclick();assert(!$('cinemaDialog').open);
 `);
 delete context.location;
 run(`render(last+25);assert(!Cinema.seated());assert(!song.muted);assert.equal(song.volume,.29);`);
});

test('Helicopter takeoff, hover, caps, rooftop and transfer across all three open maps',()=>{
 vm.runInContext(`
  assert(walkable(-120,-780)&&walkable(50,-52)&&walkable(91,-55));
  Flight.toggle();assert(Flight.active()&&!player.root.visible&&Flight.pose().landed);
  const stepFlight=(n,...codes)=>{
   keys.clear();codes.forEach(code=>keys.add(code));
   for(let i=0;i<n;i++)Flight.step(.05,false);
  };
  stepFlight(70,'Space');assert(pos.y>16);
  Flight.toggle();assert(Flight.active());
  stepFlight(70);const hover=pos.clone();stepFlight(35);
  assert(pos.distanceTo(hover)<.02);
  const roof=[...obstacleCells.values()].flat().find(b=>b.h>10&&b.w>3&&b.d>3);
  assert(roof&&Airfield.surface(roof.x,roof.z)>=roof.h);
  stepFlight(380,'ShiftLeft','Space');assert.equal(pos.y,250);
  stepFlight(75,'KeyW','KeyD','ShiftLeft');
  assert(Flight.pose().speed>49&&Flight.pose().speed<=50);
  toggleCamera();render(last+20);assert(camera.position.distanceTo(pos)<3);
  toggleCamera();
  Flight.go('campus');render(last+20);
  assert(campusActive&&Umuttepe.allowed(2500,3100)&&Umuttepe.carClear(World.carBox(2600,3000,0),[]));
  assert(pos.y>Umuttepe.alt(pos.x,pos.z)+20&&!player.root.visible);
  Flight.go('seka');render(last+20);
  assert.equal(Regions.current(),'seka');
  assert(Sekapark.drivable(...SekaSpace.point(960,-300)));
  stepFlight(95,'ControlLeft');assert(Flight.pose().landed);
  Flight.toggle();assert(!Flight.active()&&player.root.visible&&allowed(pos.x,pos.z));
  assert.equal(camera.far,245*HUD.viewRatio());
 `,client());
});
test('Extra crowds, look steering and non-damaging aircraft effects in each region',()=>{
 vm.runInContext(`
  for(const zone of ['city','seka','campus']){
   if(Regions.current()!==zone)Regions.change(zone);
   render(last+20);
   const w=StreetLife.impacts();
   assert.equal(w.extra.length,w.people.length);
   assert(w.extra.every(a=>a.line&&a.model.root.visible));
   assert(w.extra.filter(a=>a.model.root.position.distanceTo(pos)<50).length>=9);
   Flight.toggle();assert(Flight.active());
   const old=Flight.pose().angle;
   yaw+=.83;
   for(let i=0;i<25;i++)Flight.step(.04,false);
   assert(Math.cos(Flight.pose().angle-old-.83)>.999);
   const p=w.people.find(a=>!a.seated&&!a.onBoard&&a.model.root.visible);
   const q=p.model.root.position,save=q.clone();
   const fire=(index,t)=>{
    Flight.switchSeat(index);Flight.step(.04,false);
    const axis=Flight.pose().angle+AirTools.side(index)*pi/2;
    const u=Math.sin(axis),v=Math.cos(axis);
    const dist=index===0?4:1.9;
    q.set(pos.x+u*dist,pos.y,pos.z+v*dist);
    camera.position.set(q.x-u*1.2,q.y+.98,q.z-v*1.2);
    camera.lookAt(q.x,q.y+.98,q.z);
    AirTools.trigger(true);Flight.update(.02,t);AirTools.trigger(false);
   };
   fire(1,10);assert(!p.fall);
   for(const i of [0,2,3]){
    fire(i,20+i*5);
    assert(p.fall,zone+' seat '+i);
    assert(Number.isFinite(p.fall.dx+p.fall.dz));
    assert(p.fall.wait>0);
    assert.equal(w.recover(p,.01),false);
    assert.equal(p.fall.elapsed,0);
    w.recover(p,.6);
    assert(p.model.body.position.y<-.5);
    w.recover(p,3);assert(!p.fall);p.cooldown=0;
   }
   q.copy(save);
   Flight.switchSeat(0);Flight.toggle();assert(!Flight.active());
  }
 `,client());
});

test('Air effects distinguish misses and impacts, reuse particles and release region resources',()=>{
 vm.runInContext(`
  const launch=(at,seat,kind)=>{
   AirFX.spawn(scene,{seat,at,kind,sx:0,sy:6,sz:-35,x:0,y:0,z:-60},vec(0,6,-35));
   return at+World.airTime(seat,Math.hypot(6,25));
  };
  const effect=()=>scene.getObjectByName('Uçuş efektleri');
  const shot=launch(1,0,'ground');
  AirFX.frame(scene,1.09,false);
  const batch=effect(),rocket=scene.getObjectByName('Roket');
  assert(rocket.visible&&batch.visible);
  const first=rocket.position.clone();
  AirFX.frame(scene,1.16,false);
  assert(rocket.position.z<first.z);
  AirFX.frame(scene,shot+.14,false);
  assert(!rocket.visible&&batch.geometry.instanceCount>30);
  for(const attribute of ['centerSize','stretch','tint']){
   assert(batch.geometry.getAttribute(attribute).array.every(Number.isFinite));
  }
  AirFX.frame(scene,shot+3,false);assert(!batch.visible);
  const dry=launch(6,2,'miss');
  AirFX.frame(scene,dry+.13,false);assert(batch.visible);
  const haze=batch.geometry.instanceCount;
  const wet=launch(8,3,'water');
  AirFX.frame(scene,wet+.13,true);
  assert(effect()===batch&&batch.geometry.instanceCount>haze);
  const second=launch(10,0,'wall');
  AirFX.frame(scene,10.1,false);
  assert.equal(scene.getObjectByName('Roket'),rocket);
  assert.equal(scene.children.filter(m=>m.name==='Roket').length,1);
  AirFX.dispose();assert(!effect()&&!rocket.parent);
 `,client());
});
