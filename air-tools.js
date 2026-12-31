'use strict';

// Arcade effects use the pedestrian recovery system. Players are never targets.
const AirTools=(()=>{
 const roles=['Pilot','Ön yolcu','Sol minigun','Sağ minigun'];
 let change,seq=0,version,invite=0,held=false,tap=false,shot,next=0,seat=-1,owner;
 let port=1;
 const root=()=>campusActive?campusScene:scene;
 const tell=text=>{if(typeof location!=='undefined')Online.message(text);};
 const side=i=>i===2?1:i===3?-1:0;
 const armed=()=>seat===0||seat>=2;
 function release(){held=tap=false;}
 function reset(){
  release();change=shot=undefined;next=0;seat=-1;invite=0;
  $('airSeats').hidden=true;$('airAim').hidden=$('airFire').hidden=true;
 }
 function dispose(){
  reset();
  AirFX.dispose();
 }
 function station(index,uid){
  owner=uid;
  if(index===seat)return;
  seat=index;release();shot=undefined;
  $('airSeats').hidden=true;
  $('airFire').textContent=seat===0?'Roket':'Ateş';
  $('airFire').hidden=$('airAim').hidden=!armed();
  $('seatButton').textContent='U · Koltuk';
 }
 function menu(colors){
  const panel=$('airSeats');
  panel.hidden=!panel.hidden;
  if(panel.hidden)return;
  HUD.pauseInput();
  for(let i=0;i<4;i++){
   const button=$('airSeat'+i);
   button.disabled=i===seat;
   button.textContent=(i+1)+' · '+roles[i]+(i===seat?' ✓':colors[i]!=null?' ⇄':'');
  }
 }
 function choose(i){
  $('airSeats').hidden=true;
  if(seat<0||seat===i||change||i<0||i>3)return;
  if(!Online.active()){Flight.switchSeat(i);return;}
  change={index:i,owner,seq:++seq};
  Online.refresh();
 }
 function commands(){
  return {seatChange:change,crewVersion:version,shot};
 }
 function sync(data){
  if(data.crewVersion)version=data.crewVersion;
  if(change&&data.seatAck?.seq===change.seq){
   const result=data.seatAck.result;
   if(result==='sent')tell('Takas isteği gönderildi. Karşı taraf 12 saniye içinde kabul edebilir.');
   if(result==='busy')tell('Koltuk değişmedi. Tekrar dene.');
   change=undefined;
  }
  const offer=data.invite;
  if(offer&&offer.until!==invite){
   invite=offer.until;
   tell(offer.name+' takas istiyor. Kabul etmek için '+(offer.from+1)+' · '+roles[offer.from]+' seç.');
   $('seatButton').textContent='Takas · '+(offer.from+1);
  }else if(!offer&&invite){invite=0;$('seatButton').textContent='U · Koltuk';}
  if(shot&&data.shotAck===shot.seq)shot=undefined;
  for(const event of data.bursts||[])effect(event);
 }
 function trigger(down){
  if(!armed())return;
  if(down&&!held)tap=true;
  held=down;
 }
 // Cast against the indexed roofs and terrain, then select the first visible
 // pedestrian along the sight line. A second test keeps splash behind walls out.
 function trace(origin,direction,limit,step=.62){
  for(let d=.12;d<limit;d+=step){
   const x=origin.x+d*direction.x,z=origin.z+d*direction.z;
   if(origin.y+d*direction.y<=Airfield.top(x,z)+.05){
    let lo=Math.max(0,d-step),hi=d;
    for(let i=0;i<5;i++){
     const m=(lo+hi)/2;
     if(origin.y+m*direction.y<=Airfield.top(origin.x+m*direction.x,origin.z+m*direction.z)+.05)hi=m;
     else lo=m;
    }
    return lo;
   }
  }
  return limit;
 }
 function knock(world,actor,angle){
  const p=actor.model.root.position;
  for(const d of [2.55,2.12,1.2,0])for(const turn of [0,.8,-.8,1.58,-1.58,pi]){
   const dx=d*Math.sin(angle+turn),dz=d*Math.cos(angle+turn);
   if(d&&![.2,.4,.6,.8,1].every(q=>world.walkable(p.x+dx*q,p.z+dz*q,.35)))continue;
   return {id:actor.netId,x:p.x,z:p.z,dx,dz};
  }
 }
 function pivot(p,i,port=1){
  const s=side(i);
  return vec(s?s*1.07:port*1.42,s?1.32:.78,s?-.49:1.62)
   .applyEuler(new T.Euler(p.tilt||0,0,p.bank||0))
   .applyAxisAngle(vec(0,1,0),p.angle).add(vec(p.x,p.y,p.z));
 }
 function effect(e){
  if(!root()||journey)return;
  const start=pivot({x:e.sx,y:e.sy,z:e.sz,angle:e.angle,tilt:e.tilt,bank:e.bank},e.seat,e.port||1);
  if(e.seat){
   const along=vec(e.x,e.y,e.z).sub(start);
   const length=along.length();
   start.addScaledVector(along.normalize(),Math.min(.96,.86*length));
  }
  AirFX.spawn(root(),e,start);
 }
 function shoot(p,t){
  const world=StreetLife.impacts(),start=pivot(p,seat,port);
  const dir=camera.getWorldDirection(new T.Vector3()),eye=camera.position;
  const rocket=seat===0,axis=p.angle+side(seat)*pi/2;
  if(dir.x*Math.sin(axis)+dir.z*Math.cos(axis)<-.015)return;
  const near=Math.max(0,start.clone().sub(eye).dot(dir)-.4);
  const sight=eye.clone().addScaledVector(dir,near);
  const limit=Math.min(camera.far-2,292);
  let distance=near+trace(sight,dir,limit-near);
  const candidates=[];
  let first;
  for(const list of [world.people,world.extra])for(const a of list){
   if(a.fall||a.cooldown>0||a.seated||a.onBoard||!a.model.root.visible)continue;
   const q=a.model.root.position;
   const x=q.x-eye.x,y=q.y+.96-eye.y,z=q.z-eye.z;
   const along=x*dir.x+y*dir.y+z*dir.z;
   if(along<near||along>distance+6)continue;
   const r=Math.hypot(x-dir.x*along,z-dir.z*along),h=Math.abs(y-dir.y*along);
   if(r>6.5||h>6)continue;
   candidates.push(a);
   if(r<.64&&h<1.05&&along<distance){distance=along;first=a;}
  }
  const end=eye.clone().addScaledVector(dir,distance);
  const flight=end.clone().sub(start),range=flight.length();
  flight.normalize();
  const obstacle=trace(start,flight,range);
  const blocked=obstacle<range-.15;
  if(blocked){end.copy(start).addScaledVector(flight,obstacle);first=null;}
  const miss=!first&&!blocked&&distance>=limit-.001;
  const kind=miss?'miss':first?'npc':end.y-Airfield.ground(end.x,end.z)>.47?'wall':
   Airfield.land(end.x,end.z)?'ground':'water';
  const hits=[];
  if(!miss)for(const a of candidates){
   const q=a.model.root.position;
   if(!rocket&&first!==a)continue;
   const delta=vec(q.x-end.x,q.y+.92-end.y,q.z-end.z);
   const d=delta.length();
   if(d>(rocket?5:1.2))continue;
   if(d>1){
    const o=end.clone();o.y+=.45;
    const ray=vec(q.x-o.x,q.y+.92-o.y,q.z-o.z),length=ray.length();
    if(trace(o,ray.normalize(),length,.35)<length-.45)continue;
   }
   hits.push(knock(world,a,rocket&&d>1?Math.atan2(delta.x,delta.z):axis));
   if(hits.length===(rocket?8:1))break;
  }
  const event={seq:++seq,seat,x:end.x,y:end.y,z:end.z,hits,kind,port,at:t};
  if(Online.active())shot=event;
  else{
   const wait=World.airTime(seat,Math.hypot(end.x-p.x,end.y-p.y,end.z-p.z));
   world.receive(hits.map(h=>({...h,at:t+wait,wait})));
  }
  effect({...event,sx:p.x,sy:p.y,sz:p.z,angle:p.angle,tilt:p.tilt,bank:p.bank});
  if(rocket)port=-port;
  next=t+(rocket?1.25:.13);
 }
 function frame(p,locked,t,inside){
  if(locked)release();
  const ready=t>=next&&!shot;
  if(p&&armed()&&!locked){
   if((held||tap)&&ready)shoot(p,t);
   tap=false;
   const label=t<next&&seat===0?'…':'＋';
   if($('airAim').textContent!==label)$('airAim').textContent=label;
  }
  AirFX.frame(root(),t,inside);
 }
 return {roles,side,pivot,reset,dispose,station,menu,choose,commands,sync,release,trigger,frame};
})();
