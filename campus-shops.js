'use strict';

// Street-facing bays share the mapped building shell, terrain and collision polygon.
// Each row is ordered left to right when viewed from outside the specified edge.
const adaGlassOffset=.614;
function boulevardLayout(buildings,point,areas){
 const shops=[],fronts=[];
 function pavilion(id,x,z,w,d,angle,h){
  const c=point([x,z]),a=Math.cos(angle),s=Math.sin(angle);
  const r=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>point([x+(u*w*a+v*d*s)/2,z+(v*d*a-u*w*s)/2]));
  buildings.push({id,n:'',k:'retail',c,r:[r],h,src:'estimate'});
 }
 pavilion('bridge-buffet',466,56.9,18,5.6,-.265,4.1);
 pavilion('east-cafe',686,95,55,21,-.265,5.1);
 pavilion('boulevard-site',469,9,44,39,-.247,.56);
 function block(id,style,wall,h){
  const b=buildings.find(b=>b.id===id);
  b.street={style,wall,edges:[]};
  if(h){b.h=h;b.src='estimate';}
  return b;
 }
 function row(b,index,address,bays){
  const edge=boulevardEdge(b,index);
  b.street.edges.push(index);
  fronts.push({...edge,clearance:b.street.style==='brick'?27:b.street.style==='park'?18:10});
  for(const [start,end,shop,n,title,sign,trim,alias] of bays){
   const mid=(start+end-1)*edge.width/2;
   const c=edge.at(mid,0),go=edge.at(mid,2.2);
   const door=[index,...(shop==='ada'?edge.at(mid,adaGlassOffset):c),edge.nx,edge.nz];
   shops.push({id:'gate-shop-'+shop,k:'shop',shop,n,title,alias,sign,trim,c,go,door,address,
     parent:b.id,mid,width:(end-start)*edge.width,angle:edge.angle});
  }
 }
 const site=block('boulevard-site','site',0xb1aea2);
 for(let i=0;i<4;i++)fronts.push({...boulevardEdge(site,i),clearance:2});
 const mosque=block(539674562,'mosque',0xdcd8cb,4.8);
 mosque.alias='Kocaeli Üniversitesi Camii Akademi Üniversite';
 fronts.push({...boulevardEdge(mosque,2),clearance:7});
 const fatma=block(911231449,'fatma',0xe8dfce,19.6);
 // Allow for the wider in-game service lane and its pavement.
 fatma.r[0][8]=point([251,-26]);
 fatma.r[0][7]=point([278,-19]);
 const lobby=boulevardEdge(fatma,7);
 fatma.door=[7,...lobby.at(lobby.width*.4,0),lobby.nx,lobby.nz];
 fatma.go=lobby.at(lobby.width*.4,2.1);
 row(fatma,8,'Yurtlar · Yan cephe',[
  [0,1,'ada','Ada Cafe & Restaurant','ADA CAFE','#372c25',0x842e29,'Ada Cafe']
 ]);
 fatma.street.edges.push(9);
 fronts.push({...boulevardEdge(fatma,9),clearance:10});
 row(fatma,7,'534 · Fatma Seher B Blok',[
  [0,.31,'helva','Helvacı Yakub','HELVACI  YAKUB','#272933',0x992d25],
  [.31,.56,'komagene','Komagene Çiğköfte','komagene','#b21d27',0xc03228,'etsiz çiğ köfte'],
  [.56,.80,'baydem','Baydem Market','BAYDEM MARKET','#b31e24',0xdf5243]
 ]);
 const park=block(911231448,'park',0x343b40,18);
 park.alias='Üniversite Rezidans';
 row(park,4,'526 A/1',[
  [0,1,'osmanli','Bayramefendi Osmanlı Kahvecisi','osmanlı','#29282a',0x423433,'Osmanlı Cafe']
 ]);
 // Continue the coffeehouse around the corner with no second map pin.
 park.street.edges.push(3);
 fronts.push({...boulevardEdge(park,3),clearance:18});
 const residence=block(1149497090,'brick',0xae7456,19.4);
 row(residence,5,'512 · Avlu Residence',[
  [0,.28,'cajun','Cajun Corner','CAJUN  CORNER','#24292b',0x303638],
  [.28,.63,'king','Burger King','BURGER KING','#24292b',0xb6201d],
  [.63,1,'espresso','Espressolab','ESPRESSOLAB','#252b2e',0x252b2e]
 ]);
 row(block('bridge-buffet','kiosk',0x343334),2,'B Kapısı · Üst geçit',[
  [0,.72,'hope','Hope Stop Quick Food Station','HOPE   STOP','#24282e',0x9e2425],
  [.72,1,'adiyaman','Adıyaman Çiğköfte','Adıyaman Çiğköfte','#ba1c22',0xa11e1b]
 ]);
 row(block('east-cafe','terrace',0xe9e3d7),2,'Güne Bakan Yurdu yanı',[
  [0,1,'nevada','Nevada Coffee','NEVADA  COFFEE','#16433e',0xe6e1d3]
 ]);
 const ata=block(1050366773,'ata',0xe4e2dd,18.8);
 row(ata,3,'Ata Kız Öğrenci Yurdu',[
  [0,.34,'koroglu','Köroğlu Eczanesi','ECZANE KÖROĞLU','#f5eee4',0xbb2825],
  [.34,.68,'universite','Eczane Üniversite','ECZANE ÜNİVERSİTE','#f5eee4',0xbb2825],
  [.68,1,'cokan','Eczane Çokan','ECZANE ÇOKAN','#f5eee4',0xbb2825]
 ]);
 row(ata,4,'Ata Kız Öğrenci Yurdu',[
  [0,.35,'erdal','Erdal Bakkal','ERDAL BAKKAL','#225043',0x194637],
  [.35,.67,'atalay','Atalay Kırtasiye','ATALAY KIRTASİYE','#293f63',0x263759],
  [.67,1,'nurgul','Eczane Nurgül','ECZANE NURGÜL','#f5eee4',0xbb2825]
 ]);
 const south=block(629463921,'south',0xe7e4df,19);
 row(south,0,'Yurtlar · Güney kaldırım',[
  [0,.24,'ekin','Ekin Kırtasiye','EKİN KIRTASİYE','#293750',0x243144],
  [.24,.48,'umut','Umuttepe Eczanesi','ECZANE UMUTTEPE','#f5eee4',0xbb2825],
  [.48,.77,'mistik','Mıstık Market','MISTIK MARKET','#fcf1df',0xbd332e],
  [.77,1,'nergis','Nergis Eczane','ECZANE NERGİS','#f5eee4',0xbb2825]
 ]);
 // Paved forecourts are painted under the road network.
 for(const ring of [
  [[511,45],[568,49],[577,96],[539,76],[509,56]],
  [[215,-34],[239,-54],[279,-24],[301,-12],[302,0],[245,-20]],
  [[651,88],[715,102],[710,122],[670,122],[654,120]]
 ])areas.push(['parking',[ring.map(point)]]);
 return {shops,approach(x,z){
  return fronts.some(({x:ax,z:az,nx,nz,width,clearance})=>{
   const dx=x-ax,dz=z-az,v=dx*nx+dz*nz;
   return v>-3&&v<clearance&&Math.abs(dx*nz-dz*nx)<width/2+2;
  });
 }};
}

