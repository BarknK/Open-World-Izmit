'use strict';

// The two rows run west to east. Each parcel has its own edges, upper floors,
// facade family, render colour and window divisions. Gaps are side streets.
const northFronts=[
  [-21.5,-8,4,'fins',0xe9e5d8,5],[-8,1,3,'glass',0xeeeade,3],
  [1,10,5,'bay',0xc88569,3],[10,22,6,'ribbon',0xc4b7a3,3],
  [22,32,2,'corner',0xa9a297,2],[36.6,50,4,'bank',0xededeb,3],
  [50,58,4,'bay',0xd5a888,2],[58,71,5,'fins',0xd5dbc9,4],
  [71,82,3,'balcony',0xe9cf98,3],[82,92,5,'stack',0xb6b0a4,3],
  [99.5,108,2,'cafe',0x9c5d45,3],[108,122,4,'glass',0x39464d,6],
  [122,131,5,'ribbon',0xe9cb8e,2],[135.5,144,3,'corner',0xe5ae85,3],
  [144,155,4,'balcony',0xe8dbbb,2],[155,165,5,'bay',0xb3897f,3],
  [165,177,4,'stack',0xabc5bb,3],[177,191,6,'optik',0xb6a99e,4]
];
const southFronts=[
  [-21.5,-12,2,'cafe',0xffdfa3,3],[-12,.5,3,'corner',0xf2d7ae,3],
  [36.6,48,3,'restaurant',0xd5bf9a,3],[48,57,2,'lattice',0x313339,5],
  [57,70.5,6,'school',0xc6af8b,3],[70.5,79,4,'bay',0xb8644e,3],
  [79,92,4,'fins',0xdbcdc3,5],[99.5,110,4,'glass',0x35749b,4],
  [110,118.5,3,'balcony',0xeed7b5,3],[118.5,131,5,'stack',0xbd8070,3],
  [135.5,146,2,'cafe',0xecc382,2],[146,158,5,'ribbon',0xdad2ba,3],
  [158,166,3,'bay',0xd7ab99,2],[166,181,5,'glass',0x393d46,7],
  [181,191,4,'balcony',0xc6ae90,3]
];

