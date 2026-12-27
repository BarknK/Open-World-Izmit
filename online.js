'use strict';

// Remote avatars are separate from the instanced local crowds in both scenes.
const Online=(()=>{
 const peers=new Map(),materials=new Map();
 const palette=[0x188c98,0xcf5834,0x805aca,0x327935,0xc08028,0x316acc,0xc34370];
 const color=id=>palette[(id-1)%palette.length];
 let session=null,button,notice,rideButton,ride=null,wanted=null,snapshot=null;
 let clockOffset=null,warningUntil=0,playerName='';
 const transitSamples=[],chatQueue=[];
 let chatSince=0,chatSequence=0,unread=0;
 const chatOpen=()=>$('worldChat').open;
 function transit(){
  return active()&&snapshot?.trams?World.transitAt(transitSamples,clock()-.18):null;
 }
 function openChat(){
  if(!active()||document.querySelector('dialog[open]'))return;
  resetMovementInput();
  unread=0;
  $('worldChatToggle').textContent='Sohbet · T';
  $('worldChat').showModal();
  $('worldChatText').focus();
 }
 function receiveChat(data){
  if(data.chatAck===chatQueue[0]?.seq)chatQueue.shift();
  if(!data.chat?.length)return;
  const log=$('worldChatLog');
  const follow=log.scrollHeight-log.scrollTop-log.clientHeight<32;
  for(const entry of data.chat){
   if(entry.id<=chatSince)continue;
   chatSince=entry.id;
   const line=document.createElement('p'),author=document.createElement('strong');
   author.textContent=entry.name;
   const content=document.createElement('span');
   content.textContent='  '+entry.text;
   line.append(author,content);log.append(line);
   if(!chatOpen())unread++;
  }
  while(log.children.length>50)log.firstElementChild.remove();
  if(follow)log.scrollTop=log.scrollHeight;
  if(unread)$('worldChatToggle').textContent='Sohbet · '+unread;
 }
 function clearChat(){
  chatSince=0;unread=0;chatQueue.length=0;
  $('worldChatLog').replaceChildren();
  $('worldChatToggle').textContent='Sohbet · T';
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
  snapshot={...data.traffic,at:data.clock};
  if(snapshot.trams&&snapshot.at>(transitSamples.at(-1)?.at??-Infinity)){
   if(snapshot.at-(transitSamples.at(-1)?.at??snapshot.at)>.65)transitSamples.length=0;
   transitSamples.push(snapshot);
   if(transitSamples.length>24)transitSamples.shift();
  }
  receiveChat(data);
  if(campusActive&&data.traffic.ring)campusScene.userData.drive.receive(data.hits);
 }
 function candidate(){
  if(!active()||!campusActive||journey||campusScene.userData.drive.driving)return;
  return nearby().filter(p=>p.car&&Math.abs(p.speed)<1.5&&Math.hypot(p.x-pos.x,p.z-pos.z)<4.7)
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
  const driver=peers.get(ride)?.current?.zone==='campus'?peers.get(ride).current:null;
  ride=null;document.body.classList.remove('riding');resetMovementInput();
  const drive=campusScene.userData.drive;
  const x=driver?.x??pos.x,z=driver?.z??pos.z,a=driver?.angle??yaw;
  let exit;
  for(const r of [2.25,3.25,4.5,6])for(let i=0;i<12&&!exit;i++){
   const angle=a+Math.PI/2+i*Math.PI/6;
   const u=x+Math.sin(angle)*r,v=z+Math.cos(angle)*r;
   if(Umuttepe.allowed(u,v)&&!drive.pedestrianAt(u,v,angle)&&!drive.vehicleAt(u,v,angle))exit=[u,v];
  }
  const [u,v]=exit||Umuttepe.stop.go;
  pos.set(u,Umuttepe.alt(u,v),v);
  player.root.visible=true;player.shadow.visible=!firstPerson;
  player.root.scale.setScalar(firstPerson?.00001:1);pitch=.16;
 }
 function follow(){
  const p=peers.get(ride);
  if(!p?.current?.car||!campusActive){dismount();return;}
  const car=p.vehicle.root;
  pos.copy(car.position);
  yaw=car.rotation.y+pi;
  campusScene.userData.drive.camera();
 }
 function rideUI(){
  const target=candidate();
  rideButton.hidden=!(ride||target||wanted);
  if(!rideButton.hidden)rideButton.textContent=ride?'G · Araçtan in':wanted?'G · İptal':'G · Yolcu ol ('+target.name+')';
 }
 function local(){
  const drive=campusActive&&campusScene.userData.drive;
  const car=!!drive?.driving;
  const a=car?drive.heading:player.root.rotation.y;
  return {zone:journey?'bus':campusActive?'campus':'city',floor:campusActive?-1:floorIndex,
   speed:car?drive.speed:0,x:pos.x,y:pos.y,z:pos.z,angle:Math.atan2(Math.sin(a),Math.cos(a)),car};
 }
 function avatar(id,name){
  const root=new T.Group();
  const human=person(true,null,root,root),vehicle=car(id,root,root,color(id));
  for(const obj of [human.root,vehicle.root])obj.traverse(m=>{
   if(!m.isMesh)return;
   const c=m.userData.tint===0x147777?color(id):m.userData.tint;
   if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));
   m.material=materials.get(c);
  });
  const c=document.createElement('canvas');c.width=448;c.height=64;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#112d39';ctx.fillRect(0,0,448,64);
  ctx.fillStyle='#'+color(id).toString(16).padStart(6,'0');ctx.fillRect(0,0,13,64);
  ctx.fillStyle='#fff';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText(name,230,45,408);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  tag.scale.set(2.4,.4,1);root.add(tag);
  return {human,vehicle,root,tag,id,name};
 }
 function hide(p){
  p.root.removeFromParent();p.current=null;
 }
 function offset(){return [0,-1.35,1.35,-2.65,2.65][((session?.id||1)-1)%5];}
 function sync(data){
  if(!session.id){
   session.id=data.id;
   if(campusActive&&!campusScene.userData.drive.driving&&Math.hypot(pos.x-Umuttepe.spawn.x,pos.z-Umuttepe.spawn.z)<.15){
    pos.x+=offset();
   }else if(!campusActive&&!journey&&Math.hypot(pos.x+.55,pos.z+39)<.15){
    pos.z+=offset();
   }
  }
  for(const p of peers.values())if(!data.players.some(s=>s.id===p.id&&s.id!==data.id))hide(p);
  for(const state of data.players){
   if(state.id===data.id)continue;
   const name=state.name||'Oyuncu '+state.id;
   const peer=peers.get(state.id);
   if(peer?.name!==name){
    if(peer){hide(peer);peer.tag.material.map.dispose();peer.tag.material.dispose();}
    peers.set(state.id,avatar(state.id,name));
   }
   peers.get(state.id).current=state;
  }
  if(wanted&&data.ride===wanted&&campusActive&&!campusScene.userData.drive.driving){
   ride=wanted;
   player.root.visible=false;player.shadow.visible=false;
   document.body.classList.add('riding');
  }else if(data.denied||ride&&!data.ride){
   dismount();message('Sürücü ayrıldı, araç hareket etti veya boş koltuk kalmadı.');
  }
  if(campusActive&&campusScene.userData.drive.driving){
   const passengers=data.players.filter(p=>p.riding===data.id).length;
   $('drive').textContent='V · Araçtan in  ('+passengers+'/3 yolcu)';
  }
  button.textContent='●  '+data.players.length+(data.limit?'/'+data.limit:' kişi')+'  ·  '+playerName;
  $('worldChatToggle').hidden=false;
  button.title='Çevrim içi oyundan ayrıl';
  button.setAttribute('aria-pressed','true');
  if(performance.now()>warningUntil)notice.hidden=true;
 }
 function nearby(){
  if(!active())return [];
  return Array.from(peers.values(),p=>p.current).filter(s=>s?.zone==='campus');
 }
 function update(dt,t){
  if(!session)return;
  rideUI();
  const me=local();
  for(const p of peers.values()){
   const s=p.current;
   if(!s||s.riding||s.zone!==me.zone||Math.hypot(me.x-s.x,me.z-s.z)>190||s.floor!==me.floor||me.zone==='bus'){
    p.root.removeFromParent();continue;
   }
   const parent=campusActive?campusScene:scene;
   const snap=p.root.parent!==parent||p.vehicle.root.visible!==s.car;
   if(p.root.parent!==parent)parent.add(p.root);
   const {human,vehicle,tag}=p;
   human.root.visible=human.shadow.visible=!s.car;
   vehicle.root.visible=vehicle.shadow.visible=s.car;
   const obj=s.car?vehicle.root:human.root,q=obj.position;
   const dist=Math.hypot(s.x-q.x,s.z-q.z);
   const k=snap||dist>8?1:1-Math.exp(-14*dt);
   q.x+=(s.x-q.x)*k;q.z+=(s.z-q.z)*k;
   q.y=campusActive?Umuttepe.alt(q.x,q.z):s.y;
   const a=s.angle-obj.rotation.y;
   obj.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*k;
   if(s.car){
    campusScene.userData.drive.place(vehicle,q.x,q.z,obj.rotation.y);
    for(const {joint} of vehicle.wheels)joint.rotation.x+=s.speed*dt/.345;
   }
   else pose(human,Math.min(6,dist*10),dt,t);
   tag.position.set(q.x,q.y+2.56,q.z);
   tag.visible=Math.hypot(me.x-q.x,me.z-q.z)<60;
  }
 }
 function dots(c,x,z,scale,rotation=0,radius=126){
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
 function message(text){warningUntil=performance.now()+3000;notice.textContent=text;notice.hidden=false;}
 function release(token){
  if(token)fetch('/api/leave',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({token}),keepalive:true}).catch(()=>{});
 }
 function disconnect(){
  dismount();snapshot=null;clockOffset=null;queued.clear();transitSamples.length=0;rideButton.hidden=true;
  clearChat();$('worldChatToggle').hidden=true;
  if(chatOpen())$('worldChat').close();
  if(session){clearTimeout(session.timer);release(session.token);session=null;}
  for(const p of peers.values())hide(p);
  button.textContent='Çevrim içi oyna';button.title='Ortak dünyaya katıl';
  button.setAttribute('aria-pressed','false');notice.hidden=true;
 }
 async function poll(s){
  if(session!==s)return;
  try{
   const start=performance.now(),hits=[...queued.values()].slice(0,8);
   const response=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token:s.token,name:s.token?undefined:playerName,pose:local(),ride:wanted,hits,chatSince,chat:chatQueue[0]}),signal:AbortSignal.timeout(5000)});
   if(session!==s){if(response.ok)release((await response.json()).token);return;}
   if(response.status===409){
    const status=await response.json();if(session!==s)return;
    disconnect();message(status.busy?'Sunucu yoğun. Yeniden katılmayı deneyebilirsin.':'Oyun dolu ('+status.limit+' kişi). Daha sonra tekrar dene.');return;
   }
   if(response.status===401){s.token=null;s.id=null;dismount();clockOffset=null;transitSamples.length=0;clearChat();for(const p of peers.values())hide(p);}
   else{
    if(!response.ok)throw Error();
    const data=await response.json();
    if(session!==s){release(data.token);return;}
    s.token=data.token;s.errors=0;
    for(const hit of hits)queued.delete(hit.id);
    receive(data,(performance.now()-start)/1000);
    sync(data);
   }
  }catch{
   if(session!==s)return;
   s.errors++;dismount();snapshot=null;clockOffset=null;queued.clear();transitSamples.length=0;
   for(const p of peers.values())hide(p);
   message('Bağlantı yeniden deneniyor…');
  }
  s.timer=setTimeout(()=>poll(s),s.errors?Math.min(10000,s.errors*1500):70);
 }
 function init(start){
  button=$('online');notice=$('netMessage');rideButton=$('ride');
  $('worldChatToggle').onclick=openChat;
  $('worldChatClose').onclick=()=>$('worldChat').close();
  $('worldChat').addEventListener('close',resetMovementInput);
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
  if(typeof location==='undefined'||location.protocol==='file:')button.textContent='Tek kişilik';
  button.onclick=()=>{
   button.blur();
   if(session){disconnect();return;}
   if(location.protocol==='file:'){
    if(!notice.hidden){notice.hidden=true;return;}
    message('Çevrim içi oyun için klasörde node server.js çalıştır ve localhost:8080 adresini aç.');
    return;
   }
   button.textContent='Bağlanıyor…';
   session={token:null,errors:0};poll(session);
  };
  window.addEventListener('pagehide',disconnect);
  const join=()=>{if(playerName&&/^https?:$/.test(location.protocol)&&!session)button.onclick();};
  if(typeof location==='undefined'){start();return;}
  window.addEventListener('pageshow',e=>{if(e.persisted)join();});
  const dialog=$('joinGame'),input=$('playerName');
  dialog.addEventListener('cancel',e=>e.preventDefault());
  $('joinForm').onsubmit=e=>{
   e.preventDefault();
   const name=input.value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim();
   if(!name){input.setCustomValidity('Oyuncu adı gir.');input.reportValidity();return;}
   playerName=name;
   dialog.close();
   start();
   join();
  };
  input.oninput=()=>input.setCustomValidity('');
  dialog.showModal();
  if(!touchHardware?.matches)input.focus();
 }
 return {init,nearby,update,dots,offset,clock,traffic,transit,openChat,chatOpen,impact,active,mount,dismount,follow,riding:()=>!!ride};
})();