function boulevardEdge(b,i){
 const ring=b.r[0],[ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
 const width=Math.hypot(bx-ax,bz-az),nx=(bz-az)/width,nz=(ax-bx)/width;
 const x=(ax+bx)/2,z=(az+bz)/2;
 return {x,z,nx,nz,width,angle:Math.atan2(nx,nz),at:(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v]};
}

// The OSM ring describes the roof of Üniversiteli Pazarı. The enclosed
// shop is set back from its long, north-west edge behind an open arcade.
function kouStoreLayout(b){
 const [left,[x,z],right]=b.r[0];
 const width=Math.hypot(right[0]-left[0],right[1]-left[1]);
 const nx=(right[1]-left[1])/width,nz=(left[0]-right[0])/width;
 const angle=Math.atan2(nx,nz);
 const at=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
 const local=(a,c)=>[(a-x)*nz-(c-z)*nx,(a-x)*nx+(c-z)*nz];
 b.n='KOÜ Store';
 b.alias='KOU Store KOÜStore KOUStore Üniversiteli Pazarı';
 b.door=[0,x,z,nx,nz];
 b.go=at(-3.1,7);
 b.store=true;
 b.h=7.4;
 const half=width/2,depth=15.2,arcade=3.85;
 const solid=[[at(-half,-arcade),at(half,-arcade),at(half,-depth),at(-half,-depth)]];
 const steps=[1.68,1.26,.84,.42];
 const floor=.56;
 function height(a,c,base,level){
  if(Math.abs(a-x)>18||Math.abs(c-z)>18)return base;
  const [u,v]=local(a,c);
  if(Math.abs(u)>half||v< -arcade||v>steps[0])return base;
  const i=steps.findIndex(edge=>v>edge);
  return Math.max(base,level+(i<0?floor:i*floor/steps.length));
 }
 return {at,local,angle,half,depth,arcade,solid,steps,floor,height};
}

function buildKouStore({scene,T,part,board,canvas,tex,obstacle,geometry,plan,level}){
 const {at,angle,half,depth,arcade,steps,floor}=plan;
 const steel=0x273239,brick=0xad5237,roof=0xbabdb8,trim=0x838d90;
 const y=level+floor,front=-arcade,width=half*2;
 function box(u,h,v,w,height,d,color,geo,tilt=0){
  const [x,z]=at(u,v);
  part(x,y+h,z,w,height,d,color,angle,geo,tilt);
 }
 function sign(text,u,h,v,w,bg,fg,size){
  const [x,z]=at(u,v);
  board(text,x,y+h,z,w,angle,bg,fg,size);
 }
 function plane(material,u,h,v,w,height){
  const [x,z]=at(u,v);
  const m=new T.Mesh(new T.PlaneGeometry(w,height),material);
  m.position.set(x,y+h,z);m.rotation.y=angle;scene.add(m);
 }
 // Continuous foundation and four broad stone treads, sampled by plan.height.
 box(0,-1,-depth/2,width,2,depth,0xb8a796);
 for(const [i,v] of steps.entries()){
  const h=floor*((i+1)/steps.length-1);
  box(0,h-.45,v-.21,width,.78,.42,0x998776);
  box(0,h-.033,v-.21,width+.018,.066,.42,0xd5c4a9);
  box(0,h+.005,v-.056,width-.14,.01,.038,0x8d8176);
 }
 for(let i=-8;i<=8;i++)box(i*1.42,.005,-1.91,.017,.01,3.8,0x968b7c);
 // Brick side rooms, rear windows and the ribbed, two-slope sheet-metal roof.
 box(0,2,(front-depth)/2,width,4,depth-arcade,brick);
 for(const side of [-1,1]){
  const u=side*half;
  for(let j=0;j<4;j++){
   const v=front-1.26-j*2.8;
   box(u,1.6,v,.17,1.99,1.78,steel);
   box(u+side*.1,1.61,v,.047,1.8,1.57,0x47606b);
   box(u+side*.13,1.61,v,.06,1.82,.06,steel);
   box(u, .59,v,.45,.11,1.96,0xe3d8c7);
  }
  for(let k=0;k<8;k++)box(u+side*.02,3.08+k*.12,(front-depth)/2,.08,.024,depth-arcade,0x98482e);
  for(let j=0;j<5;j++){
   const a=side*(1.3+j*2.46);
   box(a,2.1,-depth,1.9,1.78,.18,steel);
   box(a,2.1,-depth-.1,1.71,1.61,.055,0x405969);
   box(a,2.1,-depth-.15,.072,1.66,.07,steel);
  }
 }
 const eave=5.04,rise=1.97,run=depth/2+.48,len=Math.hypot(run,rise);
 for(const s of [-1,1]){
  const tilt=s*Math.atan2(rise,run),v=-depth/2+s*run/2;
  box(0,eave+rise/2,v,width+.94,.19,len+.05,roof,undefined,tilt);
  for(let i=-21;i<=21;i++)box(i*.601,eave+rise/2+.103,v,.047,.057,len+.04,trim,undefined,tilt);
  for(const side of [-1,1])
   box(side*(half+.45),eave+rise/2-.1,v,.17,.38,len+.14,0x777e81,undefined,tilt);
  const end=-depth/2+s*run;
  box(0,4.32,end,width+.91,1.55,.21,0x899091);
  for(let i=-30;i<=30;i++)box(i*.417,4.33,end+s*.129,.039,1.51,.055,0x666f71);
  box(0,3.56,end,width+.93,.1,.29,steel);
 }
 box(0,eave+rise+.1,-depth/2,width+1,.15,.34,trim);
 for(const s of [-1,1]){
  for(let j=0;j<8;j++){
   const h=3.91+j*.38;
   const span=2*run*Math.min(1,(eave+rise-h)/rise);
   box(s*half,h,-depth/2,.088,.071,span,steel);
  }
  for(const v of [-3.9,-7.6,-11.3])box(s*half,5.03,v,.13,v===-7.6?3.78:2.1,.13,steel);
 }
 // The arcade is open through the middle. Side screens share their collision
 // dimensions with the frames rather than closing off the whole roof outline.
 for(const s of [-1,1]){
  for(const u of [2.6,5.85,9.1,half]){
   box(s*u,1.84,.05,.16,3.69,.19,steel);
   box(s*u,.081,.05,.28,.162,.31,0x878480);
  }
  for(let j=0;j<12;j++)box(s*(half+2.6)/2,.33+j*.28,.05,half-2.6,.047,.091,0x344249);
  obstacle(...at(s*(half+2.6)/2,.05),half-2.44,.19,angle);
  for(let j=0;j<4;j++){
   const u=s*(1.5+3*j);
   box(u,3.61,-1.83,.12,.15,4.73,steel);
   box(u,3.51,-2.43,1.24,.07,.29,0xffedb8);
  }
 }
 // Custom fascia with a circular green campus badge and raised lettering.
 const fascia=canvas(1536,160),p=fascia.getContext('2d');
 p.textAlign='center';p.textBaseline='middle';p.font='900 89px sans-serif';
 p.fillStyle='#444b4c';p.fillText('ÜNİVERSİTELİ PAZARI',772,89,1140);
 p.fillStyle='#161e25';p.fillText('ÜNİVERSİTELİ PAZARI',768,80,1140);
 for(const [r,color] of [[62,'#f0efdf'],[51,'#147557'],[41,'#fffbea'],[36,'#147557']]){
  p.beginPath();p.arc(103,80,r,0,Math.PI*2);p.fillStyle=color;p.fill();
 }
 p.fillStyle='#fff';p.font='bold 27px sans-serif';p.fillText('KOÜ',103,81);
 p.fillStyle='#e6ece7';p.fillRect(1374,36,155,88);
 p.fillStyle='#0e7480';p.font='bold 36px sans-serif';p.fillText('İZMİT',1451,78);
 plane(new T.MeshBasicMaterial({map:tex(fascia),alphaTest:.5}),0,4.35,.67,14.9,1.52);
 box(0,1.81,front+.025,width-.28,3.62,.1,steel);
 box(0,3.11,front+.35,8.2,.87,.55,0x095341);
 sign('KOÜ  STORE',0,3.12,front+.635,7.97,'#085543','#fff9e9',.83);
 for(const s of [-1,1]){
  box(s*.81,1.29,front+.15,1.56,2.58,.14,0x395961);
  box(s*.81,2.23,front+.26,1.56,.067,.07,0xbacac9);
  box(s*.81,1.05,front+.26,1.56,.091,.055,0x84c8ab);
  box(s*.13,1.34,front+.3,.045,.79,.065,0xe3c993);
 }
 box(0,.018,front+1.05,3.56,.032,1.38,0x155043);
 // Recessed displays with hanging sweatshirts, folded stacks, caps and mugs.
 const glazing=new T.MeshBasicMaterial({color:0x90cbd8,transparent:true,opacity:.13,depthWrite:false});
 const colors=[0x06634e,0xf2ecda,0x252f42,0x8e3940,0xe7ab3c];
 for(const s of [-1,1]){
  const mid=s*6.89;
  box(mid,1.48,front+.117,10.13,2.65,.12,0x5d463a);
  for(const h of [.19,2.8])box(mid,h,front+.47,10.28,.14,.85,0xba8b60);
  box(mid,2.69,front+.7,10.17,.058,.093,0xffe2a2);
  for(let j=0;j<5;j++){
   const u=s*(2.84+j*2.04);
   if(j%2===0){
    const color=colors[(j+(s>0?1:0))%5];
    box(u,1.24,front+.45,.072,1.99,.083,steel);
    box(u,1.55,front+.53,.83,1.09,.32,color);
    box(u,2.13,front+.48,.41,.22,.36,color,geometry.crown);
    for(const k of [-1,1]){
     box(u+k*.49,1.66,front+.51,.21,.64,.26,color);
     box(u+k*.56,1.26,front+.51,.19,.38,.24,color);
    }
    box(u,1.78,front+.706,.41,.106,.035,color===colors[1]?0x0c654f:0xf5ebcc);
    box(u,.51,front+.54,1.33,.48,.54,0xb2845b);
    box(u,.83,front+.52,.54,.27,.49,colors[4-j],geometry.crown);
    box(u,.77,front+.75,.44,.051,.34,colors[4-j]);
   }else{
    for(let row=0;row<3;row++){
     const h=.51+row*.76;
     box(u,h,front+.47,1.83,.07,.69,0xc39567);
     for(const k of [-1,1]){
      const x=u+k*.4;
      if(row===1){
       box(x,h+.21,front+.53,.28,.34,.28,0xfbf0d6,geometry.column);
       box(x+.14,h+.22,front+.52,.14,.16,.067,0xfbf0d6);
       box(x,h+.22,front+.67,.094,.1,.02,0x096453);
      }else for(let m=0;m<3;m++)box(x,h+.11+m*.126,front+.53,.69,.12,.48,colors[(m+row+j)%5]);
     }
    }
   }
  }
  for(let j=0;j<=5;j++)box(s*(1.79+j*2.04),1.47,front+.89,.083,2.92,.102,steel);
  plane(glazing,mid,1.49,front+.91,10.14,2.59);
  obstacle(...at(mid,front+.49),10.32,.94,angle);
 }
}

// One repeating brick material for the long residence walls. No map imagery at runtime.
function residenceBrick(T,canvas,tex){
 const tile=canvas(256),p=tile.getContext('2d');
 p.fillStyle='#d6bda5';p.fillRect(0,0,256,256);
 for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
  p.fillStyle=['#ab7257','#a56d54','#b57d60','#b57659','#a77560'][(i*17+j*31+i*j+100)%5];
  p.fillRect(i*32+(j%2)*16,j*256/24,31,9.8);
 }
 const map=tex(tile);map.wrapS=map.wrapT=T.RepeatWrapping;
 return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

// B gate landmark. The original rectangular ring is the academy podium.
function boulevardMosque({b,top,part,board,T,geometry,alt}){
 const shell=0xeeeae0,glass=0x2a4e54,aluminium=0x748283;
 const edge=boulevardEdge(b,2),[cx,cz]=edge.at(0,-19);
 for(let i=0;i<4;i++){
  const {at,width,angle}=boulevardEdge(b,i);
  function panel(u,y,v,w,h,d,color){
   const [x,z]=at(u,v);part(x,y,z,w,h,d,color,angle);
  }
  panel(0,top,.04,width+.31,.33,.42,shell);
  const bays=Math.floor(width/3);
  for(let j=0;j<bays;j++){
   const u=(j+.5)*width/bays-width/2;
   const base=alt(...at(u,0)),h=top-base-.81;
   panel(u,top-.6-h/2,.065,width/bays-.14,h,.13,j%5===0?0x865b43:glass);
   panel(u,top-.6-h/2,.15,.07,h,.08,aluminium);
   panel(u,top-1.46,.15,width/bays,.09,.08,shell);
  }
  if(i===1||i===2){
   const [x,z]=at(0,.27);
   board(i===1?'UMUTTEPE CAMİİ':'AKADEMİ ÜNİVERSİTE',x,top-.49,z,11.5,angle,'#1d3d73','#fffef6',1.05);
  }
 }
 const drum=new T.CylinderGeometry(.5,.5,1,48);
 part(cx,top+2.25,cz,24.8,4.5,24.8,shell,0,drum);
 // Meridian ribs flank narrow glazed bays around the white dome.
 const hemisphere=new T.SphereGeometry(1,48,18,0,2*Math.PI,0,Math.PI/2);
 part(cx,top+4.45,cz,12.4,7.9,12.4,shell,0,hemisphere);
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12;
  const rib=(radius,y,w,h,d,color,tilt=0)=>part(cx+Math.sin(a)*radius,top+y,cz+Math.cos(a)*radius,w,h,d,color,a,undefined,tilt);
  rib(12.36,2.22,j%3===1?1.08:.45,4.48,.19,glass);
  for(let k=0;k<5;k++){
   const t=(k+.5)*.29,dy=7.9*Math.cos(t),dr=12.4*Math.sin(t);
   rib(12.42*Math.cos(t),4.45+7.9*Math.sin(t),.094,Math.hypot(dy,dr)*.296,.19,0xd6d5ce,-Math.atan2(dr,dy));
  }
 }
 part(cx,top+12.31,cz,3.32,.35,3.32,aluminium,0,drum);
 part(cx,top+13.12,cz,.085,1.44,.085,0xc39c51,0,geometry.column);
 const [x,z]=edge.at(-11,-31);
 for(const [y,w,h,color] of [[11,1.48,22,shell],[18.3,2.45,.41,aluminium],[18.8,2.34,.68,shell],[20.84,1.24,3.6,shell],[22.6,1.38,.3,aluminium]]){
  part(x,top+y,z,w,h,w,color,0,geometry.column);
 }
 part(x,top+25.1,z,1.55,5.1,1.55,aluminium,0,geometry.pine);
 part(x,top+27.82,z,.09,1.25,.09,0xbb954a,0,geometry.column);
}

