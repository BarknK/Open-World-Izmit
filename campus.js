'use strict';
// Metric local azimuthal equidistant projection. East = +X, south = +Z.
// Data attribution, elevation processing and selection rules in WP09.txt.
function createCampusMap(){
 // Convert geographic coordinates once, keeping avatar and building heights in game metres.
 const S=World.scale,point=([x,z])=>[S*x,S*z],rings=r=>r.map(row=>row.map(point));
 const bound=KOUMAP.bound.map(point),pois=KOUMAP.pois.map(([n,x,z,id])=>[n,x*S,z*S,id]);
 const G={...KOUDEM,x:KOUDEM.x*S,z:KOUDEM.z*S,step:KOUDEM.step*S};
 const width=1800*S,depth=1440*S;
 const housing=(a,b)=>{const x=a/S,z=b/S;return z>610&&x>247&&x<571 || z>555&&x>309&&x<568 || z>468&&x>389&&x<570;};
 const buildings=KOUMAP.buildings.filter(b=>b.n!=='Lojman').map(b=>
  b.id===299033668?{...b,n:'Öğrenci Yemekhanesi · Sosyal Tesisler'}:b).map(b=>({
   ...b,c:point(b.c),go:point(b.go),r:rings(b.r),
   door:b.door&&[b.door[0],b.door[1]*S,b.door[2]*S,...b.door.slice(3)]
  }));
 const roads=KOUMAP.roads.flatMap(([kind,raw,id,name,w])=>{
  const r=raw.map(point),meta=[id,name,w*(w<4?1:.9)];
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
 const cinemaBuilding=buildings.find(b=>b.id===1056238452);
 const screen=cinemaBuilding&&Cinema.placement(cinemaBuilding);
 const cinemaSightline=(x,z)=>{
  if(!screen)return false;
  const dx=x-screen.x,dz=z-screen.z;
  const forward=dx*screen.nx+dz*screen.nz;
  return forward>0&&forward<36&&Math.abs(dx*screen.nz-dz*screen.nx)<screen.width/2+3;
 };
 const trees=KOUTREES.map(([x,z,s])=>[x*S,z*S,s]).filter(p=>!housing(...p)&&
  !(p[0]>5&&p[0]<57&&p[1]>-34&&p[1]<5));
 const obstructingTrees=new Set(trees.filter(([x,z])=>cinemaSightline(x,z))
  .sort(([ax,az],[bx,bz])=>Math.hypot(ax-screen.x,az-screen.z)-Math.hypot(bx-screen.x,bz-screen.z)).slice(0,2));
 // The same tree list supplies the map, models and collision.
 for(let i=trees.length-1;i>=0;i--)if(obstructingTrees.has(trees[i]))trees.splice(i,1);
 // One shared polyline for map, masonry and collision. Openings align with the gate posts.
 const walls=[
  [[-181,42],[-144,35],[-104,26],[-77,24],[-58,15],[-38,10],[-19,2],[-4,-5],[24,-5],[45,-3],[52,-1]],
  [[74.95,-1],[108,0],[148,6],[178,11],[210,21],[247,40],[282,50],[311,49],[335,64],[361,80],[363.37,87]],
  [[384.07,87],[405,71],[429,68],[453,72],[479,80],[507,95],[545,109],[594,127]]
 ].map(r=>r.map(point));
 const spawn={x:25*S,z:-28*S},hospital={x:-216.25*S,z:52.87*S};
 const stop={n:'Umuttepe Peronlar',go:[spawn.x,spawn.z],c:[spawn.x,spawn.z],k:'33',id:'peron'};
 const last={n:'KOÜ Hastane',go:[hospital.x,hospital.z],c:[hospital.x,hospital.z],k:'33',id:'son'};
 buildings.push(...campusShopBuildings(point));
 const destinations=[stop,last,...buildings.filter(b=>b.n).sort((a,b)=>a.n.localeCompare(b.n,'tr'))];
 const furniture=[
 {x:spawn.x-6,z:spawn.z+1,type:'bench',name:'Peron bankı',body:'Yürüyüşe kısa bir ara ver.'},
 {x:spawn.x+7,z:spawn.z+2,type:'map',name:'Yerleşke planı',body:'H ile kampüs haritasını aç. Yapı adını arayarak haritada işaretleyebilir veya yakınına gidebilirsin.'},
 {x:hospital.x+6,z:hospital.z+2,type:'info',name:'KOÜ Hastane',body:'33 hattının son durağı. Dönüş için haritada Umuttepe Peronlar’ı seç.'},
 {x:spawn.x-6,z:spawn.z-4,type:'schedule',name:'33 • Peron bilgisi',body:'İzmit’e dönüş için peronun ortasına gel ve R tuşuna bas. Simülasyon gerçek sefer saatlerini kullanmaz.'}];
 // Exact piecewise planar sampling follows the same diagonals as the terrain.
 function alt(x,z){
  const xx=Math.max(0,Math.min(G.w-1.00001,(x-G.x)/G.step)),zz=Math.max(0,Math.min(G.d-1.00001,(z-G.z)/G.step));
  const i=Math.floor(xx),j=Math.floor(zz),a=xx-i,b=zz-j,q=i+j*G.w,h=G.cm;
  return 389*(1-S)+S*(a+b<=1?h[q]*(1-a-b)+h[q+1]*a+h[q+G.w]*b:
   h[q+1+G.w]*(a+b-1)+h[q+1]*(1-b)+h[q+G.w]*(1-a))/100;
 }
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
  if(b.id===1058347153||b.id===1058347250)continue;
  const xs=b.r[0].map(p=>p[0]),zs=b.r[0].map(p=>p[1]);
  const edges=b.r.flatMap(r=>r.map(([x,z],i)=>{
   const [a,c]=r[(i+1)%r.length];
   return World.box((a+x)/2,(c+z)/2,Math.hypot(a-x,c-z),0,-Math.atan2(c-z,a-x));
  }));
  add(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),{r:b.r,edges});
 }
 function obstacle(x,z,w,d,angle=0,kind='box',spacing){
  const b=World.box(x,z,w,d,angle);
  b.kind=kind;b.spacing=spacing;
  add(x-b.ex,z-b.ez,x+b.ex,z+b.ez,b);
 }
 trees.forEach(([x,z,s])=>obstacle(x,z,.38*s,.38*s,0,'round',.2));
 const roadClear=campusRoadClear(roads);
 for(const item of furniture){
  // Keep both ends of the platform signs and the full bench clear of paths.
  const width=item.type==='bench'?2.1:2.7;
  for(let i=0;i<160;i++){
   const a=i*2.399963,d=Math.sqrt(i)*.54,x=item.x+d*Math.cos(a),z=item.z+d*Math.sin(a);
   if(![-.5,-.25,0,.25,.5].every(u=>roadClear(x+width*u,z,.65)&&allowed(x+width*u,z)))continue;
   if([stop,last].some(b=>Math.hypot(x-b.go[0],z-b.go[1])<3.5))continue;
   item.x=x;item.z=z;
   obstacle(x,z,item.type==='bench'?2.1:.3,.44);break;
  }
 }
 for(const [x,z] of [stop.go,last.go]) for(const s of [-1,1])obstacle(x+s*3.5,z-2,.18,.18);
 // Retain the planting grid even when a collision shape changes. This
 // clearance is used only while laying out scenery, never during play.
 const siteClear=(x,z)=>allowed(x,z,false,.27,true);
 function allowed(x,z,forCamera=false,radius=.27,placing=false){
  if(!Number.isFinite(x+z)||housing(x,z)||!contains(bound,x,z))return false;
  for(const b of index.get(key(x,z))||[]){
   if(!b.r){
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
 function carClear(car){
  const {x,z,c,s,w,d}=car;
  if(!Number.isFinite(x+z+c+s))return false;
  for(const u of [-w,w])for(const v of [-d,d]){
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
   if(b.kind==='round'?World.touchesCircle(car,b.x,b.z,b.w):World.gap(car,b)<0)return false;
  }
  return true;
 }
 // Preserve separate mapped POIs (including engineering wings) without assigning them invented footprints.
 for(const [n,x,z,id] of pois){
  if(housing(x,z)||destinations.some(b=>b.n===n)||(n==='Osmanlı Cafe'&&buildings.some(b=>b.shop==='osmanli')))continue;
  let go=null;
  for(let r=0;r<100&&!go;r+=2)for(let k=0;k<48;k++){
   const a=k*Math.PI/24,pt=[x+r*Math.sin(a),z+r*Math.cos(a)];
   if(allowed(...pt)&&!buildings.some(b=>contains(b.r[0],...pt))){go=pt;break;}
  }
  if(go)destinations.push({n,c:[x,z],go,id,k:'poi'});
 }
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
  for(const [k,r] of areas){
   path(c,r[0]);c.fillStyle=({forest:'#668e5c',wood:'#69935e',parking:plan?'#ccd4d0':'#949b94',pitch:'#639873',water:'#6ab3c2'})[k]||'#82ab70';c.fill();
  }
  for(let j=0;j<2;j++)for(const [k,r,,,w] of roads){
   const foot=['footway','steps','path'].includes(k);
   path(c,r,false);c.lineWidth=(plan?Math.max(3,w):w)+(j?0:foot?.6:2.6);
   c.strokeStyle=j?(foot?'#f3e5c8':plan?'#9dadae':'#646c70'):(foot?'#b8ad94':'#d9d3bd');c.stroke();
  }
  if(!plan){
   c.setLineDash([3,5]);c.lineWidth=.25;c.strokeStyle='#f7f4d8';
   for(const [k,r,,,w] of roads)if(w>=6){path(c,r,false);c.stroke();}
   c.setLineDash([]);
   for(const [x,z,s] of trees){c.beginPath();c.ellipse(x-1.2*s,z-.8*s,3.6*s,2.7*s,.45,0,Math.PI*2);c.fillStyle='#23432c50';c.fill();}
   c.save();c.translate(-3,-2);c.fillStyle='#29333341';for(const b of buildings){path(c,b.r[0]);c.fill();}c.restore();
  }else{
   for(const b of buildings){path(c,b.r[0]);c.fillStyle=b.k==='hospital'?'#c47967':b.k==='university'?'#387e7a':'#8b9d9d';c.fill();}
   c.strokeStyle='#374c46';c.lineWidth=2.5;
   for(const row of walls){path(c,row,false);c.stroke();}
   path(c,bound);c.lineWidth=3;c.strokeStyle='#da7249';c.stroke();
  }
 }
 function create(T){
  const scene=new T.Scene();scene.background=new T.Color(0x96d2f6);scene.fog=new T.FogExp2(0xc5deea,.00345);
  scene.add(new T.HemisphereLight(0xfff9eb,0xb1c3c7,1.85));
  const light=new T.DirectionalLight(0xffe9c6,1.85);light.castShadow=true;
  light.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(light.shadow.camera,{left:-49,right:49,bottom:-49,top:49,near:2,far:165});
  light.shadow.normalBias=.035;light.shadow.bias=-.00022;
  scene.add(light,light.target);
  scene.userData.sun=light;
  function tex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
  // Tiles share their terrain edges. No external map tiles or network requests.
  const tileSize=lowPower?224:450,tileWithBorder=tileSize+2;
  const src=canvas(tileSize*10,tileSize*8),ctx=src.getContext('2d');
  ctx.scale(tileSize/(180*S),tileSize/(180*S));ctx.translate(-G.x,-G.z);paint(ctx);
  // Ground variation is deterministic and independent of the city random state.
  let seed=231;const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<46000;i++){
   ctx.fillStyle=i%2?'#3553250c':'#fffcda14';
   ctx.fillRect(G.x+noise()*width,G.z+noise()*depth,.3+noise()*2,.4+noise());
  }
  const surface=campusSurfaces(T,scene,roads,buildings,areas,[stop,last],canvas,noise);
  // Vector checks avoid browser-specific pixel rounding changing actor IDs.
  const hardscape=areas.filter(([k])=>['parking','pitch','water'].includes(k));
  scene.userData.onGrass=(x,z,r)=>{
   if([stop,last].some(b=>Math.abs(x-b.go[0])<11+r&&Math.abs(z-b.go[1])<8+r))return false;
   if(hardscape.some(([,rings])=>contains(rings[0],x,z)))return false;
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6,u=x+Math.cos(a)*(r+3.6),v=z+Math.sin(a)*(r+3.6);
    if(!allowed(u,v,true)||hardscape.some(([,rings])=>contains(rings[0],u,v)))return false;
   }
   return true;
  };
  for(let j=0;j<8;j++)for(let i=0;i<10;i++){
   const tile=canvas(tileWithBorder);
   const x0=Math.max(0,tileSize*i-1),z0=Math.max(0,tileSize*j-1);
   const w=Math.min(tileWithBorder-(i===0?1:0),src.width-x0);
   const h=Math.min(tileWithBorder-(j===0?1:0),src.height-z0);
   tile.getContext('2d').drawImage(src,x0,z0,w,h,i===0?1:0,j===0?1:0,w,h);
   const geo=new T.PlaneGeometry(180*S,180*S,30,30);geo.rotateX(-Math.PI/2);
   const a=geo.attributes.position,uv=geo.attributes.uv;
   for(let q=0;q<a.count;q++){
    const x=G.x+(180*i+90)*S+a.getX(q),z=G.z+(180*j+90)*S+a.getZ(q);
    a.setXYZ(q,x,alt(x,z),z);uv.setXY(q,(1+tileSize*uv.getX(q))/tileWithBorder,(1+tileSize*uv.getY(q))/tileWithBorder);
   }
   geo.computeVertexNormals();
   const ground=new T.Mesh(geo,surface(tex(tile)));
   ground.receiveShadow=true;scene.add(ground);
  }
  src.width=src.height=1;
  const batches=new Map(),cube=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),obj=new T.Object3D();
  function part(x,y,z,w,h,d,color,angle=0,g=cube){
   const k=g.id+':'+Math.floor(x/180)+':'+Math.floor(z/180);
   if(!batches.has(k))batches.set(k,{g,items:[]});batches.get(k).items.push([x,y,z,w,h,d,color,angle]);
  }
  function board(text,x,y,z,w,angle,bg='#10504c',fg='#fffbed',height=w*104/768){
   const c=canvas(768,104),p=c.getContext('2d');p.fillStyle=bg;p.fillRect(0,0,768,104);p.fillStyle='#e7b457';p.fillRect(0,0,12,104);
   p.font='bold 52px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillStyle=fg;p.fillText(text,389,54,726);
   const m=new T.Mesh(new T.PlaneGeometry(w,height),new T.MeshBasicMaterial({map:tex(c)}));
   m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);
  }
  const wallMats=new Map();
  const foundation=new T.MeshLambertMaterial({color:0xaea395,side:T.DoubleSide});
  const roof=new T.MeshLambertMaterial({color:0x697a81,side:T.DoubleSide});
  for(const b of buildings){
   if(b.id===1058347153||b.id===1058347250)continue;
   const rings=b.r.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
   const verts=rings.flat(),base=Math.max(...verts.map(v=>alt(v.x,v.y))),top=base+b.h;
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
   const style=campusFacade(b);
   if(!wallMats.has(style.wall))wallMats.set(style.wall,new T.MeshLambertMaterial({color:style.wall,side:T.DoubleSide}));
   scene.add(new T.Mesh(geo,wallMats.get(style.wall)));
   if(b.shop){
    addCampusShop({building:b,base,part,board,alt,obstacle,roadClear,allowed});
    continue;
   }
   addCampusFacade({b,base,top,part,board,alt});
   if(b.id===1056238452)Cinema.install(scene,b,alt,part,obstacle);
   if(b.door&&style.pattern!=='gate'){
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
   const y=alt(x,z);part(x,y+s*1.6,z,.19*s,3.9*s,.19*s,0x78543c,0,trunk);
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
    if(!allowed(x,z)||!roadClear(x,z,.38)||stops.some(b=>Math.hypot(x-b.go[0],z-b.go[1])<10)||
     destinations.some(b=>Math.hypot(b.go[0]-x,b.go[1]-z)<5))continue;
    const y=alt(x,z);part(x,y+2.05,z,.095,4.3,.095,0x273e43);
    part(x,y+4.16,z,.54,.13,.54,0x223539);part(x,y+4,z,.27,.23,.27,0xf9eab1);
    obstacle(x,z,.1,.1);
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
    part(x,y+1,z,.14,2.1,.14,0x244548);for(const s of [-1,1])board(o.name,x,y+2,z+s*.1,2.7,s===1?0:Math.PI);
   }
  }
  campusWalls({alt,part,obstacle,rows:walls});
  campusLandmarks({scene,part,board,alt,obstacle,buildings,roadClear,allowed:siteClear,noise});
  campusPlanting({T,part,roads,allowed:siteClear,alt,noise,roadClear,stops,obstacle,cinemaSightline});
  scene.userData.walkingRoutes=buildCampusGround({T,scene,roads,alt,allowed,part,obstacle,noise,tex,canvas,roadClear,stops});
  for(const {g,items} of batches.values()){
   const m=new T.InstancedMesh(g,mat,items.length);items.forEach(([x,y,z,w,h,d,c,a],i)=>{
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=a;obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,new T.Color(c));
   });m.castShadow=true;m.receiveShadow=true;scene.add(m);
  }
  scene.traverse(m=>{if(m.isMesh&&m.material?.isMeshLambertMaterial){
   m.receiveShadow=true;if(!m.material.map)m.castShadow=true;
  }});
  return scene;
 }
 let plan=null,focus=stop,goal=null,prev=0;
 function cached(){
  if(plan)return plan;
  plan=canvas(2700,2160);const c=plan.getContext('2d');
  c.scale(1.5/S,1.5/S);c.translate(-G.x,-G.z);paint(c,true);return plan;
 }
 function dot(c,x,z,r,color){
  c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();
 }
 function distance(b,p){return Math.hypot(p.x-b.go[0],p.z-b.go[1]);}
 function draw(c,p,yaw){
  if(performance.now()-prev<62)return;prev=performance.now();
  if(!HUD.mobile()){
  c.save();c.fillStyle='#dae7dc';c.fillRect(0,0,320,320);c.translate(160,160);
  c.drawImage(cached(),(G.x-p.x)*1.48,(G.z-p.z)*1.48,width*1.48,depth*1.48);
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
 function init(getPosition,move,reset){
  const el=id=>document.getElementById(id),dlg=el('campusPlan'),list=el('kouList'),search=el('kouSearch'),atlas=el('kouAtlas');
  const norm=s=>s.replace(/koü/gi,'Kocaeli Üniversitesi').toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function redraw(){
   const p=getPosition(),c=atlas.getContext('2d');
   c.drawImage(cached(),0,0,1200,960);
   const px=x=>(x-G.x)/(1.5*S),pz=z=>(z-G.z)/(1.5*S);
   for(const b of destinations)dot(c,px(b.c[0]),pz(b.c[1]),3.6,b.shop?'#c16a38':'#264e55');
   c.strokeStyle='#163841';c.lineWidth=3;c.setLineDash([7,6]);c.beginPath();c.moveTo(px(p.x),pz(p.z));c.lineTo(px(focus.go[0]),pz(focus.go[1]));c.stroke();c.setLineDash([]);
   c.save();c.translate(px(p.x),pz(p.z));Online.dots(c,p.x,p.z,1/(1.5*S),0,Infinity);c.restore();
   dot(c,px(focus.c[0]),pz(focus.c[1]),12,'#e56531');dot(c,px(p.x),pz(p.z),9,'#1275c8');
   c.fillStyle='#15373d';c.textAlign='center';c.font='bold 22px sans-serif';
   for(const [x,y,s] of [[80,81,'K ↑'],[552,74,'UMUTTEPE'],[998,911,'100 m']])c.fillText(s,x,y);
   c.fillRect(965,920,100/(1.5*S),5);
   c.font='bold 21px sans-serif';c.lineWidth=6;c.strokeStyle='#fbfaf1';c.lineJoin='round';
   for(const [x,z,label] of [[-255,-196,'Hastane'],[23,-68,'Peronlar'],[-194,259,'Teknoloji'],[77,330,'Kütüphane'],[572,378,'Yemekhane'],[86,-22,'A Kapısı'],[153,427,'Mühendislik'],[435,307,'Hukuk'],[606,237,'Şok Market'],[144,129,'Rektörlük']]){
    c.strokeText(label,px(S*x),pz(S*z));c.fillText(label,px(S*x),pz(S*z));
   }
   el('kouName').textContent=focus.n;
   el('kouMeta').textContent=Math.round(distance(focus,p))+' m kuş uçuşu  ·  '+(focus.shop?'Prof. Baki Komşuoğlu Bulvarı · '+focus.address:focus.h? focus.h+' m '+({height:'OSM yüksekliği',estimate:'tahmini yükseklik',levels:'kat sayısından'})[focus.src]:focus.k==='poi'?'OSM yer işareti':'Hat 33');
  }
  function fill(){
   const term=norm(search.value.trim()),p=getPosition();
   const options=destinations.filter(b=>norm(b.n).includes(term)).sort((a,b)=>distance(a,p)-distance(b,p));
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
   el('kouGo').disabled=el('kouMark').disabled=false;const r=atlas.getBoundingClientRect(),x=G.x+width*(e.clientX-r.left)/r.width,z=G.z+depth*(e.clientY-r.top)/r.height;
   const ds=b=>Math.hypot(x-b.c[0],z-b.c[1]);
   focus=buildings.find(b=>b.n&&contains(b.r[0],x,z))||destinations.reduce((a,b)=>ds(a)<ds(b)?a:b);redraw();
  };
  search.oninput=fill;
  el('kouMark').onclick=()=>{goal=focus;dlg.close();};
  el('kouClear').onclick=()=>{goal=null;dlg.close();};
  el('kouGo').onclick=()=>{if(!allowed(...focus.go))return;goal=null;dlg.close();move(focus);};
  el('kouClose').onclick=()=>dlg.close();dlg.onclose=reset;
  return ()=>{if(dlg.open){dlg.close();return;}reset();search.value='';focus=goal||stop;fill();dlg.showModal();};
 }
 function dispose(){
  if(plan)plan.width=plan.height=1;
  plan=null;index.clear();
  document.getElementById('kouList').replaceChildren();
  for(const key of ['kouAtlas','kouMark','kouClear','kouGo','kouClose','drive'])document.getElementById(key).onclick=null;
  document.getElementById('kouSearch').oninput=null;
 }
 return {dispose,scale:S,walls,point,spawn,hospital,buildings,roads,destinations,stop,last,furniture,create,draw,init,alt,allowed,carClear,clear:()=>{goal=null;prev=-1000;}};
}
