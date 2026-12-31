'use strict';
// Only the active region owns a scene. Script definitions are reusable, survey data is released.
let Umuttepe=null,campusMap=null;
const Regions=(()=>{
 let loading=false,current='city',campusReturn='city';
 const views=new Map();
 function rememberView(){
  views.set(current,{position:pos.clone(),yaw,pitch,zoom,rotation:player.root.rotation.y,firstPerson});
 }
 function restoreView(){
  const view=views.get(current);
  if(!view)return;
  pos.copy(view.position);
  ({yaw,pitch,zoom,firstPerson}=view);
  player.root.rotation.y=view.rotation;
  player.root.scale.setScalar(firstPerson?.00001:1);
  player.shadow.visible=!firstPerson;
 }
 const definitions=new Set();
 let preview=null,preparing=null;
 async function prepareCampus(){
  if(preview)return;
  if(preparing)return preparing;
  preparing=loadCampusScripts();
  try{await preparing;}finally{preparing=null;}
 }
 async function loadCampusScripts(){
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
 // The map preview creates no campus scene, actors or traffic. On travel
 // promote the same map to the active region instead of parsing it again.
 function discardPreview(){
  if(!preview||loading||campusActive)return;
  preview.dispose(true);preview=null;
  if(typeof location!=='undefined')KOUMAP=KOUDEM=KOUTREES=null;
 }
 async function previewCampus(){
  if(loading||campusActive||journey)return;
  await prepareCampus();
  if(loading||campusActive||journey)return;
  preview??=createCampusMap();
  return preview;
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
    rememberView();
    dispose(scene);releaseCity();
   },
   enter(byBus){
    createCity();
    restoreView();
    if(byBus){
     const p=[[.5,-34],[-.55,-39],[1,-35]].find(([x,z])=>allowed(x,z));
     if(p)pos.set(p[0],elevation(...p),p[1]);
    }
   }
  },
  seka:{
   enter(){
    Sekapark.create();
    if(views.has(current))restoreView();
    else placeDestination(6);
   },
   leave(){
    scene.userData.drive.reset();
    rememberView();
    dispose(scene);releaseCoastalScene();
   }
  },
  campus:{
   prepare:prepareCampus,
   enter(byBus){
    Umuttepe=preview||createCampusMap();preview=null;
    campusScene=createCampusScene();
    campusMap=Umuttepe.init(()=>pos,campusMove,HUD.pauseInput);
    campusScene.add(player.root);campusAvatar(true);
    campusMove(byBus?Umuttepe.last:Umuttepe.stop);
   },
   leave(){
    Cinema.leaveCampus();
    campusScene.userData.drive.reset();
    dispose(campusScene);
    Umuttepe.dispose();
    campusMap=campusScene=Umuttepe=null;
    KOUMAP=KOUDEM=KOUTREES=null;
   }
  },
  bus:{
   enter(){cabin=TransitWP07.create(T,journey.tram);},
   leave(){dispose(cabin.scene);cabin=null;}
  }
 };
 function activate(from,to,arrive,trip){
  Flight.beforeRegion();
  Online.leaveRegion();
  player.root.removeFromParent();player.shadow.removeFromParent();
  areas[from].leave();
  if(to==='campus')campusReturn=from==='seka'?'seka':'city';
  current=to;
  campusActive=to==='campus';
  const fromBus=from==='bus'&&!journey?.tram;
  journey=to==='bus'?trip||TransitWP07.start(from):null;
  bus33.boarded=!!journey;
  areas[to].enter(fromBus);
  if(!journey)Flight.setup();
  arrive?.();
  document.body.classList.toggle('seka-drive',to==='seka');
  $('drive').style.visibility='';
  busAction(false);
  document.body.classList.toggle('travelling',!!journey);
  document.body.classList.toggle('kou',campusActive);
  $('journeyPanel').hidden=!journey;
  $('journeyExit').disabled=true;
  $('tramNext').hidden=true;
  $('journeyExit').textContent='Varışta in';
  $('rideDescription').textContent=journey?.tram?'Temsili yolculuk · Durak başına 5 saniye':'Temsili güzergâh · 5 saniye';
  if(journey?.tram)Akcaray.display(journey);
  $('travel').disabled=!!journey;
  $('action').hidden=true;
  document.querySelector('header small').textContent=campusActive?'KOÜ · UMUTTEPE':to==='seka'?'İZMİT · SEKAPARK':'İZMİT · KOCAELİ';
  $('travel').setAttribute('aria-label',campusActive?'Kampüs haritası':to==='seka'?'Sekapark haritası':'Şehir haritası');
  $('travel').setAttribute('aria-controls',campusActive?'campusPlan':'places');
  lastMapDraw=-Infinity;
  HUD.configure();
  last=performance.now();
  Online.refresh();
 }
 function change(to,arrive,trip=null){
  if(loading||Flight.active()&&!Flight.moving())return false;
  const from=current;
  if(from===to)return false;
  HUD.pauseInput();
  if(typeof location==='undefined'){activate(from,to,arrive,trip);return true;}
  loading=true;
  $('loading').hidden=false;
  $('loadingText').textContent=({campus:'Umuttepe',city:'İzmit Çarşı',seka:'Sekapark',bus:trip?.tram?'Akçaray':'Hat 33'})[to]+' yükleniyor…';
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
   try{
    await areas[to].prepare?.();
   }catch(e){
    loading=false;Flight.cancelTransfer();$('loading').hidden=true;
    Online.message('Harita indirilemedi. Tekrar dene.');console.error(e);return;
   }
   try{
    activate(from,to,arrive,trip);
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
 return {change,previewCampus,discardPreview,current:()=>current,campusReturn:()=>campusReturn,busy:()=>loading};
})();