// Small in-window menu prints, drawn once when the district is built.
function shopPoster(shop,p){
 const coffee=['espresso','osmanli','park','nevada','ada'].includes(shop);
 const burger=shop==='king'||shop==='cajun';
 const color=coffee?'#ecd5ab':burger?'#ffca53':'#f4eee2';
 p.fillStyle=coffee?'#20504a':burger?'#af3022':'#8e2426';p.fillRect(0,0,192,256);
 p.fillStyle=color;p.textAlign='center';p.font='900 26px Arial';
 p.fillText(coffee?'KAHVE':burger?'MENÜ':shop==='helva'?'HELVA':'ÇİĞ KÖFTE',96,41);
 const oval=(x,y,w,h,c)=>{
  p.fillStyle=c;p.beginPath();p.ellipse(x,y,w,h,0,0,2*Math.PI);p.fill();
 };
 if(coffee){
  oval(97,182,71,13,color);oval(144,132,27,24,'#fff7dd');oval(144,132,18,15,'#20504a');
  p.fillStyle='#fff7dd';p.fillRect(43,99,99,36);oval(92,131,50,49,'#fff7dd');
  oval(92,99,50,16,'#e8ba84');oval(92,99,43,11,'#703b29');
  oval(92,99,25,6,'#f7e6cc');
 }else if(burger){
  for(const [y,w,h,c] of [[165,63,20,'#efab4c'],[148,70,16,'#492720'],[133,65,13,'#ffcd43'],[121,67,14,'#6faa42'],[99,63,29,'#f4ac45']])oval(96,y,w,h,c);
  for(let i=0;i<7;i++)oval(54+i*14,89+Math.sin(i*4)*6,4,2,'#fff3b9');
 }else{
  oval(96,152,74,33,'#f9eedc');oval(96,140,65,32,shop==='helva'?'#c57e43':'#6fa056');
  for(let i=0;i<6;i++)oval(59+(i%3)*36,119+Math.floor(i/3)*25,17,12,shop==='helva'?'#f4d9b5':'#974027');
 }
 p.fillStyle=color;p.fillRect(28,211,136,4);p.fillRect(52,226,88,3);
}

