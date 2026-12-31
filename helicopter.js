'use strict';

const Flight=(()=>{
 const names={city:'İzmit Çarşı',seka:'Sekapark',campus:'Umuttepe'};
 const root=()=>campusActive?campusScene:scene;
 const tell=text=>{if(typeof location!=='undefined')Online.message(text);};
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const remote=new Map(),releases=[],plumes=[];
 let myUid=0;
 let pad,own,craft,home,passenger=0,wanted,seat=0,recovering=false,transfer=null;
 let vx=0,vy=0,vz=0,turn=0,inside=false,viewFar=0,colors=[0x147777],myColor=0x147777;
 const active=()=>!!own;
 function setup(){pad=Airfield.setup(root());StreetLife.setup();}
 function clearRemote(){
  for(const v of remote.values())v.model?.dispose();
  remote.clear();plumes.length=0;
 }
 function beforeRegion(){
  AirTools.dispose();clearRemote();Rotorcraft.audio(0,0,false);
  craft?.dispose();craft=null;pad=null;
  if(home&&own)pos.copy(home);
 }
 function resetMotion(){
  vx=vy=vz=turn=0;
  resetMovementInput();
 }
 function enter(point,host=0,index=0){
  Social.cancel();resetMotion();home=pos.clone();
  passenger=host;seat=index;inside=false;recovering=false;
  own={x:point.x,y:point.y,z:point.z,angle:point.angle??wrap(yaw+pi),tilt:0,bank:0,speed:0,rpm:0,landed:true};
  if(host)copyPose(own,point);
  yaw=own.angle+pi;pitch=.25;
  pos.set(own.x,own.y,own.z);
  player.root.visible=player.shadow.visible=false;
  document.body.classList.add('flying');document.body.classList.toggle('airGuest',!!host);
  $('airToggle').textContent='H · İn';$('airToggle').title='Helikopterden in';
  $('airMenu').hidden=true;$('airRoute').hidden=!!host;
  $('touchCamera').setAttribute('aria-pressed','false');
  viewFar=0;craft=Rotorcraft.create(root());
  if(!host)colors=[myColor];
  station(index);
 }
 function station(index){
  seat=index;
  resetMotion();
  AirTools.station(index,passenger||myUid);
  $('airRoute').hidden=!!passenger||seat!==0;
  $('airMenu').hidden=true;
  document.body.classList.toggle('airGuest',!!passenger||seat!==0);
  yaw=own.angle+pi+AirTools.side(seat)*pi/2;
  pitch=seat>=2?.34:inside?.135:own.landed?.055:.25;
 }
 function switchSeat(index){
  if(!own||recovering||!Number.isInteger(index)||index<0||index>3)return;
  colors[seat]=undefined;colors[index]=myColor;
  station(index);
 }
 function leave(){
  AirTools.reset();
  const exit=Airfield.exit(pos.x,pos.z)||home;
  pos.copy(exit);
  player.root.rotation.y=own.angle;player.root.visible=true;
  player.root.scale.setScalar(firstPerson?.00001:1);player.shadow.visible=!firstPerson;
  yaw=own.angle+pi;pitch=firstPerson?.025:.218;
  resetMotion();craft.dispose();craft=null;own=null;home=null;
  passenger=seat=0;inside=recovering=false;wanted=undefined;transfer=null;
  document.body.classList.remove('flying','airGuest');
  $('airToggle').textContent='H · Helikopter';$('airToggle').title='Helikopter çağır veya yakındaki helikoptere bin';
  $('airMenu').hidden=true;$('touchCamera').setAttribute('aria-pressed',String(firstPerson));
  HUD.configure();Online.refresh();
 }
 function recover(){
  if(!passenger||!own){passenger=0;return;}
  transfer=null;
  if(own.landed){leave();return;}
  AirTools.reset();passenger=0;wanted=undefined;recovering=true;
  colors=[];colors[seat]=myColor;
  tell('Pilot ayrıldı. Otomatik iniş başladı.');
 }
 function disconnect(){clearRemote();wanted=undefined;recover();}
 function toggle(){
  if(!Online.canPlay()||Regions.busy()||journey||HUD.blocked())return;
  Rotorcraft.unlock();
  if(own){
   if(!own.landed||recovering){tell('İnmek için önce yere veya çatıya kon.');return;}
   if(passenger){wanted=undefined;Online.refresh();}
   else leave();
   return;
  }
  if(wanted){wanted=undefined;return;}
  if(activeDrive()?.driving||Online.riding()||Online.boarding()||floorIndex>=0||Cinema.seated()||
     scene?.userData.explore?.riding||scene?.userData.explore?.indoor(pos)){
   tell('Helikopter için açık alanda, yaya olmalısın.');return;
  }
  let nearest=5.9;
  for(const [uid,{target:p}] of remote){
   const d=Math.hypot(pos.x-p.x,pos.y-p.y,pos.z-p.z);
   if(!p.rescue&&p.landed&&d<nearest){wanted=uid;nearest=d;}
  }
  if(wanted){tell('Yolcu koltuğu bekleniyor…');Online.refresh();return;}
  const spot=Airfield.find(pos.x,pos.z)||pad;
  if(!spot){tell('Yakınlarda uygun alan yok.');return;}
  enter(spot);Online.refresh();
  if(spot===pad)tell('Burada yeterli alan yoktu. Helikopter pistine geçtin.');
 }
 function toggleCamera(){
  inside=!inside;
  pitch=inside?.135:.25;yaw=own.angle+pi+AirTools.side(seat)*pi/2;
  $('touchCamera').setAttribute('aria-pressed',String(inside));
 }
 function pose(){
  if(!own||passenger)return {air:undefined};
  const round=v=>Math.round(v*1000)/1000;
  return {air:true,rescue:recovering?seat:undefined,angle:own.angle,bank:round(own.bank),tilt:round(own.tilt),landed:own.landed,
   speed:round(own.speed),rpm:round(own.rpm)};
 }
 const fields=['x','y','z','angle','bank','tilt','speed','rpm','landed'];
 function copyPose(to,p){for(const k of fields)to[k]=p[k];}
 function smooth(p,to,dt){
  const k=Math.hypot(to.x-p.x,to.y-p.y,to.z-p.z)>30?1:1-Math.exp(-12*dt);
  for(const field of fields){
   if(field==='angle')p.angle=wrap(p.angle+wrap(to.angle-p.angle)*k);
   else if(field==='landed')p.landed=to.landed&&Math.abs(p.y-to.y)<.24;
   else p[field]+=(to[field]-p[field])*k;
  }
 }
 function sync(data,peers,color){
  myColor=color(data.id);myUid=data.uid;
  AirTools.sync(data);
  if(data.control&&own){
   passenger=0;wanted=undefined;recovering=false;
   copyPose(own,data.control);station(data.control.station||0);
  }
  const f=data.flight;
  if(f){
   const changed=passenger!==f.pilot||seat!==f.seat;
   passenger=f.pilot;seat=f.seat;
   if(!own||wanted||changed)wanted=f.pilot;
   if(own&&changed)station(seat);
  }else if(passenger){
   if(!wanted&&own?.landed)leave();else recover();
  }else if(wanted&&data.airAck===wanted){
   wanted=undefined;tell('Helikopter dolu veya kalktı.');
  }
  if(!own&&!remote.size&&!wanted&&!f&&!data.players.some(p=>p.air))return;
  const present=new Set();
  for(const {current:p} of peers.values()){
   if(!p?.air)continue;
   present.add(p.uid);
   let v=remote.get(p.uid);
   if(!v){v={p:{...p}};remote.set(p.uid,v);}
   v.target=p;v.colors=[];v.colors[p.rescue||p.station||0]=color(p.id);
  }
  for(const [id,v] of remote)if(!present.has(id)){v.model?.dispose();remote.delete(id);}
  if(f){
   const host=remote.get(passenger);
   if(host){
    if(!own)enter(host.target,passenger,seat);
    if(f.zone!==Regions.current())transfer=f.zone;
    host.colors[seat]=myColor;colors=host.colors;
   }
  }else{colors=[];colors[seat]=myColor;}
  for(const {current:p} of peers.values()){
   if(!p?.pilot)continue;
   const seats=p.pilot===data.uid?colors:remote.get(p.pilot)?.colors;
   if(seats)seats[p.airSeat]=color(p.id);
  }
 }
 function go(zone){
  if(!own||(!passenger&&seat!==0)||!Object.hasOwn(names,zone)||zone===Regions.current()||Regions.busy()||recovering)return;
  if(!passenger&&own.y-Airfield.ground(own.x,own.z)<10){tell('Bölge değiştirmek için 10 m yüksel.');return;}
  $('airMenu').hidden=true;
  const target=remote.get(passenger)?.target;
  transfer=zone;
  Regions.change(zone,()=>{
   home=pos.clone();resetMotion();
   if(target)copyPose(own,target);
   else{
    const point=pad||home;
    Object.assign(own,{x:point.x,z:point.z,y:point.y+24,bank:0,tilt:0,landed:false,speed:0});
   }
   pos.set(own.x,own.y,own.z);
   player.root.visible=player.shadow.visible=false;
   yaw=own.angle+pi;pitch=inside?.135:.25;viewFar=0;
   craft=Rotorcraft.create(root());transfer=null;station(seat);
  });
 }
 function route(){
  if(!own||passenger||recovering||seat!==0)return;
  $('airSeats').hidden=true;
  $('airMenu').hidden=!$('airMenu').hidden;
  for(const id in names)$('air_'+id).hidden=id===Regions.current();
  if(!$('airMenu').hidden)HUD.pauseInput();
 }
 function physics(dt,paused){
  const p=own;
  const key=(a,b)=>paused||recovering?0:down(a,b);
  let forward=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')+(paused||recovering?0:joystick.y);
  let side=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(paused||recovering?0:joystick.x);
  const lift=recovering?-1:key('Space')-Math.max(key('ControlLeft','ControlRight'),key('KeyX'));
  const high=key('ShiftLeft','ShiftRight');
  const damp=T.MathUtils.damp;
  p.rpm=Math.min(1,p.rpm+dt*.8);
  const power=clamp((p.rpm-.58)/.42,0,1);
  if(!paused&&!recovering&&seat===0){
   yaw+=(key('KeyQ')-key('KeyE'))*dt*1.72;
   const rotation=clamp(wrap(yaw+pi-p.angle)*(1-Math.exp(-7*dt)),-3.8*dt,3.8*dt);
   p.angle=wrap(p.angle+rotation);turn=dt?rotation/dt:0;
  }else turn=0;
  const cos=Math.cos(p.angle),sin=Math.sin(p.angle);
  const factor=(p.landed&&!lift?0:power*(high?50:26))/Math.max(1,Math.hypot(forward,side));
  vx=damp(vx,(forward*sin-side*cos)*factor,forward||side?2.45:4.2,dt);
  vz=damp(vz,(forward*cos+side*sin)*factor,forward||side?2.45:4.2,dt);
  vy=damp(vy,lift*power*(high?16:9),5.2,dt);
  if(Math.abs(vx)+Math.abs(vz)<.008)vx=vz=0;
  if(Math.abs(vy)<.005)vy=0;
  const n=Math.ceil(Math.max(1,dt*Math.hypot(vx,vz)/.39));
  let floor=Airfield.surface(p.x,p.z);
  for(let i=0;i<n;i++){
   p.y+=vy*dt/n;
   if(vx||vz){
    const x=p.x+vx*dt/n,z=p.z+vz*dt/n,next=Airfield.surface(x,z);
    if(next<=p.y+.025){p.x=x;p.z=z;floor=next;}
    else vx=vz=0;
   }
   const base=Airfield.ground(p.x,p.z);
   if(p.y>base+250){p.y=base+250;vy=Math.min(0,vy);}
   const dry=Airfield.land(p.x,p.z);
   const minimum=dry?floor:base+1;
   if(p.y<=minimum+.002&&vy<=0){
    p.y=minimum;vy=0;p.landed=dry;vx=vz=0;
    if(!dry&&recovering){
     const point=pad||home;p.x=point.x;p.z=point.z;p.y=point.y+5;
    }
   }else p.landed=false;
  }
  p.speed=Math.hypot(vx,vz);
  const tilt=clamp((p.y-floor)/2,0,1);
  p.tilt=damp(p.tilt,(vx*sin+vz*cos)*.005*tilt,5,dt);
  p.bank=damp(p.bank,((vz*sin-vx*cos)*.006+turn*.084)*tilt,5,dt);
 }
 function view(p,h){
  const gun=AirTools.side(seat);
  if(gun){
   const center=p.angle+pi+gun*pi/2;
   yaw=center+clamp(wrap(yaw-center),-1.29,1.29);
  }
  // Keep the low chase camera below the avenue canopy during takeoff.
  const rise=clamp(h/8,0,1);
  const target=vec(p.x,p.y+(seat===0?3.25+1.85*rise:1.35),p.z);
  if(!inside&&seat===0){
   const shoulder=(camera.aspect<.9?.82:2.27)*rise;
   target.x+=shoulder*Math.cos(yaw);target.z-=shoulder*Math.sin(yaw);
  }
  const dir=vec(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  if(gun&&!inside){
   camera.position.copy(AirTools.pivot(p,seat));
   camera.position.y+=.34;
   camera.position.addScaledVector(dir,-.12);
   camera.lookAt(target.copy(camera.position).sub(dir));
  }else if(inside){
   camera.position.set(...Rotorcraft.eye(seat)).applyEuler(new T.Euler(p.tilt,0,p.bank)).applyAxisAngle(up,p.angle);
   camera.position.add(pos);camera.lookAt(target.copy(camera.position).sub(dir));
  }else{
   let distance=camera.aspect<.8?15:11.4;
   for(let i=1.8;i<distance;i+=.65){
    if(target.y+dir.y*i<Airfield.top(target.x+dir.x*i,target.z+dir.z*i)+.24){distance=i-.56;break;}
   }
   camera.position.copy(target).addScaledVector(dir,distance);camera.lookAt(target);
  }
  const ratio=HUD.viewRatio(),height=Math.ceil(h/10)*10;
  const far=(campusActive?850+height*(lowPower?.45:1):245+height*(lowPower?1.6:2.45))*ratio;
  if(viewFar!==far||camera.far!==far){
   viewFar=camera.far=far;camera.updateProjectionMatrix();
   const density=campusActive?.00345:Regions.current()==='seka'?.0082:.017;
   root().fog.density=Math.min(density,1.25/(height*1.65+65))/ratio;
  }
 }
 const up=new THREE.Vector3(0,1,0);
 function step(dt,paused){
  if(transfer&&!Regions.busy()){go(transfer);return true;}
  if(passenger){
   const host=remote.get(passenger);
   if(host){
    const old=own.angle;
    smooth(own,host.target,dt);yaw+=wrap(own.angle-old);
   }
  }else physics(dt,paused||seat!==0||!$('airMenu').hidden||!$('airSeats').hidden);
  if(recovering&&own.landed){leave();return;}
  pos.set(own.x,own.y,own.z);
  const h=Math.max(0,pos.y-Airfield.ground(pos.x,pos.z));
  view(own,h);
  const status=(recovering?'Otomatik iniş':seat?AirTools.roles[seat]:own.landed?'Yerde':'Pilot')+
   '   ·   '+Math.round(own.speed*3.6)+' km/sa   ·   '+Math.round(h)+' m';
  if($('airStats').textContent!==status)$('airStats').textContent=status;
 }
 function update(dt,t){
  root().userData.extendGround(pos.x,pos.z);
  AirTools.frame(own,HUD.blocked()||recovering||!$('airMenu').hidden||!$('airSeats').hidden,t,inside);
  plumes.length=0;
  let volume=0,rpm=0;
  function draw(p,model,seats,eye,distance){
   const floor=Airfield.top(p.x,p.z);
   model.draw(p,seats,eye,dt,t,floor,distance,p===own?seat:-1);
   if(p.rpm>.48&&p.y-floor<7)plumes.push(p);
   const gain=clamp(1-distance/110,0,1)**2;
   if(gain>volume){volume=gain;rpm=p.rpm;}
  }
  if(own)draw(own,craft,colors,inside?seat:-1,0);
  for(const [uid,v] of remote){
   if(uid===passenger||v.target.zone!==Regions.current()){
    if(v.model){v.model.dispose();v.model=null;}
    continue;
   }
   const p=v.p;
   smooth(p,v.target,dt);
   const distance=Math.hypot(pos.x-p.x,pos.z-p.z,pos.y-p.y);
   if(distance>(lowPower?210:410)){if(v.model){v.model.dispose();v.model=null;}continue;}
   v.model??=Rotorcraft.create(root());draw(p,v.model,v.colors,-1,distance);
  }
  Rotorcraft.audio(rpm,volume,inside);
 }
 function wash(x,z){
  for(const p of plumes)if((x-p.x)**2+(z-p.z)**2<100)return true;
  return false;
 }
 function dots(c,x,z,scale,r,radius){
  if(!pad&&!own&&!remote.size)return;
  const a=Math.cos(r),b=Math.sin(r);
  function icon(p,base){
   let dx=(p.x-x)*scale,dz=(p.z-z)*scale;
   const d=Math.hypot(dx,dz);
   if(base&&d>radius+9)return;
   const k=Math.min(1,radius/Math.max(1,d));
   c.save();c.translate((dx*a-dz*b)*k,(dx*b+dz*a)*k);
   c.fillStyle=base?'#167a70':'#fbc35c';c.strokeStyle='#112e39';c.lineWidth=2;
   if(base){
    c.beginPath();c.arc(0,0,12,0,tau);c.fill();c.stroke();
    c.fillStyle='white';c.font='bold 17px sans-serif';c.textAlign='center';c.fillText('H',0,6);
   }else{
    c.rotate(r-p.angle);c.fillRect(-3,-19,6,15);c.fillRect(-7,-18,14,3);
    c.beginPath();c.arc(0,0,8,0,tau);c.fill();c.stroke();
    c.fillRect(-14,-2,28,4);c.strokeRect(-14,-2,28,4);
   }
   c.restore();
  }
  if(pad)icon(pad,true);
  for(const [id,v] of remote)if(id!==passenger)icon(v.p,false);
  if(own)icon(own,false);
 }
 function key(e){
  if(e.code==='KeyH'){e.preventDefault();if(!e.repeat)toggle();return true;}
  if(!own&&!wanted)return false;
  if(!e.repeat){
   if(own&&!recovering){
    if(e.code==='KeyU'){$('airMenu').hidden=true;AirTools.menu(colors);}
    if(/^Digit[1-4]$/.test(e.code)&&$('airMenu').hidden)AirTools.choose(+e.code.at(-1)-1);
    if(e.code==='KeyR')AirTools.trigger(true);
   }
   if(e.code==='KeyC'&&own)toggleCamera();
   if(e.code==='KeyL')route();
   if(e.code==='Escape'){$('airSeats').hidden=$('airMenu').hidden=true;HUD.unlock();}
   if(e.code.startsWith('Digit')&&!$('airMenu').hidden)go(Object.keys(names)[+e.code.at(-1)-1]);
  }
  if(e.code==='Space'||e.code.startsWith('Arrow')||e.ctrlKey)e.preventDefault();
  keys.add(e.code);
  return true;
 }
 function init(){
  $('airToggle').onclick=()=>{$('airToggle').blur();toggle();};
  $('airRoute').onclick=route;
  $('seatButton').onclick=()=>{if(!recovering){$('airMenu').hidden=true;AirTools.menu(colors);}};
  for(let i=0;i<4;i++)$('airSeat'+i).onclick=()=>AirTools.choose(i);
  releases.push(holdTouchButton($('airFire'),AirTools.trigger));
  window.addEventListener('keyup',e=>{if(e.code==='KeyR')AirTools.trigger(false);});
  window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')AirTools.trigger(false);});
  window.addEventListener('pointercancel',AirTools.release);
  for(const id in names)$('air_'+id).onclick=()=>go(id);
  for(const [button,key] of Object.entries({airUp:'Space',airDown:'ControlLeft',airLeft:'KeyQ',airRight:'KeyE',airFast:'ShiftLeft'})){
   releases.push(holdTouchButton($(button),v=>v?keys.add(key):keys.delete(key)));
  }
  window.addEventListener('pointerdown',Rotorcraft.unlock,{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){Rotorcraft.audio(0,0,false);ShotSound.stop();}});
  setup();
 }
 return {init,setup,beforeRegion,active,update,step,sync,pose,request:()=>wanted,
  cancelTransfer:()=>{transfer=null;if(passenger)recover();},moving:()=>transfer!==null,commands:AirTools.commands,switchSeat,release:()=>{AirTools.release();releases.forEach(f=>f());},disconnect,
  toggle,toggleCamera,go,key,wash,dots};
})();
