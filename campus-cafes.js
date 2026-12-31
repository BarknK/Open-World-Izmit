'use strict';
// Survey footprints stay shared with the atlas and collision index.
// Each pavilion has a round dining room and a raised rectangular service core.
function campusCafes(buildings,point){
 const venues=[
  [298531525,'umut','Umut Cafe','Packet Burger Umut Kafe',11,[[332,176,6.55]]],
  [298804027,'black','Black No 1','Mekstar Kafe Mekstar Cafe Black No.1',3,[[-24,290,6.97]]],
  [298540228,'schon','Burger Schön','Burger Schon',6,[[136,56,7.24],[164,56,7.24]]]
 ];
 const spots=[];
 for(const [id,type,name,alias,i,drums] of venues){
  const b=buildings.find(b=>b.id===id),e=boulevardEdge(b,i);
  b.n=name;b.alias=alias;b.cafe={type,drums};b.h=5.8;b.src='estimate';
  b.door=[i,e.x,e.z,e.nx,e.nz];b.go=e.at(0,5.9);
  spots.push(b);
 }
 const market=buildings.find(b=>b.id===299203728),front=boulevardEdge(market,2);
 const squareCafe={id:'meydan-kafe',n:'Meydan Kafe',alias:'Şok kafe cafe Efe Tur',k:'poi',
  c:front.at(0,0),door:[2,front.x,front.z,front.nx,front.nz],go:front.at(0,5.8)};
 function reserve(x,z){
  return spots.some(b=>Math.hypot(x-b.c[0],z-b.c[1])<(b.id===298540228?22:14))||
    Math.hypot(x-front.x,z-front.z)<7;
 }
 function shop(ctx,i,base,type,title,terrace=false){
  const {b,scene,T,part,alt,obstacle,geometry,roadClear,allowed,canvas,tex}=ctx;
  const {at,width:w,angle}=boulevardEdge(b,i);
  const red=type==='schon',green=type==='umut',mall=type==='meydan';
  const steel=0x20282b,cream=0xe7dfca,wood=0xa0653a,accent=red?0xb72926:green?0x206153:mall?0x755139:0x174545;
  function box(x,h,z,width,height,depth,color,g,tilt){
   const [a,c]=at(x,z);
   part(a,base+h,c,width,height,depth,color,angle,g,tilt);
  }
  const count=Math.max(2,Math.ceil(w/1.47)),step=w/count;
  const low=Math.min(-.4,alt(...at(0,0))-base-.6);
  box(0,(3.4+low)/2,-.04,w+.06,3.4-low,.25,steel);
  box(0,(.53+low)/2,.105,w,.53-low,.22,accent);
  box(0,2.97,.26,w+.04,.24,.64,steel);
  for(let j=0;j<count;j++){
   const x=(j+.5)*step-w/2,door=title&&Math.abs(x)<step*.89;
   box(x,door?1.38:1.67,.17,step-.079,door?2.83:2.25,.12,door?0x1d3137:j%2?0x395665:0x456069);
   box(x,2.47,.242,step,.057,.067,steel);
   box(x,2.65,.24,step-.11,.29,.031,0x698390);
   box(x-step/2,1.56,.24,.074,2.97,.085,steel);
   if(door){
    box(x,.93,.27,step-.06,.066,.042,cream);
    box(x+step*.34,1.23,.29,.047,.56,.062,0xe1b876);
   }else{
    box(x,.77,.265,step,.09,.15,wood);
    if(j%2===0){
     box(x,.92,.32,.21,.22,.21,cream,geometry.column);
     box(x,1.11,.32,.39,.38,.36,0x67974c,geometry.crown);
    }
    if(red)for(let k=0;k<6;k++)for(let l=0;l<2;l++)
     box(x+step*((k+.5)/6-.5),.16+l*.23,.235,step/6+.002,.23,.04,(k+l)%2?steel:cream);
   }
  }
  const d=mall?2.32:terrace?2.06:1.02;
  box(0,3.12,d/2,w+.16,.18,d,green?cream:steel);
  box(0,3.22,d,w+.14,.46,.2,mall?cream:green?0xe4ddc9:steel);
  if(!title)return;
  for(const side of [-1,1]){
   const x=side*(w/2-.22),v=d-.17,h=alt(...at(x,v))-base;
   box(x,(3.1+h)/2,v,mall?.42:.117,3.17-h,mall?.42:.117,mall?cream:steel,mall?geometry.column:undefined);
   obstacle(...at(x,v),mall?.42:.12,mall?.42:.12,angle);
   if(mall)for(let j=0;j<6;j++)box(x,.4+j*.49,v,.43,.034,.43,0x918471,geometry.column);
   box(x*.73,2.79,v,.037,.54,.037,steel);
   box(x*.73,2.52,v,.36,.2,.36,0xffcf75,geometry.column);
  }
  const sw=Math.min(w-.22,6.25),tile=canvas(768,128),p=tile.getContext('2d');
  p.fillStyle=red?'#b41f27':green?'#14483c':mall?'#6b4029':'#15191b';p.fillRect(0,0,768,128);
  p.textAlign='center';p.textBaseline='middle';p.fillStyle=mall?'#ffdfa0':'#fff8ea';
  p.font=green?'italic bold 94px Georgia':mall?'bold 75px Georgia':'900 81px Arial';
  p.fillText(title,384,69,703);
  const sign=new T.Mesh(new T.PlaneGeometry(sw,.89),new T.MeshBasicMaterial({map:tex(tile)}));
  const [a,c]=at(0,d+.144);sign.position.set(a,base+3.29,c);sign.rotation.y=angle;scene.add(sign);
  box(0,3.29,d+.04,sw+.09,.96,.16,steel);
  if(mall){
   box(0,4.11,1.16,w+.22,.88,2.54,cream);
   box(0,4.6,1.18,w+.33,.16,2.66,0xb7a98e);
  }
  // Furniture stays clear of the door and pedestrian routes.
  for(const s of [-1,1]){
   const x=s*(w*.5-1.03),v=d+.38;
   if(w<5.65||!roadClear(...at(x,v),1.06)||!allowed(...at(x,v),false,1))continue;
   const y=alt(...at(x,v))-base;
   box(x,y+.4,v,.13,.8,.13,steel,geometry.column);
   box(x,y+.81,v,.9,.095,.9,wood,geometry.column);
   box(x,y+.95,v,.14,.18,.14,cream,geometry.column);
   for(const t of [-1,1]){
    box(x+.69*t,y+.24,v,.41,.45,.44,steel);
    box(x+.87*t,y+.6,v,.068,.44,.43,red?accent:wood);
   }
   obstacle(...at(x,v),1.83,.91,angle);
  }
 }
 function build(ctx){
  const {b,part,alt,geometry,T}=ctx,{type,drums}=b.cafe;
  const base=alt(...b.c),green=type==='umut',red=type==='schon';
  const panel=green?'Umut Cafe':red?'BURGER SCHÖN':'BLACK NO 1';
  const cap=green?0x3c4841:red?0x565550:0x2e353d;
  const slope=new T.CylinderGeometry(.12,.5,1,24),disk=new T.CylinderGeometry(.5,.5,1,24);
  for(const [u,v,r] of drums){
   const [x,z]=point([u,v]);
   part(x,base+3.32,z,r*2,.32,r*2,0xe6dbc1,0,disk);
   part(x,base+4.22,z,r*2+.27,1.54,r*2+.27,cap,0,slope);
   part(x,base+5,z,r*.51,.18,r*.51,0x858986,0,disk);
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    part(x+Math.sin(a)*r*.62,base+4.26,z+Math.cos(a)*r*.62,.053,.062,Math.hypot(.76*r,1.55),0x777c79,a,undefined,Math.atan2(1.55,.76*r));
   }
  }
  const e=boulevardEdge(b,b.door[0]),[x,z]=e.at(0,-2.07);
  part(x,base+2.13,z,e.width,5.6,4.22,0xbfa694,e.angle);
  part(x,base+4.96,z,e.width+.2,.17,4.44,cap,e.angle);
  for(let j=-2;j<=2;j++){
   const [a,c]=e.at(j*1.06,.099);
   part(a,base+4.29,c,.97,.74,.09,0x2c4145,e.angle);
  }
  const second=green?8:red?16:8;
  for(let i=0;i<b.r[0].length;i++){
   const primary=i===b.door[0];
   shop(ctx,i,base,type,primary||i===second?panel:null,primary||i===second);
  }
  if(red){
   const [a,c]=point([150,61]);
   part(a,base+1.54,c,13,3.7,6.25,0xb79e87);
   part(a,base+3.44,c,13.25,.23,6.44,0x474746);
  }
 }
 function arcade(ctx){
  const base=ctx.alt(...front.at(0,0));
  shop(ctx,2,base,'meydan','MEYDAN KAFE');
 }
 return {squareCafe,reserve,build,arcade};
}