// The parcel beside the mosque was fenced and at foundation level in the panorama.
function boulevardSite(b,top,part,alt){
 const concrete=0xb2afa3;
 for(let i=0;i<4;i++){
  const {at,width,angle}=boulevardEdge(b,i);
  const n=Math.ceil(width/1.6),span=width/n;
  for(let j=0;j<n;j++){
   const [x,z]=at((j+.5)*span-width/2,.05),ground=alt(x,z);
   const h=Math.max(2,top-ground+.27);
   part(x,ground+h/2-.1,z,span+.015,h+.2,.088,j%2?0x32609b:0x3a6bac,angle);
   part(x,ground+h,z,span+.02,.067,.13,0xa3b4b8,angle);
  }
 }
 const {at,angle}=boulevardEdge(b,2);
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){
  const [x,z]=at((i-2.5)*5,-3-j*5);
  part(x,top+.32,z,.57,.65,.57,concrete,angle);
  for(const d of [-.18,.18])part(x+d,top+1.13,z,.041,1.14,.041,0x784131,angle);
 }
 for(const u of [-10,4,10]){
  const [x,z]=at(u,-14);
  part(x,top+.29,z,3.5,.59,2.2,concrete,angle);
  part(x,top+.63,z,3.2,.09,2,0xc79e70,angle);
 }
}

