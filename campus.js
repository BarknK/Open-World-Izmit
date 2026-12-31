'use strict';
// Metric local azimuthal equidistant projection. East = +X, south = +Z.
// Data attribution, elevation processing and selection rules in WP09.txt.
function relaxGrade(G,cells,values,passes){
 for(let pass=0;pass<passes;pass++){
  const prev=values.slice();
  for(const [q,k] of cells){
   const avg=(prev[q-1]+prev[q+1]+prev[q-G.w]+prev[q+G.w])/4;
   values[q]+=(avg-prev[q])*k*.62;
  }
 }
 for(const [q] of cells)G.cm[q]=Math.round(values[q]);
}
function createCampusMap(){
 // Convert geographic coordinates once, keeping avatar and building heights in game metres.
 const S=World.scale,point=([x,z])=>[S*x,S*z],rings=r=>r.map(row=>row.map(point));
 let openEdges=false;
 const bound=KOUMAP.bound.map(point),pois=KOUMAP.pois.map(([n,x,z,id])=>[n,x*S,z*S,id]);
 const G={...KOUDEM,x:KOUDEM.x*S,z:KOUDEM.z*S,step:KOUDEM.step*S};
 // One extra western tile for the health sciences site. Beyond the DEM use its edge grade.
 const west=G.x-180*S,width=1980*S,depth=1440*S;
 const westJoin=bound.findIndex(([x,z])=>z>390*S);
 const eastJoin=bound.findIndex(([x,z])=>z>840*S&&x>0);
 bound.splice(westJoin,eastJoin-westJoin,...[
  [-531,384],[-778,606],[-875,770],[-870,917],[-685,910],[-390,738],
  [-299,762],[-239,834],[-228,971],[-105,1067],[48,1070],[75,971]
 ].map(point));
 const housing=(a,b)=>{const x=a/S,z=b/S;return z>610&&x>247&&x<571 || z>555&&x>309&&x<568 || z>468&&x>389&&x<570;};
 const buildings=KOUMAP.buildings.filter(b=>b.n!=='Lojman').map(b=>
  b.id===299033668?{...b,n:'Öğrenci Yemekhanesi · Sosyal Tesisler'}:b).map(b=>({
   ...b,c:point(b.c),go:point(b.go),r:rings(b.r),
   door:b.door&&[b.door[0],b.door[1]*S,b.door[2]*S,...b.door.slice(3)]
  }));
 const roads=KOUMAP.roads.flatMap(([kind,raw,id,name,w])=>{
  const r=raw.map(point),meta=[id,name,w*(w<4?1:.9)];
  // The B gate has a post on the centreline of the mapped pedestrian way.
  if(id===1032615212){
   return [-1,1].map(s=>[kind,[r[0],point([373.72+s*4.9,83]),point([373.72+s*4.9,91]),r[1]],id,name,4.3]);
  }
  if(id===299335477)meta[2]=4.3;
  if(id===299335476||id===299335478)meta[2]=3.3;
  const pieces=[];let segment=[];
  for(const point of r){
   if(housing(...point)){
    if(segment.length>1)pieces.push([kind,segment,...meta]);
    segment=[];
   }else segment.push(point);
  }
  if(segment.length>1)pieces.push([kind,segment,...meta]);
  return pieces;
 });
 roads.push(['footway',[[25,-28],[44,-17],[56,-7],[56,6],[47,20]].map(point),'gate-walk','A Kapısı',3.1],
  ['service',[[10,-32],[22,-41],[38,-41],[56,-39],[59,-29],[59,0]].map(point),'stop-road','33',5.1]);
 const areas=KOUMAP.areas.map(([k,r])=>[k,rings(r)]).filter(([,r])=>!r[0].every(p=>housing(...p)));
 Faculties.southernSites(buildings,roads,areas,point);
 Faculties.setDoors(buildings);
 // The dining lobby faces Gençlik Meydanı. The market faces the parking bays.
 for(const [id,edge,end] of [[299033668,20,22],[299203728,5,6]]){
  const b=buildings.find(b=>b.id===id),ring=b.r[0];
  const [ax,az]=ring[edge],[bx,bz]=ring[end],length=Math.hypot(bx-ax,bz-az);
  const [x,z]=id===299033668?ring[21]:[(ax+bx)/2,(az+bz)/2];
  const nx=(bz-az)/length,nz=(ax-bx)/length;
  b.door=[edge,x,z,nx,nz];
  b.go=[x+nx*4,z+nz*4];
 }
 const square=campusSquare(buildings,point);
 const cafes=campusCafes(buildings,point);
 roads.push(
  ['footway',[[300,320],[312,337],[304,345],[290,350]].map(point),'stage-east','Amfi yolu',2.4],
  ['footway',[[290,350],[273,365],[252,369],[234,378]].map(point),'stage-west','Amfi yolu',2.4]
 );
 const store=buildings.find(b=>b.id===912683467);
 const storePlan=kouStoreLayout(store);
 const storeApproach=(x,z)=>{
  if(Math.abs(x-store.c[0])>23||Math.abs(z-store.c[1])>23)return false;
  const [u,v]=storePlan.local(x,z);
  return Math.abs(u)<storePlan.half+1.8&&v>=-storePlan.depth-1&&v<10;
 };
 const north=campusNorth({point,S,bound,roads,buildings,areas}),bridge=north.bridge;
 const boulevard=boulevardLayout(buildings,point,areas);
 const facultyApproach=Faculties.approachTest(buildings);
 const approach=(x,z)=>cafes.reserve(x,z)||square.reserve(x,z)||north.approach(x,z)||storeApproach(x,z)||facultyApproach(x,z)||boulevard.approach(x,z)||
  Math.hypot(x-64*S,z+S)<12||Math.hypot(x-88*S,z+S)<10||Math.hypot(x+415*S,z-143*S)<17||
  Math.hypot(x-373.72*S,z-87*S)<10||Math.hypot(x-759.74*S,z-260.27*S)<12;
 const screen=Cinema.placement(square.arena);
 const cinemaSightline=(x,z)=>{
  if(!screen)return false;
  const dx=x-screen.x,dz=z-screen.z;
  const forward=dx*screen.nx+dz*screen.nz;
  return forward>0&&forward<36&&Math.abs(dx*screen.nz-dz*screen.nx)<screen.width/2+3;
 };
 const trees=KOUTREES.map(([x,z,s])=>[x*S,z*S,s]).filter(p=>!housing(...p)&&!approach(p[0],p[1])&&
  !(p[0]>5&&p[0]<57&&p[1]>-34&&p[1]<5));

 // The boulevard and campus road enclose an off-campus strip. Keep the
 // original rear corners. Set back the café frontage for the scaled road
 // and pavement, including its canopy and fast-travel point.
 const cafe=buildings.find(b=>b.id===1050366774);
 cafe.r[0].splice(2,5,...[[453.72,92],[455.51,92.41],[471.12,96.85],[471,97.8],[475,99.1]].map(point));
 cafe.c=point([465.53,98.3]);
 const [frontLeft,frontRight]=cafe.r[0].slice(3,5);
 const cx=(frontLeft[0]+frontRight[0])/2,cz=(frontLeft[1]+frontRight[1])/2;
 const [,,,nx,nz]=cafe.door;
 cafe.door=[3,cx,cz,nx,nz];
 cafe.go=[cx+nx*2.8,cz+nz*2.8];
 // An OSM gate outline represents the roof spanning both lanes.
 // Tie the model, wall endpoints and collision to the same posts.
 const aGate=buildings.find(b=>b.id===1058347153);
 aGate.gate={letter:'A',posts:[[52,-1],[62.8,-1],[74.95,-1]].map(point)};
 // D spans two skewed access roads. Align the checkpoint to their median
 // and keep the full carriageway free on each side, including the bends.
 const dGate=buildings.find(b=>b.id===1058355056);
 const dAt=u=>point([-414.84+.854*u,143.24+.52*u]);
 dGate.n='Kocaeli Üniversitesi Umuttepe D Kapısı';
 dGate.gate={letter:'D',posts:[dAt(-10.94),dAt(0),dAt(10.94)]};
 dGate.go=point([-425,149.5]);
 const bGate=buildings.find(b=>b.id===1058347250);
 bGate.gate={letter:'B',posts:[[363.37,87],[373.72,87],[384.07,87]].map(point)};
 const cGate=buildings.find(b=>b.id===1058347317);
 const laneAtGate=id=>{
  const distance=([x,z])=>Math.hypot(x-cGate.c[0],z-cGate.c[1]);
  return roads.find(r=>r[2]===id)[1].reduce((a,b)=>distance(a)<distance(b)?a:b);
 };
 const [ax,az]=laneAtGate(369727009),[bx,bz]=laneAtGate(629092675);
 // At C the compressed lanes share the full width of the road. Offset
 // the outside supports from each lane centre by the pavement and verge.
 const laneGap=Math.hypot(bx-ax,bz-az);
 const ox=(bx-ax)*6/laneGap,oz=(bz-az)*6/laneGap;
 cGate.gate={letter:'C',posts:[[ax-ox,az-oz],[bx+ox,bz+oz]]};
 const hospitalWalls=[
  // The footway below the hospital and the southbound slip road both stay open.
  [[-195,88],[-182,77],[-162,60],[-140,50],[-113,42]].map(point),
  [[-100,31],[-98,24],[-91,21],[-83,24]].map(point),
  // Return to the sides of the hall, leaving its entire forecourt outside the fence.
  [...[[-73,24],[-66,26],[-62,36],[-56,43]].map(point),storePlan.at(storePlan.half,-10)],
  [storePlan.at(-storePlan.half,-11),...[[-9,26],[1,25],[8,22],[19,19],[36,5],[44,1],[52,-1]].map(point)]
 ];
 const walls=[
  ...hospitalWalls,
  [...[[74.95,-1],[108,0],[148,6],[178,11],[210,21],[247,40],[282,50],[311,49],[335,64],[361,80]].map(point),bGate.gate.posts[0]],
  [bGate.gate.posts[2],...[[405,86.5],[421,85],[431,86],[448,93],[455,105],[465,111],
   [490,125],[511,136],[529,149],[545,157],[567,163],[590,170],[615,179],
   [630,184],[647,193],[694,215],[741,236.5]].map(point),cGate.gate.posts[0]]
 ];
 const spawn={x:25*S,z:-28*S},hospital={x:-216.25*S,z:52.87*S};
 const stop={n:'Umuttepe Peronlar',go:[spawn.x,spawn.z],c:[spawn.x,spawn.z],k:'33',id:'peron'};
 const last={n:'KOÜ Hastane',go:[hospital.x,hospital.z],c:[hospital.x,hospital.z],k:'33',id:'son'};
 const destinations=[stop,last,bridge.destination,square.arena,cafes.squareCafe,...buildings.filter(b=>b.n&&b.id!==5846753).concat(boulevard.shops).sort((a,b)=>a.n.localeCompare(b.n,'tr'))];
 const furniture=[
 {x:spawn.x-6,z:spawn.z+1,type:'bench',name:'Peron bankı',body:'Yürüyüşe kısa bir ara ver.'},
 {x:spawn.x+7,z:spawn.z+2,type:'map',name:'Yerleşke planı',body:'H ile kampüs haritasını aç. Yapı adını arayarak haritada işaretleyebilir veya yakınına gidebilirsin.'},
 {x:hospital.x+6,z:hospital.z+2,type:'info',name:'KOÜ Hastane',body:'33 hattının son durağı. Dönüş için haritada Umuttepe Peronlar’ı seç.'},
 {x:spawn.x-6,z:spawn.z-4,type:'schedule',name:'33 • Peron bilgisi',body:'İzmit’e dönüş için peronun ortasına gel ve R tuşuna bas. Simülasyon gerçek sefer saatlerini kullanmaz.'}];
 // Exact piecewise planar sampling follows the same diagonals as the terrain.
 function groundAlt(x,z){
  const xx=Math.max(0,Math.min(G.w-1.00001,(x-G.x)/G.step)),zz=Math.max(0,Math.min(G.d-1.00001,(z-G.z)/G.step));
  const i=Math.floor(xx),j=Math.floor(zz),a=xx-i,b=zz-j,q=i+j*G.w,h=G.cm;
  return 389*(1-S)+S*(a+b<=1?h[q]*(1-a-b)+h[q+1]*a+h[q+G.w]*b:
   h[q+1+G.w]*(a+b-1)+h[q+1]*(1-b)+h[q+G.w]*(1-a))/100;
 }
 // The coarse DEM tilts across the west doorway and the stairheads.
 // Grade the local grid, feathering back into the original hillside. The
 // terrain mesh and collision sampler both read these same edited vertices.
 G.cm=G.cm.slice();
 north.grade(G);
 function gradeLanding(cx,cz,inner,outer,dx=0,dz=0,slope=0,axis=null){
  const x=cx*S,z=cz*S,level=(groundAlt(x,z)-389*(1-S))/S;
  for(let i=Math.floor((x-G.x-outer)/G.step);i<=(x-G.x+outer)/G.step;i++)
   for(let j=Math.floor((z-G.z-outer)/G.step);j<=(z-G.z+outer)/G.step;j++){
    const a=G.x+i*G.step-x,c=G.z+j*G.step-z;
    const front=axis===null?0:Math.max(0,-a*Math.sin(axis)-c*Math.cos(axis));
    const k=Math.max(0,Math.min(1,(outer-Math.hypot(a,c)-front*.54)/(outer-inner)));
    const target=level+(a*dx+c*dz)*slope/S;
    const q=i+j*G.w;
    G.cm[q]=Math.round(G.cm[q]+k*k*(3-2*k)*(target*100-G.cm[q]));
   }
 }
 // Level the shop thresholds on both sides of the boulevard.
 gradeLanding(264.9,-20.62,13,21);
 gradeLanding(292,-11.93,9,13);
 gradeLanding(545.24,51.17,17,28);
 gradeLanding(466,56.9,8,13);
 gradeLanding(683,105,22,30);
 gradeLanding(501.37,102.59,13,21);
 gradeLanding(588.1,135.75,11,18);
 gradeLanding(452,51,4,9);
 gradeLanding(385,78.5,3.5,7);
 gradeLanding(-414.84,143.24,10,24,-.52,.854,.028);
 gradeLanding(-43.11,25.18,11.8,16);
 gradeLanding(289.71,238.73,5.8,11.5);
 gradeLanding(257.32,221.43,4,8,.667,.745,-.19);
 gradeLanding(230.88,233.1,3.5,7.5,-.77,.64,.08);
 gradeLanding(576.715,260.69,4.6,8.5,-.423,-.906,-.055);
 // Keep the seat foundations level. On the screen side return to
 // the slope sooner, before reaching the two lanes below the stage.
 const stage=World.amphitheatre;
 gradeLanding(stage.x,stage.z,21.6,33,0,0,0,stage.axis);
 gradeLanding(556.5,228,6.5,10);
 gradeLanding(329.31,179.79,8.2,14);
 gradeLanding(-22.16,287.84,8.1,13);
 gradeLanding(150.32,59.3,14,20);
 gradeLanding(600,258,7.2,12);
 gradeLanding(67.08,257,6.5,10);
 north.smoothRoads(G);
 // Keep the crossfall small through the downhill bend below the amfi.
 // Start the descent before the bend so the remaining rise is gradual.
 const joins=[];
 for(let j=1;j<G.d-1;j++)for(let i=1;i<G.w-1;i++){
  const x=G.x+i*G.step,z=G.z+j*G.step,q=i+j*G.w;
  const gate=Math.hypot(x+415*S,z-143*S);
  const u=x/S,v=z/S;
  const middle=389-.006*Math.max(0,u-269)**2;
  const road=Math.max(0,Math.min(1,(u-195)/36,(325-u)/31,(26-Math.abs(v-middle))/15));
  const blend=road*road*(3-2*road);
  if(blend){
   const level=367+Math.max(0,303-u)*.094;
   G.cm[q]+=blend*((389+(level-389)/S)*100-G.cm[q]);
  }
  const k=Math.max(blend,Math.min(1,(37-gate)/14));
  if(k>0)joins.push([q,k]);
 }
 relaxGrade(G,joins,G.cm,8);
 const stageLevel=groundAlt(...square.arena.c)+.085;
 const hill=campusHillPaths(roads,groundAlt);
 const storeLevel=groundAlt(...storePlan.at(0,0));
 function alt(x,z){
  const terrain=storePlan.height(x,z,hill.alt(x,z),storeLevel);
  return square.height(x,z,terrain,stageLevel);
 }
 bridge.init(alt);
 function contains(r,x,z){
  let v=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const [a,b]=r[i],[c,d]=r[j];
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v;
  }
  return v;
 }
 const index=new Map(),key=(x,z)=>Math.floor(x/32)*1000+Math.floor(z/32);
 // A car can straddle a cell boundary. Index every object within the
 // distance from the centre to the farthest corner of a car.
 const vehicleSize=World.carBox(0,0,0);
 const padding=Math.hypot(vehicleSize.w,vehicleSize.d);
 function add(x,z,w,d,item){
  for(let i=Math.floor((x-padding)/32);i<=Math.floor((w+padding)/32);i++)
   for(let j=Math.floor((z-padding)/32);j<=Math.floor((d+padding)/32);j++){
    const k=i*1000+j;if(!index.has(k))index.set(k,[]);index.get(k).push(item);
   }
 }
 for(const b of buildings){
  if(b.gate)continue;
  const footprint=b.store?storePlan.solid:b.r;
  const xs=footprint[0].map(p=>p[0]),zs=footprint[0].map(p=>p[1]);
  const edges=footprint.flatMap(r=>r.map(([x,z],i)=>{
   const [a,c]=r[(i+1)%r.length];
   return World.box((a+x)/2,(c+z)/2,Math.hypot(a-x,c-z),0,-Math.atan2(c-z,a-x));
  }));
  add(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),{r:footprint,edges,building:b});
 }
 function obstacle(x,z,w,d,angle=0,kind='box',spacing){
  const b=World.box(x,z,w,d,angle);
  b.kind=kind;b.spacing=spacing;
  add(x-b.ex,z-b.ez,x+b.ex,z+b.ez,b);
  return b;
 }
 trees.forEach(([x,z,s])=>obstacle(x,z,.38*s,.38*s,0,'round',.2));
 const roadClear=campusRoadClear(roads);
 // Keep the southern approaches wooded without placing trunks on roads or sport surfaces.
 for(const [cx,cz,radius] of [[-752,756,72],[-842,848,51],[-768,878,52],
  [-573,628,65],[-471,518,58],[-142,768,29],[-207,901,50],[36,954,45],[-90,1002,41]]){
  for(let j=0;j<32;j++){
   const distance=radius*Math.sqrt((j+.5)/32),a=2.4*j+cx;
   const [x,z]=point([cx+distance*Math.cos(a),cz+distance*Math.sin(a)]);
   if(!allowed(x,z,false,2)||!roadClear(x,z,2)||approach(x,z))continue;
   if(areas.some(([k,r])=>['pitch','water','parking'].includes(k)&&contains(r[0],x,z)))continue;
   const size=.7+.48*Math.abs(Math.sin(a*8));
   trees.push([x,z,size]);
   obstacle(x,z,.38*size,.38*size,0,'round',.2);
  }
 }
 for(const item of furniture){
  // Keep both ends of the platform signs and the full bench clear of paths.
  const width=item.type==='bench'?2.1:2.7;
  for(let i=0;i<160;i++){
   const a=i*2.399963,d=Math.sqrt(i)*.54,x=item.x+d*Math.cos(a),z=item.z+d*Math.sin(a);
   if(![-.5,-.25,0,.25,.5].every(u=>roadClear(x+width*u,z,.65)&&allowed(x+width*u,z)))continue;
   if([stop,last].some(b=>Math.hypot(x-b.go[0],z-b.go[1])<3.5))continue;
   item.x=x;item.z=z;
   item.collider=item.type==='bench'?obstacle(x,z,2.1,.44):obstacle(x,z,.14,.14);
   break;
  }
 }
 for(const [x,z] of [stop.go,last.go]) for(const s of [-1,1])obstacle(x+s*3.5,z-2,.18,.18);
 // Retain the planting grid even when a collision shape changes. This
 // clearance is used only while laying out scenery, never during play.
 function roofAt(x,z,ground){
  let y=ground;
  for(const b of index.get(key(x,z))||[]){
   if(b.r&&b.r.reduce((inside,r)=>inside!==contains(r,x,z),false))
    y=Math.max(y,b.building.roof??ground+(b.building.h||5));
   if(b.kind==='wall'&&World.touchesCircle(b,x,z,.1))y=Math.max(y,ground+2);
  }
  return y;
 }
 const siteClear=(x,z)=>allowed(x,z,false,.27,true);
 function allowed(x,z,forCamera=false,radius=.27,placing=false){
  if(!Number.isFinite(x+z)||((placing||!openEdges)&&(housing(x,z)||!contains(bound,x,z))))return false;
  for(const b of index.get(key(x,z))||[]){
   if(!b.r){
    if(b.broken)continue;
    if(forCamera&&b.kind!=='wall')continue;
    if(placing&&b.kind!=='wall'){
     if(Math.abs(x-b.x)<(b.spacing??b.ex)+radius&&Math.abs(z-b.z)<(b.spacing??b.ez)+radius)return false;
     continue;
    }
    if(b.kind==='round'?Math.hypot(x-b.x,z-b.z)<b.w+radius:World.touchesCircle(b,x,z,radius))return false;
    continue;
   }
   if(b.r.reduce((s,r)=>s!==contains(r,x,z),false))return false;
   for(const r of b.r)for(let i=0,j=r.length-1;i<r.length;j=i++){
    const [a,c]=r[i],dx=r[j][0]-a,dz=r[j][1]-c;
    const k=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)));
    if((x-a-k*dx)**2+(z-c-k*dz)**2<radius*radius)return false;
   }
  }
  return true;
 }
 function carClear(car,contacts){
  const {x,z,c,s,w,d}=car;
  if(!Number.isFinite(x+z+c+s))return false;
  if(!openEdges)for(const u of [-w,w])for(const v of [-d,d]){
   const px=x+c*u+s*v,pz=z-s*u+c*v;
   if(housing(px,pz)||!contains(bound,px,pz))return false;
  }
  for(const b of index.get(key(x,z))||[]){
   if(b.r){
    if(b.r.reduce((inside,r)=>inside!==contains(r,x,z),false))return false;
    for(const edge of b.edges){
     if(Math.abs(edge.x-x)>car.ex+edge.ex||Math.abs(edge.z-z)>car.ez+edge.ez)continue;
     if(World.gap(car,edge)<0)return false;
    }
    continue;
   }
   if(Math.abs(b.x-x)>car.ex+b.ex||Math.abs(b.z-z)>car.ez+b.ez)continue;
   if(b.broken)continue;
   if(b.kind==='round'?World.touchesCircle(car,b.x,b.z,b.w):World.gap(car,b)<0){
    if(b.kind!=='pole'||!contacts)return false;
    contacts.push(b);
   }
  }
  return true;
 }
 // Preserve separate mapped POIs (including engineering wings) without assigning them invented footprints.
 for(const [n,x,z,id] of pois){
  if([9721659612,9721698019].includes(id))continue; // obsolete Cafe Park and duplicate Packet Burger pins
  if(housing(x,z)||destinations.some(b=>b.n===n||b.alias===n))continue;
  if(id===1238841418||id===1426868386){
   const building=buildings.find(b=>b.id===5846753);
   const entry=building.entries[id===1238841418?0:1];
   destinations.push({n,c:entry.door.slice(1,3),id,k:'poi',...entry});
   continue;
  }
  let go=null;
  for(let r=0;r<100&&!go;r+=2)for(let k=0;k<48;k++){
   const a=k*Math.PI/24,pt=[x+r*Math.sin(a),z+r*Math.cos(a)];
   if(allowed(...pt)&&!buildings.some(b=>contains(b.r[0],...pt))){go=pt;break;}
  }
  if(go)destinations.push({n,c:[x,z],go,id,k:'poi'});
 }
 const westLobby=buildings.find(b=>b.id===298531521).entries[1];
 const stairhead=point([254.2,218.4]);
 destinations.push({n:'Eğitim Fakültesi · Batı girişi',c:westLobby.door.slice(1,3),id:'education-west',k:'poi',...westLobby},
  {n:'Mühendislik B – Eğitim merdivenleri',alias:'merdiven yokuş',c:stairhead,go:stairhead,id:'stairs',k:'stairs'});
 function path(c,r,closed=true){c.beginPath();for(const [x,z] of r)c.lineTo(x,z);if(closed)c.closePath();}
 function canvas(w,h=w){const el=document.createElement('canvas');el.width=w;el.height=h;return el;}
 function paint(c,plan=false){
  c.fillStyle=plan?'#e7eee2':'#98b876';c.fillRect(-800,-500,2200,1800);
  c.lineJoin='round';c.lineCap='round';
  if(plan){
   c.save();path(c,bound);c.clip();c.strokeStyle='#52624531';c.lineWidth=.65;
   c.beginPath();
   for(let j=0;j<G.d-1;j++)for(let i=0;i<G.w-1;i++){
    const o=j*G.w+i,q=[G.cm[o],G.cm[o+1],G.cm[o+G.w+1],G.cm[o+G.w]],a=[0,1,1,0],b=[0,0,1,1];
    for(let h=1000*Math.ceil(Math.min(...q)/1000);h<Math.max(...q);h+=1000){
     let start=true;
     for(let k=0;k<4;k++){const l=(k+1)%4;if((q[k]>h)===(q[l]>h))continue;
      const t=(h-q[k])/(q[l]-q[k]);
      const x=G.x+(i+a[k]+t*(a[l]-a[k]))*G.step,z=G.z+(j+b[k]+t*(b[l]-b[k]))*G.step;
      if(start)c.moveTo(x,z);else c.lineTo(x,z);start=!start;
     }
    }
   }
   c.stroke();c.restore();
  }
  if(!plan){
   c.fillStyle='#b0bd88';
   for(const b of buildings){path(c,b.r[0]);c.fill();c.strokeStyle='#c6c4ac';c.lineWidth=7;c.stroke();}
   c.fillStyle='#c6c4ac';for(const p of [stop,last])c.fillRect(p.c[0]-11,p.c[1]-8,22,16);
  }
  for(const [k,r,id] of areas){
   path(c,r[0]);c.fillStyle=({forest:'#668e5c',wood:'#69935e',parking:plan?'#ccd4d0':'#949b94',pitch:'#639873',water:'#6ab3c2'})[k]||'#82ab70';c.fill();
   if(id==='south-pitch'){
    const [x,z]=r[0][0],w=58*S,d=120*S;
    c.save();c.translate(x+w/2,z+d/2);
    c.strokeStyle='#b86149';c.lineWidth=5;
    c.beginPath();c.moveTo(-w/2,-d/4);c.arc(0,-d/4,w/2,Math.PI,2*Math.PI);
    c.lineTo(w/2,d/4);c.arc(0,d/4,w/2,0,Math.PI);c.closePath();c.stroke();
    c.strokeStyle='#edf5db';c.lineWidth=.42;
    c.strokeRect(-15,-31,30,62);c.beginPath();c.moveTo(-15,0);c.lineTo(15,0);c.stroke();
    c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.stroke();
    for(const side of [-1,1])c.strokeRect(-9,side*31,18,-side*9);
    c.restore();
   }
  }
  if(plan)square.drawMap(c);

  for(let j=0;j<2;j++)for(const [k,r,,,w] of roads){
   const foot=['footway','steps','path'].includes(k);
   path(c,r,false);c.lineWidth=(plan?Math.max(3,w):w)+(j?0:foot?.6:2.6);
   c.strokeStyle=j?(foot?'#f3e5c8':plan?'#9dadae':'#646c70'):(foot?'#b8ad94':'#d9d3bd');c.stroke();
  }
  if(!plan){
   c.setLineDash([3,5]);c.lineWidth=.25;c.strokeStyle='#f7f4d8';
   for(const [k,r,,,w] of roads)if(w>=6){path(c,r,false);c.stroke();}
   c.setLineDash([]);
   path(c,boulevardDivider(roads),false);c.lineWidth=.32;c.strokeStyle='#fff';c.stroke();
   for(const [x,z,s] of trees){c.beginPath();c.ellipse(x-1.2*s,z-.8*s,3.6*s,2.7*s,.45,0,Math.PI*2);c.fillStyle='#23432c50';c.fill();}
   c.save();c.translate(-3,-2);c.fillStyle='#29333341';for(const b of buildings){path(c,b.r[0]);c.fill();}c.restore();
  }else{
   for(const b of buildings){
    if(b.gate){
     c.fillStyle='#374c46';
     for(const [x,z] of b.gate.posts)c.fillRect(x-1,z-1,2,2);
     continue;
    }
    path(c,b.r[0]);c.fillStyle=b.k==='hospital'?'#c47967':b.k==='university'?'#387e7a':'#8b9d9d';c.fill();}
   c.strokeStyle='#374c46';c.lineWidth=2.5;
   for(const row of walls){path(c,row,false);c.stroke();}
   path(c,bridge.path,false);c.lineWidth=4;c.strokeStyle='#b26c33';c.stroke();
   path(c,bound);c.lineWidth=3;c.strokeStyle='#da7249';c.stroke();
  }
 }
 function create(T){
  const scene=new T.Scene();daylightSky(scene);scene.fog=new T.FogExp2(0xc5deea,.00345);
  scene.add(new T.HemisphereLight(0xecf6ff,0xc0b8a4,1.66));
  const light=new T.DirectionalLight(0xffe6bc,2.14);light.castShadow=true;
  light.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(light.shadow.camera,{left:-49,right:49,bottom:-49,top:49,near:2,far:165});
  light.shadow.normalBias=.035;light.shadow.bias=-.00022;
  scene.add(light,light.target);
  scene.userData.sun=light;
  function tex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
  // Tiles share their terrain edges. No external map tiles or network requests.
  const tileSize=lowPower?224:450,tileWithBorder=tileSize+2;
  const src=canvas(tileSize*11,tileSize*8),ctx=src.getContext('2d');
  ctx.scale(tileSize/(180*S),tileSize/(180*S));ctx.translate(-west,-G.z);paint(ctx);
  // Ground variation is deterministic and independent of the city random state.
  let seed=231;const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<46000;i++){
   ctx.fillStyle=i%2?'#3553250c':'#fffcda14';
   ctx.fillRect(west+noise()*width,G.z+noise()*depth,.3+noise()*2,.4+noise());
  }
  const surface=campusSurfaces(T,scene,roads,buildings,areas,[stop,last],canvas,noise);
  // Vector checks avoid browser-specific pixel rounding changing actor IDs.
  const hardscape=areas.filter(([k])=>['parking','pitch','water'].includes(k));
  scene.userData.onGrass=(x,z,r)=>{
   if(Math.hypot(x-square.arena.c[0],z-square.arena.c[1])<16+r)return false;
   if([stop,last].some(b=>Math.abs(x-b.go[0])<11+r&&Math.abs(z-b.go[1])<8+r))return false;
   if(hardscape.some(([,rings])=>contains(rings[0],x,z)))return false;
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6,u=x+Math.cos(a)*(r+3.6),v=z+Math.sin(a)*(r+3.6);
    if(!allowed(u,v,true)||hardscape.some(([,rings])=>contains(rings[0],u,v)))return false;
   }
   return true;
  };
  for(let j=0;j<8;j++)for(let i=0;i<11;i++){
   const tile=canvas(tileWithBorder);
   const x0=Math.max(0,tileSize*i-1),z0=Math.max(0,tileSize*j-1);
   const w=Math.min(tileWithBorder-(i===0?1:0),src.width-x0);
   const h=Math.min(tileWithBorder-(j===0?1:0),src.height-z0);
   tile.getContext('2d').drawImage(src,x0,z0,w,h,i===0?1:0,j===0?1:0,w,h);
   const geo=new T.PlaneGeometry(180*S,180*S,30,30);geo.rotateX(-Math.PI/2);
   const a=geo.attributes.position,uv=geo.attributes.uv;
   for(let q=0;q<a.count;q++){
    const x=west+(180*i+90)*S+a.getX(q),z=G.z+(180*j+90)*S+a.getZ(q);
    a.setXYZ(q,x,groundAlt(x,z),z);uv.setXY(q,(1+tileSize*uv.getX(q))/tileWithBorder,(1+tileSize*uv.getY(q))/tileWithBorder);
   }
   geo.computeVertexNormals();
   const ground=new T.Mesh(geo,surface(tex(tile)));
   ground.receiveShadow=true;scene.add(ground);
  }
  src.width=src.height=1;
  const poles=scene.userData.poles=new CampusPoles(obstacle);
  const batches=new Map(),cube=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),obj=new T.Object3D();
  function part(x,y,z,w,h,d,color,angle=0,g=cube,tilt=0){
   const k=g.id+':'+Math.floor(x/180)+':'+Math.floor(z/180);
   if(!batches.has(k))batches.set(k,{g,items:[]});
   const item=[x,y,z,w,h,d,color,angle,tilt];
   batches.get(k).items.push(item);
   return item;
  }
  function board(text,x,y,z,w,angle,bg='#10504c',fg='#fffbed',height=w*104/768){
   const c=canvas(768,104),p=c.getContext('2d');p.fillStyle=bg;p.fillRect(0,0,768,104);p.fillStyle='#e7b457';p.fillRect(0,0,12,104);
   p.font='bold 52px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillStyle=fg;p.fillText(text,389,54,726);
   const m=new T.Mesh(new T.PlaneGeometry(w,height),new T.MeshBasicMaterial({map:tex(c)}));
   m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);
   return m;
  }
  const wallMats=new Map();
  const foundation=new T.MeshLambertMaterial({color:0xaea395,side:T.DoubleSide});
  const roof=new T.MeshLambertMaterial({color:0x697a81,side:T.DoubleSide});
  const geometry={column:new T.CylinderGeometry(.5,.5,1,12),crown:new T.DodecahedronGeometry(.5),pine:new T.ConeGeometry(.5,1,9)};
  for(const b of buildings){
   if(b.gate)continue;
   if(b.id==='cigkofte'){
    buildCigkofte({b,part,board,geometry,alt,obstacle});
    continue;
   }
   if(b.cafe){
    cafes.build({b,scene,T,part,alt,obstacle,geometry,roadClear,allowed,canvas,tex});
    continue;
   }
   if(b.store){
    buildKouStore({scene,T,part,board,canvas,tex,obstacle,geometry,plan:storePlan,level:storeLevel});
    continue;
   }
   const rings=b.r.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
   const verts=rings.flat(),grades=verts.map(v=>alt(v.x,v.y));
   const peak=Math.max(...grades);
   const gazi=b.id==='gazi'||b.id==='gazi-hall';
   const base=gazi?Math.min(...grades)-.45:b.entries?Math.min(...grades):peak;
   const top=b.roof=gazi?(b.id==='gazi'?363.72:345.6):b.entries?Math.max(peak+3,...b.entries.map(e=>alt(e.door[1],e.door[2])+b.h)):base+b.h;
   const triangles=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
   const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(verts.flatMap(v=>[v.x,top,v.y]),3));
   cap.setIndex(triangles.flatMap(([i,j,k])=>[i,k,j]));cap.computeVertexNormals();scene.add(new T.Mesh(cap,roof));
   const positions=[],uv=[],indices=[],plinth=[];
   for(const r of b.r)for(let i=0;i<r.length;i++){
    const [x,z]=r[i],[ex,ez]=r[(i+1)%r.length],len=Math.hypot(ex-x,ez-z);
    const bottom=base;
    plinth.push(x,base,z,ex,base,ez,ex,base-40,ez,x,base,z,ex,base-40,ez,x,base-40,z);
    const n=positions.length/3;positions.push(x,top,z,ex,top,ez,ex,bottom,ez,x,bottom,z);
    const u=Math.max(1,Math.round(len/3.7)),v=(top-bottom)/3;
    uv.push(0,1,u,1,u,1-v,0,1-v);indices.push(n,n+1,n+2,n,n+2,n+3);
    part((x+ex)/2,top+.09,(z+ez)/2,len,.22,.23,0xede6d7,-Math.atan2(ez-z,ex-x));
   }
   const foot=new T.BufferGeometry();foot.setAttribute('position',new T.Float32BufferAttribute(plinth,3));foot.computeVertexNormals();scene.add(new T.Mesh(foot,foundation));
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
   const style=gazi?{wall:0xe5c3a7}:b.street||campusFacade(b);
   if(!wallMats.has(style.wall))wallMats.set(style.wall,style.style==='brick'?
    residenceBrick(T,canvas,tex):new T.MeshLambertMaterial({color:style.wall,side:T.DoubleSide}));
   scene.add(new T.Mesh(geo,wallMats.get(style.wall)));
   if(gazi){
    renderGazi({b,top,part,board,geometry,alt,scene,T});
    continue;
   }
   if(b.street){
    renderBoulevard({b,top,shops:boulevard.shops,part,board,alt,geometry,scene,T,tex,canvas,roadClear,allowed,obstacle});
    continue;
   }
   if(b.id===702394846){
    buildZiraat({b,part,board,alt,top,obstacle});
    continue;
   }
   addCampusFacade({b,base,top,part,board,alt});

   if(b.entries){
    for(const entry of b.entries)
     Faculties.portal({scene,poles,b,entry,part,board,alt,top,obstacle,allowed,roadClear,geometry});
    continue;
   }
   if(style.pattern==='market'){
    addMarketEntrance({b,part,alt,scene,tex,canvas});
    cafes.arcade({b,scene,T,part,alt,obstacle,geometry,roadClear,allowed,canvas,tex});
    continue;
   }
   if(b.door&&style.pattern!=='gate'&&style.pattern!=='dining'){
    const [j,x,z,nx,nz]=b.door,ang=Math.atan2(nx,nz),y=alt(x,z);
    const a=b.r[0][j],e=b.r[0][(j+1)%b.r[0].length],width=Math.min(9,Math.hypot(a[0]-e[0],a[1]-e[1])*.96);
    const local=(s,v,f,w,h,d,c)=>part(x+nx*f+nz*s,y+v,z+nz*f-nx*s,w,h,d,c,ang);
    const reach=Math.max(0,base-y);
    local(0,1.18+reach*.5,.1,Math.min(width,3.8),2.85+reach,.25,0x214150);
    for(const s of [-1,1])local(s*.62,1.12,.26,1.15,2.4,.07,0x6095a3);
    if(b.n&&style.pattern!=='library')board(b.n,x+nx*.29,y+3.62,z+nz*.29,Math.max(3.3,width),ang,b.k==='hospital'?'#943f38':'#114845',.62);
   }
  }
  const trunk=new T.CylinderGeometry(.7,1,1,7),leaf=new T.DodecahedronGeometry(1),pine=new T.ConeGeometry(1,1,8);
  for(const [i,[x,z,s]] of trees.entries()){
   const y=alt(x,z),bark=[0x6b5140,0x75624d,0x8b7461][i%3];
   part(x,y+s*1.6,z,.24*s,3.9*s,.24*s,bark,0,trunk);
   if(i%3){
    const a=i*2.39996;
    part(x+Math.cos(a)*.62*s,y+3.72*s,z+Math.sin(a)*.62*s,1.55*s,1.33*s,1.64*s,0x496c3e,a,leaf);
    part(x-Math.cos(a)*.52*s,y+4.5*s,z-Math.sin(a)*.52*s,1.45*s,1.37*s,1.33*s,0x75914f,a,leaf);
   }
   for(let k=0;k<3;k++){
    const a=i+k*2.094,r=i%3?(2.3-.25*k)*s:(2.6-.46*k)*s;
    part(x+(i%3?Math.cos(a)*s:0),y+s*(3.6+k*1.16),z+(i%3?Math.sin(a)*s:0),r,s*(i%3?2.4:4.7),r,[0x51773c,0x799547,0x3d734d,0x649447,0x4e8538][(i+k)%5],a,i%3?leaf:pine);
   }
  }
  const stops=[stop,last];
  for(const [k,r,,,w] of roads){
   if(k!=='service'&&k!=='footway')continue;
   let gap=0;
   for(let j=1;j<r.length;j++){
    const [ax,az]=r[j-1],[bx,bz]=r[j],l=Math.hypot(bx-ax,bz-az);gap+=l;
    if(gap<33||l<3)continue;gap=0;
    const x=bx+(bz-az)/l*(w/2+.95),z=bz-(bx-ax)/l*(w/2+.95);
    if(approach(x,z)||!allowed(x,z)||!roadClear(x,z,.38)||stops.some(b=>Math.hypot(x-b.go[0],z-b.go[1])<10)||
     destinations.some(b=>Math.hypot(b.go[0]-x,b.go[1]-z)<5))continue;
    const y=alt(x,z);
    poles.register(x,y,z,[
     part(x,y+2.05,z,.095,4.3,.095,0x273e43),
     part(x,y+4.16,z,.54,.13,.54,0x223539),
     part(x,y+4,z,.27,.23,.27,0xf9eab1)
    ]);
   }
  }
  for(const target of [stop,last]){
   const [x,z]=target.go,y=alt(x,z);
   for(const s of [-1,1])part(x+s*3.5,y+1.37,z-2,.17,3.5,.17,0x294e54);
   part(x,y+3,z-2,7.6,.23,3.1,0x116462);
   for(const s of [-1,1])board('33   •   '+target.n,x,y+2.74,z-2+s*1.57,4.55,s===1?0:Math.PI);
  }
  for(const o of furniture){
   const {x,z}=o,y=alt(x,z);
   if(o.type==='bench'){
    for(const s of [-1,1])part(x+s*.8,y+.24,z,.12,.55,.65,0x294044);
    for(let i=0;i<4;i++)part(x,y+.48,z+i*.14-.2,2.1,.07,.12,0xb66e3a);
    part(x,y+.85,z-.27,2.1,.42,.1,0xad6b3a);
   }else{
    const post=part(x,y+1,z,.14,2.1,.14,0x244548);
    const panels=[-1,1].map(s=>board(o.name,x,y+2,z+s*.1,2.7,s===1?0:Math.PI));
    o.collider=poles.register(x,y,z,[post],panels,'sign',o.collider);
   }
  }
  Cinema.install(scene,square.arena,alt,part,obstacle);
  square.build({T,scene,part,obstacle,level:stageLevel,geometry});
  renderNorthGround({north,poles,point,part,geometry,alt,obstacle,roadClear,allowed,board});
  renderFootbridge({bridge,part,board,alt,geometry,obstacle});
  hill.build(part,geometry,roadClear,siteClear);
  campusWalls({alt,part,obstacle,rows:walls});
  campusLandmarks({scene,poles,part,board,alt,obstacle,buildings,roadClear,allowed:siteClear,noise});
  campusPlanting({T,part,roads,allowed:siteClear,alt,noise,roadClear,stops,obstacle,cinemaSightline,approach});
  scene.userData.walkingRoutes=buildCampusGround({T,scene,roads,alt,allowed,part,obstacle,noise,tex,canvas,roadClear,stops,shopApproach:approach});
  // Keep movable instances in small buffers. A falling lamp must not
  // re-upload an entire neighbourhood's static geometry every frame.
  const moving=new Map();
  for(const batch of batches.values()){
   if(!batch.items.some(item=>item.movable))continue;
   if(!moving.has(batch.g))moving.set(batch.g,{g:batch.g,items:[]});
   const group=moving.get(batch.g);
   batch.items=batch.items.filter(item=>{
    if(item.movable)group.items.push(item);
    return !item.movable;
   });
  }
  for(const {g,items} of [...batches.values(),...moving.values()]){
   if(!items.length)continue;
   const m=new T.InstancedMesh(g,mat,items.length);items.forEach(([x,y,z,w,h,d,c,a,tilt],i)=>{
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(tilt,a,0,'YXZ');obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,new T.Color(c));
    if(items[i].movable)Object.assign(items[i],{mesh:m,index:i,start:obj.matrix.clone()});
   });m.castShadow=true;m.receiveShadow=true;scene.add(m);
  }
  scene.traverse(m=>{if(m.isMesh&&m.material?.isMeshLambertMaterial){
   m.receiveShadow=true;if(!m.material.map&&!m.userData.skipCast)m.castShadow=true;
  }});
  return scene;
 }
 let plan=null,focus=stop,goal=null,prev=0;
 function cached(){
  if(plan)return plan;
  plan=canvas(2970,2160);const c=plan.getContext('2d');
  c.scale(1.5/S,1.5/S);c.translate(-west,-G.z);paint(c,true);return plan;
 }
 function dot(c,x,z,r,color){
  c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();
 }
 function distance(b,p){return Math.hypot(p.x-b.go[0],p.z-b.go[1]);}
 function draw(c,p,yaw){
  if(performance.now()-prev<62)return;prev=performance.now();
  if(!HUD.mobile()){
  c.save();c.fillStyle='#dae7dc';c.fillRect(0,0,320,320);c.translate(160,160);
  c.drawImage(cached(),(west-p.x)*1.48,(G.z-p.z)*1.48,width*1.48,depth*1.48);
  if(goal){
   const d=Math.max(1,distance(goal,p)),k=Math.min(1.48,117/d);
   dot(c,(goal.go[0]-p.x)*k,(goal.go[1]-p.z)*k,11,'#e26432');
  }
  c.save();c.rotate(-yaw);c.beginPath();c.moveTo(0,-20);c.lineTo(13,13);c.lineTo(0,9);c.lineTo(-13,13);c.closePath();c.fillStyle='#07516a';c.strokeStyle='white';c.lineWidth=5;c.stroke();c.fill();c.restore();
  c.textAlign='center';c.textBaseline='middle';c.font='bold 19px sans-serif';
  for(const [s,x,z] of [['K',0,-140],['D',140,0],['G',0,140],['B',-140,0]]){dot(c,x,z,16,'#193f49');c.fillStyle='#fff';c.fillText(s,x,z);}
  Online.dots(c,p.x,p.z,1.48);
  c.restore();
  }
  const nearby=destinations.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
  const title=distance(nearby,p)<24?nearby.n:'Umuttepe';
  const label=goal?goal.n+' · '+Math.round(distance(goal,p))+' m':title;
  const el=document.getElementById('location');if(el.textContent!==label)el.textContent=label;
 }
 function init(getPosition,move,reset,preview=false){
  document.getElementById('kouPreviewHint').hidden=!preview;
  document.getElementById('kouMark').hidden=preview;
  document.getElementById('kouClear').hidden=preview;
  const el=id=>document.getElementById(id),dlg=el('campusPlan'),list=el('kouList'),search=el('kouSearch'),atlas=el('kouAtlas');
  const norm=s=>s.replace(/koü/gi,'Kocaeli Üniversitesi').toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function redraw(){
   const p=getPosition(),c=atlas.getContext('2d');
   c.drawImage(cached(),0,0,atlas.width,atlas.height);
   const px=x=>(x-west)/(1.5*S),pz=z=>(z-G.z)/(1.5*S);
   for(const b of destinations)dot(c,px(b.c[0]),pz(b.c[1]),3.6,b.shop||b.store?'#c16a38':'#264e55');
   if(!preview){
    c.strokeStyle='#163841';c.lineWidth=3;c.setLineDash([7,6]);c.beginPath();c.moveTo(px(p.x),pz(p.z));c.lineTo(px(focus.go[0]),pz(focus.go[1]));c.stroke();c.setLineDash([]);
    c.save();c.translate(px(p.x),pz(p.z));Online.dots(c,p.x,p.z,1/(1.5*S),0,Infinity);c.restore();
    dot(c,px(p.x),pz(p.z),9,'#1275c8');
   }
   dot(c,px(focus.c[0]),pz(focus.c[1]),12,'#e56531');
   c.fillStyle='#15373d';c.textAlign='center';c.font='bold 22px sans-serif';
   for(const [x,y,s] of [[80,81,'K ↑'],[552,74,'UMUTTEPE'],[998,911,'100 m']])c.fillText(s,x,y);
   c.fillRect(965,920,100/(1.5*S),5);
   c.font='bold 21px sans-serif';c.lineWidth=6;c.strokeStyle='#fbfaf1';c.lineJoin='round';
   for(const [x,z,label] of [[226,67,'İletişim'],[290,166,'Siyasal · İşletme'],[323,262,'Eğitim'],[437,184,'Fen B'],[-88,389,'Fen A'],[-240,33,'Tıp'],[-755,900,'Sağlık Bilimleri'],[-180,943,'Spor Bilimleri'],[-31,1010,'İlahiyat'],[-255,-196,'Hastane'],[23,-68,'Peronlar'],[-194,259,'Teknoloji'],[77,330,'Kütüphane'],[572,378,'Yemekhane'],[86,-22,'A Kapısı'],[262,-75,'Yurtlar'],[377,102,'B Kapısı'],[-432,141,'D Kapısı'],[542,3,'Avlu Residence'],[549,-210,'Gazi Süleyman Paşa Yurdu'],[-40,43,'KOÜ Store'],[153,427,'Mühendislik'],[435,307,'Hukuk'],[606,237,'Şok Market'],[114,115,'Rektörlük']]){
    c.strokeText(label,px(S*x),pz(S*z));c.fillText(label,px(S*x),pz(S*z));
   }
   el('kouName').textContent=focus.n;
   el('kouMeta').textContent=Math.round(distance(focus,p))+' m kuş uçuşu  ·  '+(focus.shop?'Prof. Baki Komşuoğlu Bulvarı · '+focus.address:focus.h? focus.h+' m '+({height:'OSM yüksekliği',estimate:'tahmini yükseklik',levels:'kat sayısından'})[focus.src]:focus===cafes.squareCafe?'Gençlik Meydanı · ŞOK arka cephesi':focus.k==='poi'?'OSM yer işareti':focus.k==='bridge'?'B Kapısı · Yaya üst geçidi':focus.k==='stairs'?'Yaya bağlantısı':'Hat 33');
  }
  function fill(){
   const term=norm(search.value.trim()),p=getPosition();
   const options=destinations.filter(b=>norm(b.n+' '+(b.alias||'')).includes(term)).sort((a,b)=>distance(a,p)-distance(b,p));
   list.replaceChildren();
   for(const b of options){
    const btn=document.createElement('button');btn.textContent=b.n+' · '+Math.round(distance(b,p))+' m';
    btn.onclick=()=>{focus=b;redraw();};list.append(btn);
   }
   if(!options.length)list.textContent='Eşleşen yapı bulunamadı.';
   el('kouGo').disabled=el('kouMark').disabled=!options.length;
   if(options.length&&term)focus=options[0];redraw();
  }
  atlas.onclick=e=>{
   el('kouGo').disabled=el('kouMark').disabled=false;const r=atlas.getBoundingClientRect(),x=west+width*(e.clientX-r.left)/r.width,z=G.z+depth*(e.clientY-r.top)/r.height;
   const ds=b=>Math.hypot(x-b.c[0],z-b.c[1]);
   const selected=buildings.find(b=>b.n&&contains(b.r[0],x,z));
   const nearest=(a,b)=>ds(a)<ds(b)?a:b;
   const shop=boulevard.shops.filter(b=>ds(b)<2.5).sort((a,b)=>ds(a)-ds(b))[0];
   focus=ds(cafes.squareCafe)<2.8?cafes.squareCafe:shop||(selected?.id===5846753?destinations.filter(b=>b.block).reduce(nearest):selected||destinations.reduce(nearest));
   redraw();
  };
  search.oninput=fill;
  el('kouMark').onclick=()=>{goal=focus;dlg.close();};
  el('kouClear').onclick=()=>{goal=null;dlg.close();};
  el('kouGo').onclick=()=>{if(!allowed(...focus.go))return;goal=null;dlg.close();move(focus);};
  el('kouClose').onclick=()=>dlg.close();dlg.onclose=()=>{reset();if(preview)Regions.discardPreview();};
  return ()=>{if(dlg.open){dlg.close();return;}reset();search.value='';focus=goal||stop;fill();dlg.showModal();};
 }
 function dispose(preview=false){
  if(plan)plan.width=plan.height=1;
  plan=null;index.clear();
  document.getElementById('kouList').replaceChildren();
  for(const key of ['kouAtlas','kouMark','kouClear','kouGo','kouClose'])document.getElementById(key).onclick=null;
  if(!preview)document.getElementById('drive').onclick=null;
  document.getElementById('campusPlan').onclose=null;
  document.getElementById('kouSearch').oninput=null;
 }
 return {open:()=>{openEdges=true;},extent:[west,G.z,width,depth],roofAt,dispose,scale:S,bridge,walls,point,spawn,hospital,buildings,roads,destinations,stop,last,furniture,create,draw,init,alt,allowed,carClear,clear:()=>{goal=null;prev=-1000;}};
}
