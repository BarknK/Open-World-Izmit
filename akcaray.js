'use strict';
// One platform controller for Fevziye and SEKA. Stop indices increase eastwards.
// The two scenes keep their own timetables and publish only arrival/door times.
const Akcaray=(()=>{
 const city=4,names=[...SekaTransit.stations.map(s=>s[1]),'Fevziye'];
 const stopName=i=>i===city?'İzmit Çarşı · Fevziye':names[i];
 const lastStop=dir=>dir>0?city:0;
 function start(from,index,dir){
  if(index===lastStop(dir))return null;
  return {tram:true,from,index,dir,elapsed:0,arrived:false};
 }
 function exit(t){
  if(!t.arrived)return false;
  const i=t.index+t.dir;
  return Regions.change(i===city?'city':'seka',()=>{
   const platform=scene.userData.akcaray.platforms.find(p=>p.index===i&&p.dir===t.dir);
   const x=platform.x+platform.nx*2.16,z=platform.z+platform.nz*2.16;
   pos.set(x,elevation(x,z),z);
   yaw=Math.atan2(platform.nx,platform.nz);
   player.root.rotation.y=pi+yaw;
   pitch=firstPerson?.02:.16;
   resetMovementInput();
  });
 }
 function proceed(t){
  if(!t.arrived||t.index+t.dir===lastStop(t.dir))return;
  t.index+=t.dir;
  t.elapsed=0;t.arrived=false;
  display(t);
 }
 function display(t){
  const i=t.index+t.dir,gar=Math.max(i,t.index)===city;
  const status=t.arrived?'Varış · '+stopName(i):
   gar&&t.elapsed>1.6&&t.elapsed<3.5?'Tren Garı · geçiş':'Sonraki durak · '+stopName(i);
  const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
  set('route33','Akçaray  •  '+(t.dir>0?'İzmit Çarşı':'Sekapark yönü'));
  set('journeyStatus',status);
  set('journeyExit',t.arrived?(HUD.mobile()?'İn':'R · İn'):'Varışta in');
  $('journeyProgress').value=t.elapsed/TransitWP07.duration;
  $('journeyExit').disabled=!t.arrived;
  const more=$('tramNext');
  more.hidden=!t.arrived||i===lastStop(t.dir);
  if(!more.hidden)set('tramNext','Devam · '+names[i+t.dir]);
 }
 function platform(index,dir,x,z,nx,nz,vehicles){
  return {index,dir,x,z,nx,nz,vehicles,eta:Infinity,elapsed:-1,open:false};
 }
 function timing(p){
  p.eta=Infinity;p.elapsed=-1;p.open=false;
  for(const v of p.vehicles){
   const cityCar=p.index===city;
   const elapsed=cityCar?v.time:v.schedule.since(v.clock,p.index);
   const dwell=cityCar?8:5;
   if(elapsed<dwell){
    p.elapsed=elapsed;
    p.open=elapsed>=.36&&elapsed<dwell-.36;
    p.eta=0;
    return;
   }
   p.eta=Math.min(p.eta,(cityCar?50:v.schedule.total)-elapsed);
  }
 }
 // At most two nearby stations are in range. Reuse the same actors outside that range.
 function create(parent,vehicles,park=false){
  const platforms=[];
  for(const dir of [-1,1]){
   if(!park){
    // City +Z runs west towards Kuruçeşme, opposite the SEKA east axis.
    platforms.push(platform(city,-dir,50+dir*2,-14,dir,0,vehicles.filter(v=>v.direction===dir)));
    continue;
   }
   const line=vehicles.filter(v=>v.dir===dir);
   SekaTransit.stations.forEach(([u],index)=>{
    const slope=(SekaTransit.stopZ(u+3)-SekaTransit.stopZ(u-3))/6;
    const n=dir/Math.hypot(1,slope);
    platforms.push(platform(index,dir,SekaSpace.x(SekaTransit.stopZ(u)+(dir>0?2.14:-.45)),SekaSpace.z(u),n,n*slope,line));
   });
  }
  const saved=seed;
  seed=park?9307:9321;
  const people=Array.from({length:park?8:4},()=>{
   const model=person(false,null,parent,scene);
   model.root.visible=model.shadow.visible=false;
   return model;
  });
  seed=saved;
  let selected=null,waiting=null;
  function board(){
   const p=selected;
   if(!p||!p.open||!eligible()||!near(p))return false;
   const trip=start(Regions.current(),p.index,p.dir);
   if(!trip)return false;
   waiting=null;
   return Regions.change('bus',null,trip);
  }
  function eligible(){
   return !(park&&(scene.userData.explore.riding||scene.userData.explore.indoor(pos)))&&!journey&&!Regions.busy()&&!HUD.blocked()&&!Online.riding()&&!activeDrive()?.driving&&floorIndex<0&&pos.y<1;
  }
  function near(p){
   const dx=pos.x-p.x,dz=pos.z-p.z;
   const across=dx*p.nx+dz*p.nz,along=Math.abs(dz*p.nx-dx*p.nz);
   const k=park?SekaSpace.k:1;
   return across>1.25&&across<(park?(p.dir>0?3.8:8.5)*k:6.3)&&along<12.65*k;
  }
  function interact(){
   if(!eligible()||!selected||!near(selected))return false;
   if(selected.index===lastStop(selected.dir))return true;
   if(selected.open)return board();
   waiting=waiting===selected?null:selected;
   return true;
  }
  function prompt(p,fallback){
   const btn=$('action');
   if(!p){
    if(fallback){
     const label=(HUD.mobile()?'':'R · ')+fallback;
     if(btn.textContent!==label)btn.textContent=label;
     if(btn.hidden)btn.hidden=false;
    }else if(park&&!btn.hidden)btn.hidden=true;
    return;
   }
   const end=p.index===lastStop(p.dir);
   const to=p.dir>0?'İzmit Çarşı':p.index===city?'Sekapark':names[p.index-1];
   const hint=HUD.mobile()?'':'R · ';
   const eta=p.eta>0?' · '+Math.ceil(p.eta)+' sn':'';
   const label=end? 'Karşı peron → '+(p.index===city?'Sekapark':'İzmit Çarşı'):
    hint+to+(p.open?' · Bin':waiting===p?' · İptal'+eta:' · Bekle'+eta);
   if(btn.textContent!==label)btn.textContent=label;
   if(btn.hidden)btn.hidden=false;
  }
  function update(dt,t,fallback){
   const range=Math.min(105,HUD.actorRange()+10);
   selected=null;
   let used=0;
   for(const p of platforms){
    if(Math.abs(pos.x-p.x)>range||Math.abs(pos.z-p.z)>range)continue;
    timing(p);
    if(near(p)&&eligible())selected=p;
    // Recycle each hidden passenger inside the carriage, never on the platform.
    // Stagger the two paths. All clients sample the actual dwell clock.
    for(let j=0;j<2&&used<people.length;j++){
     const m=people[used++],age=p.elapsed-.63*j;
     const entering=age<2.42;
     const d=clamp(entering?(1.62-age)/1.2:(age-2.42)/1.4,0,1);
     m.root.visible=m.shadow.visible=d>0;
     if(!d)continue;
     const along=(park?2.135:0)+(j?1:-1)*d;
     const across=(park?.85:1.07)+d*(park?1.23:1.42);
     const q=m.root.position;
     q.set(p.x+p.nx*across+p.nz*along,park?.09:.035,p.z+p.nz*across-p.nx*along);
     const turn=entering||d===1?-1:1;
     m.root.rotation.y=Math.atan2(p.nx*turn,p.nz*turn);
     pose(m,d<1?1.5:0,dt,t);
    }
   }
   for(;used<people.length;used++)people[used].root.visible=people[used].shadow.visible=false;
   if(selected!==waiting)waiting=null;
   if(waiting&&selected.open&&board())return true;
   prompt(selected,fallback);
   return false;
  }
  return {update,interact,platforms,people,atPlatform:()=>!!selected};
 }
 return {create,display,exit,proceed};
})();
