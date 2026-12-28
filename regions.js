'use strict';
// Only the active region owns a scene. Script definitions are reusable, survey data is released.
let Umuttepe=null,campusMap=null;
const Regions=(()=>{
 let loading=false;
 const definitions=new Set();
 async function prepareCampus(){
  const files=document.querySelectorAll('script[data-src]');
  await Promise.all(Array.from(files,node=>{
   const src=node.dataset.src;
   if(definitions.has(src))return;
   return new Promise((ok,fail)=>{
    const script=document.createElement('script');
    script.src=src;
    script.async=false;
    script.onload=()=>{
     if(!src.startsWith('umuttepe-'))definitions.add(src);
     script.remove();ok();
    };
    script.onerror=()=>{script.remove();fail(Error(src))};
    document.head.append(script);
   });
  }));
 }
 function dispose(root){
  const keep=new Set([cube,plane,rounded,ball,orb,pole,tapered,cone,matte,shadowMat,
   shadowMap,flagMap,pavement,road,paneMaterial,paneGeometry,...avatarMats.values()]);
  const resources=new Set(root.userData.surfaceTextures||[]);
  root.traverse(m=>{
   if(m.isInstancedMesh)resources.add(m);
   if(m.shadow?.dispose)resources.add(m.shadow);
   if(m.geometry)resources.add(m.geometry);
   if(!m.material)return;
   for(const mat of [].concat(m.material)){
    resources.add(mat);
    for(const v of Object.values(mat))if(v?.isTexture)resources.add(v);
   }
  });
  for(const resource of resources)if(!keep.has(resource))resource.dispose();
  renderer.renderLists?.dispose();
  root.clear();
 }
 const areas={
  city:{
   leave(){
    citySnapshot={position:pos.clone(),yaw,pitch,zoom,rotation:player.root.rotation.y,firstPerson};
    dispose(scene);releaseCity();
   },
   enter(byBus){
    createCity();
    pos.copy(citySnapshot.position);
    ({yaw,pitch,zoom,firstPerson}=citySnapshot);
    player.root.rotation.y=citySnapshot.rotation;
    player.root.scale.setScalar(firstPerson?.00001:1);
    player.shadow.visible=!firstPerson;
    if(byBus){
     const p=[[.5,-34],[-.55,-39],[1,-35]].find(([x,z])=>allowed(x,z));
     if(p)pos.set(p[0],elevation(...p),p[1]);
    }
   }
  },
  campus:{
   prepare:prepareCampus,
   enter(byBus){
    Umuttepe=createCampusMap();
    campusScene=createCampusScene();
    campusMap=Umuttepe.init(()=>pos,campusMove,HUD.pauseInput);
    campusScene.add(player.root);campusAvatar(true);
    campusMove(byBus?Umuttepe.last:Umuttepe.stop);
   },
   leave(){
    Cinema.reset();
    campusScene.userData.drive.reset();
    dispose(campusScene);
    Umuttepe.dispose();
    campusMap=campusScene=Umuttepe=null;
    KOUMAP=KOUDEM=KOUTREES=null;
   }
  },
  bus:{
   enter(){cabin=TransitWP07.create(T);},
   leave(){dispose(cabin.scene);cabin=null;}
  }
 };
 function activate(from,to){
  Online.leaveRegion();
  player.root.removeFromParent();player.shadow.removeFromParent();
  areas[from].leave();
  campusActive=to==='campus';
  journey=to==='bus'?TransitWP07.start(from):null;
  bus33.boarded=!!journey;
  areas[to].enter(from==='bus');
  document.body.classList.toggle('travelling',!!journey);
  document.body.classList.toggle('kou',campusActive);
  $('journeyPanel').hidden=!journey;
  $('journeyExit').disabled=true;
  $('campusPreview').disabled=$('travel').disabled=!!journey;
  $('action').hidden=true;
  $('campusPreview').textContent=campusActive?'İzmit’e hızlı dön':'Umuttepe’ye hızlı git';
  document.querySelector('header small').textContent=campusActive?'KOÜ · UMUTTEPE':'İZMİT · KOCAELİ';
  $('travel').setAttribute('aria-label',campusActive?'Kampüs haritası':'Şehir haritası');
  $('travel').setAttribute('aria-controls',campusActive?'campusPlan':'places');
  $('campusNotice').hidden=!campusActive;
  lastMapDraw=-Infinity;
  HUD.configure();
  last=performance.now();
  Online.refresh();
 }
 function change(to){
  if(loading)return false;
  const from=journey?'bus':campusActive?'campus':'city';
  if(from===to)return false;
  HUD.pauseInput();
  if(typeof location==='undefined'){activate(from,to);return true;}
  loading=true;
  $('loading').hidden=false;
  $('loadingText').textContent=({campus:'Umuttepe',city:'İzmit',bus:'Hat 33'})[to]+' yükleniyor…';
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
   try{
    await areas[to].prepare?.();
   }catch(e){
    loading=false;$('loading').hidden=true;
    Online.message('Harita indirilemedi. Tekrar dene.');console.error(e);return;
   }
   try{
    activate(from,to);
    loading=false;
    $('loading').hidden=true;
   }catch(e){
    console.error(e);
    $('loadingText').textContent='Bölge hazırlanamadı. Sayfayı yenileyerek tekrar dene.';
    $('retryLoad').hidden=false;
   }
  }));
  return true;
 }
 return {change,busy:()=>loading};
})();