// The ground floor wraps around two nearly straight edges of Fatma Seher B.
// Keep a single entrance on the short edge and let the glazing follow the bend.
function adaFront({at,w,angle,entry,y,alt,box,scene,T,canvas,tex,geometry,obstacle}){
 const frame=0x282729,oak=0xb57948,brass=0xd8a864,wine=0x762d2b;
 const count=entry?5:7,unit=w/count,half=w/2;
 const low=Math.min(y,alt(...at(-half,.6)),alt(...at(half,.6)))-.38;
 // Keep the interior level while the pavement drops toward the rear corner.
 box(0,(low+y)/2,.34,w,y-low,.66,0x66544a);
 for(let j=1;j*.26<y-low;j++)box(0,y-j*.26,.672,w,.022,.02,0x423730);
 const cap=y+3.09,h=cap-low;
 box(0,low+h/2,.05,w,h,.09,0x2c2421);
 box(0,cap,.34,w+.06,.11,.78,frame);
 box(0,y+3.55,.42,w+.07,.89,.91,wine);
 box(0,y+3.93,.48,w+.08,.065,1.04,brass);
 box(0,y+3.14,.49,w+.08,.048,1.05,brass);
 obstacle(...at(0,.32),w,.64,angle);
 for(let j=0;j<count;j++){
  const u=(j+.5)*unit-half,ground=y;
  const door=entry&&j===2;
  box(u,ground-.12,.36,unit,.35,.59,frame);
  box(u,ground+.08,.36,unit,.07,.59,oak);
  if(door){
   box(u,y+1.4,.12,unit,3.25,.06,0x16272d);
   box(u,y+1.25,.67,.055,2.5,.074,frame);
   for(const s of [-1,1])box(u+s*.135,y+1.14,.72,.034,.72,.088,brass);
  }else{
   // Recessed banquettes, counter and suspended lights behind the glass.
   box(u,ground+.53,.2,unit-.09,.76,.2,0x814034);
   box(u,ground+.76,.39,unit-.27,.07,.39,oak);
   box(u,ground+.42,.39,.08,.67,.08,frame);
   for(const s of [-1,1]){
    box(u+s*.31,ground+.863,.392,.14,.15,.14,0xffedcd,geometry.column);
    box(u+s*.31,ground+.816,.392,.21,.022,.21,brass,geometry.column);
   }
   const lamp=y+2.17+(j%2)*.19;
   box(u,(cap+lamp)/2,.37,.025,cap-lamp,.025,frame);
   box(u,lamp,.37,.32,.15,.32,brass,geometry.column);
   box(u,lamp-.095,.37,.23,.087,.23,0xffe5ab,geometry.column);
   if(j===0||j===count-1){
    box(u,ground+1,.33,.24,.38,.24,0xb2613d,geometry.column);
    for(const s of [-1,0,1])box(u+s*.12,ground+1.34-.13*Math.abs(s),.32,.24,.51,.22,0x62834b,geometry.crown);
   }
  }
 }
 for(let j=0;j<=count;j++){
  const u=j*unit-half;
  box(u,low+h/2,.65,.073,h,.088,frame);
  if(!j||j===count)box(u,low+h/2,.33,.115,h,.71,frame);
 }
 box(0,y+2.53,.652,w,.053,.079,frame);
 const tile=canvas(512,192),p=tile.getContext('2d'),sky=p.createLinearGradient(0,0,0,192);
 sky.addColorStop(0,'rgba(158,219,250,.51)');sky.addColorStop(.54,'rgba(67,119,132,.37)');sky.addColorStop(1,'rgba(35,66,78,.48)');
 p.fillStyle=sky;p.fillRect(0,0,512,192);
 p.fillStyle='rgba(221,244,255,.085)';
 for(const x of [42,213,232,428]){p.beginPath();p.moveTo(x,0);p.lineTo(x+12,0);p.lineTo(x-60,192);p.lineTo(x-72,192);p.fill()}
 const glass=new T.Mesh(new T.PlaneGeometry(w,cap-y),new T.MeshBasicMaterial({map:tex(tile),transparent:true,depthWrite:false}));
 const [x,z]=at(0,adaGlassOffset);
 glass.position.set(x,(cap+y)/2,z);glass.rotation.y=angle;scene.add(glass);
 const band=canvas(1024,96),ctx=band.getContext('2d');
 ctx.fillStyle='#492523';ctx.fillRect(0,0,1024,96);
 ctx.fillStyle='#ffe7bc';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font=entry?'bold 76px Georgia':'bold 49px Georgia';
 ctx.fillText(entry?'A D A   C A F E':'KAHVE    •    KAHVALTI    •    RESTAURANT',512,51,955);
 const label=new T.Mesh(new T.PlaneGeometry(w-.09,.72),new T.MeshBasicMaterial({map:tex(band)}));
 const [sx,sz]=at(0,.889);
 label.position.set(sx,y+3.54,sz);label.rotation.y=angle;scene.add(label);
}

