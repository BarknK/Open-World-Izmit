'use strict';

class PedestrianImpacts {
 constructor(people,area){
  this.extra=[];
  this.alt=area.alt;this.walkable=area.walkable;this.poles=area.poles;
  this.people=people;
  people.forEach((a,i)=>{
   a.netId=i;
   a.homePose=a.model.root.position.clone();
   a.homeAngle=a.model.root.rotation.y;
  });
 }
 receive(hits){
  for(const h of hits){
   if(h.id>=World.firstPole&&h.id<World.firstExtra){this.poles?.receive(h);continue;}
   const actor=h.id>=World.firstExtra?this.extra[h.id-World.firstExtra]:this.people[h.id];
   if(!actor||actor.seated||actor.lastHit===h.at)continue;
   actor.lastHit=h.at;
   actor.fall={...h,elapsed:0};
  }
 }
 recover(actor,dt,t=Online.clock()){
  if(actor.cooldown>0)actor.cooldown-=dt;
  if(!actor.fall)return false;
  const m=actor.model,f=actor.fall;
  const shared=f.at!=null&&Online.active();
  if(shared&&t<f.at)return false;
  if(!shared&&f.wait>0){
   const used=Math.min(dt,f.wait);
   f.wait-=used;dt-=used;
   if(f.wait>0)return false;
  }
  f.elapsed=shared?Math.max(0,t-f.at):f.elapsed+dt;
  const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
  const flight=clamp(f.elapsed/.62,0,1),arc=4*flight*(1-flight);
  const sit=smooth(f.elapsed/.27)*(1-smooth((f.elapsed-1.14)/.64));
  const p=m.root.position;
  const resume=smooth((f.elapsed-1.78)/1.55);
  const target=actor.track&&(shared||actor.timedRoute)?actor.track(t+(actor.shift||0)):f;
  const x=f.x+f.dx*smooth(flight),z=f.z+f.dz*smooth(flight);
  p.x=x+(target.x-x)*resume;p.z=z+(target.z-z)*resume;
  const ground=this.alt(p.x,p.z);
  p.y=ground+.04+arc*.76;
  m.shadow.position.set(p.x,ground+.055,p.z);
  if(resume>0){
   m.body.rotation.x=0;m.body.position.z=0;
   for(const {leg,arm} of m.limbs)leg.rotation.z=arm.rotation.z=0;
   m.root.rotation.y=Math.atan2(target.x-x,target.z-z);
   pose(m,2.1,dt,t);
   if(f.elapsed>=3.33){
    actor.fall=null;actor.cooldown=1.7;
    if(!actor.track){p.copy(actor.homePose);m.root.rotation.y=actor.homeAngle;}
    return false;
   }
   return true;
  }
  // Rotate around the hips. Feet come forward as the pelvis reaches the ground.
  const lean=sit*(-.16+.39*smooth((f.elapsed-1)/.43));
  m.body.rotation.set(lean,0,0);
  m.body.position.set(0,.805*(1-Math.cos(lean))-.646*sit,-.805*Math.sin(lean));
  for(const {leg,arm,side} of m.limbs){
   leg.rotation.set(-1.52*sit-lean,0,side*.13*sit);
   arm.rotation.set(-.72*sit,0,side*.52*sit);
  }
  return true;
 }
}

