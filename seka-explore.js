'use strict';
// All furniture dimensions are in game metres. The three envelopes fit inside
// the existing factory shells and share the entrance / collision / camera code.
const SekaExplore=(()=>{
 const {point,k}=SekaSpace;
 const halls=[
  ['Kâğıt Müzesi',625.125,-114.65,626,-129,18],
  ['Bilim Merkezi',595.125,-114.65,596,-129,18],
  ['Kongre Merkezi',206,-79,206,-93,32]
 ];
 const docks=[[215,-70.5],[251,-42],[475,-30],[657,-32],[850.6,-96.7],[426,-12],[248,6]];
 const stops=[...halls.map(([n,u,v])=>[u,v,n+' · Giriş',Math.PI/2,-.145]),[248,8,'KOBİS · Sahil',Math.PI/2]];
 const rust=0xb54f32,teal=0x146862,ink=0x213d46,brass=0xe6ae4c,metal=0x839497,blue=0x4187a2;
 function interior(id,text,rim){
  const [name,,,u,v,w]=halls[id],[cx,cz]=point(u,v);
  const floor=.32,depth=15,root=group(scene),parts=new T.Group(),obstacles=[];
  const q=group(parts,cx,floor,cz,pi/2);
  const solid=(x,z,a,b)=>obstacles.push([x,z,a/2+.34,b/2+.34]);
  const sign=(s,x,y,z,a=6,b=.69)=>text(q,s,x,y,z,a,b,'#183e49');
  function wall(x,z,a,b,h=3.4,color=0xe3d5bf){
   box(q,color,x,h/2,z,a,h,b);solid(x,z,a,b);
  }
  const label=id===0?'SEKA   /   02     KÂĞIT MAKİNESİ':id===1?'KOCAELİ   /   BİLİM MERKEZİ':'KOCAELİ   /   KONGRE MERKEZİ';
  box(q,id===2?0xcbb89a:0xadb6ae,0,-.09,0,w*2,.18,30);
  box(q,0xd4cabb,0,8.22,0,w*2,.24,30);
  for(const s of [-1,1]){
   box(q,0xe7dece,0,4,s*depth,2*w,8.3,.22);
   box(q,0xc18766,w*s,4,0,.22,8.3,30);
   for(let j=-12;j<=12;j+=4){
    box(q,ink,s*(w-.16),4.95,j,.15,4.7,3.36);
    box(q,0x81adbb,s*(w-.27),4.93,j,.12,4.46,3.11);
    for(const h of [4.16,5.64])box(q,ink,s*(w-.36),h,j,.1,.12,3.2);
    box(q,ink,s*(w-.36),4.9,j,.1,4.6,.11);
   }
  }
  for(let j=-12;j<=12;j+=4){
   box(q,ink,0,7.88,j,w*2,.35,.24);
   for(const s of [-1,1]){
    box(q,ink,s*w*.49,7.51,j,w*.98,.12,.16);
    box(q,0xfff1c3,s*w*.49,7.32,j,w*.54,.19,.47);
   }
  }
  for(let i=-w+2;i<w;i+=4)box(q,0x938f81,i,.004,0,.025,.008,29.9);
  const exit=group(q,0,0,14.71,pi);
  box(exit,teal,0,1.69,0,3.9,3.38,.16);
  text(exit,'ÇIKIŞ',0,3,.11,2,.45,'#186056');
  sign(label,0,6.13,-14.81,15,1.25);
  let experiment=null;
  if(id===0){
   // Wet end, press, heated dryer drums, continuous paper web and reel.
   for(let i=0;i<3;i++){
    const x=-13+i*4;
    rod(q,teal,x,1.62,-10.2,1.68,3.24);
    for(const h of [.22,2.97])rod(q,metal,x,h,-10.2,1.73,.15);
    rod(q,cream,x,3.23,-10.2,1.49,.11);
    rod(q,ink,x,4.35,-11.5,.16,2.6);
    solid(x,-10.2,3.5,3.5);
   }
   box(q,metal,-9,5.56,-11.5,9,.31,.31);
   sign('01   /   HAMUR HAZIRLAMA',-9,3.99,-8.5);
   for(const s of [-1,1]){
    box(q,teal,0,.49,s*1.75,27,.96,.43);
    for(let i=0;i<12;i++){
     const x=i*2.18-12;
     box(q,teal,x,1.3,s*1.75,.29,2.55,.27);
     rod(q,brass,x,1.99,s*1.98,.31,.29).rotation.x=pi/2;
    }
   }
   solid(0,0,27,4.58);
   for(let i=0;i<12;i++){
    const x=i*2.18-12,r=i<3?.52:i===11?1.29:.98;
    rod(q,i===11?cream:metal,x,1.99,0,r,3.45).rotation.x=pi/2;
    if(i<3)rod(q,ink,x,3.1,0,.51,3.39).rotation.x=pi/2;
    else if(i<11)rod(q,metal,x-1.09,3.85,0,1,3.35).rotation.x=pi/2;
   }
   box(q,white,-9.3,2.54,0,6.86,.064,3.29);
   box(q,white,2.8,4.86,0,15.4,.05,3.22);
   for(const s of [-1,1])box(q,white,2.82+s*8.35,3.69,0,2.7,.05,3.2).rotation.z=-s*1.05;
   for(const [x,n] of [[-9,'PRES'],[0,'KURUTMA'],[10,'BOBİN']])sign(n,x,.53,2.02,3,.58);
   for(let i=0;i<4;i++){
    rod(q,cream,7+i*2.36,1.11,-10,1.13,3.4).rotation.x=pi/2;
    rod(q,wood,7+i*2.36,1.11,-8.28,.31,.1).rotation.x=pi/2;
   }
   solid(10.5,-10,9.5,3.55);
   for(const [x,title] of [[-9,'1936   •   İLK KÂĞIT'],[9,'2016   •   SEKA MÜZESİ']]){
    wall(x,8,7,1.6,1,teal);
    for(let i=-2;i<=2;i++)box(q,i%2?0xe2c98b:cream,x+i*1.23,1.06,8,.99,.13,1.32);
    sign(title,x,.59,8.82,5,.59);
   }
  }else if(id===1){
   // The colour wheel rotates only when the visitor starts it.
   const disc=group(root,cx-5,floor+2.14,cz,pi/2);
   const blades=new T.Group();
   for(let i=0;i<24;i++){
    const a=tau*i/24;
    box(blades,[rust,brass,teal,blue,0x934980,white][i%6],.91*Math.sin(a),.91*Math.cos(a),0,.295,1.54,.1).rotation.z=-a;
   }
   rod(blades,ink,0,0,0,.28,.24).rotation.x=pi/2;
   const wheel=group(disc);batch(blades,false,wheel);
   box(q,ink,0,1.2,-5.3,.36,2.38,.37);
   wall(0,-5,4.1,1.2,.3,teal);
   sign('RENK ÇARKI',0,.55,-4.29,3.4,.53);
   experiment={wheel,spinning:false};
   for(let i=0;i<6;i++){
    const x=-14+i*1.55,h=1.7+i*.63;
    rod(q,[blue,teal,brass,rust][i%4],x,h/2,1,.41,h);
    rod(q,metal,x,h,1,.49,.15);
    rod(q,ink,x,h+.09,1,.36,.065);
   }
   solid(-10.2,1,9,1);sign('SES   /   YANKI TÜPLERİ',-10,5.61,1,6,.63);
   wall(10,2,9,2.6,.9,ink);
   for(let i=0;i<4;i++){
    const x=6.7+i*2.12;
    shape(q,rim,i%2?rust:brass,x,2,2,1.66,1.66,2);
    box(q,metal,x,1.07,2,.12,.56,.1);
   }
   sign('OPTİK   /   MERCEK MASASI',10,.56,3.33,6,.62);
   for(const s of [-1,1]){
    const x=10*s;
    rod(q,teal,x,.41,-9,3.4,.82);
    for(let i=0;i<4;i++){
     shape(q,rim,brass,x,1,-9,2+i*1.29,2+i*1.29,.77).rotation.x=pi/2;
     lump(q,[blue,rust,cream,teal][i],x+(1+i*.63)*Math.sin(i*2),1.4,-9+(1+i*.63)*Math.cos(i*2),.74,.74,.74);
    }
    lump(q,brass,x,1.88,-9,1.63,1.63,1.63);
    solid(x,-9,6.8,6.8);
   }
   sign('GÖKYÜZÜ   /   YÖRÜNGELER',0,3.4,-14.8,8,.83);
  }else{
   // Foyer and central aisle connect the auditorium and five smaller rooms.
   for(const s of [-1,1]){
    wall(10*s,7,15,.27,5,ink);wall(17.4*s,-4,.28,22,5,ink);
    for(let r=0;r<10;r++){
     const z=-5.9+r*1.22;
     for(let j=0;j<12;j++){
      const x=s*(2.24+j*1.11);
      box(q,0x953536,x,.5,z,.97,.54,.77);
      box(q,0x772537,x,.91,z+.32,.98,.92,.17);
     }
    }
    solid(8.36*s,-.41,13.23,12.05);
    for(let j=0;j<10;j++)box(q,brass,s*1.55,.027,j*1.24-6,.17,.04,.38);
   }
   box(q,wood,0,.57,-11.3,28,1.14,6.98);solid(0,-11.3,28,7);
   for(const s of [-1,1])for(let i=0;i<10;i++)rod(q,i%2?0x772537:0x973342,s*(9.4+i*.56),3.9,-12,.42,7.8);
   box(q,ink,0,4,-13.5,17.8,5.26,.31);
   text(q,'KOCAELİ',0,4.4,-13.28,12,2.1,'#174651');
   box(q,ink,7,1.86,-9.47,1.31,1.51,.81);
   box(q,brass,7,2.63,-9.47,1.61,.15,.97);
   sign('ODİTORYUM',0,4.76,7.18,6,.68);
   for(const side of [-1,1]){
    for(let i=0;i<3;i++){
     const z=5-i*7.6,x=26.5*side;
     wall(22*side,z,.23,4.8,4);
     wall(27*side,z-3.78,10,.18,4);
     wall(x,z,5,1.88,.84,wood);
     for(const s of [-1,1])for(let j=-2;j<=2;j++)box(q,teal,x+j*.92,.54,z+1.46*s,.66,1.01,.69);
     solid(x,z,5.1,3.7);
     const label=side>0&&i===2?'SERGİ SALONU':'TOPLANTI   '+(side<0?i+1:i+4);
     const entry=group(q,21.82*side,0,z,-side*pi/2);
     text(entry,label,0,2.46,0,4.24,.58,'#164851');
    }
    for(let i=0;i<4;i++){
     const x=(5+i*3.24)*side;
     box(q,ink,x,1.47,7.24,2.27,2.91,.18);
     box(q,[rust,blue,brass,teal][i],x,1.52,7.37,2.01,2.47,.09);
     shape(q,rim,cream,x,1.58,7.45,1.48,1.48,1.6);
    }
   }
  }
  batch(parts,false,root);
  function clear(x,z,y){
   return Math.abs(z-cz)<w-.32&&Math.abs(x-cx)<depth-.32&&y>floor+.21&&y<floor+7.48;
  }
  function walk(x,z){
   return clear(x,z,2)&&!obstacles.some(([a,b,r,d])=>Math.abs(cz-z-a)<r&&Math.abs(x-cx-b)<d);
  }
  function nearby(p){return experiment&&Math.hypot(p.x-cx+5,p.z-cz)<4.1;}
  return {root,name,floor,walk,cameraClear:clear,nearby,experiment,cx,cz};
 }

 function bicycle(parent){
  const rack=new T.Group(),root=group(parent),tyre=new T.TorusGeometry(.335,.037,5,20);
  for(const s of [-1,1]){
   shape(rack,tyre,iron,0,.36,s*.58,1,1,1).rotation.y=pi/2;
   for(let j=0;j<5;j++)box(rack,metal,0,.36,s*.58,.015,.66,.018).rotation.x=j*pi/5;
   box(rack,teal,0,.36,s*.29,.054,.055,.61);
   box(rack,teal,0,.58,s*.29,.055,.74,.057).rotation.x=-s*.915;
  }
  box(rack,teal,0,.77,0,.068,.07,.98);
  box(rack,teal,0,.61,-.06,.065,.6,.07).rotation.x=-.21;
  box(rack,ink,0,.91,-.13,.28,.087,.31);
  box(rack,teal,0,.76,.51,.073,.89,.073).rotation.x=-.16;
  box(rack,ink,0,1.19,.44,.71,.052,.063);
  box(rack,0x218c68,0,1.02,.69,.45,.28,.32);
  box(rack,cream,0,1.05,.86,.28,.075,.03);
  box(rack,rust,0,.66,-.81,.12,.091,.085);
  batch(rack,false,root);
  return root;
 }
 function pedal(bike,human,t,speed){
  bike.visible=true;bike.position.copy(human.root.position);bike.rotation.y=human.root.rotation.y;
  human.body.position.y=.16;human.body.rotation.y=0;
  for(const {arm,leg,side} of human.limbs){
   arm.rotation.x=-.81;
   leg.rotation.x=-.42+side*Math.sin(t*9)*Math.min(speed*.06,.37);
  }
 }
 function setup({text,rim,exterior}){
  let current=null,cycle=null,riding=false;
  const rooms=[],entrances=halls.map(([,u,v])=>point(u,v)),stations=docks.map(([u,v])=>point(u,v));
  function near(p,points,r){
   if(p.y>.21)return -1;
   for(let i=0;i<points.length;i++){
    const [x,z]=points[i];
    if((p.x-x)**2+(p.z-z)**2<r*r)return i;
   }
   return -1;
  }
  function indoor(p){return current||(SekaPlaces.inside(p)?SekaPlaces:null);}
  function hint(p){
   if(riding)return 'Bisikletten in';
   if(current){
    if(current.nearby(p))return current.experiment.spinning?'Çarkı durdur':'Çarkı döndür';
    return current.name+' · Çıkış';
   }
   const id=near(p,entrances,3.7);
   if(id>=0)return halls[id][0]+' · Gir';
   return near(p,stations,4.6)>=0?'KOBİS · Bisiklete bin':SekaPlaces.hint(p);
  }
  function reset(){
   if(current)current.root.visible=false;
   exterior.visible=true;
   if(cycle)cycle.visible=false;
   current=null;riding=false;
  }
  function use(p){
   if(riding){reset();return yaw;}
   if(current){
    if(current.nearby(p)){
     const e=current.experiment;e.spinning=!e.spinning;return yaw;
    }
    const [x,z]=entrances[rooms.indexOf(current)];
    reset();p.set(x,.03,z);return -pi/2;
   }
   const id=near(p,entrances,3.7);
   if(id>=0){
    current=rooms[id]??=interior(id,text,rim);
    exterior.visible=false;current.root.visible=true;p.set(current.cx+11,current.floor,current.cz+(id===1?3.5:0));
    return pi/2;
   }
   if(near(p,stations,4.6)>=0){
    cycle??=bicycle(scene);riding=true;return yaw;
   }
   return SekaPlaces.enter(p);
  }
  function animate(person,dt,t,speed){
   if(riding)pedal(cycle,person,t,speed);
   const e=current?.experiment;
   if(e?.spinning)e.wheel.rotation.z+=dt*4;
  }
  return {indoor,hint,reset,use,animate,get riding(){return riding;}};
 }
 return {stops,docks,setup,bicycle,pedal};
})();
