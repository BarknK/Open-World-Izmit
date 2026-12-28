'use strict';
// The WebGL sign and the official embedded player use the same plane in world space.
const Cinema=(()=>{
 const W=1280,H=720;
 let show=null,version=-1,pending=null,seq=0,focus=false,video=null;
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
  c.font='bold 30px Arial';c.fillText('KOÜ    /    UMUTTEPE    +    A KAPISI',84,174);
  c.fillStyle='#fff9e6';c.font='bold 100px Arial';c.fillText('Açık Hava Sineması',77,308,1120);
  circle(111,396,29,'#ffcb70');
  c.fillStyle='#082d44';c.beginPath();c.moveTo(104,382);c.lineTo(104,410);c.lineTo(126,396);c.fill();
  c.fillStyle='#fff';c.font='34px Arial';c.fillText('Sinema menüsünden bir YouTube bağlantısı seç.',164,408,985);
 }
 function placement(b){
  // Long southeast edge of the medical D block, facing platform 33.
  const [a,e]=b.r[0].slice(2,4),length=Math.hypot(a[0]-e[0],a[1]-e[1]);
  const nx=(e[1]-a[1])/length,nz=(a[0]-e[0])/length,angle=Math.atan2(nx,nz);
  const width=26,height=width*H/W;
  const setback=4;
  const x=(a[0]+e[0])/2+nx*setback,z=(a[1]+e[1])/2+nz*setback;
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
  obstacle(x-nx*.65,z-nz*.65,width+1.75,1.55,angle);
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
  root.userData.cinema={width,height,surface,normal:vec(nx,0,nz),
   transform:new T.Matrix4().multiplyMatrices(surface.matrixWorld,pixels),
   clip:new T.Matrix4(),css:new T.Matrix4(),relative:vec(0,0,0)};
 }
 function near(){
  return campusActive&&!!campusScene&&!journey&&Math.hypot(pos.x-Umuttepe.spawn.x,pos.z-Umuttepe.spawn.z)<=94;
 }
 function setDuck(on){
  if(duck===on)return;
  duck=on;updateMusicVolume();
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
 const position=()=>Math.max(0,Online.clock()-show.at);
 function destroy(){
  const old=video;video=null;visible=false;
  if(old){clearTimeout(old.timer);old.player?.destroy?.();}
  $('screenProjection').hidden=true;$('screenProjection').replaceChildren();
  $('cinemaAudio').hidden=true;setDuck(false);
 }
 function fail(message){
  failReason=message;destroy();Online.message(message);
 }
 function play(){
  if(!video?.ready||!show||!visible||ended)return;
  const p=video.player;
  if(!show.live){
   const duration=p.getDuration();
   if(duration>0&&position()>=duration){finish();return;}
   if(Math.abs(p.getCurrentTime()-position())>1.6)p.seekTo(position(),true);
  }
  p.playVideo();
 }
 function finish(){
  ended=true;destroy();Online.message('Gösterim sona erdi.');
 }
 async function createPlayer(){
  const ticket=video={ready:false,player:null};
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
      e.target.mute();e.target.setVolume(75);
      play();
     },
     onStateChange:e=>{
      if(video!==ticket)return;
      if(e.data===0){finish();return;}
      if(e.data===1&&!visible)e.target.pauseVideo();
      if(e.data!==1)setDuck(false);
     },
     onAutoplayBlocked:()=>{
      if(video===ticket)Online.message('Başlatmak için ekrandaki oynat tuşuna dokun.');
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
  if(video?.ready&&visible)video.player.pauseVideo();
  visible=false;setDuck(false);
  $('screenProjection').hidden=true;$('cinemaAudio').hidden=true;
 }
 function exit(){
  focus=false;document.body.classList.remove('watching-tv');
  $('cinemaExit').hidden=true;resetMovementInput();
 }
 function reset(){
  if(typeof location==='undefined')return;
  exit();destroy();version=-1;show=pending=null;ended=false;failReason='';
  $('cinemaControls').hidden=true;
  if($('cinemaDialog').open)$('cinemaDialog').close();
 }
 function watch(){
  if(!near())return;
  HUD.pauseInput();Online.closeChat();
  if($('cinemaDialog').open)$('cinemaDialog').close();
  focus=true;document.body.classList.add('watching-tv');$('cinemaExit').hidden=false;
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
  if(!area||portion<area*.51)return false;
  const x=innerWidth/2,y=innerHeight/2;
  css.set(x,0,0,x,0,-y,0,y,0,0,0,0,0,0,0,1).multiply(clip);
  // The CSS surface is flat. Use an independent Z column to keep it invertible.
  css.elements[8]=css.elements[9]=css.elements[11]=0;css.elements[10]=1;
  const el=$('screenProjection');
  const matrix='matrix3d('+css.elements.join(',')+')';
  if(matrix!==screen.cssValue){el.style.transform=matrix;screen.cssValue=matrix;}
  return true;
 }
 function draw(){
  if(typeof location==='undefined')return;
  updatePlayer();
  // In walking mode, cut a depth-tested window through the canvas to the iframe below.
  // The dedicated cinema camera keeps the player above the canvas for native controls.
  const mat=campusScene.userData.cinema.surface.material;
  const opacity=visible&&video?.ready&&!focus?0:1;
  if(mat.opacity!==opacity){mat.opacity=opacity;mat.color.setScalar(opacity);}
 }
 function updatePlayer(){
  const nearby=near();
  $('cinemaControls').hidden=Online.chatOpen();
  if(!nearby||!show||ended||failReason||document.hidden||document.querySelector('dialog[open]')||
     !project(campusScene.userData.cinema)){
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
  const p=video.player,playing=p.getPlayerState()===1,sound=playing&&!p.isMuted()&&p.getVolume()>0;
  setDuck(sound);
  const button=$('cinemaAudio');button.hidden=false;
  const title=sound?'Sesi kapat':'Sesi aç';
  if(button.textContent!==title)button.textContent=title;
  if(playing&&!show.live&&position()>(video.checkAt||0)){
   video.checkAt=position()+6;
   if(p.getDuration()>0&&Math.abs(p.getCurrentTime()-position())>3&&position()<p.getDuration())p.seekTo(position(),true);
  }
 }
 function adjustVolume(step){
  if(!visible||!video?.ready)return false;
  const player=video.player;
  const volume=clamp(player.getVolume()+step,0,100);
  player.setVolume(volume);
  Online.message('Video sesi %'+volume);
  nextCheck=0;
  return true;
 }
 function describe(){
  $('nowShowing').textContent=failReason||(ended?'Gösterim sona erdi.':show?
   (show.live?'Canlı yayın':'Yayında')+' · '+show.name:'Şu anda yayın yok.');
  $('cinemaStop').hidden=!show;
  $('cinemaWatch').textContent=failReason?'Tekrar dene':'Ekrana bak';
  $('cinemaStart').disabled=$('cinemaStop').disabled=!!pending;
 }
 function open(){
  if(!campusActive||journey||document.querySelector('dialog[open]'))return;
  if(!near()){Online.message('Sinema için A Kapısı peronlarına yaklaş.');return;}
  HUD.pauseInput();Online.closeChat();suspend();
  $('cinemaError').textContent='';describe();
  $('cinemaDialog').showModal();
 }
 function send(video,live=false){
  if(!near()||pending)return;
  pending={seq:++seq,video,live};
  $('cinemaError').textContent='';describe();Online.refresh();
 }
 function request(){
  return campusActive?{cinemaVersion:version,cinema:pending||undefined}:{};
 }
 function receive(data){
  if(!campusActive)return;
  if(data.cinemaVersion!==undefined&&data.cinemaVersion!==version){
   destroy();version=data.cinemaVersion;show=data.show;failReason='';ended=false;nextCheck=0;
   if($('cinemaDialog').open)describe();
  }
  if(!pending||data.cinemaAck?.seq!==pending.seq)return;
  const start=!!pending.video;pending=null;describe();
  if(data.cinemaAck.error){$('cinemaError').textContent=data.cinemaAck.error;return;}
  if(!$('cinemaDialog').open)return;
  $('cinemaDialog').close();
  if(start)watch();else exit();
 }
 function init(){
  if(typeof location==='undefined')return;
  $('cinemaMenu').onclick=open;$('cinemaWatch').onclick=watch;$('cinemaExit').onclick=exit;
  $('cinemaClose').onclick=()=>$('cinemaDialog').close();
  $('cinemaStop').onclick=()=>send('');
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
   if(!video?.ready||!visible)return;
   const p=video.player;
   if(p.getPlayerState()===1&&!p.isMuted()&&p.getVolume()>0)p.mute();
   else{
    if(!p.getVolume())p.setVolume(75);
    p.unMute();play();
   }
   nextCheck=0;
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
 }
 return {init,install,placement,near,adjustVolume,request,receive,reset,open,exit,suspend,draw,beforeRender,parseLink,
  watching:()=>focus,musicLevel:()=>duck?.08:1};
})();
if(typeof module!=='undefined')module.exports=Cinema;