function renderBoulevard({b,top,shops,part,board,alt,geometry,scene,T,tex,canvas,roadClear,allowed,obstacle}){
 if(b.street.style==='site')return boulevardSite(b,top,part,alt);
 if(b.street.style==='mosque')return boulevardMosque({b,top,part,board,T,geometry,alt});
 const {style,edges}=b.street,glass=0x294554,steel=0x30383e,ivory=0xeee8da;
 const brick=style==='brick',park=style==='park',fatma=style==='fatma';
 for(const i of b.r[0].keys()){
  const {at,width:w,angle}=boulevardEdge(b,i);
  const front=edges.includes(i),main=i===edges[0];
  const floor=alt(...at(0,.3));
  function box(u,y,v,width,height,depth,color,geo,tilt){
   const [x,z]=at(u,v);
   part(x,y,z,width,height,depth,color,angle,geo,tilt);
  }
  function sign(text,u,y,v,width,h,bg,fg='#fffbed'){
   const [x,z]=at(u,v);
   board(text,x,y,z,width,angle,bg,fg,h);
  }
  const cornice=brick||park||style==='kiosk'?steel:ivory;
  box(0,top-.29,.08,w+.25,.69,.48,cornice);
  box(0,top+.13,.09,w+.33,.14,.57,cornice);
  if(w<2.5)continue;
  if(fatma&&i===7){
   // Cream ribs, seven continuous blue window strips and the white stair tower.
   box(0,top-7.18,.05,w,11.8,.16,0xb8a492);
   for(let j=0;j<7;j++){
    const u=(j-3)*w/7,span=w/7-.64;
    box(u,top-7.09,.2,span,11.55,.19,ivory);
    box(u,top-7.09,.32,span-.24,11.26,.085,0x183752);
    box(u,top-7.09,.38,.055,11.25,.06,steel);
    for(let k=0;k<4;k++)box(u,top-2.65-k*2.57,.372,span-.24,.065,.06,0x8a989a);
    box(u,top-14.39,.15,1.78,1.56,.18,glass);
    box(u,top-14.39,.26,.1,1.59,.08,ivory);
    box(u,top+.25,-.83,1.83,.66,1.65,0xbab6a6);
   }
   box(w/2-1.13,top-7.28,-1.06,3.18,16.6,3.18,ivory,geometry.column);
   sign('FATMA SEHER HANIM ÖĞRENCİ YURDU',0,top-.65,.46,w*.79,1.17,'#ac2329');
   sign('B BLOK',w*.45,top-.68,.65,1.77,.67,'#f1eee5','#ad2926');
   sign('YURT GİRİŞİ',w*.4,floor+3.47,.29,w*.19,.95,'#af2029');
   const sill=alt(...at(w*.4,.07));
   box(w*.4,(floor+3+sill)/2-.25,.08,w*.16,floor+3.5-sill,.12,glass);
   for(const s of [-1,0,1])box(w*.4+s*w*.078,(floor+3+sill)/2-.25,.18,.083,floor+3.5-sill,.095,ivory);
   box(w*.4,sill+2.32,.19,w*.16,.087,.08,ivory);
  }else if(park){
   const n=Math.max(2,Math.round(w/3.34)),span=w/n;
   const lower=front?floor+3.93:floor+.4,step=(top-.72-lower)/5;
   for(let j=0;j<5;j++){
    const y=lower+(j+.5)*step;
    box(0,y,.05,w-.21,step-.09,.13,j%2?0x375768:0x304f5e);
    box(0,y-step/2,.15,w,.32,.19,0x885640);
    box(0,y+step*.12,.15,w,.069,.08,ivory);
   }
   for(let j=0;j<=n*2;j++)box(-w/2+j*span/2,(lower+top-.72)/2,.18,j%4===0?.24:.078,5*step,.16,j%4===0?steel:ivory);
   if(main||i===3)sign('ÜNİVERSİTE REZİDANS',0,top-.36,.41,Math.min(w-.25,13),.9,'#233939','#d0deb6');
  }else if(style==='ata'||style==='south'){
   const accent=style==='ata'?0x496b78:0x464a57;
   if(front){
    const span=top-floor-17.4;
    if(span>.6){
     box(0,floor+4.11+span/2,.076,w-.26,span,.12,accent);
     for(let j=0;j<w;j+=1.54)box(j-w/2,floor+4.11+span/2,.157,.097,span,.07,steel);
    }
    box(0,floor+4.13,.204,w,.12,.43,ivory);
   }
   for(let j=0;j<5;j++){
    const y=top-2-j*2.65;
    box(0,y,.09,w-.38,1.99,.2,accent);
    box(0,y-1.07,.23,w,.11,.27,0xa5774f);
    for(let u=-w/2+1.74;u<w/2-.5;u+=2.12)box(u,y,.21,.085,2,.05,steel);
   }
   if(main)sign(style==='ata'?'ATA KIZ ÖĞRENCİ YURDU':'ÖZEL KIZ ÖĞRENCİ YURDU',0,top-.42,.36,w*.97,1,'#efe9de','#1c426b');
  }else if(brick||fatma){
   const count=brick&&main?12:Math.max(1,Math.floor(w/2.65)),span=w/count;
   const stories=front?5:Math.max(5,Math.floor((top-floor-1)/2.89));
   const step=front?(top-floor-4.7)/5:2.85;
   for(let j=0;j<stories;j++)for(let k=0;k<count;k++){
    const u=(k+.5)*span-w/2,y=top-.79-(j+.5)*step;
    const recessed=brick&&main&&(k===2||k===5||k===11);
    const win=Math.min(1.45,span*.63);
    box(u,y,.059,win+.13,1.79,.12,recessed?0x3d302b:steel);
    box(u,y,.13,win,1.64,.038,recessed?0x202c2e:[glass,0x445c67,0x344450][(k+j*2)%3]);
    box(u,y,.17,.062,1.67,.05,steel);
    box(u,y+.19,.17,win,.071,.061,steel);
    if(recessed){
     box(u,y-.56,.25,win+.25,.48,.1,0x384344);
     box(u,y-.86,.22,win+.36,.12,.43,ivory);
    }
   }
   if(brick&&main){
    for(const u of [-w/2,-w/2+span*2,w/2-span*2,w/2])box(u,top-7.94,.16,.35,14.53,.42,0x967156);
    sign('AVLU RESIDENCE',-w*.386,top-.36,.39,5.53,.83,'#343c40');
   }
  }else if(!front&&style==='terrace'){
   box(0,floor+1.8,.07,w-.28,3.15,.14,glass);
   for(let u=-w/2;u<w/2;u+=2.6)box(u,floor+1.8,.16,.16,3.55,.25,ivory);
  }
  function patio(tables,u,end,depth){
   for(const offset of tables){
    const x=u+offset,v=depth+1.03,[a,c]=at(x,v);
    if(end<3||!allowed(a,c,false,1.39)||!roadClear(a,c,1.56))continue;
    const ground=alt(a,c);
    box(x,ground+.36,v,.12,.72,.12,steel,geometry.column);
    box(x,ground+.74,v,1.07,.088,1.07,0xae754c,geometry.column);
    box(x,ground+.88,v,.14,.2,.14,ivory,geometry.column);
    obstacle(a,c,1.06,1.06,angle,'round');
    for(const s of [-1,1]){
     const cx=x+s*.83,level=alt(...at(cx,v));
     box(cx,level+.25,v,.44,.49,.48,steel);
     box(cx,level+.61,v,.48,.35,.1,0xb37c50);
     obstacle(...at(cx,v),.44,.48,angle);
    }
   }
  }
  if(fatma&&(i===8||i===9)){
   const ada=shops.find(s=>s.shop==='ada');
   adaFront({at,w,angle,entry:i===8,y:alt(...ada.c),alt,box,scene,T,canvas,tex,geometry,obstacle});
   if(i===8)patio([-w/2+1.25,w/2-1.25],0,w/2,1.34);
   continue;
  }
  if(park&&i===3){
   const count=Math.ceil(w/1.44),unit=w/count;
   for(let j=0;j<count;j++){
    const u=-w/2+(j+.5)*unit,base=alt(...at(u,.17))-.28,h=floor+2.93-base;
    box(u,base+h/2,.14,unit+.012,h,.26,0x423433);
    box(u,base+h*.515,.291,unit-.108,h-.29,.084,j%2?0x364e54:0x2f4448);
    box(u,base+h*.71,.352,unit,.075,.072,0x423433);
    box(u,floor+2.85,1.02,.068,.12,1.84,steel);
    if(j%3===0)box(u,floor+2.63,1.43,.32,.18,.32,0xffdb93,geometry.column);
   }
   box(0,floor+2.99,.94,w,.15,1.88,steel);
   box(0,floor+3.44,1.79,w,.963,.16,0x423433);
   sign('osmanlı',0,floor+3.44,1.886,6.85,.91,'#29282a');
   continue;
  }
  if(!front)continue;
  for(const shop of shops.filter(s=>s.parent===b.id&&s.door[0]===i)){
   const {mid:u,width:span,trim,title}=shop;
   const pharmacy=title.startsWith('ECZANE'),terrace=style==='terrace',kiosk=style==='kiosk';
   const y=alt(...shop.c),end=span/2;
   const depth=terrace?2.6:brick||park?1.85:kiosk?1.14:1.34;
   const panes=Math.max(3,Math.floor(span/1.56))|1,unit=span/panes;
   const fascia=brick?steel:trim;
   // Mullions extend down to the hillside. Handles, shelf displays and menu panels
   // remain at local walking height, even at the lower end of the block.
   const base=Math.min(y-1,alt(...at(u-end,.2))-.25,alt(...at(u+end,.2))-.25);
   box(u,(base+y+3)/2,.06,span,y+3-base,.14,steel);
   for(let j=0;j<panes;j++){
    const x=u+(j+.5)*unit-end,door=j===Math.floor(panes/2);
    box(x,y+1.24,.151,unit-.085,3.17,.05,door?0x192d31:j%2?0x36545c:0x30484f);
    box(x,y+2.25,.19,unit-.07,.071,.06,fascia);
    if(door){
     for(const s of [-1,1])box(x+s*.135,y+1.12,.235,.036,.61,.096,ivory);
     box(x,y+1.1,.19,.044,2.27,.07,steel);
    }else if(pharmacy||shop.shop==='baydem'||shop.shop==='erdal'||kiosk&&j===0){
     for(let k=0;k<3;k++){
      box(x,y+.46+k*.46,.19,unit-.2,.055,.1,ivory);
      for(let m=-1;m<=1;m++)box(x+m*unit*.24,y+.62+k*.46,.195,unit*.2,.25,.07,[0xe2d8a9,0xc87449,0x68a197,0x9ba9b6][(j+m+k+1)%4]);
     }
    }else{
     box(x,y+.39,.205,unit-.12,.29,.09,fascia);
     if(j%2===0)box(x,y+2.43,.24,.26,.145,.11,0xffda94);
    }
    if(!door&&j===0&&['king','cajun','espresso','park','osmanli','nevada','helva','komagene','adiyaman'].includes(shop.shop)){
     const poster=canvas(192,256);shopPoster(shop.shop,poster.getContext('2d'));
     const posterWidth=Math.min(.95,unit-.17);
     const print=new T.Mesh(new T.PlaneGeometry(posterWidth,posterWidth*4/3),new T.MeshBasicMaterial({map:tex(poster)}));
     const [px,pz]=at(x,.282);print.rotation.y=angle;print.position.set(px,y+1.4,pz);scene.add(print);
    }else if(!door&&!pharmacy&&j%2&&span>5){
     box(x,y+.76,.22,unit-.15,.095,.19,0xb6875f);
     for(const side of [-1,1]){
      box(x+.26*side,y+.89,.224,.138,.18,.117,ivory);
      box(x+.26*side,y+.99,.224,.157,.035,.128,steel);
     }
    }
   }
   box(u,y+3.47,.16,span,1.28,.27,fascia);
   box(u,y+2.91,depth/2,span,.13,depth,fascia);
   box(u,y+2.8,depth,span,.22,.105,trim);
   for(let k=0;k<span;k+=1.25)box(u-end+k+.1,y+2.99,depth/2,.064,.094,depth,steel);
   if(kiosk||fatma){
    const stripes=Math.ceil(span/.36);
    for(let k=0;k<stripes;k++){
     const x=u-end+(k+.5)*span/stripes;
     const tint=k%2===0?trim:kiosk?0xc5443b:0xe78267;
     box(x,y+2.77,depth+.22,span/stripes+.003,.093,.61,tint,undefined,.49);
     box(x,y+2.55,depth+.476,span/stripes+.003,.16,.061,tint);
    }
   }
   for(const s of [-1,1])box(u+s*(end-.09),y+1.26,.23,.18,3.37,.32,fascia);
   if(brick||park||terrace||kiosk){
    const posts=Math.ceil(span/5);
    for(let j=0;j<=posts;j++){
     const x=u-end+.085+j*(span-.17)/posts;
     if(Math.abs(x-u)<1)continue;
     const [a,c]=at(x,depth-.08),base=alt(a,c);
     if(!roadClear(a,c,.36)||!allowed(a,c,false,.24))continue;
     box(x,(base+y+2.88)/2,depth-.08,.125,2.88+y-base,.125,terrace?ivory:steel);
     obstacle(a,c,.125,.125,angle);
    }
   }
   // Mount the name panel on the outer fascia so the canopy cannot hide it.
   const sw=Math.min(span-.09,brick?7.1:8.6),height=.91;
   const mount=depth+(kiosk||fatma?.33:0);
   box(u,y+3.44,mount-.075,span-.014,.963,.16,fascia);
   const tile=canvas(Math.ceil(sw*72),96),p=tile.getContext('2d'),tw=tile.width;
   p.fillStyle=shop.sign;p.fillRect(0,0,tw,96);
   p.fillStyle=pharmacy||shop.shop==='mistik'?'#b22228':shop.shop==='cajun'?'#ffb536':'#fffaf1';
   p.font=shop.shop==='osmanli'?'bold 84px Georgia':shop.shop==='komagene'?'italic bold 64px Georgia':'900 65px Arial';
   p.textBaseline='middle';p.textAlign='center';
   if(shop.shop==='king'){
    p.fillStyle='#ffe6b7';p.beginPath();p.arc(51,46,40,0,Math.PI*2);p.fill();
    p.fillStyle='#df3422';p.font='900 24px Arial';p.fillText('BURGER',51,37,64);p.fillText('KING',51,58,54);
    p.fillStyle='#fff9ed';p.font='900 64px Arial';p.fillText(title,tw/2+42,51,tw-125);
   }else if(shop.shop==='hope'){
    p.font='bold 68px Georgia';p.fillText('HOPE',tw*.26,54,tw*.37);p.fillText('STOP',tw*.74,54,tw*.37);
    p.fillStyle='#c33b46';p.beginPath();p.arc(tw/2,32,23,0,Math.PI*2);p.fill();
    p.beginPath();p.moveTo(tw/2-21,41);p.lineTo(tw/2+21,41);p.lineTo(tw/2,84);p.fill();
    p.fillStyle='#fff5da';p.fillRect(tw/2-10,29,20,11);
   }else if(shop.shop==='espresso'){
    p.font='900 64px Arial';p.fillText('ESPRESS',tw*.368,50,tw*.49);p.fillText('LAB',tw*.76,50,tw*.19);
    p.fillStyle='#e73b31';p.beginPath();p.ellipse(tw*.637,48,13,36,0,0,2*Math.PI);p.fill();p.fillStyle=shop.sign;p.fillRect(tw*.634,23,4,51);
   }else p.fillText(title,tw/2,51,tw*.91);
   const label=new T.Mesh(new T.PlaneGeometry(sw,height),new T.MeshBasicMaterial({map:tex(tile)}));
   const [sx,sz]=at(u,mount+.021);label.position.set(sx,y+3.44,sz);label.rotation.y=angle;scene.add(label);
   // Transom lettering remains visible in first person beneath the canopy.
   const transom=new T.Mesh(new T.PlaneGeometry(Math.min(2.64,span*.79),.32),label.material);
   const [tx,tz]=at(u,.265);transom.position.set(tx,y+2.59,tz);transom.rotation.y=angle;scene.add(transom);
   if(terrace||brick||park||shop.shop==='helva'){
    const tables=terrace?[-15,-10,-5,5,10,15]:[-end+1.15,end-1.15];
    patio(tables,u,end,depth);
   }
  }
 }
}
