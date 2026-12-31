'use strict';

// Arcade effects use the pedestrian recovery system. Players are never targets.
const AirTools=(()=>{
 const roles=['Pilot','Ön yolcu','Sol minigun','Sağ minigun'];
 let change,seq=0,version,invite=0,held=false,tap=false,shot,next=0,seat=-1,owner;
 const trails=[];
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
  for(const v of trails){v.line.removeFromParent();v.puff.removeFromParent();}
  trails.length=0;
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
   if(origin.y+d*direction.y<=Airfield.top(x,z)+.05)return d;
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
 function muzzle(p,i){
  const a=p.angle,s=side(i),x=s?s*1.72:1.34,z=s?-.49:1.56;
  return vec(p.x+x*Math.cos(a)+z*Math.sin(a),p.y+(s?1.31:.78),p.z-x*Math.sin(a)+z*Math.cos(a));
 }
 function shoot(p,t){
  const world=StreetLife.impacts(),start=muzzle(p,seat);
  const dir=camera.getWorldDirection(new T.Vector3()),eye=camera.position;
  const rocket=seat===0,axis=p.angle+side(seat)*pi/2;
  if(dir.x*Math.sin(axis)+dir.z*Math.cos(axis)<-.015)return;
  const near=Math.max(0,start.clone().sub(eye).dot(dir)-.4);
  const sight=eye.clone().addScaledVector(dir,near);
  let distance=near+trace(sight,dir,Math.min(camera.far-2,292)-near);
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
  if(obstacle<range-.65){end.copy(start).addScaledVector(flight,obstacle);first=null;}
  const hits=[];
  for(const a of candidates){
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
  const event={seq:++seq,seat,x:end.x,y:end.y,z:end.z,hits};
  if(Online.active())shot=event;
  else world.receive(hits.map(h=>({...h,at:t})));
  effect({...event,at:t,sx:p.x,sy:p.y,sz:p.z,angle:p.angle});
  next=t+(rocket?1.25:.13);
 }
 const tracer=new THREE.MeshBasicMaterial({color:0xffdd72}),flash=new THREE.MeshBasicMaterial({color:0xffac48,wireframe:true});
 function effect(e){
  if(!root()||journey)return;
  const start=muzzle({x:e.sx,y:e.sy,z:e.sz,angle:e.angle},e.seat);
  const end=vec(e.x,e.y,e.z),length=end.distanceTo(start);
  if(start.distanceTo(pos)>240&&end.distanceTo(pos)>150)return;
  let v=trails.find(v=>!v.active);
  if(!v){
   if(trails.length>=(lowPower?10:24))return;
   v={line:new T.Mesh(cube,tracer),puff:new T.Mesh(orb,flash)};
   root().add(v.line,v.puff);trails.push(v);
  }
  const rocket=e.seat===0;
  Object.assign(v,{active:true,start,end,length,rocket,at:e.at,duration:rocket?clamp(length/200,.12,.45):.075});
  v.line.position.copy(start);v.line.lookAt(end);v.puff.position.copy(end);
  v.line.visible=v.puff.visible=false;
  const d=start.distanceTo(pos);
  if(d<95)Rotorcraft.burst(rocket,1-d/95);
 }
 function frame(p,locked,t){
  if(locked)release();
  const ready=t>=next&&!shot;
  if(p&&armed()&&!locked){
   if((held||tap)&&ready)shoot(p,t);
   tap=false;
   const label=t<next&&seat===0?'…':'＋';
   if($('airAim').textContent!==label)$('airAim').textContent=label;
  }
  for(const v of trails){
   if(!v.active)continue;
   const age=Math.max(0,t-v.at),q=age/v.duration;
   v.line.visible=q<1;
   const tail=v.rocket?.29:.83;
   if(q<1){
    const start=Math.max(0,q-tail);
    v.line.position.lerpVectors(v.start,v.end,(q+start)/2);
    const width=v.rocket?.145:.044;
    v.line.scale.set(width,width,Math.max(.09,v.length*(q-start)));
   }
   const k=(age-v.duration)/(v.rocket?.3:.12);
   v.puff.visible=k>=0&&k<1;
   if(v.puff.visible)v.puff.scale.setScalar((v.rocket?5:.52)*Math.sin(k*pi));
   if(k>=1)v.active=false;
  }
 }
 return {roles,side,reset,dispose,station,menu,choose,commands,sync,release,trigger,frame};
})();
