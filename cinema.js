'use strict';
// The WebGL sign and the official embedded player use the same plane in world space.
const Cinema=(()=>{
 const W=1280,H=720;
 let show=null,version=-1,pending=null,seq=0,focus=false,video=null;
 let pinned=false,controller=false,sitting=false,volume=75,muted=true;
 let apiPromise=null,duck=false,visible=false,nextCheck=0,failReason='',ended=false;
 function parseLink(raw){
  try{
   const value=raw.trim();
   const url=new URL(value.includes('://')?value:'https://'+value);
   if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port)return null;
   const host=url.hostname.replace(/^www\./,'');
   const [kind,key]=url.pathname.slice(1).split('/');
   let id;
   if(host==='youtu.be')id=kind;
   else if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
    if(kind==='watch')id=url.searchParams.get('v');
    else if(['embed','live','shorts'].includes(kind))id=key;
   }
   return id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?{video:id,live:kind==='live'}:null;
  }catch{return null;}
 }
 function poster(c,w,h){
  const sky=c.createLinearGradient?.(0,0,0,h);
  if(sky){sky.addColorStop(0,'#061932');sky.addColorStop(.68,'#116075');sky.addColorStop(1,'#042238');}
  c.fillStyle=sky||'#102b45';c.fillRect(0,0,w,h);
  for(let i=0;i<127;i++){
   c.fillStyle=i%3?'#e6ffff66':'#ffffffcc';
   c.fillRect((i*383)%w,(i*i*7)%420,2+i%3,2+i%3);
  }
  function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();}
  circle(1030,464,124,'#ffb65f');
  for(const [level,color] of [[485,'#115367'],[526,'#0b354c'],[561,'#061f32']]){
   c.beginPath();c.moveTo(0,h);
   for(let x=0;x<=w;x+=16)c.lineTo(x,level+Math.sin(x/87+level)*32+Math.cos(x/43)*13);
   c.lineTo(w,h);c.fillStyle=color;c.fill();
  }
  c.fillStyle='#167288';c.fillRect(0,581,w,139);
  for(let i=0;i<93;i++){
   c.fillStyle=i%3?'#062d4c99':'#ffd189aa';
   c.fillRect((i*149)%w,582+i*13%138,6+i%10*5,2+i%4);
  }
  c.fillStyle='#fdc764';c.fillRect(84,111,98,8);
  c.font='bold 30px Arial';c.fillText('KOÜ    /    UMUTTEPE    /    AMFİ',84,174);
  c.fillStyle='#fff9e6';c.font='bold 100px Arial';c.fillText('Açık Hava Sineması',77,308,1120);
  circle(111,396,29,'#ffcb70');
  c.fillStyle='#082d44';c.beginPath();c.moveTo(104,382);c.lineTo(104,410);c.lineTo(126,396);c.fill();
  c.fillStyle='#fff';c.font='34px Arial';c.fillText('Sinema menüsünden bir YouTube bağlantısı seç.',164,408,985);
 }
 function placement(arena){
  const angle=arena.view,nx=Math.sin(angle),nz=Math.cos(angle);
  const width=21.6,height=width*H/W;
  const x=arena.c[0]-nx*8.65,z=arena.c[1]-nz*8.65;
  return {x,z,nx,nz,angle,width,height};
 }
 function install(root,b,alt,part,obstacle){
  const {x,z,nx,nz,angle,width,height}=placement(b);
  const feet=[];
  for(let i=-3;i<=3;i++){
   const u=i*width/7;
   feet.push({u,y:alt(x+nz*u-nx*1.65,z-nx*u-nz*1.65)});
  }
  const bottom=Math.max(...feet.map(foot=>foot.y))+1.45;
  const cy=bottom+height/2;
  obstacle(x-nx*1.08,z-nz*1.08,width+1.75,2.45,angle);
  function frame(u,y,d,w,h,depth,color){
   part(x+nz*u+nx*d,cy+y,z-nx*u+nz*d,w,h,depth,color,angle);
  }
  frame(0,0,-.65,width+1.75,height+1.75,1.55,0x152335);
  for(const sign of [-1,1]){
   frame(sign*(width/2+.5),0,.18,.65,height+1.75,.58,0x36485a);
   frame(0,sign*(height/2+.48),.18,width,.68,.58,0x273646);
   frame(0,sign*(height/2+.17),.49,width,.11,.08,0xf3bc59);
  }
  for(const foot of feet){
   const top=bottom+height-.4;
   frame(foot.u,(foot.y+top)/2-cy,-1.65,.86,top-foot.y,1.2,0x343f4c);
   frame(foot.u,foot.y+.18-cy,-1.65,2.3,.36,2.1,0x53606a);
  }
  const surface=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture(W,H,poster),fog:false,transparent:true,blending:T.NoBlending}));
  surface.position.set(x+nx*.51,cy,z+nz*.51);
  surface.rotation.y=angle;surface.updateMatrixWorld(true);root.add(surface);
  const pixels=new T.Matrix4().makeScale(width/W,-height/H,1);
  pixels.setPosition(-width/2,height/2,0);
  root.userData.cinema={arena:b,width,height,surface,viewRay:vec(0,0,0),normal:vec(nx,0,nz),
   transform:new T.Matrix4().multiplyMatrices(surface.matrixWorld,pixels),
   clip:new T.Matrix4(),css:new T.Matrix4(),relative:vec(0,0,0)};
 }
 function near(){
  return campusActive&&!!campusScene&&!journey&&World.nearCinema(pos);
 }
 function seat(){
  return near()?campusScene.userData.cinema.arena.findSeat(pos.x,pos.z,Online.nearby()):null;
 }
 function seatPose(m){
  m.body.position.y=-.63;m.body.rotation.y=0;m.shadow.visible=false;
  for(const {arm,leg,side} of m.limbs){
   leg.rotation.x=-pi/2;leg.rotation.z=side*.17;arm.rotation.x=-.35;
  }
 }
 function stand(){
  if(!sitting)return;
  sitting=false;player.shadow.visible=!firstPerson;
  for(const {leg} of player.limbs)leg.rotation.z=0;
  pose(player,0,0,time);
 }
 function toggleSeat(){
  if(sitting){stand();return true;}
  const spot=seat();
  if(!spot)return false;
  pos.set(spot[0],Umuttepe.alt(...spot),spot[1]);
  const tv=campusScene.userData.cinema.surface.position;
  yaw=Math.atan2(pos.x-tv.x,pos.z-tv.z);
  pitch=clamp(Math.atan2(pos.y+1.04-tv.y,Math.hypot(pos.x-tv.x,pos.z-tv.z)),-.55,.1);
  player.root.rotation.y=yaw+pi;
  resetMovementInput();sitting=true;seatPose(player);
  return true;
 }
 function setDuck(on){
  if(duck===on)return;
  duck=on;song.muted=on;updateMusicVolume();
 }
 function loadAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!apiPromise)apiPromise=new Promise((ok,reject)=>{
   const script=document.createElement('script');
   const timer=setTimeout(fail,14000);
   function fail(){
    clearTimeout(timer);script.remove();apiPromise=null;
    reject(Error('YouTube bağlantısı kurulamadı.'));
   }
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);ok(window.YT);};
   script.onerror=fail;script.src='https://www.youtube.com/iframe_api';
   document.head.append(script);
  });
  return apiPromise;
 }
 const position=()=>Math.max(0,(show.offset||0)+(show.paused?0:Online.clock()-show.at));
 function destroy(){
  const old=video;video=null;visible=false;
  if(old){clearTimeout(old.timer);old.player?.destroy?.();}
  $('screenProjection').hidden=true;$('screenProjection').replaceChildren();
 }
 function fail(message){
  failReason=message;destroy();if($('cinemaDialog').open)describe();Online.message(message);
 }
 function control(offset,paused){
  if(!controller||!show||show.live||pending||!near())return;
  const duration=video?.ready?video.player.getDuration():0;
  pending={seq:++seq,op:'control',version,offset:clamp(offset,0,duration>0?Math.max(0,duration-.25):604800),paused};
  $('cinemaError').textContent='';describe();Online.refresh();
 }
 // Only the host's deliberate changes in the native player should move the clock.
 // Local pauses due to a closed view, buffering and our own seeks stay local.
 function nativeChange(ticket,state){
  if(video!==ticket)return;
  if(!visible){if(state===1)ticket.player.pauseVideo();return;}
  if(state===0){finish();return;}
  if(state===1)ticket.blocked=false;
  if(document.hidden||!focus||!controller||show.live||pending||performance.now()<ticket.ignoreUntil)return;
  if(state===2&&!show.paused&&ticket.playing)control(ticket.player.getCurrentTime(),true);
  else if(state===1&&show.paused)control(ticket.player.getCurrentTime(),false);
 }
 function play(){
  if(!video?.ready||!show||!visible||ended||video.blocked||pending)return;
  const p=video.player,now=performance.now(),state=p.getPlayerState(),duration=p.getDuration();
  const current=p.getCurrentTime(),target=position();
  if(!show.live&&duration>0&&target>=duration){finish();return;}
  if(state===3)return;
  if(!show.live&&controller&&focus&&video.sample&&now>=video.ignoreUntil){
   const elapsed=(now-video.sample.ms)/1000;
   const jump=current-video.sample.time;
   if(Math.abs(current-target)>.8&&(jump < -1||jump>elapsed+1)){
    video.sample=null;control(current,show.paused);return;
   }
  }
  video.playing=state===1;
  if(!show.live&&(p.getPlaybackRate?.()??1)!==1)p.setPlaybackRate(1);
  // Live DVR windows are not absolute timestamps. Only chase a lagging live edge.
  const seek=show.live?duration>0&&duration-current>12:Math.abs(target-current)>(show.paused?.18:.7);
  if(seek&&now>=video.seekAfter){
   video.seekAfter=now+(show.live?15000:1500);
   video.ignoreUntil=now+1200;video.sample=null;
   p.seekTo(show.live?Math.max(0,duration-5):target,true);
  }else if(now>=video.ignoreUntil&&controller&&focus&&!show.live){
   video.sample={time:current,ms:now};
  }
  if(show.paused){
   if(state===1||state===-1||state===5){
    video.ignoreUntil=now+700;p.pauseVideo();
   }
  }else if(state!==1&&now>=video.retryAfter){
   video.ignoreUntil=now+700;video.retryAfter=now+1200;p.playVideo();
  }
 }
 function finish(){
  ended=true;destroy();if($('cinemaDialog').open)describe();Online.message('Gösterim sona erdi.');
 }
 async function createPlayer(){
  const ticket=video={ready:false,player:null,ignoreUntil:0,seekAfter:0,retryAfter:0};
  try{
   const yt=await loadAPI();
   if(video!==ticket)return;
   const wrapper=$('screenProjection'),node=document.createElement('div');
   wrapper.replaceChildren(node);wrapper.hidden=!visible;
   ticket.timer=setTimeout(()=>{if(video===ticket)fail('YouTube oynatıcı yanıt vermedi. Sinema menüsünden tekrar dene.');},20000);
   ticket.player=new yt.Player(node,{
    width:W,height:H,videoId:show.video,
    playerVars:{playsinline:1,origin:location.origin,controls:1,rel:0,
     start:show.live?0:Math.floor(position())},
    events:{
     onReady:e=>{
      if(video!==ticket)return;
      clearTimeout(ticket.timer);ticket.ready=true;
      e.target.setVolume(volume);
      if(muted)e.target.mute();else e.target.unMute();
      play();
     },
     onStateChange:e=>nativeChange(ticket,e.data),
     onAutoplayBlocked:()=>{
      if(video!==ticket)return;
      ticket.blocked=true;
      Online.message('Başlatmak için ekrandaki oynat tuşuna dokun.');
     },
     onError:e=>{
      if(video!==ticket)return;
      fail(e.data===101||e.data===150?'Bu videonun başka sitelerde oynatılması kapalı.':
       e.data===100?'Video gizli veya kaldırılmış.':'YouTube oynatma hatası ('+e.data+'). Başka bağlantı dene.');
     }
    }
   });
  }catch{if(video===ticket)fail('YouTube bağlantısı kurulamadı. Sinema menüsünden tekrar dene.');}
 }
 function suspend(){
  const pause=video?.ready&&visible;
  visible=false;
  if(pause){
   video.sample=null;video.playing=false;
   video.seekAfter=video.retryAfter=0;
   video.player.pauseVideo();
  }
  $('screenProjection').hidden=true;
 }
 function exit(){
  focus=false;document.body.classList.remove('watching-tv');
  resetMovementInput();
 }
 function setPinned(value){
  pinned=value;
  $('cinemaPin').checked=value;
  document.body.classList.toggle('tv-pinned',value);
  if(value&&focus)exit();
  if(!value&&!near()){
   destroy();$('cinemaControls').hidden=true;setDuck(false);
   if($('cinemaDialog').open)$('cinemaDialog').close();
  }
  nextCheck=0;
 }
 function leaveCampus(){
  if(!pinned){reset();return;}
  stand();exit();pending=null;
  if($('cinemaDialog').open)$('cinemaDialog').close();
 }
 function reset(){
  if(pinned)setPinned(false);
  stand();setDuck(false);controller=false;
  exit();destroy();version=-1;show=pending=null;ended=false;failReason='';
  $('cinemaControls').hidden=true;
  if($('cinemaDialog').open)$('cinemaDialog').close();
 }
 function watch(){
  if(!near())return;
  HUD.pauseInput();Online.closeChat();
  if($('cinemaDialog').open)$('cinemaDialog').close();
  if(pinned)setPinned(false);
  focus=true;document.body.classList.add('watching-tv');
  failReason='';nextCheck=0;
 }
 function beforeRender(){
  if(!focus)return;
  if(!near()){exit();return;}
  const {width,height,normal,surface}=campusScene.userData.cinema;
  const distance=Math.max(height/.74,width/(.92*camera.aspect))/(2*Math.tan(camera.fov*pi/360));
  camera.position.copy(surface.position).addScaledVector(normal,distance);
  camera.lookAt(surface.position);
 }
 // Convert the WebGL view-projection matrix to a CSS projective transform.
 // w is retained, so the embedded player follows the corners even at oblique angles.
 function project(screen){
  const {surface,normal,clip,css,transform,relative}=screen;
  if(relative.subVectors(camera.position,surface.position).dot(normal)<1)return false;
  camera.updateMatrixWorld();
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(transform);
  const m=clip.elements;
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(let i=0;i<4;i++){
   const x=i&1?W:0,y=i&2?H:0,w=m[3]*x+m[7]*y+m[15];
   if(w<=0)return false;
   const u=(m[0]*x+m[4]*y+m[12])/w,v=(m[1]*x+m[5]*y+m[13])/w;
   left=Math.min(left,u);right=Math.max(right,u);bottom=Math.min(bottom,v);top=Math.max(top,v);
  }
  const area=(right-left)*(top-bottom);
  const portion=Math.max(0,Math.min(1,right)-Math.max(-1,left))*Math.max(0,Math.min(1,top)-Math.max(-1,bottom));
  if(!area||portion<Math.min(area,4)*.25)return false;
  const x=innerWidth/2,y=innerHeight/2;
  css.set(x,0,0,x,0,-y,0,y,0,0,0,0,0,0,0,1).multiply(clip);
  // The CSS surface is flat. Use an independent Z column to keep it invertible.
  css.elements[8]=css.elements[9]=css.elements[11]=0;css.elements[10]=1;
  const el=$('screenProjection');
  const matrix='matrix3d('+css.elements.join(',')+')';
  if(matrix!==screen.cssValue){el.style.transform=matrix;screen.cssValue=matrix;}
  return true;
 }
 // Beyond the amphitheatre, only mute for a direct view of the screen.
 function lookingAtScreen(){
  const {surface,normal,relative,width,height,viewRay}=campusScene.userData.cinema;
  const offset=relative.subVectors(camera.position,surface.position);
  const depth=offset.dot(normal);
  if(depth<=0||offset.lengthSq()>85*85)return false;
  const direction=camera.getWorldDirection(viewRay);
  const facing=direction.dot(normal);
  if(facing>=0)return false;
  offset.addScaledVector(direction,-depth/facing);
  return Math.abs(offset.y)<height/2&&Math.abs(offset.x*normal.z-offset.z*normal.x)<width/2;
 }
 function draw(){
  const nearby=near(),dialog=$('cinemaDialog');
  setDuck(!!(nearby||focus||(pinned&&show&&!ended&&!failReason)||(campusActive&&lookingAtScreen())));
  if(!nearby&&!pinned&&dialog.open)dialog.close();
  if(pinned&&$('screenProjection').hidden){
   const status=failReason?'Yayın açılamadı':ended?'Yayın sona erdi':show?'Bağlanıyor…':'Yayın bekleniyor';
   if($('standbyText').textContent!==status)$('standbyText').textContent=status;
  }
  const hide=(!nearby&&!pinned)||Online.chatOpen()||!!dialog.open;
  if($('cinemaControls').hidden!==hide)$('cinemaControls').hidden=hide;
  if(typeof location==='undefined')return;
  updatePlayer(nearby);
  if(!campusActive)return;
  // In walking mode, cut a depth-tested window through the canvas to the iframe below.
  // The dedicated cinema camera keeps the player above the canvas for native controls.
  const mat=campusScene.userData.cinema.surface.material;
  const opacity=visible&&video?.ready&&!focus&&!pinned?0:1;
  if(mat.opacity!==opacity){mat.opacity=opacity;mat.color.setScalar(opacity);}
 }
 function updatePlayer(nearby){
  if(!show||ended||failReason||document.hidden||(!pinned&&(!nearby||
     (!$('cinemaDialog').open&&document.querySelector('dialog[open]'))||!project(campusScene.userData.cinema)))){
   if(visible)suspend();
   if(!nearby&&video)destroy();
   return;
  }
  if(!visible){
   visible=true;
   if(!video)createPlayer();
   else if(video.player){$('screenProjection').hidden=false;play();}
  }
  if(!video?.ready||performance.now()<nextCheck)return;
  nextCheck=performance.now()+300;
  play();
 }
 function soundLabels(){
  $('cinemaAudio').textContent=muted?'Sesi aç':'Sesi kapat';
  $('cinemaVolume').value=volume;
  $('cinemaLevel').textContent='%'+volume;
 }
 function readSound(){
  if(!video?.ready)return;
  const p=video.player;
  volume=p.getVolume();muted=p.isMuted()||volume===0;
 }
 function setSound(value,silent){
  volume=clamp(value,0,100);muted=silent||volume===0;
  soundLabels();
  if(!video?.ready)return;
  const p=video.player;
  p.setVolume(volume);
  if(muted)p.mute();
  else{
   p.unMute();
   if(video.blocked){video.blocked=false;video.retryAfter=0;play();}
  }
 }
 function adjustVolume(step){
  if(!visible||!video?.ready)return false;
  readSound();setSound(volume+step,false);
  Online.message('Video sesi %'+volume);
  return true;
 }
 function describe(){
  $('nowShowing').textContent=failReason||(ended?'Gösterim sona erdi.':show?
   (show.live?'Canlı yayın':show.paused?'Duraklatıldı':'Yayında')+' · '+show.name:'Şu anda yayın yok.');
  const local=near();
  $('cinemaForm').hidden=!local||!Online.active();
  $('cinemaWatch').hidden=!local||focus&&!failReason;
  $('cinemaExit').hidden=!focus;
  soundLabels();
  $('cinemaTimeline').hidden=!local||!controller||!show||show.live||ended;
  $('cinemaPause').textContent=show?.paused?'Devam et':'Duraklat';
  for(const id of ['cinemaBack','cinemaPause','cinemaNext'])$(id).disabled=!!pending;
  $('cinemaStop').hidden=!local||!show;
  $('cinemaWatch').textContent=failReason?'Tekrar dene':'Ekrana bak';
  $('cinemaStart').disabled=$('cinemaStop').disabled=!!pending;
 }
 function open(){
  if((!pinned&&!near())||document.querySelector('dialog[open]'))return;
  HUD.pauseInput();Online.closeChat();readSound();
  $('cinemaError').textContent='';describe();
  $('cinemaDialog').showModal();
 }
 function send(video,live=false){
  if(!near()||pending)return;
  pending={seq:++seq,video,live};
  $('cinemaError').textContent='';describe();Online.refresh();
 }
 function request(){
  if(campusActive)return {cinemaVersion:version,cinema:pending||undefined};
  return pinned?{cinemaVersion:version,cinemaFollow:true}:{};
 }
 function receive(data){
  if(!campusActive&&!pinned)return;
  if(data.cinemaVersion!==undefined&&data.cinemaVersion!==version){
   const same=show&&data.show&&show.id===data.show.id;
   if(!same)destroy();
   version=data.cinemaVersion;show=data.show;controller=!!show&&data.uid===show.owner;
   failReason='';ended=false;nextCheck=0;
   if(same&&video){
    video.sample=null;video.playing=false;video.seekAfter=video.retryAfter=0;
    video.ignoreUntil=performance.now()+900;
   }
   if($('cinemaDialog').open)describe();
  }
  if(!pending||data.cinemaAck?.seq!==pending.seq)return;
  const start=!!pending.video,update=pending.op==='control';pending=null;describe();
  if(data.cinemaAck.error){$('cinemaError').textContent=data.cinemaAck.error;return;}
  if(update||!$('cinemaDialog').open)return;
  $('cinemaDialog').close();
  if(start&&!pinned)watch();else exit();
 }
 function init(){
  if(typeof location==='undefined')return;
  $('cinemaMenu').onclick=open;$('cinemaWatch').onclick=watch;$('cinemaExit').onclick=()=>{$('cinemaDialog').close();exit();};
  $('cinemaPin').onchange=e=>{
   setPinned(e.target.checked);
   if($('cinemaDialog').open)$('cinemaDialog').close();
  };
  $('cinemaClose').onclick=()=>$('cinemaDialog').close();
  $('cinemaStop').onclick=()=>send('');
  $('cinemaPause').onclick=()=>control(position(),!show.paused);
  $('cinemaBack').onclick=()=>control(position()-10,show.paused);
  $('cinemaNext').onclick=()=>control(position()+10,show.paused);
  $('cinemaURL').oninput=()=>{
   $('cinemaLive').checked=!!parseLink($('cinemaURL').value)?.live;
   $('cinemaError').textContent='';
  };
  $('cinemaForm').onsubmit=e=>{
   e.preventDefault();
   const link=parseLink($('cinemaURL').value);
   if(!link){$('cinemaError').textContent='Geçerli bir YouTube video bağlantısı gir.';return;}
   send(link.video,$('cinemaLive').checked);
  };
  $('cinemaAudio').onclick=()=>{
   if(!near()&&!pinned)return;
   if(!$('cinemaDialog').open)readSound();
   setSound(volume||75,!muted);
  };
  $('cinemaVolume').oninput=e=>setSound(Number(e.target.value),false);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
 }
 return {init,install,placement,near,adjustVolume,request,receive,reset,open,exit,suspend,draw,beforeRender,parseLink,
  leaveCampus,pinned:()=>pinned,seat,toggleSeat,seatPose,stand,seated:()=>sitting,watching:()=>focus,musicLevel:()=>duck?0:1};
})();
if(typeof module!=='undefined')module.exports=Cinema;

