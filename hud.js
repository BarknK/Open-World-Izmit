'use strict';
// HUD bindings never own game state. The same actions are used by both layouts.
const HUD=(()=>{
 const mobile=()=>!!touchHardware?.matches;
 const levels={
  low:{density:.72,actors:66,detail:54,shadow:512},
  medium:{density:.88,actors:88,detail:85,shadow:1024},
  high:{density:1,actors:112,detail:125,shadow:2048}
 };
 const prefs={quality:'high',shadows:true,distance:100,sensitivity:100,hudSize:100,opacity:100,showFps:false};
 const key='izmit.hud.2';
 let frames=0,since=0,fullFallback=false;
 const blocked=()=>Cinema.watching()||Regions.busy()||Online.chatOpen()||!!document.querySelector('dialog[open]');
 function density(w,h){
  const cap=lowPower?Math.sqrt(950000/(w*h)):Math.min(1.6,1850/w);
  return Math.min(devicePixelRatio,cap,mobile()?1.25:1.6)*levels[prefs.quality].density;
 }
 const actorRange=()=>Math.min(145,levels[prefs.quality].actors*prefs.distance/100);
 const clip=new THREE.Frustum(),matrix=new THREE.Matrix4(),sphere=new THREE.Sphere();
 function frustum(){
  camera.updateMatrixWorld();
  return clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 }
 function bounds(p,radius){return sphere.set(p,radius);}
 // Signs and contact shadows become sub-pixel at distance. Keep the actual buildings.
 function indexDetails(root){
  const details=[];
  root.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh)return;
   if(m.material===shadowMat&&m.parent===root&&m.visible)details.push({m,range:45});
   else if(m.material?.map&&!m.receiveShadow&&m.parent===root){
    m.geometry.computeBoundingSphere();
    const r=m.geometry.boundingSphere.radius*Math.max(m.scale.x,m.scale.y,m.scale.z);
    if(r<9)details.push({m,range:Math.max(55,r*42)});
   }
  });
  root.userData.details=details;
 }
 function render(root){
  if(!root.userData.details)indexDetails(root);
  const detail=levels[prefs.quality].detail*prefs.distance/100;
  for(const {m,range} of root.userData.details){
   if(m===player.shadow||m===root.userData.drive?.vehicle?.shadow)continue;
   if(m.material===shadowMat&&!m.visible&&!m.userData.lodHidden)continue;
   const hidden=m.position.distanceToSquared(pos)>(range*detail/100)**2;
   m.visible=!hidden;m.userData.lodHidden=hidden;
  }
  Online.renderPeers(root);
  renderer.render(root,camera);
  Online.bubbles();
 }
 function configure(){
  const level=levels[prefs.quality];
  renderer.shadowMap.enabled=prefs.shadows;
  const root=campusActive?campusScene:scene;
  const light=campusActive?root?.userData.sun:sun;
  if(root){
   const ratio=prefs.distance/100;
   camera.far=(campusActive?850:245)*ratio;
   camera.updateProjectionMatrix();
   root.fog.density=(campusActive?.00345:Regions.current()==='seka'?.0082:.017)/ratio;
   const size=Math.min(lowPower?1024:2048,level.shadow);
   if(light.shadow.mapSize.x!==size||!prefs.shadows){
    light.shadow.dispose();
    light.shadow.map=null;
    light.shadow.mapSize.set(size,size);
   }
   if(light.castShadow!==prefs.shadows){
    light.castShadow=prefs.shadows;
    root.traverse(m=>{if(m.material)m.material.needsUpdate=true;});
   }
  }
  renderer.shadowMap.needsUpdate=true;
  renderScale=1;frameWindow=frameCount=fastWindows=0;resize();
 }
 function frame(now){
  if(!prefs.showFps)return;
  frames++;
  if(now-since<700)return;
  $('fps').textContent=Math.round(1000*frames/(now-since))+' FPS';frames=0;since=now;
 }
 function unlock(){
  mouseLook=null;
  if(document.pointerLockElement===view)document.exitPointerLock?.();
 }
 function pauseInput(){resetMovementInput();unlock();}
 function lock(){
  if(!view.requestPointerLock||document.pointerLockElement===view)return;
  // A rejection can be temporary (e.g. after Escape). Retry on the next user gesture.
  try{view.requestPointerLock()?.catch(()=>{});}catch{}
 }
 function look(dx,dy){
  const k=prefs.sensitivity/100;
  yaw-=dx*.003*k;
  pitch=clamp(pitch+dy*.0026*k,Flight.active()?-.98:firstPerson?-.98:campusActive?-.94:-.18,1.03);
 }
 const nativeFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
 function viewport(){
  const v=window.visualViewport;
  const css=document.body.style;
  css.setProperty('--visible-h',(v?.height||innerHeight)+'px');
  css.setProperty('--keyboard',Math.max(0,innerHeight-(v?.height||innerHeight)-(v?.offsetTop||0))+'px');
 }
 function syncFull(){
  const enabled=!!nativeFull()||fullFallback;
  document.body.classList.toggle('fit-screen',fullFallback);
  const name=enabled?'Tam ekrandan çık':'Tam ekran';
  $('cinemaFull').textContent=$('settingsFull').textContent=name;
  $('full').title=name+' (F)';$('full').setAttribute('aria-label',name);
  $('full').setAttribute('aria-pressed',String(enabled));
  if(!enabled)screen.orientation?.unlock?.();
  viewport();resize();
 }
 async function fullscreen(){
  const el=document.documentElement;
  const request=el.requestFullscreen||el.webkitRequestFullscreen;
  try{
   if(nativeFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else if(fullFallback)fullFallback=false;
   else{
    if(request)await request.call(el);
    else fullFallback=true;
    if(mobile())try{await screen.orientation?.lock?.('landscape');}catch{}
   }
  }catch{fullFallback=!nativeFull();}
  syncFull();
 }
 function init(){
  if(typeof location==='undefined')return;
  if(lowPower){prefs.quality='medium';prefs.shadows=false;}
  if(mobile())prefs.opacity=81;
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key));}catch{}
  function layout(){
   const css=document.body.style;
   css.setProperty('--ui',prefs.hudSize/100);
   css.setProperty('--alpha',prefs.opacity/100);
   $('fps').hidden=!prefs.showFps;
  }
  for(const [name,initial] of Object.entries(prefs)){
   const node=$(name),v=saved?.[name];
   if(typeof v===typeof initial){
    if(typeof v==='number')prefs[name]=clamp(v,+node.min,+node.max);
    else if(typeof v==='boolean'||Object.hasOwn(levels,v))prefs[name]=v;
   }
   if(node.type==='checkbox')node.checked=prefs[name];else node.value=prefs[name];
   function output(){if(node.type==='range')$(name+'Out').textContent=prefs[name]+'%';}
   output();
   node.oninput=()=>{
    prefs[name]=node.type==='checkbox'?node.checked:node.type==='range'?+node.value:node.value;
    output();layout();
    if(['quality','distance','shadows'].includes(name))configure();
    try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}
   };
  }
  layout();viewport();configure();
  window.visualViewport?.addEventListener('resize',viewport);
  window.visualViewport?.addEventListener('scroll',viewport);
  $('settingsButton').onclick=()=>{Online.closeChat();pauseInput();$('preferences').showModal();};
  $('settingsClose').onclick=()=>$('preferences').close();
  $('preferences').onclose=resetMovementInput;
  $('cinemaFull').onclick=$('full').onclick=$('settingsFull').onclick=fullscreen;
  $('retryLoad').onclick=()=>location.reload();
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncFull);
  if(mobile()){
   let attempted=false;
   const startFull=()=>{
    if(attempted||nativeFull()||fullFallback)return;
    attempted=true;fullscreen();
   };
   $('joinGame').addEventListener('pointerup',startFull,{once:true});
   $('joinForm').addEventListener('submit',startFull,{once:true});
  }
  document.addEventListener('pointerlockchange',()=>{
   if(document.pointerLockElement!==view){mouseLook=null;resetMovementInput();}
   else if(blocked())unlock();
  });
  document.addEventListener('mousemove',e=>{
   if(document.pointerLockElement===view&&!blocked())look(e.movementX,e.movementY);
  });
  // When native lock is unavailable, keep tracking across non-interactive HUD gaps.
  document.addEventListener('pointermove',e=>{
   if(mouseLook&&e.pointerType==='mouse'&&e.target!==view)view.onpointermove(e);
  });
  window.addEventListener('blur',unlock);
  $('campusPlan').addEventListener('close',()=>$('travel').setAttribute('aria-expanded',String($('places').open)));
 }
 return {mobile,init,configure,viewRatio:()=>prefs.distance/100,density,frame,blocked,lock,unlock,pauseInput,look,actorRange,frustum,bounds,render};
})();