function windowBand(p,x,y,z,w,h,count,frame,glass,transom=true){
  box(p,frame,x,y,z+.035,w,h,.091);
  const width=(w-.075)/count;
  for(let i=0;i<count;i++){
    const u=x-w/2+.0375+(i+.5)*width;
    const glassTone=new T.Color(glass).multiplyScalar(rand(.79,1.2));
    shape(p,paneGeometry,glassTone,u,y,z+.092,width-.063,h-.13,.036);
    if(rand()<.21 && h>1.1){
      const drop=rand(.13,h*.49);
      box(p,0xb5bcb4,u,y+(h-drop)/2-.065,z+.122,width-.066,drop,.016);
    }
  }
  if(transom) box(p,frame,x,y+h*.22,z+.14,w,.056,.04);
  box(p,frame,x,y-h/2,z+.095,w+.078,.078,.24);
}
function airUnit(p,x,y,z){
  box(p,0xe7e3d8,x,y,z+.22,.89,.55,.43);
  rod(p,0x6f7778,x-.11,y,z+.447,.222,.036).rotation.x=pi/2;
  for(let i=-2;i<=2;i++) box(p,0xb4b8b6,x-.11,y+i*.067,z+.472,.39,.022,.015);
  box(p,0xa7483a,x+.282,y+.12,z+.449,.126,.068,.021);
}
function balcony(p,x,y,width,color,solid){
  box(p,cream,x,y, .32,width,.185,1.52);
  if(solid) box(p,color,x,y+.426,1.026,width,.81,.14);
  else for(let i=0;i<=10;i++) box(p,iron,x+width*(i/10-.5),y+.48,1.039,.038,.89,.043);
  box(p,iron,x,y+.95,1.04,width+.054,.067,.064);
  for(const sign of [-1,1]) box(p,iron,x+sign*width/2,y+.95,.34,.065,.066,1.44);
  if(rand()<.54){
    box(p,0x965338,x,y+.29,.76,width*.68,.32,.36);
    for(let i=-2;i<=2;i++) lump(p,pick([0x447e3c,0x809944,0x427358]),x+i*width*.13,y+.56,.76,.5,.45,.43);
  }
}
function tiledRoof(parent,x,y,z,w,d,rise){
  const roof=group(parent,x,y,z);
  const ridge=Math.max(.02,(w-d*.72)/2);
  const a=[-w/2,0,d/2], b=[w/2,0,d/2], c=[w/2,0,-d/2], e=[-w/2,0,-d/2];
  const left=[-ridge,rise,0], right=[ridge,rise,0];
  const points=[a,b,right,a,right,left,b,c,right,c,e,left,c,left,right,e,a,left];
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  geo.computeVertexNormals();
  shape(roof,geo,0xb45735,0,0,0,1,1,1);
  box(roof,0x754933,0,-.081,0,w,.17,d);
  for(const [start,end] of [[a,left],[e,left],[b,right],[c,right],[left,right]])
    branch(roof,0xd6794e,vec(...start),vec(...end),.086,pole);
}
function commercialGlass(p,y,height,panes,framing,bank){
  box(p,0x1e3641,0,y,-.17,10.78,height,.52);
  const width=9.84/panes;
  for(let i=0;i<panes;i++){
    const u=-4.92+width*(i+.5);
    shape(p,paneGeometry,pick(bank?[0x183543,0x243e4d,0x224658]:[0x547686,0x466372,0x63818d]),u,y,.114,width-.12,height-.23,.13);
    box(p,0x354650,u-width/2,y,.227,.16,height,.2);
    box(p,0x8aa1a4,u,y+.04,.194,.048,height-.25,.042);
  }
  for(const side of [-1,1]) box(p,framing,side*5.14,y,.152,.62,height,.82);
  for(let j=0;j<(bank?4:1);j++) box(p,bank?0xb4bfbe:framing,0,y-height/2+.095+j*.077,.27,9.9,.044,.13);
}
function screenWall(p){
  box(p,0x23292b,0,7,-.06,10.9,5.95,.56);
  for(let j=-2;j<=2;j++) for(let i=0;i<3;i++){
    const x=j*2.12,y=5.16+i*1.92;
    if(j===0) windowBand(p,x,y,.22,2,1.85,4,0x353c40,0x1b3036,false);
    else {
      const vertical=(i+j)%2===0;
      for(let k=-7;k<=7;k++) box(p,0xb38d61,x+(vertical?k*.133:0),y+(vertical?0:k*.121),.31,vertical?.086:2,vertical?1.8:.081,.11);
    }
  }
}
function upperFloors(p,parcel,side,name){
  const [from,to,levels,kind,color,columns]=parcel;
  const step=kind==='bank'?3.38:kind==='ribbon'?2.81:3.04;
  const height=4.12+levels*step;
  const stone=0xf2eada;
  const office=kind==='bank'||kind==='glass';
  box(p,color,0,height/2,-5.55,10.935,height,10.3);
  if(kind==='lattice') screenWall(p);
  const corner=from===36.6 || from===135.5 ? side : to===32 || to===92 || to===191 ? -side : 0;
  if(corner){
    const flank=group(p,corner*5.47,0,-5.55,corner*pi/2);
    for(let i=0;i<levels;i++){
      const y=4.12+(i+.5)*step;
      if(kind==='bank') commercialGlass(flank,y,step,3,white,true);
      else windowBand(flank,0,y,0,kind==='restaurant'?9.9:8.7,1.88,6,stone,0x516773);
    }
    box(flank,iron,0,1.55,.015,10.21,3.12,.095);
    windowBand(flank,0,1.55,.095,9.75,2.8,6,0x384347,0x567682,false);
    lettering(flank,name,kind==='bank'?'#174786':'#282c2e','#ffffff',0,3.6,.16,10.3,1.04);
  }
  for(let floor=0;floor<levels && kind!=='lattice';floor++){
    const base=4.12+floor*step,y=base+step*.51;
    if(office) {
      commercialGlass(p,y,step,columns,color,kind==='bank');
      continue;
    }
    if(kind==='restaurant'||kind==='corner'){
      const frame=kind==='corner'?0x564135:floor?stone:0x464748;
      box(p,color,0,y,.016,9.7,step,.91);
      windowBand(p,0,y,.48,9.56,floor===0?2.48:1.99,floor===0?4:9,frame,0x4c6268,floor!==0);
      if(kind==='restaurant' && floor===1){
        lettering(p,'DİŞ HEKİMİ','#f9f4dc','#1e3441',3.57,base+.22,.59,2.1,.59);
        airUnit(p,-2.86,base+.22,.56);
      }
      if(kind==='corner' && floor===0) for(let i=0;i<3;i++) airUnit(p,-3+i,base+.23,.52);
      continue;
    }
    if(kind==='fins'||kind==='ribbon'||kind==='school'){
      const width=10.52/columns;
      for(let i=0;i<columns;i++){
        const x=(i-(columns-1)/2)*width;
        windowBand(p,x,y,-.37,width-.18,kind==='fins'?2.33:1.76,kind==='school'?4:3,stone,0x587684);
        if(kind==='fins') box(p,0x386871,x-width/2,y,.034,.21,step,.88);
      }
      if(kind==='fins') box(p,0x386871,5.26,y,.034,.21,step,.88);
      if(floor%2===0) airUnit(p,floor===0?3.45:-3.5,base+.32,-.31);
      continue;
    }
    if(kind==='cafe'){
      const width=10.48/columns;
      for(let i=0;i<columns;i++){
        const x=(i-(columns-1)/2)*width;
        windowBand(p,x,y,-.34,width-.52,2.3,2,stone,0x4d6668,false);
        box(p,0x803238,x,y+1.13,.06,width-.21,.11,1.05).rotation.x=.28;
        box(p,0x803238,x,y+.91,.55,width-.2,.26,.08);
      }
      box(p,stone,0,base+.02,-.21,10.94,.16,.49);
      continue;
    }
    const bay=kind==='bay'||kind==='optik';
    const width=10.44/columns;
    const balconyIndex=kind==='stack'?1:columns-1;
    for(let i=0;i<columns;i++){
      const x=(i-(columns-1)/2)*width;
      const open=i===balconyIndex && (kind!=='bay'||floor%3===0);
      const depth=bay&&!open?.84:0;
      if(depth) box(p,color,x,y,.014,width-.032,step,.887);
      if(open) {
        windowBand(p,x,y-.22,-.37,width-.44,2.46,3,stone,0x415866);
        balcony(p,x,base+.1,width-.04,color,kind==='stack');
        if(kind==='optik' && floor%2) windowBand(p,x,y+.52,1.02,width,1.83,4,stone,0x607d87);
      } else {
        windowBand(p,x,y,depth-.37,width-.44,1.84,3,stone,0x64818c);
        if(i===0 && floor%2===0) airUnit(p,x+.31,base+.3,depth-.32);
      }
    }
    box(p,stone,0,base,.02,10.94,.128,1.05);
  }
  if(['restaurant','bay','cafe','optik'].includes(kind)){
    tiledRoof(p,0,height+.13,-5.13,11.3,11.84,1.5);
    box(p,0xad7253,2.2,height+1.1,-3.38,.82,2.26,.72);
  }else{
    box(p,office?color:stone,0,height+.115,-5.16,10.98,.28,11.46);
    if(kind!=='lattice'){
      box(p,color,1,height+1.09,-4.75,5.1,2.02,4.2);
      box(p,0x656865,1,height+2.14,-4.75,5.42,.15,4.56);
    }
  }
  if(['school','fins','balcony'].includes(kind)) flag(p,-2.6,6.32,1.26);
  return height;
}