// Player vehicle controls shared by the campus and Sekapark.
class PlayerDrive extends PedestrianImpacts {
 constructor(scene,people,area){
  super(people,area);
  this.scene=scene;
  this.area=area;
  this.clear=area.clear;
  this.cameraClear=area.cameraClear;
  this.traffic=[];
  this.contacts=[];
  this.driving=false;
  this.speed=this.slide=0;
  this.button=$('drive');
 }
 free(x,z,angle,sign=0){
  return this.clear(x,z,angle)&&!this.vehicleAt(x,z,angle)&&!this.pedestrianAt(x,z,angle,sign);
 }
 nearest(){
  return this.area.starts(pos).find(({x,z,angle})=>
   [0,2,4,6].every(d=>this.free(x+Math.sin(angle)*d,z+Math.cos(angle)*d,angle)));
 }
 exitPoint(x,z,heading,passenger=false){
  const distances=passenger?[2.25,3.25,4.5,6]:[1.84,2.6,3.5,5];
  for(const r of distances)for(let i=0;i<12;i++){
   const angle=heading+pi/2+i*pi/6;
   const u=x+Math.sin(angle)*r,v=z+Math.cos(angle)*r;
   if(this.walkable(u,v)&&!this.pedestrianAt(u,v,angle)&&!this.vehicleAt(u,v,angle))return [u,v];
  }
 }
 setSeated(seated){
  // Hide the walking avatar. MotorCar owns the separately posed cabin occupants.
  player.root.visible=!seated;
  player.shadow.visible=!seated&&!firstPerson;
  if(!seated)player.root.scale.setScalar(firstPerson?.00001:1);
 }
 leaveAt(exit){
  this.setSeated(false);
  if(exit){
   const [x,z]=exit;
   pos.set(x,this.alt(x,z),z);pitch=.16;
  }
 }
 toggle(){
  if(journey||HUD.blocked())return;
  const riding=Online.riding();
  Online.dismount();
  if(riding)return;
  if(this.driving){
   const exit=this.exitPoint(pos.x,pos.z,this.heading);
   if(exit)this.reset(exit);
   return;
  }
  if(this.area.noEntry?.(pos))return;
  const start=this.nearest();
  if(start)this.enter(start);
 }
 updateActors(actors,dt,t,update){
  for(const actor of actors){
   if(!this.recover(actor,dt,t))update(actor,dt,t);
  }
 }
 vehicleAt(x,z,a,previous=null){
  const car=World.carBox(x,z,a);
  const blocked=(p,b)=>Math.abs(p.x-x)<5&&Math.abs(p.z-z)<5&&
   World.blockedByCar(car,World.carBox(p.x,p.z,b),previous);
  return this.traffic.some(v=>v.ready&&blocked(v.root.position,v.root.rotation.y))||
   Online.nearby().some(v=>v.car&&blocked(v,v.angle));
 }
 pedestrianAt(x,z,a,sign=0){
  const u=Math.sin(a),v=Math.cos(a);
  let ground;
  const inside=p=>{
   const dx=p.x-x,dz=p.z-z;
   if(Math.abs(dx)>3||Math.abs(dz)>3||Math.abs(p.y-(ground??=this.alt(x,z)))>2.1)return false;
   const front=dx*u+dz*v;
   return front*sign>=0&&Math.abs(front)<2.44&&Math.abs(dx*v-dz*u)<1.29;
  };
  return Online.nearby().find(v=>!v.car&&!v.riding&&inside(v))||
   this.people.find(candidate)||this.extra.find(candidate);
  function candidate(actor){return actor.model.root.visible&&!actor.fall&&!(actor.cooldown>0)&&inside(actor.model.root.position);}
 }
 sit(actor,angle=this.heading){
  if(!actor?.model||actor.seated||actor.fall||actor.cooldown>0||Math.abs(this.speed)<.15)return;
  const p=actor.model.root.position;
  const side=((p.x-pos.x)*Math.cos(angle)-(p.z-pos.z)*Math.sin(angle))<0?-1:1;
  const forward=angle+(this.speed<0?pi:0);
  for(const d of [2.6,2.15])for(const turn of [1.09,1.36,.79,-1.13,-1.46,.5,0]){
   const a=forward+turn*side*Math.sign(this.speed),dx=d*Math.sin(a),dz=d*Math.cos(a);
   if(![.16,.32,.48,.64,.8,1].every(k=>this.walkable(p.x+dx*k,p.z+dz*k,.39)))continue;
   const hit={id:actor.netId,x:p.x,z:p.z,dx,dz};
   actor.fall={...hit,elapsed:0,at:Online.active()?Online.clock():null};
   Online.impact(hit);return;
  }
 }
 enter(start){
  this.driving=true;this.speed=0;this.heading=start.angle;
  this.steer=this.roll=this.dive=this.spin=0;this.viewAngle=this.heading;
  this.previousCamera=firstPerson;this.resetCamera();this.yawRate=this.slide=0;
  if(firstPerson)this.toggleCamera();
  this.vehicle??=MotorCar.make(this.scene,0x177d88);
  this.setSeated(true);
  pos.set(start.x,this.alt(start.x,start.z),start.z);
  this.vehicle.root.visible=true;this.vehicle.shadow.visible=true;
  document.body.classList.add('driving');
  this.button.textContent='V  ·  Araçtan in';
  this.reverseDelay=0;
  $('run').textContent='Geri';
  $('stick').setAttribute('aria-label','Direksiyon');
  resetMovementInput();startMusic();this.step(0);
 }
 reset(exit){
  if(!this.driving)return;
  this.driving=false;this.speed=0;firstPerson=this.previousCamera;this.resetCamera();
  this.vehicle.root.visible=false;this.vehicle.shadow.visible=false;
  this.leaveAt(exit);
  document.body.classList.remove('driving');
  $('stick').setAttribute('aria-label','Hareket çubuğu');
  this.button.textContent='V  ·  Araca bin';$('run').textContent='Koş';resetMovementInput();
 }
 place(vehicle,x,z,heading){
  const y=this.alt(x,z),dx=Math.sin(heading),dz=Math.cos(heading);
  const slope=(sx,sz)=>Math.atan2(this.alt(x+sx,z+sz)-this.alt(x-sx,z-sz),2);
  vehicle.root.position.set(x,y+.057,z);
  vehicle.root.rotation.set(-slope(dx,dz),heading,slope(dz,-dx),'YXZ');
  vehicle.shadow.position.set(x,y+.072,z);
  vehicle.shadow.quaternion.copy(vehicle.root.quaternion);
  vehicle.shadow.rotateX(-pi/2);
 }
 step(dt){
  const throttle=down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
  const turn=clamp(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joystick.x,-1,1);
  // A held brake crosses neutral briefly. A new press at rest backs up immediately.
  if(!running)this.reverseDelay=0;
  else if(this.speed>0)this.reverseDelay=.16;
  else this.reverseDelay=Math.max(0,this.reverseDelay-dt);
  const reverse=running&&this.speed<=0&&!this.reverseDelay&&!touchBoost&&throttle<=0;
  const handbrake=keys.has('Space');
  const braking=handbrake||(running&&!reverse);
  const pedal=reverse?-1:touchBoost?1:throttle;
  this.braking=braking||pedal*this.speed<0;
  const oldSpeed=this.speed;
  const boost=touchBoost||keys.has('ShiftLeft')||keys.has('ShiftRight');
  const vmax=boost?34:23;
  const slices=Math.max(1,Math.ceil(dt*90)),h=dt/slices;
  for(let i=0;i<slices;i++){
   const s=Math.abs(this.speed);
   const resist=.66+.002*s*s+(pedal===0&&!braking?.046*s:0);
   // Locking the rear axle while cornering trades some braking for yaw.
   // A straight stop and the touch brake keep their full braking force.
   const drift=handbrake&&!running&&this.speed>4?
    clamp((s-4)/5,0,1)*clamp(Math.abs(turn)*1.6,0,1):0;
   const brake=braking?25-17.5*drift:pedal*this.speed<0?15:0;
   // Map the entire ruler to the usable range, even at boost speed.
   // Invert the bicycle model at the yaw limit so half travel still
   // produces about half a turn instead of saturating halfway across.
   const maxYaw=Math.min(1.85+.81*drift,((braking?19:28)+58*drift)/Math.max(1,s));
   const lateral=Math.min(.6,1.3*maxYaw/Math.max(.1,s));
   const lock=Math.min(.7,Math.atan(2*lateral/Math.sqrt(1-lateral*lateral)));
   this.steer=T.MathUtils.damp(this.steer,-turn*lock,turn?11:15,h);
   const ux=Math.sin(this.heading),uz=Math.cos(this.heading);
   const grade=(this.alt(pos.x+ux,pos.z+uz)-this.alt(pos.x-ux,pos.z-uz))*.5;
   const motor=brake?0:pedal*(pedal>0?(boost?15:9):5.4)*Math.max(0,1-.62*(s/vmax)**3);
   const force=motor-((s>.25||motor)&&!brake?8*grade:0);
   this.speed+=force*h;
   this.speed=Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-(resist+brake+(s>vmax?6:0))*h);
   this.speed=clamp(this.speed,-8,Math.max(vmax,s));
   if(!this.speed){this.yawRate=this.slide=0;continue;}
   const travel=this.speed*h;
   // Bicycle model, limited lateral acceleration and a short suspension response.
   const slip=Math.atan(.5*Math.tan(this.steer));
   const omega=clamp(this.speed*Math.sin(slip)/1.3,-maxYaw,maxYaw);
   this.yawRate=T.MathUtils.damp(this.yawRate,omega,16,h);
   const angle=this.heading+this.yawRate*h;
   // The chassis turns into the corner first. The velocity vector
   // follows as rear grip returns, without snapping on key release.
   const bicycle=Math.atan(1.3*this.yawRate/this.speed);
   const slideTarget=drift*clamp(this.yawRate*.31,-.72,.72);
   this.slide=T.MathUtils.damp(this.slide,slideTarget,drift?8.5:5.7,h);
   const direction=angle+bicycle-this.slide;
   const x=pos.x+Math.sin(direction)*travel,z=pos.z+Math.cos(direction)*travel;
   const person=this.pedestrianAt(x,z,angle,Math.sign(travel));
   this.contacts.length=0;
   if((person&&!person.model)||!this.clear(x,z,angle,this.contacts)||this.vehicleAt(x,z,angle,World.carBox(pos.x,pos.z,this.heading))){
    this.speed=this.yawRate=this.slide=0;break;
   }
   // Commit only after the move is accepted. Spawn checks never break anything.
   for(const p of this.contacts){
    const dx=Math.sin(direction)*Math.sign(travel),dz=Math.cos(direction)*Math.sign(travel);
    this.poles.strike(p,dx,dz);
    Online.impact({id:p.id,x:p.x,z:p.z,dx,dz});
   }
   if(person)this.sit(person,direction);
   pos.set(x,this.alt(x,z),z);this.heading=angle;
   this.spin+=travel/.345;
  }
  this.place(this.vehicle,pos.x,pos.z,this.heading);
  this.dive=T.MathUtils.damp(this.dive,clamp((oldSpeed-this.speed)/Math.max(.01,dt)*.004,-.033,.06),10,dt);
  this.roll=T.MathUtils.damp(this.roll,clamp(this.yawRate*this.speed*.004,-.052,.052),7,dt);
  this.vehicle.root.rotation.x+=this.dive;
  this.vehicle.root.rotation.z+=this.roll;
  const label=this.speed>0||touchBoost?'Fren':'Geri';
  if($('run').textContent!==label)$('run').textContent=label;
  for(const {joint,front} of this.vehicle.wheels)joint.rotation.set(this.spin,front?this.steer:0,0,'YXZ');
  this.viewAngle=T.MathUtils.damp(this.viewAngle,this.heading,8,dt);
  this.vehicle.controls(this.steer,this.speed,this.braking);
  this.vehicle.occupy(Online.occupants(),this.inside?0:-1);
  this.camera(this.speed,this.vehicle,0,this.viewAngle,dt);
 }
 resetCamera(){
  if(this.inside){camera.fov=59;camera.updateProjectionMatrix();}
  this.inside=false;this.look=0;this.lookYaw=null;this.lookTimer=0;pitch=.16;
  $('touchCamera').setAttribute('aria-pressed',String(firstPerson));
 }
 toggleCamera(){
  this.inside=!this.inside;this.look=0;this.lookYaw=null;pitch=this.inside?.165:.16;
  camera.fov=this.inside?78:59;camera.updateProjectionMatrix();
  $('touchCamera').setAttribute('aria-pressed',String(this.inside));
 }
 camera(speed,vehicle,seat,heading,dt){
  const change=this.lookYaw==null?0:yaw-this.lookYaw;
  if(Math.abs(change)>.0001){
   this.look+=change;this.lookTimer=1.25;
  }else if(this.driving&&Math.abs(speed)>1&&(this.lookTimer-=dt)<0){
   this.look=T.MathUtils.damp(this.look,0,4,dt);
  }
  this.look=this.inside?clamp(this.look,-2.72,2.72):Math.atan2(Math.sin(this.look),Math.cos(this.look));
  yaw=this.lookYaw=heading+pi+this.look;
  if(this.inside){
   const origin=vehicle.seats[seat].mount.position,root=vehicle.root;
   // Lean toward the aisle in the rear so the headrest doesn't fill the screen.
   camera.position.set(seat>1?origin.x*.24:origin.x,seat>1?1.342:1.295,origin.z+.052).applyQuaternion(root.quaternion).add(root.position);
   const gaze=vec(Math.sin(this.look),-Math.tan(clamp(pitch,-.64,.76)),Math.cos(this.look));
   camera.lookAt(gaze.applyQuaternion(root.quaternion).add(camera.position));
  }else{
   const target=pos.clone();target.y+=1.17;
   const back=vec(Math.sin(yaw),0,Math.cos(yaw));
   let distance=7.4+Math.abs(speed)*.086;
   for(let d=1.5;d<distance;d+=.35)if(!this.cameraClear(pos.x+back.x*d,pos.z+back.z*d)){distance=d-.35;break;}
   camera.position.copy(target).addScaledVector(back,distance);
   const rise=clamp(1.87+pitch*7,.18,9);
   camera.position.y=Math.max(target.y+rise,this.alt(camera.position.x,camera.position.z)+1.28);
   camera.lookAt(target.addScaledVector(back,-2.25));
  }
  if(this.driving){
   const label=(speed<-.1?'R':Math.abs(speed)<.1?'N':'D')+'  ·  '+Math.round(Math.abs(speed)*3.6)+' km/sa';
   if($('speed').textContent!==label)$('speed').textContent=label;
  }
 }
}
