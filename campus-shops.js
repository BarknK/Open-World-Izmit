'use strict';

// Approximate shop footprints in the source map's coordinate system.
// Sizes are in game metres and frontage angles point towards the boulevard.
const campusShops=[
 {shop:'bereket',n:'Bereket Döner',address:'468/C',center:[123,-119],angle:-.55,w:8,d:5,h:4.6,wall:0xdcc9a1,trim:0x6a3225,sign:'#7f221e',awning:[0x851d1d,0xf4d9b7],type:'food'},
 {shop:'chefs',n:'Coffee Chefs Cafe Bistro',address:'470',center:[151,-87],angle:-.5,w:9,d:5,h:4.9,wall:0x9d8066,trim:0x282f30,sign:'#302924',awning:[0x484449],type:'cafe'},
 {shop:'ada',n:'Ada Cafe & Restaurant',address:'534',center:[229,-45],angle:-.34,w:8,d:5,h:4.5,wall:0xd0bda5,trim:0x315654,sign:'#244644',awning:[0x2c6462,0xf3e3c5],type:'cafe'},
 {shop:'komagene',n:'Komagene Çiğköfte',address:'534/4',center:[242,-61],angle:-.34,w:6,d:4,h:4.3,wall:0xf0e8d3,trim:0x96272c,sign:'#a7192e',awning:[0xb52338,0xf4eee2],type:'food'},
 {shop:'osmanli',n:'Bayramefendi Osmanlı Kahvecisi',address:'526 A/1',center:[327,-13],angle:-.33,w:8,d:5,h:5,wall:0xbd8a67,trim:0x453023,sign:'#533425',awning:[0x7c3729,0xe8c798],type:'cafe'},
 {shop:'espresso',n:'Espressolab',address:'512',center:[575,54],angle:.08,w:10,d:6,h:5.2,wall:0x343638,trim:0x20262a,sign:'#222627',awning:[0x272c30],type:'cafe'},
 {shop:'king',n:'Burger King',address:'512A',center:[590,63],angle:-.3,w:10,d:7,h:5.7,wall:0xb58b61,trim:0x8c3325,sign:'#a32620',awning:[0xb52d23],type:'food'}
];

function campusShopPoint(shop,u,v){
 const [x,z]=shop.c,{angle}=shop;
 return [x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v];
}

function campusShopBuildings(project){
 return campusShops.map((store,i)=>{
  const building={...store,id:'gate-shop-'+i,k:'shop',c:project(store.center),src:'estimate'};
  const {angle,w,d}=building;
  const at=(u,v)=>campusShopPoint(building,u,v);
  building.r=[[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)]];
  building.door=[2,...at(0,d/2),Math.sin(angle),Math.cos(angle)];
  building.go=at(0,d/2+2.2);
  return building;
 });
}

function addCampusShop({building,base,part,board,alt,obstacle,roadClear,allowed}){
 const {w,d,h,n,angle,trim,wall,sign,awning,type,shop}=building;
 const at=(u,v)=>campusShopPoint(building,u,v);
 const front=d/2;
 const place=(u,v,y,width,height,depth,color,geometry)=>{
  const [x,z]=at(u,v);
  part(x,base+y,z,width,height,depth,color,angle,geometry);
 };
 const label=(text,u,v,y,width,height,bg)=>{
  const [x,z]=at(u,v);
  board(text,x,base+y,z,width,angle,bg,'#fff3d8',height);
 };
 const dark=0x263235,stone=0xb5aa95,glass=shop==='espresso'?0x41646c:0x456267;
 // Vertical frames and tinted shop windows along the street and both sides.
 place(0,front+.06,1.47,w-.42,2.94,.16,trim);
 const bay=w/5;
 for(let i=0;i<5;i++){
  const u=(i-2)*bay,door=i===2;
  place(u,front+.16,door?1.17:1.49,bay-.16,door?2.28:2.23,.08,glass);
  place(u,front+.22,2.28,bay-.23,.30,.025,0x70878a);
  if(door)place(u+.23,front+.23,1.16,.08,.58,.07,0xd4ba8a);
  else{
   place(u,front+.23,.79,bay-.25,.33,.10,0xad8562);
   for(const offset of [-.25,.25])place(u+offset,front+.23,1.1,.13,.21,.08,0xe0af71);
  }
 }
 for(const side of [-1,1]){
  place(side*w/2,0,1.7,.16,2.24,d-.72,trim);
  for(const v of [-d/4,d/4])place(side*(w/2+.10),v,1.74,.07,1.97,d/2-.51,glass);
  place(side*(w/2-.24),front+.22,1.5,.34,3,.26,trim);
 }
 place(0,front+.19,3.55,w-.12,.98,.35,trim);
 label(n,0,front+.38,3.58,w-.51,.76,sign);
 const count=Math.ceil(w/.55);
 for(let i=0;i<count;i++){
  const u=(i+.5)*w/count-w/2,color=awning[i%awning.length];
  place(u,front+.63,2.95,w/count+.008,.105,1.44,color);
  place(u,front+1.33,2.85,w/count+.008,.23,.09,color);
 }
 for(let i=0;i<4;i++)place((i-1.5)*w/4,front+.49,2.86,.24,.04,.19,0xffdf98);
 if(shop==='king'||shop==='espresso'){
  const upper=shop==='king'?0xbd472a:0x22282a;
  place(0,front+.07,h-.68,w,.72,.16,upper);
  if(shop==='espresso')for(let i=1;i<14;i++)place((i/14-.5)*w,front+.17,h-.68,.065,.69,.07,0x657173);
 }
 for(const side of [-1,1])place(side*(w/2-.42),-d/3,h+.22,1.28,.44,.92,wall);

 // Low steps follow the frontage level. Patio furniture stays off footpaths and roads.
 const steps=Math.max(1,Math.ceil((base-alt(...at(0,front+1.1)))/.18));
 const run=Math.min(1.5,steps*.27);
 for(let i=0;i<steps;i++){
  const length=run*(1-i/steps);
  place(0,front+length/2,-.18*(steps-i)+.08,Math.min(w-.24,4),.16,length,stone);
 }
 const column=new T.CylinderGeometry(.5,.5,1,12);
 for(const side of [-1,1]){
  const [x,z]=at(side*(w/2-.7),front+1.12),y=alt(x,z);
  if(!allowed(x,z,false,.4)||!roadClear(x,z,.72))continue;
  part(x,y+.23,z,.57,.48,.57,0x9b6e51,angle,column);
  part(x,y+.61,z,.43,.38,.43,0x47663b,angle,column);
  obstacle(x,z,.57,.57,angle,'round');
 }
 if(type!=='cafe')return;
 for(const side of [-1,1]){
  const [x,z]=at(side*(w/2-1.18),front+2.65),y=alt(x,z);
  if(!allowed(x,z,false,1.35)||!roadClear(x,z,1.7))continue;
  part(x,y+.37,z,.12,.73,.12,trim,angle,column);
  part(x,y+.75,z,1.13,.11,1.13,0xa67449,angle,column);
  part(x,y+.87,z,.13,.14,.13,0xffead0,angle,column);
  for(const direction of [-1,1]){
   const [u,v]=at(side*(w/2-1.18)+direction*.87,front+2.65),ground=alt(u,v);
   part(u,ground+.25,v,.42,.5,.49,trim,angle);
   part(u,ground+.52,v,.47,.07,.53,0xb58256,angle);
   obstacle(u,v,.47,.53,angle);
  }
  obstacle(x,z,1.13,1.13,angle,'round');
 }
}