// A pointed arch is drawn from two quadratic curves, then reused at both levels.
function pointedArch(){
  const profile=new T.Shape();
  profile.moveTo(-.5,0);profile.lineTo(-.5,.72);
  profile.quadraticCurveTo(-.48,.91,0,1);
  profile.quadraticCurveTo(.48,.91,.5,.72);
  profile.lineTo(.5,0);
  profile.closePath();
  return new T.ShapeGeometry(profile,9);
}
function fevziyeMosque(){
  const p=group(town,25,0,-14,-pi/2);
  block(24,-14,17,17,14);
  const stucco=0xf2ead4,sand=0xbda07a,walnut=0x503327;
  const arch=pointedArch();
  box(p,stucco,0,5.09,0,17,10.18,15);
  box(p,0xb5a48b,0,.34,0,17.18,.68,15.24);
  tiledRoof(p,0,10.52,0,18.02,16.22,2.42);
  for(const [y,w,h,d] of [[9.82,17.38,.17,15.34],[10.16,17.72,.36,15.7],[10.34,17.95,.14,15.91]])
    box(p,sand,0,y,0,w,h,d);
  for(const side of [-1,1]) for(const end of [-1,1]){
    for(let row=0;row<19;row++) box(p,sand,side*8.36,.83+row*.48,end*7.36,row%2?.51:.69,.45,.55);
  }
  for(let face=0;face<4;face++){
    const wall=group(p,0,0,0,face*pi/2);
    const z=face%2?8.51:7.51;
    const bays=face%2?[-5.86,-3,0,3,5.86]:[-6.74,-4.55,-2.36,0,2.36,4.55,6.74];
    for(const x of bays) for(const y of [1.25,5.65]){
      const entrance=face===0 && x===0 && y<2;
      const twin=x===0 && y>2 && face===0;
      const width=entrance?2.28:twin?.91:1.36;
      for(const dx of twin?[-.48,.48]:[0]){
        const pane=group(wall,x+dx,entrance?.46:y,z);
        shape(pane,arch,sand,0,0,.028,width+.31,entrance?4.09:3.47,1);
        shape(pane,arch,walnut,0,.09,.064,width,entrance?3.79:3.19,1);
        shape(pane,arch,entrance?0x6e4329:0x324047,0,.18,.084,width-.19,entrance?3.45:2.98,1);
        box(pane,walnut,0,1.56,.113,.072,2.87,.06);
        for(const bar of [.94,1.89,2.45]) box(pane,walnut,0,bar,.119,width-.08,.075,.062);
        if(entrance) continue;
        box(pane,sand,0,.006,.057,width+.34,.124,.33);
        for(const side of [-1,1]){
          box(pane,sand,side*(width/2+.09),2.47,.12,.285,.17,.19);
          box(pane,walnut,side*width*.215,1.29,.128,.036,2.29,.041);
        }
      }
    }
    if(face%2===0){
      const triangle=new T.Shape();
      triangle.moveTo(-4.55,0);triangle.lineTo(4.55,0);triangle.lineTo(0,1.69);triangle.closePath();
      shape(wall,new T.ShapeGeometry(triangle),stucco,0,10.35,z+.32,1,1,1);
      for(const side of [-1,1]) {
        box(wall,sand,side*2.34,11.19,z+.36,5.08,.24,.53).rotation.z=-side*.354;
        box(wall,sand,side*2.04,10.97,z+.38,4.32,.096,.19).rotation.z=-side*.354;
      }
      rod(wall,sand,0,10.9,z+.45,.283,.11).rotation.x=pi/2;
    }
  }
  for(let i=0;i<4;i++) box(p,0xc4b9a8,0,.075+i*.126,8.94-i*.34,3.68,.15+i*.25,1.17);
  for(const side of [-1,1]) rod(p,iron,1.7*side,2.28,9.1,.052,4.28);
  for(let j=-6;j<=6;j++){
    const a=j*.138;
    box(p,0x39484f,2.11*Math.sin(a),3.05+2.11*Math.cos(a),8.53,.31,.124,2.54).rotation.z=-a;
  }
  lettering(p,'FEVZİYE CAMİİ','#23473c','#f3d698',0,4.35,7.72,2.43,.42);
  const minaret=group(p,7.33,0,-5.76);
  rod(minaret,0xc69682,0,9.51,0,1.04,19.02);
  for(let i=0;i<32;i++) rod(minaret,0xba816c,0,10.27+i*.235,0,1.054,.058);
  for(const [y,r] of [[17.83,1.14],[18.12,1.31],[18.37,1.47],[19.25,1.44],[21.12,.94]])
    rod(minaret,0x77665c,0,y,0,r,.21);
  for(let i=0;i<24;i++) rod(minaret,iron,1.38*Math.sin(i*tau/24),18.8,1.38*Math.cos(i*tau/24),.034,.86);
  rod(minaret,0xe1cabe,0,19.9,0,.8,2.6);
  shape(minaret,cone,0x46505b,0,23.38,0,2.15,4.56,2.15);
  rod(minaret,0xe4be6e,0,25.99,0,.053,1.15);
  oval(minaret,0xe4be6e,0,25.92,0,.29,.3,.29);
}

