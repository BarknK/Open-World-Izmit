'use strict';
// Plan units for site coordinates, game metres for furniture and people.
// All exterior pieces join the park's static batches. No extra frame loop.
const SekaPlaces=(()=>{
 const {k,point}=SekaSpace;
 const half=Math.PI/2;
 const entrance=[602.625,-114.65],room=[602.625,-124],floor=10.8;
 const stops=[
  [502,-112.35,'SEKA Sanat İhtisas Merkezi',half,-.18],
  [130,-86,'Çim Amfi',half],
  [125,-60,'Tırmanış Duvarı',half,-.09],
  [93,-32,'Çocuk Parkı',half],
  [212,7,'Deniz Gözetleme Kulesi',-half,-.18],
  [436,-18,'Işık Kuleleri',-half,-.14],
  [-5,-46,'Gül Bahçesi',half],
  [392,-17,'Açık Hava Fitness',half],
  [819,-91.5,'Balıkçı Restoranları',half],
  [-4,-75,'Festival Meydanı',half],
  [...entrance,'SEKA Kütüphanesi',half,-.145]
 ];
 const lights=[[58,-44],[158,-4],[254,14],[354,-1],[436,-9],[570,-20],[654,-32],[701,-63]];
 const playAreas=[[93,-39],[340,-18]];
 const reserved=[[502,-127,35,21],[130,-92,46,33],[125,-67,23,8],
  ...playAreas.map(([x,z])=>[x,z,16,10]),[212,19,7,7],[-5,-56,21,16],
  [392,-24,14,9],[829,-97,34,6],[-4,-92,36,31],...lights.map(([x,z])=>[x,z,2,2])];

 const zones=[[0,502,-125,18,13],[1,130,-92,21,15],[2,125,-65,12,6],
  [3,93,-37,9,7],[3,340,-18,9,6],[4,212,14,5,8],[5,436,-14,4,6],
  [6,-5,-54,11,10],[7,392,-22,8,6],[8,829,-95,17,5],[9,-4,-90,19,17],
  [10,entrance[0],entrance[1],1.8,1.8]];
 function location(u,v){
  for(const [x,z] of lights)if((x-u)**2+(z-v)**2<24)return stops[5][2];
  for(const [id,x,z,w,d] of zones){
   if(Math.abs(u-x)<w&&Math.abs(v-z)<d)return stops[id][2];
  }
 }

 // The six lawn terraces use the same polygon sectors for walking and drawing.
 const arc=1.09,step=2*arc/24,rows=6,rise=.27,run=2.2,inner=7,outer=inner+rows*run,back=4;
 const slope=r=>rows*rise*(1-(r-outer)/back);
 function terrace(u,v){
  if(u<108||u>152||v< -102||v> -77)return .03;
  const a=Math.atan2(u-130,v+102);
  if(Math.abs(a)>arc)return .03;
  const mid=(Math.floor((a+arc)/step)+.5)*step-arc;
  const r=(u-130)*Math.sin(mid)+(v+102)*Math.cos(mid);
  if(r<inner||r>=outer+back)return .03;
  return .03+(r>=outer?slope(r):rise*(1+Math.floor((r-inner)/run)));
 }
 function paint(c,mini,stroke){
  const pad=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x-w/2,z-d/2,w,d);};
  for(const line of [[[502,-114],[502,-108]],[[-5,-39],[-5,-77]],[[14,-88],[25,-88]],
   [[130,-83],[130,-70],[119,-64],[112,-59]],[[150,-89],[172,-89]],[[212,7],[212,26]],
   [[392,-24],[392,-16]],[[93,-39],[93,-28]],[[340,-18],[340,-10]]])stroke(line,2.5,'#e0d4ba');
  pad(502,-126,35,21,'#ccb79e');pad(-4,-92,36,31,'#d6c9af');
  pad(125,-67,22,7,'#b87151');pad(392,-24,13,8,'#4a928a');
  for(const [x,z] of playAreas){
   pad(x,z,15,9,'#da8352');
   for(const dx of [-4,4]){c.fillStyle=dx>0?'#edb74e':'#529e99';c.beginPath();c.arc(x+dx,z,3.3,0,2*Math.PI);c.fill();}
  }
  pad(-5,-56,20,15,'#e7d7b4');
  for(const a of [-1,1])for(const b of [-1,1])pad(-5+a*5,-56+b*3.8,7,4.6,'#698b47');
  if(mini){
   for(const [x,z,w,d] of [[502,-127,29,14],[130,-103,16,5],[125,-69,20,2],[212,19,4,4],[819,-97,11,4],[839,-97,11,4]])pad(x,z,w,d,'#b27b56');
   for(let r=8;r<=20;r+=3){c.beginPath();c.arc(130,-102,r,half-arc,half+arc);c.strokeStyle='#518547';c.lineWidth=2;c.stroke();}
  }
 }

 // Interior space is on the upper floor inside the existing factory shell.
 const [rx,rz]=point(...room),[doorX,doorZ]=point(...entrance);
 const inside=p=>Math.abs(p.y-floor)<.1&&Math.abs(p.x-rx)<5.5&&Math.abs(p.z-rz)<7.5;
 const cameraClear=(x,z,y)=>Math.abs(x-rx)<5.15&&Math.abs(z-rz)<7.15&&y>floor+.2&&y<floor+4.15;
 function walk(x,z){
  const u=Math.abs(z-rz),v=x-rx;
  return u<6.45&&Math.abs(v)<4.85&&v> -4.12&&!(Math.abs(u-3)<2.08&&Math.abs(v)<1.85);
 }
 function hint(p){
  if(inside(p))return 'Kütüphaneden çık';
  return Math.abs(p.y)<.2&&Math.hypot(p.x-doorX,p.z-doorZ)<3.45?'SEKA Kütüphanesi · Üst kata çık':'';
 }
 function enter(p){
  const leave=inside(p);
  if(leave)p.set(doorX,.03,doorZ);
  else p.set(rx+2.65,floor,rz);
  return leave?-half:half;
 }

 function build({furnishing,solid,text,rim,shadeAt}){
  const teal=0x13676a,rust=0xa44730,gold=0xf2ad37,sky=0x6ba7b7,blue=0x295573,glass=0x345765;
  function fixture(x,z){
   const q=furnishing(x,z);
   function blockAt(u,v,w,d,h=2){
    solid(x+u/k,z+v/k,w/k,d/k,h);
    shadeAt(x+u/k,z+v/k,w/(2*k)+.35,d/(2*k)+.25,.25);
   }
   return {q,blockAt};
  }
  function stage(x,z,w,label){
   const {q,blockAt}=fixture(x,z);
   blockAt(0,0,w,7,6.6);
   box(q,iron,0,.48,0,w,.92,7);
   box(q,wood,0,1,0,w,.14,7);
   box(q,blue,0,3.6,-3,w-1,5.2,.24);
   box(q,iron,0,6.5,0,w+.8,.44,7.7);
   text(q,label,0,4.35,-2.84,w*.73,1.46,'#125867');
   for(const s of [-1,1]){
    for(const v of [-2.8,2.8])rod(q,iron,s*(w/2-.4),3.6,v,.18,6.1);
    for(let i=0;i<4;i++)box(q,0x202f36,s*(w/2-1),5.86-i*.7,3,1,.64,.88);
    for(let i=1;i<=4;i++)box(q,i%2?gold:sky,s*i*1.7,6,3,.52,.46,.58);
   }
   for(const u of [-3,0,3]){
    rod(q,iron,u,1.77,1.4,.037,1.5);rod(q,iron,u,1.1,1.4,.25,.05);
    box(q,iron,u,2.52,1.4,.12,.11,.38);
   }
  }
  stage(130,-103,24,'SEKAPARK    /    ÇİM AMFİ');
  // One indexed mesh with exact common edges avoids overlapping grass strips.
  {
   const xyz=[],colors=[],indices=[],scale=k/Math.cos(step/2);
   function corner(i,r,h){
    const angle=i*step-arc;
    return [Math.sin(angle)*r*scale,h,Math.cos(angle)*r*scale];
   }
   function quad(a,b,c,d,tint){
    const n=xyz.length/3,color=new T.Color(tint);
    xyz.push(...a,...b,...c,...d);
    for(let i=0;i<4;i++)colors.push(color.r,color.g,color.b);
    indices.push(n,n+1,n+2,n,n+2,n+3);
   }
   for(let i=0;i<24;i++){
    for(let row=0;row<rows;row++){
     const r=inner+row*run,h=(row+1)*rise;
     const a=corner(i,r,h),b=corner(i+1,r,h),c=corner(i+1,r+run,h),d=corner(i,r+run,h);
     quad(a,d,c,b,i===5||i===18?0xe1c595:row%2?0x74a348:0x83ae53);
     quad(a,b,corner(i+1,r,h-rise),corner(i,r,h-rise),0x966d47);
     if(!i)quad(a,corner(i,r,0),corner(i,r+run,0),d,0x966d47);
     if(i===23)quad(b,c,corner(i+1,r+run,0),corner(i+1,r,0),0x966d47);
    }
    quad(corner(i,outer,rows*rise),corner(i,outer+back,0),corner(i+1,outer+back,0),corner(i+1,outer,rows*rise),0x74a348);
   }
   for(const i of [0,24]){
    const n=xyz.length/3;
    xyz.push(...corner(i,outer,rows*rise),...corner(i,outer,0),...corner(i,outer+back,0));
    for(let j=0;j<3;j++)colors.push(.28,.16,.07);
    indices.push(n,n+1,n+2);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.setIndex(indices);geo.computeVertexNormals();
   furnishing(130,-102,.03).add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  }

  // At the source plan's 0.40 ratio a 50 m wall spans 20 plan units.
  {
   const {q,blockAt}=fixture(125,-69),w=20*k;
   blockAt(0,0,w,3.4,10);
   for(let j=0;j<10;j++){
    const x=(j-4.5)*w/10,h=[7,8,9,9,11,11,10,8,8,6][j];
    box(q,iron,x,h/2,-.73,w/10,h,1.5);
    box(q,[0xe0ba85,0xd98e61,0xa6b5ad][j%3],x,h/2,.28,w/10-.04,h,.58);
    box(q,j%2?teal:rust,x,h*.82,.81,w/10-.04,h*.34,.54).rotation.x=.23;
    rod(q,cream,x+.19,h/2,1.48,.022,h);
    for(let i=0;i<h*1.4;i++)lump(q,[blue,gold,rust,teal][(i+j)%4],x+Math.sin(i*2+j)*1.13,.38+i*.67,i*.67>h*.64?1.08+(i*.67-h*.82)*.23:.6,.38,.22,.28);
   }
   text(q,'SEKA  /  TIRMANIŞ',0,10,1.55,6,.83,'#164d51');
  }

  // Restored mill with brick piers, tall steel windows and a sawtooth roof.
  {
   const {q,blockAt}=fixture(502,-127);
   blockAt(0,0,52,25,12);
   box(q,0xc49a73,0,5.5,0,52,11,25);
   for(let i=-2;i<=2;i++){
    const x=i*10.4;
    box(q,0x506068,x,12,0,10.9,.4,25.8).rotation.z=.19;
    box(q,glass,x+5,11.9,0,.23,2,25);
   }
   for(const s of [-1,1])for(const side of [false,true]){
    const a=group(q,side?s*26:0,0,side?0:s*12.5,side?s*half:s<0?Math.PI:0);
    for(let i=0;i<(side?6:12);i++){
     const u=(i-(side?2.5:5.5))*(side?4.13:4.32);
     box(a,rust,u-2.05,5.48,.18,.48,11,.49);
     box(a,0xe3cfab,u,5.44,.12,3.66,8.32,.28);
     box(a,glass,u,5.42,.3,3.19,7.8,.15);
     for(const dx of [-.56,.56])box(a,iron,u+dx,5.44,.41,.07,7.81,.08);
     for(let j=0;j<4;j++)box(a,iron,u,3+j*1.64,.42,3.24,.1,.09);
    }
    box(a,0xede0c8,0,10.57,.28,side?25.3:52.4,.27,.61);
   }
   box(q,iron,0,2.87,12.93,10,5.74,.7);
   for(const u of [-1.3,1.3])box(q,sky,u,1.98,13.34,2.45,3.96,.1);
   box(q,teal,0,4.21,14,11,.2,3.36);
   text(q,'SEKA SANAT İHTİSAS MERKEZİ',0,5.1,13.38,9.85,1.14,'#243e42');
   text(q,'TAŞLI DEĞİRMEN',0,7.07,13,6.4,.76,'#953f2e');
   for(const u of [-9,9]){
    box(q,cream,u,.54,16,1.8,1,1.8);
    shape(q,rim,rust,u,2.4,16,3.3,3.3,3.3).rotation.y=.44;
    blockAt(u,16,2,2,4);
   }
  }

  // Shared playground kit, with a second colour scheme by the beach.
  for(const [x,z] of playAreas){
   const {q,blockAt}=fixture(x,z),accent=x<100?rust:blue;
   blockAt(-5,0,6.6,4,3.4);
   for(const s of [-1,1]){
    for(const t of [-1,1])box(q,teal,-5+s*3,1.64,t*.94,.16,3.82,.16).rotation.x=-t*.52;
    box(q,accent,-5+s*1.23,.72,0,1.15,.15,.59);
    for(const dx of [-.49,.49])rod(q,iron,-5+s*1.23+dx,2,0,.029,2.55);
   }
   box(q,gold,-5,3.3,0,6.7,.22,.23);
   for(const u of [2,7]){
    blockAt(u,0,3,3,4);
    for(const s of [-1,1])for(const t of [-1,1])rod(q,teal,u+s*1.14,1.98,t*1.14,.09,3.94);
    box(q,wood,u,1.94,0,2.6,.18,2.6);
    for(const t of [-1,1]){
     box(q,accent,u,4.35,t*.8,3.2,.16,1.89).rotation.x=.51*t;
     box(q,gold,u+t*1.17,2.52,0,.16,1.04,2.27);
    }
   }
   blockAt(4.5,0,2.5,1.7,3);
   box(q,teal,4.5,2,0,2.8,.17,1.58);
   for(const s of [-1,1]){
    box(q,gold,4.5,2.85,s*.73,2.8,.1,.11);
    box(q,accent,7+s*.64,1.2,3.05,.15,.35,4.49).rotation.x=.45;
   }
   box(q,gold,7,1.04,3.05,1.24,.16,4.49).rotation.x=.45;
   blockAt(7,3.2,1.45,3.92,2);
   for(let i=0;i<6;i++)box(q,sky,2,.17+i*.32,3.82-i*.46,1.65,.33+i*.32,.47);
   blockAt(2,2.7,1.6,2.7,1.9);
  }
  {
   const {q,blockAt}=fixture(392,-24);
   for(const u of [-6,-2,2,6]){
    rod(q,teal,u,1.08,-2,.13,2.16);
    blockAt(u,-2,2,2);
    if(u<0){
     for(const s of [-1,1]){
      shape(q,rim,gold,u+s*.63,1.58,-1.84,1.1,1.1,1.1);
      box(q,teal,u+s*.63,1.58,-1.95,1.21,.088,.1);
      box(q,teal,u+s*.63,1.58,-1.95,.1,1.21,.1);
     }
    }else{
     box(q,teal,u,1.31,-2,1.85,.13,.13);
     for(const s of [-1,1]){
      box(q,gold,u+s*.73,1.03,-1.76,.08,1.5,.1).rotation.x=-.24;
      box(q,iron,u+s*.73,.26,-1.49,.39,.12,.77);
     }
    }
   }
   for(const u of [-5,0,5]){
    for(const s of [-1,1])rod(q,teal,u+s*1.48,1.24,2.5,.09,2.48);
    box(q,gold,u,2.36,2.5,3.1,.096,.1);blockAt(u,2.5,3.1,.18,2.45);
   }
   for(const s of [-1,1])rod(q,teal,s*1.48,2.87,2.5,.045,.89);
   text(q,'AÇIK HAVA SPOR ALANI',0,3,2.5,4,.55,'#165353');
  }

  function beacon(x,z,watch){
   const {q,blockAt}=fixture(x,z),h=watch?12:9;
   const w=watch?1.88:.61;
   blockAt(0,0,w*2+.4,w*2+.4,h+3);
   for(const s of [-1,1])for(const t of [-1,1])rod(q,watch?cream:iron,w*s,h/2,w*t,watch?.18:.095,h);
   for(let i=0;i<3;i++)for(const s of [-1,1]){
    const a=group(q,0,0,0,s*half);
    box(a,watch?teal:sky,0,(i+.5)*h/3,w,.14,Math.hypot(2*w,h/3),.13).rotation.z=(i%2?1:-1)*Math.atan2(2*w,h/3);
   }
   if(watch){
    for(let i=0;i<25;i++)box(q,wood,0,.3+i*.46,1.98,.89,.12,.28);
    for(const t of [-1,1])rod(q,iron,t*.47,6,1.98,.05,12);
    for(const y of [11.6,12.45,15.43])box(q,y>15?rust:cream,0,y,0,6,.24,6);
    box(q,teal,0,12,0,5.78,.8,5.78);
    box(q,glass,0,13.95,0,5.28,2.87,5.28);
    for(let i=0;i<4;i++){
     const side=group(q,0,0,0,i*half);
     for(const u of [-2.61,-.87,.87,2.61])box(side,cream,u,14,2.66,.1,2.85,.14);
     box(side,cream,0,13.15,2.68,5.34,.09,.09);
    }
    text(group(q,0,0,0,Math.PI),'DENİZ GÖZETLEME',0,12,2.92,5.4,.68,'#146264');
    rod(q,iron,0,16.86,0,.059,3.03);
    lump(q,rust,0,18.38,0,.32,.4,.32);
   }else{
    for(const y of [3,6,9,11.4])box(q,teal,0,y,0,1.69,.2,1.69);
    for(const s of [-1,1])for(const t of [-1,1]){
     box(q,0xffe6a4,s*.55,10.21,t*.55,.46,2.29,.46);
     box(q,cream,s*.98,11.56,t*.98,.61,.44,1.15).rotation.x=t*.52;
    }
   }
  }
  beacon(212,19,true);
  for(const [x,z] of lights)beacon(x,z,false);

  {
   const {q,blockAt}=fixture(-5,-56);
   for(const a of [-1,1])for(const b of [-1,1]){
    const u=a*9,v=b*6.84;
    for(const t of [-1,1]){
     box(q,0x577b38,u,.26,v+t*4,12.65,.54,.65);
     box(q,0x577b38,u+t*6,.26,v,.65,.54,8.15);
    }
    blockAt(u,v,12.65,8.6,.95);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
     const x=u+(i-2.5)*1.85,z=v+(j-1.5)*1.66;
     lump(q,0x41753b,x,.56,z,1.72,1.18,1.6);
     for(let n=0;n<3;n++)lump(q,[0xd33041,0xff8294,0xffc745,0xfff0da][(a+1)+(b+1)/2],x+.39*Math.cos(n*2),1.06+n*.05,z+.39*Math.sin(n*2),.48,.38,.47);
    }
   }
   for(const v of [-12,12]){
    for(const s of [-1,1]){
     box(q,cream,s*2,1.46,v,.25,2.92,.25);blockAt(s*2,v,.25,.25,3);
     for(let i=0;i<6;i++)lump(q,i%2?0xbd283a:0x33623e,s*(2+.11*Math.sin(i)),.44+i*.47,v,.59,.66,.65);
    }
    box(q,cream,0,3,v,4.86,.24,.79);
    for(let j=-4;j<=4;j++)box(q,wood,j*.54,3.21,v,.14,.16,1.32);
   }
   text(q,'GÜL BAHÇESİ',0,2.81,12.42,3.52,.56,'#7f3041');
  }

  // Two different kitchens share the quayside terrace kit.
  for(const x of [819,839]){
   const {q,blockAt}=fixture(x,-97);
   const color=x===819?blue:teal;
   blockAt(0,-.9,17,5.4,4.4);
   box(q,cream,0,2.07,-.9,17,4.1,5.4);
   box(q,color,0,4.19,-.9,17.7,.26,5.88);
   box(q,glass,0,1.74,1.86,16.39,2.75,.12);
   for(let i=-4;i<=4;i++)box(q,cream,i*2,1.74,1.97,.12,2.89,.18);
   for(let i=-9;i<=9;i++)box(q,i%2?cream:color,i*.91,3.19,3.04,.91,.14,2.32).rotation.x=.28;
   text(q,x===819?'MARMARA BALIK':'BALIK EKMEK',0,3.93,1.97,7.8,.85,x===819?'#234669':'#176362');
   for(const s of [-1,1]){
    shape(q,rim,rust,s*7,3.94,1.96,.87,.87,.87);
    for(const u of [3,6.7]){
     rod(q,iron,s*u,.43,4.32,.09,.85);
     rod(q,wood,s*u,.9,4.32,.78,.1);
     rod(q,cream,s*u,.99,4.32,.26,.055);
     for(const t of [-1,1]){
      box(q,color,s*u+t*1.07,.27,4.32,.58,.51,.6);
      box(q,color,s*u+t*1.34,.72,4.32,.09,.62,.6);
     }
     blockAt(s*u,4.32,2.75,1.36,1);
    }
   }
  }

  stage(-4,-102,21,'SEKA   /   FESTİVAL MEYDANI');
  {
   const {q,blockAt}=fixture(-4,-92);
   for(const s of [-1,1]){
    for(let i=-2;i<=2;i++){
     const a=group(q,s*24,0,i*7,-s*half);
     blockAt(s*24,i*7,5,6,3.2);
     box(a,wood,0,.57,1.8,5.45,1.12,.61);
     for(const t of [-1,1]){
      for(const v of [-2,2])rod(a,cream,t*2.53,1.53,v,.078,3.08);
      box(a,[rust,teal,gold,blue,teal][i+2],t*1.5,3.4,0,3.27,.17,5.5).rotation.z=-t*.31;
     }
    }
    for(let i=-2;i<=2;i++){
     rod(q,iron,s*17,3,i*10,.07,6);blockAt(s*17,i*10,.15,.15,6);
     box(q,i%2?teal:rust,s*17+.72,4.82,i*10,1.39,2.3,.08);
    }
   }
   for(let i=-17;i<17;i++){
    const u=i+.5;
    box(q,iron,u,6-.004*(289-u*u),20,1.04,.048,.048).rotation.z=Math.atan(.008*u);
   }
   for(let i=-16;i<=16;i++){
    box(q,[rust,gold,sky,teal][(i+16)&3],i,5.69-.004*(289-i*i),20,.56,.56,.065).rotation.z=.785;
   }
  }

  {
   const q=furnishing(...room,floor);
   box(q,0xcda574,0,-.1,0,15,.2,11);
   box(q,cream,0,4.56,0,15,.18,11);
   for(const s of [-1,1]){
    box(q,cream,s*7.5,2.25,0,.2,4.5,11);
    box(q,0xe1d7bd,0,2.25,s*5.5,15,4.5,.2);
    for(const v of [-3,0,3]){
     box(q,iron,0,4.32,v,15,.27,.19);
     box(q,0xfff3cd,s*3,4.1,v,3.65,.16,.39);
    }
    for(const v of [-3.6,0,3.6]){
     box(q,sky,s*7.36,2.4,v,.1,2.95,2.97);
     for(let j=-1;j<=1;j++)box(q,cream,s*7.25,2.4,v+j*1.4,.12,3,.085);
     box(q,cream,s*7.25,2.6,v,.13,.08,3);
    }
    const a=group(q,s*3,0,0);
    box(a,wood,0,.81,0,3.36,.14,1.41);
    for(const t of [-1,1])for(const j of [-1,1]){
     box(a,iron,j*1.54,.39,t*.54,.1,.8,.1);
     box(a,teal,j*.88,.27,t*1.1,.55,.49,.56);
     box(a,teal,j*.88,.74,t*1.34,.57,.55,.1);
     box(a,white,j*.88,.91,t*.42,.55,.06,.37);
     box(a,blue,j*.88,.96,t*.42,.52,.04,.37);
    }
    rod(a,iron,0,1.18,0,.04,.67);rod(a,teal,0,1.5,0,.29,.24);
   }
   for(let i=-3;i<=3;i++){
    const a=group(q,i*1.92,0,-4.9);
    box(a,0x684732,0,1.55,0,1.9,3.1,.7);
    for(let j=0;j<6;j++){
     box(a,wood,0,j*.49+.12,.38,1.92,.065,.39);
     for(let n=0;n<9;n++){
      const h=.28+((j+n*3+i+3)%4)*.04;
      box(a,[rust,teal,gold,cream,blue][(j*3+n+i+3)%5],(n-4)*.19,.16+j*.49+h/2,.42,.175,h,.25);
     }
    }
   }
   text(q,'SEKA   /   KÜTÜPHANE',0,3.58,-5.31,5.17,.63,'#175458');
   const exit=group(q,0,0,5.28,Math.PI);
   box(exit,teal,0,1.46,0,2.25,2.92,.16);
   text(exit,'ÇIKIŞ',0,2.62,.12,1.56,.37,'#155850');
  }
 }
 return {stops,reserved,location,paint,build,terrace,inside,cameraClear,walk,hint,enter,floor};
})();
