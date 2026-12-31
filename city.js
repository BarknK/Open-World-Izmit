'use strict';
// Both coastal regions use the same lighting, but never the same scene.
function createCoastalScene(){
  scene=new T.Scene();
  lastShadow.set(Infinity,0,Infinity);
  daylightSky(scene);
  scene.fog = new T.FogExp2(0xc6dfe5,.017);
  scene.add(new T.HemisphereLight(0xfff9ed,0xc4c6da,1.75));
  sun= new T.DirectionalLight(0xffe2ac,2.16);
  scene.add(sun,sun.target);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:145});
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  sun.shadow.bias = -.00022;
  sun.shadow.normalBias = .035;
}
function createCity(){
  seed=citySeed;
  createCoastalScene();
  town= group(scene);
  ground(pavement,59.5,183,183/8,40);
  ground(road,9,5.4,1,50,.009);
  stripe(3.7,2.1,0xd77b67);
  for (const x of [2.68,4.72]) stripe(x,.062,white,.019);
  for (const x of [-5.9,-3.1,2.22,5.96,12.25]) stripe(x,.18,0x888e88);
  for(const x of [6.22,11.78]) stripe(x,.19,0xdbd7c6,.06);
  for(let z=-205;z<48;z+=3) {
    if((z+205)%24!==0) box(town,white,3.7,.019,z,.065,.008,1.24);
    box(town,0xe5e2d3,9,.016,z,.1,.009,1.6);
    if((z+205)%24===0) {
      const marking=panel(town,bike,3.7,.028,z,1.25,1.95,true);
      marking.material.alphaTest=.5;
    }
  }
  const crossings=[-34,-98,-133];
  for (const z of crossings) for(let j=0;j<9;j++) box(town,white,6.65+j*.59,.026,z,.31,.02,3.5);
  leftShops.forEach((row,i)=>storefront(-1,row,i));
  rightShops.forEach((row,i)=>storefront(1,row,i));
  for(let j=0;j<24;j++){
    const h=rand(13,28);
    const x=-rand(28,35),z=27-j*10;
    block(x,z,12,10,h);
    box(town,pick(facades),x,h/2,z,12,h,10);
    distantFront(group(town,x+6,0,z,pi/2),10,h,j);
  }
  // Fevziye Park and the mosque at the western end.
  fevziyeMosque();
  for(const z of [-5,-24]) {
    box(town,0x76964b,15,.12,z,5,.24,7);
    block(15,z,5,7,.45);
  }
  for(let i=-3;i<=20;i++){
    const z=-i*10;
    for(const side of [-1,1]){
      const x=side<0?-4.18:5.56;
      const center=z+(side>0?1.65:0);
      tree(x,center,rand(.9,1.22));
      if(!crossings.some(v=>Math.abs(center-5-v)<3)){
        if(side===-1 && i%2===0) bench(x+.32,center-5,1);
        else planter(x,center-5,side<0?4.7:4.1);
      }
      if(i%2===1) lamp(x,center-2.7,
        side>0?null:({3:'Fethiye Caddesi',5:'Yürüyüş Yolu',9:'İstiklal Geçidi',13:'Alemdar Caddesi',17:'Tekel Geçidi'})[i]);
      if(side===-1 && i%2===0) {
        rod(town,iron,x+.06,.43,center-2.3,.26,.86);
        rod(town,wood,x+.06,.4,center-2.3,.27,.63);
        rod(town,iron,x+.06,.98,center-2.3,.32,.09);
        block(x,center-2.3,.62,.62,1);
      }
    }
  }
  for(let i=0;i<580;i++){
    const x=rand(-5.7,5.8),z=rand(-192,18);
    lump(town,pick([0xbfa042,0xd09a4e,0x869638]),x,.034,z,.076,.018,rand(.1,.23)).rotation.y=rand(0,tau);
  }
  cart(-35); cart(-135);
  for(const z of [-36,-96,-134]){
    for(const x of [-8.9,-7.6,-6.3,12.5,13.8]){
      rod(town,iron,x,.4,z,.08,.8);
      rod(town,cream,x,.65,z,.083,.09);
      block(x,z,.18,.18,.83);
    }
  }
  for(const z of [42]){
    for(let i=-4;i<=4;i++){
      const h=rand(10,23);
      block(i*8,z,8.2,10,h);
      box(town,pick(facades),i*8,h/2,z,8.2,h,10);
      distantFront(group(town,i*8,0,z-Math.sign(z)*5,z<0?0:pi),8,h,i+4);
    }
  }
  buildCoast();
  eastBoulevard();
  makeClassrooms();
  batch(town);
  
  moving= group(scene);
  if(!player){
    player=person(true);
    pos=player.root.position;
    pos.set(-.55,0,-39);
    player.root.rotation.y=pi;
    afterPlayerSeed=seed;
  }else{
    seed=afterPlayerSeed;
    moving.add(player.root);
    campusAvatar(false);
  }
  trams=[new Tram(48,-1,0),new Tram(52,1,21)];
  createSeasideLife();
  walkers=createPedestrians();
  for(let i=0;i<20;i++){
    const x=[-2.1,-.7,.83,1.88][i%4],z=-202-94*Math.floor(i/4);
    const ends=[[x,z],[x,z-92]];
    walkers.push(new Pedestrian(x,z-rand(5,87),new WalkRoute(i%2?ends:ends.reverse(),1)));
  }
  cars=Array.from({length:19},(_,i)=>car(i));
  traffic=createTraffic();
  bus33Visual=makeBus33();
  for(let i=0;i<24;i++){
    const bird=group(moving,rand(-2.5,2),0,-(i%6)*33-18+rand(-1.7,1.7),rand(0,tau));
    lump(bird,0x82929d,0,.15,0,.185,.181,.328);
    lump(bird,0x425b60,0,.248,.12,.132,.157,.14);
    lump(bird,0xdc913e,0,.249,.207,.06,.046,.101);
    const wings=[];
    for(const side of [-1,1]){
      const wing=group(bird,side*.06,.18,0);
      lump(wing,0x596b78,side*.092,0,-.04,.24,.057,.25);
      wings.push(wing);
    }
    birds.push({bird,wings,escape:0,home:bird.position.clone()});
  }
  cyclists=Array.from({length:6},(_,i)=>cyclist(i));
  classCast();
  scene.userData.akcaray=Akcaray.create(moving,trams);
  updateActors=batch(moving,true);
  scene.remove(moving);
  EnvironmentWP08.create(T,scene,'city',shops);
  // Keep only the 2D footprints for the destination preview while the city is unloaded.
  if(!cityAtlas)cityAtlas={
   blocks:coastBlocks.map(({x,z,w,d})=>({x,z,w,d})),
   shops:shops.map(({x,z,w,name})=>({x,z,w,name}))
  };
  return scene;
}
function releaseCoastalScene(){
  obstacleCells.clear();
  water=moving=sun=updateActors=scene=null;
}
function releaseCity(){
  releaseCoastalScene();
  for(const list of [shops,schoolPeople,coastBlocks,boats,gulls,birds])list.length=0;
  town=trams=walkers=cars=traffic=bus33Visual=cyclists=null;
}