function halkevi(){
  // The long entrance wing faces the tram. The rounded stairwell faces the gulf.
  const p=group(town,65.6,0,-13,-pi/2);
  const wall=0xeee4cf,trim=0xe2d0ae,frame=0x463d36;
  const glass=0x3e535a;
  block(65.6,-13,12.6,29,11);
  coastBlocks.push({x:65.6,z:-13,w:12.6,d:29});
  box(p,wall,0,4.76,1.98,29,9.52,8);
  box(p,wall,-9.86,4.76,-3.35,9.28,9.52,7.84);
  tiledRoof(p,0,9.7,1.98,29.95,8.86,1.39);
  tiledRoof(p,-9.86,9.68,-3.3,9.86,8.94,1.36);
  box(p,0xb6a68b,0,.29,6.07,29.15,.58,.28);
  for(let i=0;i<9;i++){
    const x=-12.7+i*3.14;
    if(i===5) continue;
    windowBand(p,x,2.23,6,1.65,2.91,2,frame,glass);
    windowBand(p,x,6.31,6,1.64,2.79,2,frame,glass);
  }
  for(const side of [-1,1]){
    const end=group(p,side*14.5,0,1.97,side*pi/2);
    for(const u of [-2.45,0,2.45]) {
      windowBand(end,u,6.16,0,1.33,2.8,2,frame,glass);
      rod(end,trim,u,2.22,.09,.53,.18).rotation.x=pi/2;
      rod(end,glass,u,2.22,.19,.38,.078).rotation.x=pi/2;
    }
  }
  const entry=group(p,2.99,0,6.05);
  box(entry,0x877557,0,4.5,.05,3.92,8.96,.16);
  windowBand(entry,0,2.45,.16,3.25,4.12,4,frame,glass);
  windowBand(entry,0,6.8,.19,3.28,3.63,3,frame,glass);
  box(entry,trim,0,4.51,.58,5.35,.24,1.21);
  for(const side of [-1,1]) box(entry,wall,side*2.38,2.22,1,.29,4.48,.29);
  lettering(entry,'HALKEVİ GENÇLİK MERKEZİ','#f8f2e7','#333536',0,4.54,1.21,5.78,.67);
  for(let i=0;i<4;i++) box(entry,0xc4bba9,0,.05+i*.096,1.25-i*.32,5.4,.1+i*.19,.52);
  panel(p,flagMap,-.84,6.76,6.33,2.49,1.66);
  const back=group(p,0,0,-2.02,pi);
  for(let i=0;i<6;i++){
    const x=-12.77+i*2.87;
    box(back,wall,x,2.16,1.87,.25,4.32,.25);
    for(const y of [2.1,6.49]) windowBand(back,x,y,.044,2.07,2.51,2,frame,glass);
  }
  box(back,trim,-5.6,4.41,1.08,17.58,.21,2.12);
  const rotunda=group(p,-9.86,0,-7.18);
  rod(rotunda,wall,0,4.47,0,3.3,8.94);
  for(let i=-4;i<=4;i++){
    const angle=pi+i*pi/9;
    const piece=group(rotunda,Math.sin(angle)*3.24,0,Math.cos(angle)*3.24,angle);
    for(let j=0;j<6;j++) box(piece,glass,0,1.39+j*1.26,.021,1.035,.79,.133);
    box(piece,wall,0,8.72,.02,1.19,.49,.28);
  }
  rod(rotunda,0x8e9997,0,9.02,0,3.51,.16);
  const tower=group(p,-5.87,0,2.6);
  box(tower,wall,0,9.37,0,2.12,18.74,2.22);
  for(const face of [0,pi/2,pi,-pi/2]){
    const g=group(tower,0,0,0,face);
    box(g,0x907561,0,14.62,1.13,.72,6.7,.082);
    for(let j=0;j<8;j++) box(g,cream,0,12+j*.77,1.19,.76,.12,.11);
  }
  for(let j=0;j<10;j++) box(tower,j%2?trim:0x9c8268,0,18.6+j*.29,0,2.49-j*.061,.22,2.5-j*.061);
  rod(tower,iron,0,22.28,0,.043,2.33);
}


