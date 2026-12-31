'use strict';
const Voice=(()=>{
 let ctx,output,worklet,link,token,uid,retry,connected=false;
 let mic,opening=false,generation=0,error='',volume=80,listening=true;
 const speakers=new Map(),muted=new Set();
 let asking=false,permissionIssue='',permissionStatus;
 const capture=()=>navigator.mediaDevices.getUserMedia({
  audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false
 });
 function micProblem(e){
  if(e.name==='NotAllowedError'||e.name==='SecurityError')return 'Mikrofon izni verilmedi. Site ayarlarından mikrofona izin verip tekrar dene.';
  if(e.name==='NotFoundError')return 'Mikrofon bulunamadı.';
  if(e.name==='NotReadableError')return 'Mikrofona erişilemiyor. Cihazı ve sistem izinlerini kontrol et.';
  return 'Mikrofon açılamadı. Cihazı ve izinleri kontrol et.';
 }
 // Called directly from the join gesture. Never route this stream to the audio graph.
 async function requestPermission(){
  if(!available()||asking||opening||mic||permissionStatus?.state==='granted')return;
  permissionIssue='';
  if(!navigator.mediaDevices?.getUserMedia){
   permissionIssue='Mikrofon için HTTPS veya localhost ve güncel bir tarayıcı gerekiyor.';
   refresh();return;
  }
  asking=true;
  try{
   const stream=await capture();
   stream.getTracks().forEach(track=>track.stop());
  }catch(e){
   permissionIssue=micProblem(e);
   if(token)Online.message(permissionIssue);
  }finally{
   asking=false;refresh();
  }
 }
 const available=()=>typeof WebSocket!=='undefined'&&typeof location!=='undefined'&&typeof window.AudioContext==='function';
 const send=text=>{if(link?.readyState===1)link.send(text);};
 function prepare(){
  if(!available())return;
  try{
   if(!ctx){
    ctx=new AudioContext({latencyHint:'interactive'});
    const limiter=ctx.createDynamicsCompressor();
    output=ctx.createGain();output.gain.value=listening?volume/100:0;
    output.connect(limiter);limiter.connect(ctx.destination);
    ctx.onstatechange=refresh;
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{error='Ses için ekrana dokun.';refresh();});
  }catch{error='Bu cihaz sesli sohbeti başlatamadı.';}
 }
 function refresh(){
  const micOn=!!mic,hear=listening&&volume>0;
  for(const [id,enabled,label,key] of [['Mic',micOn,'Mikrofon','K'],['Hear',hear,'Diğer oyuncuların sesi','N']]){
   const b=$('voice'+id),title=label+(enabled?' açık':' kapalı');
   b.setAttribute('aria-pressed',String(enabled));
   b.title=title+' ('+key+')';b.setAttribute('aria-label',title);
   $('voice'+id+'Text').textContent=(id==='Mic'?'Mikrofon':'Gelen ses')+(enabled?' açık':' kapalı');
  }
  $('voiceVolume').value=volume;$('voiceLevel').textContent='%'+volume;
  $('voiceStatus').textContent=error||permissionIssue||(asking||opening?'Mikrofon izni bekleniyor…':!connected?'Ses sunucusuna bağlanılıyor…':
   ctx?.state==='suspended'?'Sesi etkinleştirmek için ekrana dokun.':micOn?'Mikrofonun açık. Tüm bölgeler seni duyabilir.':'Mikrofonun kapalı.');
  $('voiceBar').classList.toggle('voice-offline',!connected);
 }
 function mark(p){
  if(!p.talking){
   p.talking=true;p.row.classList.add('talking');
   if(p.id===uid)$('voiceMic').classList.add('talking');
   else $('voiceHear').classList.add('talking');
  }
  clearTimeout(p.timer);
  p.timer=setTimeout(()=>{
   p.talking=false;p.row.classList.remove('talking');
   if(p.id===uid)$('voiceMic').classList.remove('talking');
   else updateLight();
  },300);
 }
 function updateLight(){
  $('voiceHear').classList.toggle('talking',[...speakers.values()].some(p=>p.id!==uid&&p.talking));
 }
 function forget(id){
  const p=speakers.get(id);if(!p)return;
  clearTimeout(p.timer);p.gain?.disconnect();p.row.remove();speakers.delete(id);
  if(id===uid)$('voiceMic').classList.remove('talking');
  updateLight();$('voiceEmpty').hidden=speakers.size>0;
 }
 function add([id,name]){
  forget(id);
  const row=document.createElement('li'),label=document.createElement('span');
  label.textContent=name+(id===uid?' (Sen)':'');row.append(label);
  const p={id,row,at:0};
  if(id!==uid){
   const button=document.createElement('button');
   function labelButton(){
    button.textContent=muted.has(id)?'Sesi aç':'Sustur';
    button.setAttribute('aria-label',name+' · '+button.textContent);
    if(p.gain)p.gain.gain.value=muted.has(id)?0:1;
   }
   button.onclick=()=>{if(muted.has(id))muted.delete(id);else muted.add(id);labelButton();};
   labelButton();row.append(button);
  }
  speakers.set(id,p);$('voiceSpeakers').append(row);$('voiceEmpty').hidden=true;
 }
 function receive(buffer){
  if(!listening||!volume||ctx?.state!=='running'||buffer.byteLength!==328)return;
  const id=new DataView(buffer).getUint32(0,true),p=speakers.get(id);
  if(!p||muted.has(id))return;
  const now=ctx.currentTime;
  if(p.at>now+.24)return;
  if(!p.gain){p.gain=ctx.createGain();p.gain.connect(output);}
  const clip=ctx.createBuffer(1,640,16000);
  VoiceCodec.decode(new Uint8Array(buffer,4),clip.getChannelData(0));
  const source=ctx.createBufferSource();source.buffer=clip;source.connect(p.gain);
  // A short per-speaker playout buffer absorbs jitter without queuing stale speech.
  if(p.at<now+.005)p.at=now+.07;
  source.start(p.at);p.at+=clip.duration;mark(p);
 }
 function stopMic(){
  generation++;opening=false;
  if(mic){
   mic.track.onended=null;mic.track.stop();
   mic.node.port.onmessage=null;mic.node.port.close();
   mic.source.disconnect();mic.filter.disconnect();mic.node.disconnect();
   mic=null;send('stop');
  }
  refresh();
 }
 async function toggleMic(){
  error='';
  if(mic||opening){stopMic();return;}
  if(asking){Online.message('Tarayıcıdaki mikrofon izni isteğini yanıtla.');return;}
  if(!connected){
   error='Ses bağlantısı henüz hazır değil.';refresh();Online.message(error);
   requestPermission();return;
  }
  permissionIssue='';
  prepare();
  if(!ctx?.audioWorklet||!navigator.mediaDevices?.getUserMedia){
   error='Mikrofon için HTTPS veya localhost ve güncel bir tarayıcı gerekiyor.';refresh();return;
  }
  const current=++generation;
  opening=true;refresh();
  let stream;
  try{
   stream=await capture();
   if(current!==generation||!connected||document.hidden){stream.getTracks().forEach(t=>t.stop());return;}
   worklet??=ctx.audioWorklet.addModule('voice-codec.js');
   await worklet;
   if(current!==generation||!connected||document.hidden){stream.getTracks().forEach(t=>t.stop());return;}
   const track=stream.getAudioTracks()[0],source=ctx.createMediaStreamSource(stream);
   const node=new AudioWorkletNode(ctx,'izmit-mic',{channelCount:1,channelCountMode:'explicit'});
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=7200;
   node.port.onmessage=e=>{
    if(!mic||generation!==current||link?.readyState!==1||link.bufferedAmount>3000)return;
    link.send(e.data);
    const me=speakers.get(uid);if(me)mark(me);
   };
   // The capture processor emits packets through its port and outputs silence.
   source.connect(filter);filter.connect(node);node.connect(ctx.destination);
   mic={track,node,source,filter};
   track.onended=node.onprocessorerror=()=>{error='Mikrofon bağlantısı kesildi.';stopMic();};
   send('start');
  }catch(e){
   stream?.getTracks().forEach(t=>t.stop());
   if(current!==generation)return;
   worklet=null;
   permissionIssue=micProblem(e);
   Online.message(permissionIssue);
  }finally{if(current===generation){opening=false;refresh();}}
 }
 function applySound(){
  const enabled=listening&&volume>0;
  if(output)output.gain.value=enabled?volume/100:0;
  send(enabled?'listen':'deaf');refresh();
 }
 function toggleHear(){
  prepare();listening=!listening||!volume;
  if(!volume)volume=80;
  applySound();
 }
 function detach(){
  connected=false;clearTimeout(retry);
  const old=link;link=null;
  if(old){old.onclose=old.onmessage=old.onopen=null;old.close();}
  stopMic();
  for(const id of speakers.keys())forget(id);
 }
 function connect(){
  if(!token||link)return;
  const socket=link=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/voice');
  socket.binaryType='arraybuffer';
  socket.onopen=()=>send(token);
  socket.onmessage=e=>{
   if(typeof e.data!=='string'){receive(e.data);return;}
   const msg=JSON.parse(e.data);
   if(msg.ready){
    uid=msg.ready;connected=true;error='';
    msg.speakers.forEach(add);applySound();
    if(permissionIssue)Online.message(permissionIssue);
   }else if(msg.on)add(msg.on);
   else if(msg.off)forget(msg.off);
  };
  socket.onclose=()=>{
   const wasLive=!!mic;
   detach();
   if(wasLive)Online.message('Ses bağlantısı kesildi. Mikrofonun kapatıldı.');
   if(token)retry=setTimeout(connect,2500);
  };
 }
 function bind(next){
  if(!available()||!next||next===token)return;
  token=next;$('voiceBar').hidden=false;
  try{connect();}catch{error='Sesli sohbet bağlantısı kurulamadı.';refresh();}
 }
 function disconnect(){
  if(!available())return;
  token=null;detach();muted.clear();
  $('voiceBar').hidden=true;
  if($('voiceDialog').open)$('voiceDialog').close();
 }
 function open(){
  HUD.pauseInput();Online.closeChat();prepare();refresh();$('voiceDialog').showModal();
 }
 function init(){
  if(!available())return;
  navigator.permissions?.query?.({name:'microphone'}).then(status=>{
   permissionStatus=status;
   status.onchange=()=>{
    if(status.state==='granted'){permissionIssue='';refresh();}
    else if(mic)stopMic();
   };
  }).catch(()=>{});
  $('voiceMic').onclick=$('voiceMicText').onclick=toggleMic;
  $('voiceHear').onclick=$('voiceHearText').onclick=toggleHear;
  $('voiceSettings').onclick=open;
  $('voiceClose').onclick=()=>$('voiceDialog').close();
  $('voiceVolume').oninput=e=>{
   prepare();volume=Number(e.target.value);
   if(listening!==(volume>0)){listening=volume>0;applySound();}
   else{if(output)output.gain.value=volume/100;refresh();}
  };
  document.addEventListener('pointerdown',()=>{if(token&&ctx?.state!=='running')prepare();},{passive:true});
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&(mic||opening)){stopMic();Online.message('Sekme gizlendi. Mikrofonun kapatıldı.');}
  });
  refresh();
 }
 function key(e){
  if(!token||!['KeyK','KeyN','KeyJ'].includes(e.code))return false;
  if(!e.repeat){
   if(e.code==='KeyK')toggleMic();
   else if(e.code==='KeyN')toggleHear();
   else open();
  }
  return true;
 }
 return {init,prepare,requestPermission,bind,disconnect,key};
})();
