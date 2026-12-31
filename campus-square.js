'use strict';

// Positions use the campus survey grid. The bank and library keep their mapped footprints.
function campusSquare(buildings,point){
 const library=buildings.find(b=>b.id===298540231);
 const entry=library.r[0][17],left=library.r[0][16],right=library.r[0][18];
 const dx=right[0]-left[0],dz=right[1]-left[1],length=Math.hypot(dx,dz);
 library.door=[17,...entry,dz/length,-dx/length];
 library.go=[entry[0]+dz/length*7,entry[1]-dx/length*7];

 const bank=buildings.find(b=>b.id===702394846);
 const face=boulevardEdge(bank,0);
 bank.door=[0,...face.at(1,0),face.nx,face.nz];
 bank.go=face.at(1,5.4);
 bank.alias='Ziraat Bankası KOÜ Şubesi ATM Bankkart';
 const kiosk={id:'cigkofte',n:'Çiğköfte Büfesi',alias:'çiğ köfte çiğköfteci ŞOK Mediko',k:'retail',
  c:point([556.5,228]),h:3.55,src:'estimate',
  r:[[[554,225],[559,225],[559,231],[554,231]].map(point)]};
 const front=boulevardEdge(kiosk,3);
 kiosk.door=[3,front.x,front.z,front.nx,front.nz];
 kiosk.go=front.at(0,5.8);
 buildings.push(kiosk);

 const {x,z,axis}=World.amphitheatre,center=point([x,z]);
 for(const b of [library,bank,kiosk])b.nearEntrance=true;
 const arena={id:'amfi',n:'Açık Hava Amfisi',alias:'sinema tv amfi tiyatro kolezyum mühendislik eğitim',
  k:'poi',c:center,go:[center[0]+13*Math.sin(axis),center[1]+13*Math.cos(axis)],view:axis};
 function reserve(x,z){
  return Math.hypot(x-center[0],z-center[1])<21.5||
   Math.hypot(x-kiosk.c[0],z-kiosk.c[1])<7.2||
   Math.hypot(x-entry[0],z-entry[1])<11||Math.hypot(x-bank.go[0],z-bank.go[1])<9;
 }
 const inner=8.4,rows=9,depth=1.24,rise=.36,outer=inner+rows*depth;
 const arc=1.04,segments=48,step=2*arc/segments;
 const panel=2*(outer+.04)*Math.tan(step/2)+.013;
 const aisle=j=>j===0||j===47||j===15||j===16||j===31||j===32;
 const polar=(r,a)=>[center[0]+r*Math.sin(axis+a),center[1]+r*Math.cos(axis+a)];
 function height(x,z,ground,level){
  const a=x-center[0],b=z-center[1];
  if(Math.abs(a)>outer||Math.abs(b)>outer)return ground;
  const r=Math.hypot(a,b);
  if(r<inner)return level;
  const angle=Math.atan2(a,b)-axis;
  const column=Math.floor((Math.atan2(Math.sin(angle),Math.cos(angle))+arc)/step);
  if(column<0||column>=segments||r>=outer)return ground;
  const subdivisions=aisle(column)?2:1;
  return level+(1+Math.floor((r-inner)*subdivisions/depth))*rise/subdivisions;
 }
 function drawMap(c){
  c.save();
  c.lineWidth=.82;
  for(let i=0;i<rows;i++){
   c.strokeStyle=i%2?'#aa876d':'#e3d2b5';c.beginPath();
   for(let j=0;j<=segments;j++)c.lineTo(...polar(inner+(i+.5)*depth,-arc+j*step));
   c.stroke();
  }
  c.restore();
 }
 function build({T,scene,part,obstacle,level,geometry}){
  // A single coloured mesh contains the curved masonry, seats and four stair aisles.
  const positions=[],colors=[];
  function quad(a,b,c,d,color){
   positions.push(...a,...c,...b,...a,...d,...c);
   const tint=new T.Color(color);
   for(let i=0;i<6;i++)colors.push(tint.r,tint.g,tint.b);
  }
  function vertex(r,a,y){
   const [x,z]=polar(r,a);
   return [x,y+level,z];
  }
  function slab(r,R,a,b,y,base,top,side){
   const p=vertex(r,a,y),q=vertex(r,b,y),u=vertex(R,b,y),v=vertex(R,a,y);
   quad(p,q,u,v,top);
   quad(p,vertex(r,a,base),vertex(r,b,base),q,side);
   quad(v,u,vertex(R,b,base),vertex(R,a,base),side);
   quad(p,v,vertex(R,a,base),vertex(r,a,base),side);
   quad(q,vertex(r,b,base),vertex(R,b,base),u,side);
  }
  for(let i=0;i<72;i++){
   const a=i*Math.PI/36,b=a+Math.PI/36;
   slab(0,5.8,a,b,0,-.10,0xd4b490,0xb39879);
   slab(5.8,6.03,a,b,0,-.10,0xa25a39,0xb39879);
   slab(6.03,inner,a,b,0,-.10,0xe1d5be,0xb39879);
  }
  for(let j=0;j<segments;j++){
   const a=-arc+j*step,b=a+step;
   for(let i=0;i<rows;i++){
    const r=inner+depth*i,y=(i+1)*rise;
    if(aisle(j)){
     slab(r,r+depth/2,a,b,y-rise/2,-.14,0xb9b0a2,0x796e63);
     slab(r+depth/2,r+depth,a,b,y,-.14,0xc6baab,0x796e63);
    }else{
     slab(r,r+depth,a,b,y-.045,-.14,0xcab9a0,0xa58a73);
     slab(r,r+depth,a+.001,b-.001,y,y-.05,(i+j)%3?0xe2d4bb:0xd9c6a8,0xf5e6ca);
     slab(r+.07,r+.48,a+.003,b-.003,y+.033,y, (i+j)%3?0xad693e:0xb37347,0x79492e);
    }
   }
   // Keep the retaining wall solid at the back, with open access from the stage.
   const [x,z]=polar(outer+.04,(a+b)/2);
   const tangent=axis+(a+b)/2;
   part(x,level+rows*rise/2-.08,z,panel,rows*rise+.3,.22,0x9e8269,tangent);
   obstacle(x,z,panel,.22,tangent);
   if(j%2===0)part(x,level+rows*rise+.5,z,.065,1.04,.065,0x284744,tangent);
   for(const h of [.5,.98])part(x,level+rows*rise+h,z,panel,.059,.055,0x284744,tangent);
  }
  // Stepped end walls follow the outside aisles. Block entry through their vertical faces.
  for(const side of [-1,1]){
   const angle=axis+side*arc;
   const [x,z]=polar((inner+outer)/2,side*arc);
   obstacle(x,z,.115,outer-inner,angle);
   for(let j=0;j<rows*2;j++){
    const r=inner+(j+.5)*depth/2,y=level+(j+1)*rise/2;
    const [px,pz]=polar(r,side*arc);
    part(px,y+.024,pz,.17,.083,depth/2+.005,0xf1e2c8,angle);
    if(j%3===0||j===17)part(px,y+.46,pz,.055,.96,.055,0x284744,angle);
    for(const h of [.47,.93])part(px,y+h,pz,.057,.056,Math.hypot(depth,rise)/2+.02,0x284744,angle,undefined,-Math.atan(rise/depth));
    if(j<3)continue;
    const u=px+side*.66*Math.cos(angle),v=pz-side*.66*Math.sin(angle);
    part(u,level+.32,v,.86,.79+.15*Math.sin(j),.84,j%2?0x476d3d:0x6d8b42,angle,geometry.crown);
    if(j%2===0)part(u,level+.706,v,.25,.186,.25,0xebae68,angle,geometry.crown);
   }
  }
  // Use the same row edges and angular divisions as the timber seat strips.
  // The nearest two or three columns are sufficient even on the front row.
  arena.findSeat=(x,z,others)=>{
   const dx=x-center[0],dz=z-center[1],r=Math.hypot(dx,dz);
   if(r<inner-.45||r>=outer)return null;
   const a=Math.atan2(dx,dz)-axis;
   const j=Math.floor((Math.atan2(Math.sin(a),Math.cos(a))+arc)/step);
   if(j<0||j>=segments||aisle(j))return null;
   let best=null,distance=1.32;
   const row=Math.max(0,Math.floor((r-inner)/depth));
   for(let i=row;i<=Math.min(rows-1,row+1);i++)for(let c=Math.max(1,j-3);c<=Math.min(segments-2,j+3);c++){
    if(aisle(c))continue;
    const [u,v]=polar(inner+i*depth+.25,-arc+(c+.5)*step);
    const dist=Math.hypot(u-x,v-z);
    if(dist>=distance||arena.audience.some(([a,b])=>Math.hypot(a-u,b-v)<.75)||
       others.some(p=>p.sitting&&Math.hypot(p.x-u,p.z-v)<.75))continue;
    distance=dist;best=[u,v];
   }
   return best;
  };
  // Small groups of students face the centre from the front edge of the seats.
  arena.audience=[[1,7],[1,9],[3,23],[3,25],[6,12],[5,35],[5,37],[7,28]].map(([i,j])=>{
   const a=-arc+(j+.5)*step;
   return [...polar(inner+i*depth+.25,a),axis+Math.PI+Math.atan2((inner+i*depth)*Math.sin(a),8.65+(inner+i*depth)*Math.cos(a))];
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const stone=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  stone.userData.skipCast=true;
  stone.receiveShadow=true;scene.add(stone);
 }
 return {arena,reserve,height,drawMap,build};
}

// All dimensions below are local metres from the selected wall.
function squareFacade(b,edge,part,board,base){
 const face=boulevardEdge(b,edge);
 const {angle,at}=face;
 function box(u,h,v,w,height,d,color,geo,tilt){
  const [x,z]=at(u,v);
  return part(x,base+h,z,w,height,d,color,angle,geo,tilt);
 }
 function sign(text,u,h,v,w,size,bg,fg='#fffaf1'){
  const [x,z]=at(u,v);
  return board(text,x,base+h,z,w,angle,bg,fg,size);
 }
 return {...face,box,sign};
}

function buildCigkofte({b,part,board,geometry,alt,obstacle}){
 const base=alt(...b.c);
 const {box,sign,at,angle}=squareFacade(b,3,part,board,base);
 const brick=0x9f3826,clay=0xcc5f35,cream=0xffe9b8,oak=0xb37848,iron=0x263734;
 // Cedar wall panels, corrugated orange roof and a vent with a rain cap.
 box(0,1.31,-1.83,4.31,2.88,3.48,brick);
 for(const s of [-1,1]){
  for(let i=0;i<18;i++)box(s*2.16,1.29,-.1-i*.2,.08,2.69,.183,i%2?oak:0x9c643a);
  for(const v of [0,-3.57])box(s*2.14,1.35,v,.14,2.81,.14,iron);
  box(s*2.18,1.65,-1.9,.068,1.19,1.59,iron);
  box(s*2.23,1.65,-1.9,.055,1.02,1.44,0x446773);
  for(const v of [-2.21,-1.61])box(s*2.26,1.65,v,.07,1.07,.045,cream);
 }
 box(0,2.81,-1.78,4.87,.23,4.16,iron);
 for(const s of [-1,1]){
  box(0,3.18,-1.78+s*1.04,4.88,.15,2.21,clay,undefined,s*.278);
  for(let i=-13;i<=13;i++)box(i*.18,3.26,-1.78+s*1.04,.044,.052,2.21,0xee8c54,undefined,s*.278);
 }
 box(0,3.54,-1.78,4.94,.115,.19,brick);
 box(1.46,3.48,-2.56,.31,.76,.31,0x838a87,geometry.column);
 box(1.46,3.89,-2.56,.44,.11,.44,iron,geometry.column);
 // Recessed service window, tiled counter and ingredient trays behind glass.
 box(0,1.46,-.053,4.19,2.48,.12,iron);
 for(let j=-10;j<=10;j++)box(j*.194,.46,.034,.18,.93,.112,j%2?oak:0x90542f);
 box(-.34,1.69,.035,2.92,1.33,.047,0x30474a);
 for(const u of [-1.85,-.3,1.16,2])box(u,1.7,.116,.086,1.44,.122,cream);
 box(0,.99,.29,4.37,.105,.73,0xe5d3b0);
 box(0,.92,.57,4.27,.082,.085,brick);
 for(let i=0;i<6;i++){
  const u=-1.56+i*.418;
  box(u,1.09,.289,.39,.085,.37,0xcbd0c4);
  for(let k=-1;k<=1;k++)box(u+.081*k,1.161,.292,.163,.13,.246,
   [0x74a33e,0xb33821,0xac4c28,0x912f1c,0xe9cb53,0x517f37][i],geometry.crown);
 }
 for(const u of [-1.82,.83])box(u,1.32,.48,.038,.59,.052,0xcdd9d3);
 box(-.49,1.59,.34,2.73,.045,.38,0xbbd1cd);
 box(1.57,1.73,.125,.744,1.13,.04,brick);
 for(const [i,label] of ['DÜRÜM','PORSİYON','AYRAN'].entries())sign(label,1.57,2.02-i*.28,.157,.7,.19,'#892e22');
 for(let j=-3;j<=3;j++)box(j*.47,2.33,.27,.32,.055,.18,0xffe5a0);
 for(let j=-8;j<=8;j++){
  const c=j%2?cream:brick;
  box(j*.278,2.58,.65,.28,.092,1.31,c,undefined,.224);
  box(j*.278,2.37,1.268,.279,.19,.057,c);
 }
 box(0,3.15,.471,4.42,.705,.124,brick);
 box(0,3.53,.47,4.5,.077,.21,cream);
 sign('ÇİĞKÖFTE',0,3.15,.538,4.31,.65,'#a0291c');
 obstacle(...at(0,.29),4.32,.67,angle);
 for(const s of [-1,1]){
  const u=s*2.78;
  box(u,.235,.36,.64,.52,.64,0x955437,geometry.column);
  box(u,.52,.36,.72,.086,.72,0xce8154,geometry.column);
  for(let j=0;j<5;j++)box(u+Math.sin(j*3)*.16,.76,.36+.16*Math.cos(j*3),.52,.55+j*.07,.49,j%2?0x638338:0x387044,geometry.crown);
  obstacle(...at(u,.36),.68,.68,angle,'round');
 }
}

function buildZiraat({b,part,board,alt,top,obstacle}){
 const base=alt(...b.go),roof=top-base;
 const red=0xc71928,white=0xf2f0e9,frame=0x324452;
 for(let edge=0;edge<6;edge++){
  const {width,box,sign}=squareFacade(b,edge,part,board,base);
  box(0,roof/2-.36,.047,width,roof+.79,.115,white);
  box(0,roof-.15,.14,width+.04,.21,.23,red);
  box(0,3.29,.177,width+.08,.84,.3,red);
  const count=Math.max(2,Math.round(width/1.34)),unit=width/count;
  box(0,roof-1.22,.285,width,.098,.163,white);
  for(let i=0;i<count;i++){
   const u=(i+.5)*unit-width*.5;
   if(edge!==0){
    box(u,1.49,.138,unit-.073,2.63,.095,frame);
    box(u,1.53,.202,unit-.139,2.39,.039,i%3===0?0x3b606f:0x507783);
    box(u,1.15,.238,unit-.06,.082,.024,red);
    box(u,.35,.225,unit-.06,.33,.048,0xadafaa);
   }
   box(u,(roof+3.44)/2,.157,unit-.12,roof-4.42,.11,frame);
   box(u,(roof+3.44)/2,.23,unit-.239,roof-4.55,.06,0x4a717e);
   box(u,(roof+3.44)/2,.27,.05,roof-4.5,.05,white);
   box(u,3.88,.22,unit-.02,.08,.34,0xa3aba6);
  }
  if(edge===0){
   for(let j=0;j<3;j++)box(-2.14+j*.39,2.122,.268,.27,.4,.04,j===1?red:white);
  }
  if(edge<=1)sign('Ziraat Bankası',0,3.29,.341,width-.18,.82,'#c71928','#ffffff');
 }
 const {box,at,angle,sign}=squareFacade(b,0,part,board,base);
 box(0,1.44,.142,7.43,2.89,.092,frame);
 for(let i=0;i<3;i++){
  const u=-3.04+1.13*i;
  box(u,1.48,.206,1.073,2.59,.061,0x436977);
  box(u,1.11,.244,1.069,.129,.029,red);
  box(u,.69,.244,1.069,.68,.029,0x95a7a6);
 }
 for(const s of [-1,1]){
  box(1+s*.528,1.39,.24,1.01,2.77,.113,white);
  box(1+s*.528,1.39,.307,.92,2.615,.05,0x31515e);
  box(1+s*.123,1.28,.405,.043,.75,.071,white);
  box(1+s*.528,1.11,.343,.92,.13,.025,red);
 }
 box(1,2.84,.85,2.89,.143,1.52,frame);
 box(1,2.858,1.61,2.91,.099,.036,red);
 for(let i=-2;i<=2;i++)box(1+i*.52,2.76,1.37,.24,.034,.116,0xffefc6);
 box(1,.021,.84,2.59,.075,1.39,0xadafa7);
 // Recessed ATM, card reader, receipt and cash slots.
 box(2.935,1.32,.383,1.449,2.67,.556,red);
 sign('ATM',2.94,2.35,.677,1.39,.386,'#c71928');
 box(2.94,1.165,.658,1.051,1.78,.175,0xb8bcbc);
 box(2.94,1.53,.756,.795,.589,.077,frame);
 box(2.94,1.53,.798,.678,.478,.033,0x6fc2d3);
 box(2.94,1.135,.825,.896,.082,.289,frame);
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)box(2.84+i*.095,1.18,.79+j*.049,.069,.019,.032,white);
 box(2.94,.806,.757,.632,.073,.039,frame);
 box(3.335,1.202,.759,.149,.04,.051,0x71db7a);
 obstacle(...at(2.94,.44),1.44,.92,angle);
 sign('KOCAELİ ÜNİVERSİTESİ ŞUBESİ',-1.77,2.42,.264,3.37,.387,'#263f4b');
}
