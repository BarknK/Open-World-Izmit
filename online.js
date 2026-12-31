'use strict';

// Remote avatars are separate from the instanced local crowds in both scenes.
const Online=(()=>{
 const peers=new Map();
 // Share one dynamic character batch across peers. Name tags, shadows and vehicles
 // stay on their own roots so seating and passenger visibility remain independent.
 const actors=new THREE.Group(),instances=new THREE.Group();
 let rebuild=false,drawActors=null;
 function clearInstances(){
  instances.removeFromParent();
  for(const mesh of instances.children)mesh.dispose();
  instances.clear();drawActors=null;
 }
 function renderPeers(scene){
  if(rebuild){
   clearInstances();
   if(actors.children.length){
    actors.userData.actorRange=lowPower?112:166;
    drawActors=batch(actors,true,instances);
    scene.add(instances);
   }
   rebuild=false;
  }
  drawActors?.();
 }
 const palette=[0x188c98,0xcf5834,0x805aca,0x327935,0xc08028,0x316acc,0xc34370];
 const color=id=>palette[(id-1)%palette.length];
 // Lighter variants of the roster colors for the translucent chat panel.
 const chatColors=['#60eee2','#ff987d','#d1afff','#8beb91','#ffbf58','#87c6ff','#ff98ce',
                   '#c4ed70','#ffa65e','#a8acff','#70f5b5','#fff384','#62dcff','#ff8799'];
 function chatName(entry){
  const label=document.createElement('strong');
  label.textContent=entry.name;
  label.style.color=chatColors[(entry.sender-1)%chatColors.length];
  return label;
 }
 let mySeat=0;
 let session=null,notice,rideButton,ride=null,wanted=null,snapshot=null;
 let startGame,gameStarted=false,offline=false,rosterKey='';
 let clockOffset=null,noticeTimer,playerName='',passengerHeading=null,rideHintAt=0,carDelay=.19;
 const transitSamples=[],chatQueue=[];
 let chatSince=0,presenceSince=0,chatSequence=0;
 const chatOpen=()=>!$('worldChatForm').hidden;
 function transit(){
  return active()&&snapshot?.trams?World.transitAt(transitSamples,clock()-.18):null;
 }
 function openChat(){
  if(!active()||document.querySelector('dialog[open]')||Regions.busy())return;
  HUD.pauseInput();
  const log=$('worldChatLog'),follow=log.scrollHeight-log.scrollTop-log.clientHeight<24;
  document.body.classList.add('typing');
  $('worldChatForm').hidden=false;$('worldChatToggle').hidden=true;
  $('worldChatText').focus({preventScroll:true});
  if(follow||HUD.mobile())log.scrollTop=log.scrollHeight;
 }
 function closeChat(){
  if(!chatOpen())return;
  $('worldChatForm').hidden=true;$('worldChatToggle').hidden=false;
  document.body.classList.remove('typing');
  followPreview();
  $('worldChatText').blur?.();$('worldChatStatus').textContent='';
  resetMovementInput();
 }
 const balloons=new Map(),screenPoint=new THREE.Vector3();
 function clearBubbles(){
  balloons.clear();$('bubbles').replaceChildren();
 }
 function addBubble(entry){
  if(entry.zone!==local().zone||journey||clock()-entry.at>7)return;
  const peer=peers.get(entry.sender);
  if(entry.uid!==session.uid&&peer?.current?.uid!==entry.uid)return;
  if(!balloons.has(entry.uid)){
   const el=document.createElement('div');el.className='bubbleStack';el.hidden=true;
   $('bubbles').append(el);balloons.set(entry.uid,{el,sender:entry.sender,items:[]});
  }
  const stack=balloons.get(entry.uid),line=document.createElement('span');
  line.textContent=entry.text;
  stack.el.append(line);stack.items.push({line,until:entry.at+7});
  if(stack.items.length>3)stack.items.shift().line.remove();
 }
 function bubbles(){
  if(!balloons.size)return;
  const t=clock(),me=local();
  for(const [uid,stack] of balloons){
   const {el,items,sender}=stack;
   while(items.length&&items[0].until<=t)items.shift().line.remove();
   const mine=uid===session?.uid;
   const peer=peers.get(sender),other=peer?.current;
   if(!items.length||(!mine&&other?.uid!==uid)){
    el.remove();balloons.delete(uid);continue;
   }
   const vehicleOwner=mine?ride:other.riding;
   const host=vehicleOwner?peers.get(vehicleOwner):peer;
   const point=mine?pos:vehicleOwner===session.id?pos:host?.root?.parent&&host.tag.position;
   if(!point||(!mine&&other.floor!==me.floor)||point.distanceToSquared(pos)>32*32){el.hidden=true;continue;}
   screenPoint.copy(point);
   screenPoint.y+=mine||point===pos?2.22:.34;
   screenPoint.project(camera);
   const {x,y,z}=screenPoint;
   if(z< -1||z>1||Math.abs(x)>1||Math.abs(y)>1){el.hidden=true;continue;}
   el.style.transform='translate('+Math.round((1+x)*innerWidth/2)+'px,'+Math.round((1-y)*innerHeight/2)+'px) translate(-50%,-100%)';
   if(el.hidden)el.hidden=false;
  }
 }
 function receiveChat(data){
  if(data.chatAck===chatQueue[0]?.seq)chatQueue.shift();
  if(!data.chat?.length&&!data.presence?.length)return;
  const log=$('worldChatLog');
  const follow=log.scrollHeight-log.scrollTop-log.clientHeight<24;
  for(const entry of data.presence||[]){
   if(entry.id<=presenceSince)continue;
   presenceSince=entry.id;
   const line=document.createElement('p'),author=document.createElement('strong');
   author.textContent='Sistem';
   const content=document.createElement('span');
   if(entry.name&&entry.sender){
    content.textContent=entry.text.slice(entry.name.length);
    line.append(author,'  ',chatName(entry),content);
   }else{
    content.textContent='  '+entry.text;
    line.append(author,content);
   }
   log.append(line);
  }
  for(const entry of data.chat||[]){
   if(entry.id<=chatSince)continue;
   chatSince=entry.id;
   const line=document.createElement('p'),author=chatName(entry);
   const content=document.createElement('span');
   content.textContent='  '+entry.text;
   line.append(author,content);log.append(line);
   addBubble(entry);
  }
  while(log.children.length>50)log.firstElementChild.remove();
  if(follow||HUD.mobile()&&!chatOpen())log.scrollTop=log.scrollHeight;
 }
 function followPreview(){
  if(!HUD.mobile()||chatOpen())return;
  const log=$('worldChatLog');
  log.scrollTop=log.scrollHeight;
 }
 function clearChat(){
  chatSince=0;presenceSince=0;chatQueue.length=0;
  $('worldChatLog').replaceChildren();clearBubbles();
 }
 const queued=new Map();
 const active=()=>session?.id!=null&&clockOffset!==null;
 const clock=()=>active()?performance.now()/1000+clockOffset:time;
 function traffic(){
  if(!active()||!snapshot)return null;
  return snapshot;
 }
 function impact(hit){if(active())queued.set(hit.id,hit);}
 function receive(data,elapsed){
  const offset=data.clock+Math.min(.15,elapsed/2)-performance.now()/1000;
  if(clockOffset===null||Math.abs(offset-clockOffset)>.5)clockOffset=offset;
  else clockOffset+=.14*(offset-clockOffset);
  carDelay+=.06*(Math.min(.36,.16+elapsed*.6)-carDelay);
  if(data.traffic)snapshot={...data.traffic,at:data.clock};
  if(snapshot?.trams&&snapshot.at>(transitSamples.at(-1)?.at??-Infinity)){
   if(snapshot.at-(transitSamples.at(-1)?.at??snapshot.at)>.65)transitSamples.length=0;
   transitSamples.push(snapshot);
   if(transitSamples.length>24)transitSamples.shift();
  }
  StreetLife.receive(data.centers);
  if(data.hits?.length)StreetLife.impacts()?.receive(data.hits);
 }
 function candidate(){
  if(Flight.active()||Cinema.seated()||scene?.userData.explore?.riding||scene?.userData.explore?.indoor(pos)||!active()||journey||ride||wanted||!activeDrive()||activeDrive().driving||!World.driveArea(local()))return;
  return nearby().filter(p=>p.car&&Math.abs(p.y-pos.y)<2&&Math.abs(p.speed)<1.5&&Math.hypot(p.x-pos.x,p.z-pos.z)<4.7)
   .sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];
 }
 function mount(){
  if(ride||wanted){dismount();return;}
  const target=candidate();
  if(target){wanted=target.id;resetMovementInput();}
 }
 function dismount(){
  wanted=null;
  if(!ride)return;
  const peer=peers.get(ride)?.current;
  // A driver may have fast-travelled away. Leave at the last car position.
  const driver=peer?.car?peer:null;
  ride=null;mySeat=0;passengerHeading=null;document.body.classList.remove('riding');resetMovementInput();
  const drive=activeDrive();
  drive.resetCamera();
  const x=driver?.x??pos.x,z=driver?.z??pos.z,a=driver?.angle??yaw;
  drive.leaveAt(drive.exitPoint(x,z,a,true)||drive.area.fallback);
 }
 function follow(dt){
  const p=peers.get(ride);
  if(!p?.current?.car||!activeDrive()){dismount();return;}
  if(!p.vehicle)return;
  const car=p.vehicle.root;
  pos.copy(car.position);
  const heading=car.rotation.y;
  if(passengerHeading===null)passengerHeading=heading;
  const delta=heading-passengerHeading;
  passengerHeading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-12*dt));
  activeDrive().camera(p.renderSpeed,p.vehicle,mySeat,passengerHeading,dt);
 }
 function rideUI(){
  const target=candidate();
  rideButton.hidden=!(ride||target||wanted);
  if(!rideButton.hidden){
   const label=ride?'G · Araçtan in':wanted?'G · İptal':'G · Yolcu ol ('+target.name+')';
   if(rideButton.textContent!==label)rideButton.textContent=label;
  }
 }
 function local(){
  const drive=activeDrive();
  const car=!!drive?.driving;
  const a=car?drive.heading:player.root.rotation.y;
  return {zone:Regions.current(),floor:floorIndex,dance:Social.dance(),sitting:Cinema.seated()||undefined,bike:scene?.userData.explore?.riding||undefined,
   steer:car?drive.steer:0,brake:car&&drive.braking,speed:car?drive.speed:0,x:pos.x,y:pos.y,z:pos.z,angle:Math.atan2(Math.sin(a),Math.cos(a)),car,...Flight.pose()};
 }
 function avatar(id,name){
  const root=new T.Group();
  const human=person(true,null,actors,root),vehicle=null;
  human.root.traverse(m=>{
   if(m.userData.tint===0x147777)m.userData.tint=color(id);
  });
  rebuild=true;
  const c=document.createElement('canvas');c.width=448;c.height=64;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#112d39';ctx.fillRect(0,0,448,64);
  ctx.fillStyle='#'+color(id).toString(16).padStart(6,'0');ctx.fillRect(0,0,13,64);
  ctx.fillStyle='#fff';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText(name,230,45,408);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  tag.scale.set(2.4,.4,1);root.add(tag);
  return {human,vehicle,root,tag,id,name,vehicleSamples:[],renderSpeed:0};
 }
 function hide(p){
  p.root?.removeFromParent();p.current=null;p.vehicleSamples.length=0;
 }
 function removePeer(p){
  hide(p);
  if(p.human){
   p.human.root.removeFromParent();rebuild=true;
   if(!actors.children.length)clearInstances();
  }
  if(p.vehicle)MotorCar.dispose(p.vehicle.root);
  p.bike?.traverse(m=>{if(m.isInstancedMesh){m.dispose();if(m.geometry.type==='TorusGeometry')m.geometry.dispose();}});
  p.tag?.material.map.dispose();
  p.tag?.material.dispose();
  peers.delete(p.id);
 }
 function offset(){return [0,-1.35,1.35,-2.65,2.65][((session?.id||1)-1)%5];}
 function sync(data){
  if(!session.id){
   session.id=data.id;
   if(campusActive&&!campusScene.userData.drive.driving&&Math.hypot(pos.x-Umuttepe.spawn.x,pos.z-Umuttepe.spawn.z)<.15){
    pos.x+=offset();
   }else if(Regions.current()==='city'&&Math.hypot(pos.x+.55,pos.z+39)<.15){
    pos.z+=offset();
   }
  }
  session.uid=data.uid;
  if(data.full){
   const present=new Set(data.players.map(p=>p.id));
   for(const p of peers.values())if(!present.has(p.id)||p.id===data.id)removePeer(p);
  }
  for(const id of data.removed||[])if(peers.has(id))removePeer(peers.get(id));
  for(const state of data.players){
   if(state.id===data.id)continue;
   const name=state.name||'Oyuncu '+state.id;
   const peer=peers.get(state.id);
   if(peer?.name!==name||peer?.current?.uid!==state.uid){
    if(peer)removePeer(peer);
    peers.set(state.id,{id:state.id,name,vehicleSamples:[]});
   }
   const current=peers.get(state.id),samples=current.vehicleSamples;
   if(!state.car||current.current?.zone!==state.zone)samples.length=0;
   const at=Number.isFinite(state.at)?state.at:data.clock;
   if(state.car&&at>(samples.at(-1)?.at??-Infinity)){
    samples.push({...state,at});
    if(samples.length>12)samples.shift();
   }
   current.current=state;
  }
  Flight.sync(data,peers,color);
  // Rebuild collision candidates once per network delta, not per physics substep.
  neighbours.length=0;
  const drive=activeDrive(),area=World.driveArea(local());
  if(area)for(const {current} of peers.values()){
   if(current&&!current.air&&!current.pilot&&World.driveArea(current)===area)neighbours.push(current);
  }
  if(wanted&&data.ride===wanted&&area&&drive&&!drive.driving){
   mySeat=data.seat||1;
   if(ride!==wanted){
    drive.resetCamera();
    ride=wanted;passengerHeading=null;
    drive.setSeated(true);
    document.body.classList.add('riding');
   }
  }else if(data.denied||ride&&!data.ride){
   dismount();message('Sürücü ayrıldı, araç hareket etti veya boş koltuk kalmadı.');
  }
  cabins.clear();
  if(area){
   const assign=(id,index,who)=>{
    if(!cabins.has(id))cabins.set(id,[color(id)]);
    cabins.get(id)[index]=color(who);
   };
   if(ride)assign(ride,mySeat,data.id);
   for(const s of nearby())if(s.riding&&s.seat)assign(s.riding,s.seat,s.id);
  }
  if(drive?.driving){
   const passengers=nearby().filter(p=>p.riding===data.id).length;
   const label='V · Araçtan in  ('+passengers+'/3 yolcu)';
   if($('drive').textContent!==label)$('drive').textContent=label;
  }
  if(data.roster)syncRoster(data.roster,data.id);
  $('worldChat').hidden=false;
 }
 function syncRoster(players,ownId){
  const list=players.slice().sort((a,b)=>Number(b.id===ownId)-Number(a.id===ownId)||a.id-b.id);
  const key=JSON.stringify(list.map(({id,name})=>[id,name]));
  if(key!==rosterKey){
   rosterKey=key;
   const items=list.map(({id,name})=>{
    const item=document.createElement('li');
    item.textContent=name||'Oyuncu '+id;
    item.title=item.textContent;
    item.style.setProperty('--player-color','#'+color(id).toString(16).padStart(6,'0'));
    if(id===ownId)item.setAttribute('aria-current','true');
    return item;
   });
   $('playerCount').textContent=list.length+' çevrim içi';
   const container=$('playerNames'),scroller=HUD.mobile()?container:container.parentElement;
   const scroll=scroller.scrollTop;
   container.replaceChildren(...items);
   scroller.scrollTop=scroll;
  }
  $('playerRoster').hidden=false;
 }
 function waitForConnection(text){
  Voice.disconnect();
  Cinema.suspend();
  clockOffset=null;
  HUD.pauseInput();
  closeChat();
  const gate=$('connectionGate');
  if($('connectionStatus').textContent!==text)$('connectionStatus').textContent=text;
  if(!gate.open)gate.showModal();
 }
 function resumeGame(){
  const gate=$('connectionGate');
  if(gate.open)gate.close();
  if(!gameStarted){gameStarted=true;startGame();}
 }
 const neighbours=[],empty=[];
 function nearby(){return active()?neighbours:empty;}
 // Seat indices come from the driver’s room, including our own omitted delta.
 const cabins=new Map();
 function occupants(id=session?.id){
  return cabins.get(id)||[id?color(id):0x147777];
 }
 function* targets(){
  if(active())for(const p of peers.values())if(p.current)yield p.current;
 }
 function update(dt,t){
  if(!session)return;
  if(performance.now()>=rideHintAt){rideUI();rideHintAt=performance.now()+90;}
  const me=local();
  const stamp=clock(),sampleAt=stamp-carDelay,drive=activeDrive();
  for(const p of peers.values()){
   const s=p.current;
   if(!s||s.riding||s.air||s.pilot||(s.car&&!drive)||s.zone!==me.zone||Math.abs(me.x-s.x)>(lowPower?112:166)||Math.abs(me.z-s.z)>(lowPower?112:166)||s.floor!==me.floor||me.zone==='bus'){
    p.root?.removeFromParent();
    if(p.human)p.human.root.visible=false;
    continue;
   }
   if(!p.root){const saved=seed;Object.assign(p,avatar(p.id,p.name));seed=saved;}
   const parent=campusActive?campusScene:scene;
   const snap=p.root.parent!==parent||!!p.vehicle?.root.visible!==s.car;
   if(s.car&&!p.vehicle)p.vehicle=MotorCar.make(p.root,color(p.id));
   if(p.root.parent!==parent)parent.add(p.root);
   const {human,vehicle,tag}=p;
   human.root.visible=human.shadow.visible=!s.car;
   if(vehicle)vehicle.root.visible=vehicle.shadow.visible=s.car;
   const obj=s.car?vehicle.root:human.root,q=obj.position;
   if(p.bike)p.bike.visible=false;
   if(s.car){
    const motion=World.vehicleAtTime(p.vehicleSamples,sampleAt)||s;
    p.renderSpeed=snap?motion.speed:T.MathUtils.damp(p.renderSpeed,motion.speed,15,dt);
    drive.place(vehicle,motion.x,motion.z,motion.angle);
    for(const {joint} of vehicle.wheels)joint.rotation.x+=p.renderSpeed*dt/.345;
    vehicle.steer=T.MathUtils.damp(vehicle.steer||0,s.steer||0,12,dt);
    vehicle.controls(vehicle.steer,p.renderSpeed,s.brake);
    vehicle.occupy(occupants(p.id),ride===p.id&&drive.inside?mySeat:-1);
   }else{
    const dist=Math.hypot(s.x-q.x,s.z-q.z);
    const k=snap||dist>8?1:1-Math.exp(-14*dt);
    q.x+=(s.x-q.x)*k;q.z+=(s.z-q.z)*k;
    const deck=campusActive?Umuttepe.bridge.surface(q.x,q.z):undefined;
    q.y=campusActive?(deck!==undefined&&Math.abs(deck-s.y)<1.3?deck:Umuttepe.alt(q.x,q.z)):s.y;
    const a=s.angle-obj.rotation.y;
    obj.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*k;
    Social.restore(human);
    if(s.sitting)Cinema.seatPose(human);
    else{
     if(p.wasSitting)for(const {leg} of human.limbs)leg.rotation.z=0;
     pose(human,Math.min(6,dist*10),dt,t);
     if(s.bike)SekaExplore.pedal(p.bike??=SekaExplore.bicycle(p.root),human,t,dist*10);
    }
    Social.remote(human,s,stamp);
    p.wasSitting=s.sitting;
   }
   tag.position.set(q.x,q.y+(s.sitting?1.93:2.56),q.z);
   tag.visible=ride!==p.id&&Math.hypot(me.x-q.x,me.z-q.z)<60;
  }
 }
 function dots(c,x,z,scale,rotation=0,radius=126){
  Flight.dots(c,x,z,scale,rotation,radius);
  if(!active())return;
  const me=local();
  const cosine=Math.cos(rotation),sine=Math.sin(rotation);
  const drawn=[];
  c.save();
  c.font='bold 22px Segoe UI';c.textAlign='center';c.textBaseline='middle';
  for(const {current:p} of peers.values()){
   if(!p||p.zone!==me.zone||p.floor!==me.floor)continue;
   const dx=(p.x-x)*scale,dz=(p.z-z)*scale;
   const shrink=Math.min(1,radius/Math.max(1,Math.hypot(dx,dz)));
   const dotX=(dx*cosine-dz*sine)*shrink,dotZ=(dx*sine+dz*cosine)*shrink;
   c.beginPath();c.arc(dotX,dotZ,6,0,Math.PI*2);
   c.fillStyle='#'+color(p.id).toString(16).padStart(6,'0');c.fill();
   c.strokeStyle='white';c.lineWidth=2;c.stroke();
   const name=p.name||'Oyuncu '+p.id,half=Math.min(c.measureText(name).width,156)/2+5;
   let label;
   const clampX=(value,y)=>{
    if(!Number.isFinite(radius))return value;
    const max=Math.max(0,Math.sqrt(Math.max(0,148**2-(Math.abs(y)+12)**2))-half);
    return Math.max(-max,Math.min(max,value));
   };
   for(const delta of [-16,16,-40,40,-64,64]){
    const y=Number.isFinite(radius)?Math.max(-130,Math.min(130,dotZ+delta)):dotZ+delta;
    const u=clampX(dotX,y);
    if(!drawn.some(other=>Math.abs(y-other.y)<23&&Math.abs(u-other.x)<half+other.half)){
     label={x:u,y,half};break;
    }
   }
   label??={x:clampX(dotX,dotZ),y:dotZ,half};
   drawn.push(label);
   c.fillStyle='#132e3a';c.fillRect(label.x-half,label.y-11,half*2,22);
   c.fillStyle='#fff';c.fillText(name,label.x,label.y,156);
  }
  c.restore();
 }
 function message(text){
  clearTimeout(noticeTimer);
  notice.textContent=text;notice.hidden=false;
  noticeTimer=setTimeout(()=>{notice.hidden=true;},3000);
 }
 function release(token){
  if(token)fetch('/api/leave',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({token}),keepalive:true}).catch(()=>{});
 }
 let regionEpoch=0;
 function leaveRegion(){
  Social.reset();dismount();cabins.clear();neighbours.length=0;regionEpoch++;snapshot=null;queued.clear();transitSamples.length=0;
  if(session)session.ack=null;
  for(const p of peers.values())removePeer(p);
  clearBubbles();
  rideButton.hidden=true;
 }
 function disconnect(){
  Flight.disconnect();Voice.disconnect();Cinema.reset();Social.reset();
  dismount();cabins.clear();neighbours.length=0;snapshot=null;clockOffset=null;queued.clear();transitSamples.length=0;rideButton.hidden=true;
  clearChat();$('worldChat').hidden=true;$('playerRoster').hidden=true;rosterKey='';
  closeChat();$('rosterToggle').setAttribute('aria-expanded','false');
  if(session){clearTimeout(session.timer);release(session.token);session=null;}
  for(const p of peers.values())removePeer(p);
  notice.hidden=true;
 }
 function refresh(){
  if(!session||session.pending)return;
  clearTimeout(session.timer);
  poll(session);
 }
 async function poll(s){
  if(session!==s||s.pending)return;
  s.pending=true;
  try{await syncOnce(s);}finally{s.pending=false;}
 }
 async function syncOnce(s){
  if(session!==s)return;
  try{
   const region=regionEpoch,start=performance.now(),hits=[...queued.values()].slice(0,8);
   const chat=start>=(s.chatAfter||0)?chatQueue[0]:undefined;
   if(chat)s.chatAfter=start+675;
   const pose=local(),same=s.ack&&s.lastPose&&Object.keys(pose).every(k=>pose[k]===s.lastPose[k]);
   const response=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({delta:true,ack:s.ack,token:s.token,name:s.token?undefined:playerName,pose:same?undefined:pose,ride:wanted||undefined,airRide:Flight.request(),...Flight.commands(),hits:hits.length?hits:undefined,chatSince,presenceSince,chat,tomato:Social.action(),...Cinema.request()}),signal:AbortSignal.timeout(5000)});
   if(session!==s){if(response.ok)release((await response.json()).token);return;}
   if(response.status===409){
    const status=await response.json();if(session!==s)return;
    s.errors++;
    waitForConnection(status.busy?'Sunucu yoğun. Otomatik olarak tekrar denenecek.':'Sunucu dolu. Birazdan tekrar denenecek.');
    s.timer=setTimeout(()=>poll(s),5000);
    return;
   }
   if(response.status===401){
    s.token=null;s.id=null;Flight.disconnect();Cinema.reset();leaveRegion();clearChat();
    waitForConnection('Oturum yenileniyor…');
   }
   else{
    if(!response.ok)throw Error();
    const data=await response.json();
    if(session!==s){release(data.token);return;}
    s.token=data.token||s.token;s.errors=0;
    Voice.bind(s.token);
    if(region!==regionEpoch){s.timer=setTimeout(()=>poll(s),0);return;}
    for(const hit of hits)queued.delete(hit.id);
    receive(data,(performance.now()-start)/1000);
    sync(data);receiveChat(data);Cinema.receive(data);Social.receive(data);s.ack=data.seq;s.lastPose=pose;resumeGame();
   }
  }catch{
   if(session!==s)return;
   s.errors++;s.ack=null;snapshot=null;transitSamples.length=0;
   waitForConnection('Sunucuya ulaşılamıyor. Bağlantı yeniden deneniyor…');
  }
  s.timer=setTimeout(()=>poll(s),s.errors?Math.min(10000,s.errors*1500):document.hidden?1000:journey?240:70);
 }
 function init(start){
  startGame=start;notice=$('netMessage');rideButton=$('ride');
  const toggle=$('rosterToggle');
  toggle.onclick=()=>{
   const expand=toggle.getAttribute('aria-expanded')!=='true';
   toggle.setAttribute('aria-expanded',String(expand));
   toggle.setAttribute('aria-label',$('playerCount').textContent+' · '+(expand?'Listeyi kapat':'Listeyi göster'));
  };
  $('worldChatToggle').onclick=openChat;
  $('worldChatClose').onclick=closeChat;
  $('worldChatForm').hidden=true;
  $('worldChatForm').onsubmit=e=>{
   e.preventDefault();
   const input=$('worldChatText'),status=$('worldChatStatus'),value=input.value.trim();
   if(!value)return;
   if(!active()){status.textContent='Sunucuya bağlanılıyor…';return;}
   if(chatQueue.length>=5){status.textContent='Biraz bekleyip tekrar gönder.';return;}
   chatQueue.push({seq:++chatSequence,text:value});
   status.textContent='';input.value='';input.focus();
  };
  rideButton.onclick=()=>{rideButton.blur();mount();};
  if(typeof location==='undefined'){start();return;}
  $('connectionGate').addEventListener('cancel',e=>e.preventDefault());
  const file=location.protocol==='file:';
  const dialog=$('joinGame'),input=$('playerName');
  dialog.addEventListener('keydown',e=>{
   if(!dialog.open||session||gameStarted||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||
      e.key.toLowerCase()!=='o'||e.target===input||document.activeElement===input)return;
   e.preventDefault();
   e.stopPropagation();
   offline=true;
   dialog.close();
   $('cinemaForm').hidden=true;
   document.querySelector('.cinemaKeys').hidden=true;
   document.querySelector('.cinemaNote').textContent='Ortak YouTube yayını çevrim içi modda kullanılabilir.';
   resumeGame();
  });
  function join(){
   Voice.prepare();
   if(file||offline||!playerName||session)return;
   waitForConnection('Sunucuya bağlanılıyor…');
   session={token:null,errors:0};
   poll(session);
  }
  window.addEventListener('pagehide',disconnect);
  window.addEventListener('resize',followPreview);
  window.addEventListener('pageshow',e=>{if(e.persisted)join();});
  dialog.addEventListener('cancel',e=>e.preventDefault());
  $('joinForm').onsubmit=e=>{
   e.preventDefault();
   if(offline)return;
   if(file){$('connectionLink').hidden=false;$('connectionLink').focus();return;}
   const name=input.value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim();
   if(!name){input.setCustomValidity('Oyuncu adı gir.');input.reportValidity();return;}
   playerName=name;
   Voice.requestPermission();
   dialog.close();
   join();
  };
  input.oninput=()=>input.setCustomValidity('');
  dialog.showModal();
  $('joinTitle').focus();
 }
 return {init,message,refresh,targets,occupants,bubbles,renderPeers,leaveRegion,closeChat,canPlay:()=>typeof location==='undefined'||offline||active(),nearby,update,dots,offset,clock,traffic,transit,openChat,chatOpen,impact,active,mount,dismount,follow,riding:()=>!!ride,boarding:()=>!!wanted};
})();