function distantFront(p,width,height,index){
  const count=2+index%3;
  const step=width/count;
  for(let y=height-1.9;y>1.4;y-=3.12){
    for(let i=0;i<count;i++){
      const x=step*(i+.5)-width/2;
      const w=step*(index%2?.68:.9);
      shape(p,paneGeometry,0x516979,x,y,.045,w,1.82,.118);
      box(p,cream,x,y,.12,.068,1.82,.056);
      box(p,cream,x,y-.91,.08,w+.15,.11,.28);
    }
    if(index%3===0) box(p,cream,0,y-1.36,.22,width,.22,.63);
  }
  box(p,0xe0cfb9,0,height,-4.83,width+.12,.24,10.65);
  if(index%2) tiledRoof(p,0,height+.19,-4.83,width+.25,10.8,1.54);
  else box(p,0xc3b7a8,1,height+.94,-4.26,width*.58,1.89,4.8);
}

// Shorter commercial strips and apartments around the tram tracks.
function tramBlock(x,z,w,d,h,color,name){
  const floors=Math.max(1,Math.round((h-3.7)/3));
  const height=3.82+floors*3.05;
  const kind=Math.abs(Math.floor(z/7))%5;
  block(x,z,w,d,height);
  coastBlocks.push({x,z,w,d});
  box(town,color,x,height/2,z,w,height,d);
  const roof=group(town,x,height,z,pi/2);
  if(kind===0||kind===3) tiledRoof(roof,0,.1,0,d+.6,w+.82,1.7);
  else {
    box(roof,0xe1d8c6,0,.13,0,d+.38,.26,w+.35);
    box(roof,color,d*.15,.89,-1,d*.42,1.78,4.5);
  }
  for(const side of [-1,1]){
    const face=group(town,x+side*w/2,0,z,side*pi/2);
    const bays=Math.max(2,Math.round(d/(kind===2?5.8:3.64)));
    const step=d/bays;
    for(let i=0;i<bays;i++){
      const u=step*(i+.5)-d/2;
      windowBand(face,u,1.67,0,step-.32,2.96,3,iron,0x395363,false);
      if(kind===1) box(face,cream,u-step*.5,1.83,.13,.31,3.66,.47);
      for(let j=0;j<floors;j++){
        const y=5.38+j*3.05;
        const projection=kind===2 && i%2===0?.69:0;
        if(projection) box(face,color,u,y,.33,step,3.05,.691);
        windowBand(face,u,y,projection,step-(kind===0?.92:.43),kind===1?2.26:1.79,
          kind===2?4:3,kind===3?0x594438:cream,kind===1?0x324955:0x647e87);
        if(kind===3 && i%3===1) balcony(face,u,y-1.42,step-.28,color,true);
        if(kind===4 && (i+j)%4===0) airUnit(face,u,y-1.21,.12);
      }
      if(kind===1) box(face,0x456d76,u-step*.5,3.8+floors*1.525,.22,.24,floors*3.05,.54);
    }
    for(let i=0;i<floors;i++) box(face,cream,0,3.81+i*3.05,.046,d,.14,.32);
    box(face,iron,0,3.39,.18,d-.12,.64,.43);
    if(name) lettering(face,name,'#193e4a','#ffefcd',0,3.39,.41,Math.min(d-.25,8.5),.65);
    if(kind===0||kind===3) box(face,kind===0?0x8b3930:0x17574f,0,2.96,.66,d-.26,.12,1.26).rotation.x=.28;
    const end=group(town,x,0,z+side*d/2,side>0?0:pi);
    for(let j=0;j<=floors;j++) for(const offset of [-3.46,0,3.46])
      windowBand(end,offset,j?2.33+j*3.05:1.79,0,2.48,j?1.75:2.62,2,cream,0x5f737c);
  }
}

