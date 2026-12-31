'use strict';
// Local axes point east and south. Local coordinates are independent of the city scene.
const Sekapark=(()=>{
 const {k,point:world,east,south,x:worldX,z:worldZ}=SekaSpace;
 const shore=[[-80,-10],[-42,-7],[-20,-25],[4,-34],[34,-32],[52,-26],[64,-10],[80,-9],[89,3],[99,4],[110,4],[136,9],[174,19],[189,28],[208,35],[228,37],[253,36],[276,31],[296,31],[320,38],[337,36],[360,18],[379,13],[416,13],[435,6],[447,-5],[455,3],[480,4],[508,1],[540,-2],[576,-4],[626,-8],[666,-19],[675,-40],[699,-47],[734,-58],[759,-71],[791,-82],[819,-88],[845,-89],[858,-88]];
 const edge=u=>{
  let i=1;while(i<shore.length-1&&shore[i][0]<u)i++;
  const [a,b]=shore[i-1],[x,y]=shore[i];return b+(y-b)*(u-a)/(x-a);
 };
 const {hill,courts:play}=SekaOutdoors;
 const promenade=x=>edge(x)-SekaOutdoors.setback(x);
 const decks=[[504,0,6,28],[538,-3,6,29],[630,-10,3.6,24],[666,-25,6.2,35],[742,-65,5,48],[63,-15,7,13]];
 const venues=[
 [720,-64,'Mahal Plus'],[635,-23,'Secafe Sekapark'],[550,-51,'Seka Park Otel'],[500,-40,'Mir İskele'],[468,-16,'Monte Air'],[518,-7,'Çaymak Dondurma'],[33,-48,'Maide'],[624,-116,'SEKA Kâğıt Müzesi'],[600,-116,'Kocaeli Bilim Merkezi'],[207,-78,'Kocaeli Kongre Merkezi'],[279,-15,'Uçurtma Tepesi'],[231,-17,'İzmit Skate Park'],...SekaTransit.stations.map(([x,n])=>[x,SekaTransit.stopZ(x),n+' Tramvay']),[816,-96,'Sekapark Balıkçılar'],[526,-97,'Mevlevi Evi'],[131,-13,'Seka Bahçe']];
 const stops=[[466,-3,'Sekapark · Kafeler'],[612,-101,'SEKA · Bilim ve Kâğıt'],[279,25,'Uçurtma Tepesi'],[720,-56,'Mahal Plus'],[634,-12,'Secafe'],[550,-42,'Seka Park Otel'],[29,-38,'Maide'],[210,-62,'Kongre Merkezi'],[812,-96,'Balıkçılar'],[498,-29,'Mir İskele'],[242,-12,'Skate Park'],[527,-90,'Mevlevi Evi'],[518,-7,'Çaymak Dondurma'],[131,-4,'Seka Bahçe'],[249,-51,'Spor Tesisleri'],[364,-6,'Plaj Voleybolu'],[282,25,'Kumsal ve İskele'],[399,-34,'Basketbol'],[70,-155,'Eğitim Kampüsü'],[405,-105,'SEKA Devlet Hastanesi'],[705,-103,'Sekapark Tramvay'],[186,-28,'Batı Otoparkı'],[232,-132,'Kongre Tramvay']];
 const firstPlace=stops.length;
 stops.push(...SekaPlaces.stops,...SekaExplore.stops);
 const toWorld=i=>[...world(...stops[i]),i>=firstPlace?stops[i][3]:(i===8||i===16)?-pi/2:i===10?2.78:i>=18?(i===20?1.04:i===18?-.89:-pi/2):i===17?1.22:i===15?-1.02:i===2?1.38:pi/2];
 function land(x,z){
  const u=east(z),v=south(x);
  if(u< -35||u>858||v<Math.max(-207,-121-(858-u)*2.2)||u>827&&v< -121)return false;
  if(SekaTransit.tracks(u,v)&&!SekaTransit.crossingAt(u,v))return false;
  return v<=edge(u)-.3||SekaWaterfront.onSpur(u,v)||SekaOutdoors.onPier(u,v)||decks.some(([a,b,w,d])=>Math.abs(u-a)<w/2-.24&&v>b&&v<b+d-.2);
 }
 function drivable(x,z){
  const u=east(z),v=south(x);
  return land(x,z)&&!SekaTransit.tracks(u,v)&&v<=edge(u)-.45;
 }
 function vehicleStarts(p){
  const u=east(p.z),v=south(p.x),candidates=[];
  function add(a,b,angle){
   const [x,z]=world(a,b);
   if(drivable(x,z))candidates.push({x,z,angle,distance:Math.hypot(p.x-x,p.z-z)});
  }
  for(const distance of [0,2,4,7,12,18,25,34,48,65,90,130]){
   for(const a of [u-distance/k,u+distance/k]){
    const angle=Math.atan2(edge(a+2)-edge(a-2),-4);
    for(const b of [v,promenade(a)-4.6,promenade(a)-7.5,promenade(a)-13]){
     add(a,b,angle);
     add(a,b,angle+pi);
    }
   }
  }
  for(const [kind,points] of sekaWays){
   if(kind!=='road')continue;
   for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],du=c-a,dv=d-b;
    const length=Math.hypot(du,dv);
    if(length<2)continue;
    const t=clamp(((u-a)*du+(v-b)*dv)/(length*length),0,1);
    const angle=Math.atan2(dv,-du);
    if(Math.hypot(a+du*t-u,b+dv*t-v)>125)continue;
    add(a+du*t,b+dv*t,angle);
    add(a+du*t,b+dv*t,angle+pi);
   }
  }
  return candidates.sort((a,b)=>a.distance-b.distance);
 }
 function location(x,z){
  const u=east(z),v=south(x);
  const place=SekaPlaces.location(u,v);
  if(place)return place;
  if(u>159&&u<218&&v> -53&&v<1)return 'Batı Otoparkı';
  if(SekaWaterfront.onSpur(u,v))return 'Seyir İskelesi';
  if(SekaOutdoors.onPier(u,v))return 'Yay İskele';
  if(Math.abs(u-372)<15&&v> -9)return 'Sekapark Plaj Voleybolu';
  if(u>280&&u<396&&v>promenade(u)+1)return 'Sekapark Kumsalı';
  if(u>232&&u<270&&v<= -50&&v> -91)return 'Sekapark Spor Tesisleri';
  if(u>368&&u<415&&v< -33&&v> -54)return 'Basketbol Sahaları';
  if(Math.abs(u-612)<4&&Math.abs(v+105)<13)return 'SEKA · Bilim ve Kâğıt';
  if(Math.abs(u-231)<13&&Math.abs(v+17)<17)return 'İzmit Skate Park';
  if(Math.hypot(u-279,v+15)<42)return 'Uçurtma Tepesi';
  let n='Sekapark Sahili',d=28;
  for(const [a,b,name] of venues){
   const r=Math.hypot(u-a,v-b);if(r<d){n=name;d=r;}
  }
  return n;
 }
 // The ground, map and minimap share the same paths, including the spiral.
 const plaza=[[608,-110,85,23],[719,-60,40,19],[477,-18,66,30],[550,-53,57,23],[500,-35,31,19],[28,-53,48,30],[210,-75,84,29],[639,-20,30,19],[811,-98,77,16],[131,-13,33,26]];
 const pavementLine=Array.from({length:224},(_,i)=>{const x=-34+i*4;return [x,promenade(x)-4.5]});
 // Keep the paint on the seaward side of the Secafe tables.
 const cycleLane=pavementLine.map(([x,v])=>{
  const fade=Math.max(0,Math.min(1,(24-Math.abs(x-635))/12));
  return [x,v-2.9+fade*Math.max(0,-15.1-(v-2.9))];
 });
 function plan(c,mini=false){
  const stroke=(pts,w,color)=>{
   c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  c.lineJoin=c.lineCap='round';c.fillStyle=mini?'#99bd74':'#91b45d';c.fillRect(-90,-300,1075,500);
  SekaOutdoors.paint(c,mini,stroke);
  SekaPlaces.paint(c,mini,stroke);
  c.fillStyle='#b8b9ae';
  for(const [x,z,w,d] of plaza)c.fillRect(x-w/2,z-d/2,w,d);
  c.fillStyle='#bf9278';
  c.fillRect(224.7,-26,12.6,18);
  for(const v of [-26,-8]){c.beginPath();c.arc(231,v,6.3,0,tau);c.fill();}
  c.fillStyle='#91a8ad';c.beginPath();c.arc(234,-22.5,2.23,0,tau);c.fill();
  for(const [k,pts] of sekaWays){
   if(k==='parking'){c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.fillStyle='#989f9b';c.fill();continue;}
   if(k==='tram')continue;
   if(k==='rail'){stroke(pts,1.52,'#948d81');stroke(pts,1.16,'#6d6e69');stroke(pts,.85,'#a29c92');continue;}
   if(k==='road'){stroke(pts,5.4,'#dbd7c9');stroke(pts,4.55,'#636766');continue;}
   stroke(pts,k==='pedestrian'?3.2:2,k==='cycleway'?'#40999f':'#ddd4bc');
  }
  if(!mini)SekaWaterfront.plan(c,false);
  SekaTransit.paint(c,mini,stroke);
  for(const [x,z] of SekaExplore.docks){
   c.fillStyle=mini?'#008552':'#b5c7ad';c.fillRect(x-2.5,z-1.2,5,2.4);
  }
  stroke(pavementLine,8,'#e4d7bb');
  stroke(pavementLine.map(([x,v])=>[x,v+.4]),.17,'#b27a57');
  stroke(cycleLane,1.8,'#358e99');
  // Keep the cycle lane outside the cafe verandas.
  for(const [u,v,d] of [[635,-20,21],[720,-63,31],[468,-12,23],[518,-13,6],[29,-48,40]]){
   c.fillStyle='#d6cbb3';c.fillRect(u-d/2,v,d,4.3);
  }
  for(const [x,z,w,d,col,kind] of play){
   c.fillStyle=col;c.fillRect(x-w/2,z-d/2,w,d);
   if(!mini||kind==='volley')continue;
   c.strokeStyle='#fff8da';c.lineWidth=.16;c.strokeRect(x-w/2+.5,z-d/2+.5,w-1,d-1);
  }
  if(!mini){
   // Concentric stone bands in the science and paper museum forecourt.
   c.save();c.translate(612,-106.8);
   for(const [r,col] of [[7.9,'#9c8066'],[7.5,'#eedfc1'],[7,'#abb4aa'],[6.7,'#d1c6ae'],[3.2,'#927c61'],[2.9,'#ebdfca']]){
    c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=col;c.fill();
   }
   for(let j=0;j<16;j++){
    c.rotate(pi/8);
    stroke([[3.1,0],[6.8,0]],.18,'#a19986');
    if(j%2===0)stroke([[0,0],[j%4===0?2.7:1.6,0]],.35,'#857460');
   }
   c.restore();
   stroke(cycleLane.map(([x,v])=>[x,v+.84]),.18,'#f2ebd8');
   stroke(cycleLane.map(([x,v])=>[x,v-.84]),.18,'#f2ebd8');
  }
  if(mini){
   c.beginPath();for(const [x,y] of shore)c.lineTo(x,y);c.lineTo(939,-88);c.lineTo(939,180);c.lineTo(-80,180);c.fillStyle='#67b9ca';c.fill();
   SekaOutdoors.mapPiers(stroke);SekaWaterfront.plan(c,true);
   c.fillStyle='#c49d78';for(const [a,b,w,d] of decks)c.fillRect(a-w/2,b,w,d);
   for(const [x,z,w,d] of footprints)c.fillRect(x-w/2,z-d/2,w,d);
  }
 }
 const footprints=[[720,-68,30,9],[635,-23,19,6],[468,-16,22,9],[498,-41,17,7],[550,-55,31,8],[29,-54,39,12],[610,-134,106,32],[209,-91,70,21],[131,-15,20,9],[526,-98,12,7],[518,-14,5,3]];
 function terrain(p,detail){
  const res=lowPower?2:4;
  const tex=texture(1024*res,320*res,c=>{c.scale(res,res);c.translate(80,240);plan(c);detail.contactShadows(c)});
  const material=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide});
  // High frequency grass grain and staggered paving joints without bigger maps.
  material.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 uv0=vMapUv*vec2(1024.,320.)*${k.toFixed(6)};
    vec3 hash=fract(vec3(floor(uv0*35.),floor(uv0.y*11.))*.1031);
    hash+=dot(hash,hash.yzx+33.33);
    float grit=fract((hash.x+hash.y)*hash.z)-.5;
    float turf=step(diffuseColor.r*1.17,diffuseColor.g)*step(diffuseColor.b,diffuseColor.r);
    float sand=smoothstep(1.22,1.45,diffuseColor.g/max(.02,diffuseColor.b))*step(diffuseColor.g*1.11,diffuseColor.r)*step(.55,diffuseColor.r);
    float stone=(1.-sand)*(1.-turf)*step(diffuseColor.b*.92,diffuseColor.r)*smoothstep(.16,.36,diffuseColor.r);
    vec2 tile=uv0*vec2(1.28,2.56);
    vec2 aa=max(fwidth(tile),vec2(.002));
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 joint=abs(fract(tile+.5)-.5);
    vec2 mask=smoothstep(vec2(.0),aa+vec2(.018,.036),joint);
    float seam=(1.-min(mask.x,mask.y))*(1.-smoothstep(.03,.22,max(aa.x,aa.y)));
    vec3 key=fract(vec3(floor(tile).xyx)*.1031);
    key+=dot(key,key.yzx+33.33);
    float tint=fract((key.x+key.y)*key.z)-.5;
    float dither=grit*(.085+.31*turf+.26*sand)*(1.-smoothstep(.02,.11,fwidth(uv0.y)));
    diffuseColor.rgb*=1.+dither+stone*(tint*.135*(1.-smoothstep(.22,1.,aa.y))-.32*seam);
   `);
  };
  const xs=[-80,...shore.map(q=>q[0]),...Array.from({length:15},(_,i)=>231+i*.4),...Array.from({length:67},(_,i)=>246+i),...Array.from({length:42},(_,i)=>312+i*3),...Array.from({length:13},(_,i)=>109+i*3)].sort((a,b)=>a-b).filter((x,i,a)=>!i||x!==a[i-1]);
  const vertices=[],uv=[],faces=[];
  const rows=[-260,-200,-100,-62,-60,-58,-56,-54,...Array.from({length:74},(_,i)=>i-52),41],n=rows.length;
  xs.forEach((u,i)=>{
   const v=edge(u);
   rows.forEach((r,j)=>{
    const b=Math.min(r,v),k=i*n+j;
    vertices.push(u,hill(u,b),b);uv.push((u+80)/1024,1-(b+240)/320);
    if(i&&j)faces.push(k-n-1,k-n,k,k-n-1,k,k-1);
   });
  });
  const geo=new T.BufferGeometry();
  geo.setIndex(faces);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const ground=new T.Mesh(geo,material);ground.receiveShadow=true;p.add(ground);
 }
 function build(){
  const p=group(scene,worldX(0),0,worldZ(0),pi/2),actors=group(scene),things=[],crowd=[],decor=[];
  p.scale.set(k,1,k);
  p.userData.batchScale=k;
  // Preserve building silhouettes and sign aspect ratios. Small furniture stays life-size.
  const buildings=group(p);
  buildings.scale.y=k;
  function furnishing(x,z,y=0,angle=0){
   const q=group(p,x,y,z,angle);
   q.scale.set(1/k,1,1/k);
   return q;
  }
  actors.add(player.root);
  campusAvatar(false);
  const tent=new T.CylinderGeometry(.01,.5,1,4),rim=new T.TorusGeometry(.47,.052,5,16);
  const glass=0x386172,walnut=0x704530,amber=0xffd399;
  const solid=(x,z,w,d,h=3)=>{block(...world(x,z),d*k,w*k,h);things.push([x,z,w/2,d/2])};
  const free=(x,z,r)=>things.every(([a,b,w,d])=>Math.abs(x-a)>w+r||Math.abs(z-b)>d+r);
  const pane=(parent,x,y,z,w,h,tint=glass)=>shape(parent,paneGeometry,tint,x,y,z,w,h,.09);
  const text=(q,name,x,y,z,w,h,bg,fg='#fff4d8',font='bold 86px Arial')=>{
   const tex=texture(512,112,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font=font;c.textBaseline='middle';c.textAlign='center';
    c.scale(W*h/(w*H),1);c.fillText(name,H*w/h/2,H*.52,H*w/h*.94);
   });return panel(q,tex,x,y,z,w,h);
  };
  const buildingSolid=(x,z,w,d,h=3)=>solid(x,z,w,d,h*k);
  const detail=sekaDetail({p,buildings,furnishing,solid:buildingSolid,text,pane,rim,walnut,amber});
  function terrace(x,z){
   detail.shadeAt(x,z,1.65/k,.92/k,.47);
   const p=furnishing(x,z);
   solid(x,z,1.9/k,.95/k,1);
   x=z=0;
   rod(p,iron,x,.42,z,.065,.79);rod(p,wood,x,.81,z,.54,.09);
   for(const s of [-1,1]){
    const u=x+s*.77;
    for(const v of [-.19,.19]){
     box(p,iron,u+s*.19,.45,z+v,.05,.89,.05);
     box(p,iron,u-s*.19,.23,z+v,.05,.46,.05);
    }
    box(p,walnut,u,.46,z,.48,.085,.5);
    box(p,0xeec680,u,.525,z,.44,.061,.47);
    for(const y of [.72,.87])box(p,wood,u+s*.19,y,z,.068,.116,.5);
    rod(p,cream,x+s*.23,.87,z,.117,.022);
    rod(p,cream,x+s*.23,.951,z,.07,.15);
    rod(p,walnut,x+s*.23,1.029,z,.057,.008);
   }
  }
  function planterBox(q,x,z,w){
   detail.blooms(q,x,1.018,z,w,x>0?0xd45646:0xffb643);
   box(q,walnut,x,.31,z,w,.54,.64);
   for(let k=0;k<3;k++)box(q,wood,x,.13+k*.18,z+.33,w,.139,.035);
   for(let i=0;i<6;i++)lump(q,i%2?0x416f39:0x688442,x+w*(i-2.5)/6,.72,z,w/4,.64,.65);
  }
  function cafe(x,z,w,d,type,name,wall,trim,bg,fg){
   const q=group(buildings,x,0,z+d/2),a=w/2 ,door=type==='monte'?-w*.21:0;
   buildingSolid(x,z,w,d,4.6);
   box(q,wall,0,2,-d/2,w,4,d);
   box(q,trim,0,4.08,-d/2,w+.58,.19,d+.55);
   const n=Math.floor(w/2.3)|1,l=w/n;
   for(let i=0;i<n;i++){
    const u=(i+.5)*l-a,isDoor=Math.abs(u-door)<l*.51;
    box(q,iron,u,1.6,.04,l-.1,3.06,.1);
    box(q,trim,u,2.58,.18,l-.13,.09,.095);
    box(q,iron,u,1.49,.2,.069,2.83,.08);
    if(isDoor){
     box(q,cream,u,.07,.29,l,.13,.53);
    }else{
     for(let j=0;j<3;j++)box(q,trim,u,.43+j*.1,.24,l-.24,.047,.04);
     rod(q,amber,u,2.81,.21,.13,.17);
    }
    if(isDoor){
     for(const s of [-1,1]){
      box(q,0xcda76b,u+s*.145,1.19,.275,.041,.71,.075);
      box(q,trim,u+s*(l/2-.09),1.52,.23,.095,2.99,.21);
     }
     const menu=group(q,u+l*.8,0,.49,-.16);
     box(menu,wood,0,.71,0,.72,1.34,.1);
     box(menu,iron,0,.76,.062,.64,1.18,.075);
     text(menu,'MENÜ',0,1.18,.105,.56,.21,'#263c41');
     for(let j=0;j<6;j++)box(menu,j%2?cream:amber,-.025,.99-j*.12,.11,.39-j%3*.06,.025,.01);
     buildingSolid(x+u+l*.8,z+d/2+.49,.72,.18,1.4);
    }
    if(type==='monte'||type==='mahal'){
     for(const s of [-1,1])for(let j=0;j<11;j++){
      const shade=type==='monte'?[0xb3a38c,0x928a7e,0x9b8871]:[0x9d573f,0x743f31,0xa36249];
      box(q,shade[(i+j)%3],u+s*(l/2-.08),.16+j*.25,.23,.158,.235,.17);
     }
     const red=type==='monte'?0x9f3336:0x8c263c;
     box(q,red,u,2.99,.51,l-.04,.095,1.12).rotation.x=.26;
     box(q,red,u,2.76,1.03,l-.04,.23,.09);
     if(type==='mahal')for(let k=0;k<8;k++)oval(q,red,u+(k-3.5)*l/8,2.65,1.03,l/8,.115,.08);
    }
   }
   for(const s of [-1,1]){
    const side=group(q,s*a,0,-d/2,s*pi/2);
    for(let k=0;k<3;k++){
     const u=(k-1)*d/3;pane(side,u,1.65,.06,d/3-.19,2.64);
     box(side,iron,u,2.38,.15,d/3-.14,.065,.08);
    }
    for(let j=0;j<13;j++)box(q,j%3?wall:0xa89075,s*(a-.185),.14+j*.256,.29,.41,.239,.22);
   }
   box(q,trim,0,3.63,.18,w,.92,.39);
   const veranda=type==='secafe'||type==='mir';
   if(veranda)box(q,trim,0,3.56,3.03,w,.91,.17);
   if(type!=='monte')text(q,name,door,veranda?3.57:3.66,veranda?3.13:.39,Math.min(w*.86,10),.92,bg,fg,type==='mahal'?'72px Georgia':'bold 86px Arial');
   if(type==='monte'){
    for(let j=0;j<4;j++)box(q,walnut,0,3.26+j*.21,.38,w,.047,.01);
    box(q,iron,0,5.85,-d*.47,w*.93,.17,d*.94);
    for(let j=-4;j<=4;j++)box(q,walnut,j*w*.11,5,-.47,.15,1.75,.15);
    for(let j=0;j<4;j++)box(q,iron,0,4.25+j*.155,-.38,w*.92,.065,.09);
    for(const s of [-1,1]){
     planterBox(q,s*(a-4.7),.66,2.5);buildingSolid(x+s*(a-4.7),z+d/2+.66,2.5,.67,1);
    }
    text(q,'MONTE AIR',door,3.67,.435,7.8,.95,'#273033','#fffaf1','bold 101px Arial');
    rod(q,0x287b76,door-1.27,3.67,.48,.29,.04).rotation.x=pi/2;
    rod(q,cream,door-1.27,3.67,.51,.19,.04).rotation.x=pi/2;
   }else if(type==='mahal'){
    for(const s of [-1,1])box(q,0x466758,0,4.75,-d*.5+s*d*.25,w+.67,.19,d*.56).rotation.x=.26*s;
    for(let j=-5;j<=5;j++)box(q,0x354d42,j*2.9,4.75,-d*.25,.055,.27,d*.56).rotation.x=.26;
    for(const a of [-10.4,-5.2,0,5.2,10.4]){
     text(q,a===0?'mahal':'ANTİKKAPI',a,2.78,1.09,2.08,.211,'#8c263c');
     if(a){planterBox(q,a,.52,2.1);buildingSolid(x+a,z+d/2+.52,2.1,.65,1);}
    }
   }else if(type==='maide'){
    for(const s of [-1,1]){
     box(q,0xb58a59,9*s,3.27,.49,5,6.54,1);
     for(let j=-8;j<=8;j++)box(q,0xe3be87,9*s+j*.27,3.22,1.02,.044,6.44,.09);
     for(let j=0;j<17;j++)box(q,0x97714c,9*s,.19+j*.38,1,4.85,.047,.09);
     box(q,wood,15.5*s,4.44,0,7.9,2.46,.78);
    }
    box(q,trim,0,4.86,.11,13,2.2,.51);
    text(q,'Maide',0,4.93,.42,7,1.6,bg,fg,'italic bold 94px Georgia');
   }else if(veranda){
    // Oval wicker swings hang under the glass canopy at Secafe.
    if(type==='secafe')for(const u of [-5.4,5.4]){
     rod(q,iron,u,2.59,1.85,.022,.98);
     for(let j=-2;j<=2;j++){
      const r=shape(q,rim,0xb68041,u,1.42,1.85,1.27,1.84,.94);
      r.rotation.y=j*.48;
     }
     oval(q,0x9c3b35,u,.88,1.87,1.03,.26,.84);
     buildingSolid(x+u,z+d/2+1.85,1.05,1.02,2.42);
    }
    if(type==='mir')for(const side of [-1,1]){
     planterBox(q,side*4.25,2.77,2.24);
     buildingSolid(x+side*4.25,z+d/2+2.77,2.24,.71,1);
    }
    box(q,trim,0,3.1,1.55,w,.12,3.12);
    for(let j=0;j<=n;j++){
     box(q,trim,j*l-a,1.55,3,.091,3.1,.091);
     buildingSolid(x+j*l-a,z+d/2+3,.1,.1);
     if(j<n){
      box(q,walnut,(j+.5)*l-a,2.86,1.57,.05,.5,.05);
      oval(q,amber,(j+.5)*l-a,2.55,1.57,.25,.33,.25);
     }
    }
   }
   // A sheltered table and price board at the ice cream window.
  if(type==='ice'){
   for(let i=0;i<7;i++){
    const u=(i-3)*.67;
    box(q,i%2?cream:trim,u,2.88,.57,.66,.13,1.31).rotation.x=.18;
    box(q,i%2?cream:trim,u,2.67,1.19,.66,.24,.11);
   }
   box(q,cream,-1.45,.66,.54,1.76,1.06,.9);
   for(let j=0;j<4;j++)oval(q,[0xe4a090,0x88533e,0xf2e5c6,0x7ea056][j],-2+j*.39,1.2,.52,.34,.25,.59);
   buildingSolid(x-1.45,z+d/2+.54,1.76,.9,1.2);
  }
  if(type!=='ice')for(let j=-1;j<=1;j+=2){
    const u=x+j*(a-2.35),v=z+d/2+1.8;
    if(v>edge(u)-5.6)continue;
    terrace(u,v);
    if(type!=='secafe'&&type!=='mir'){
     rod(buildings,iron,u,1.43,v,.033,2.8);shape(buildings,cone,trim,u,2.84,v,3.15,.59,3.15);
    }
   }
   detail.cafe(q,x,z,w,d,type,n,l,door,trim);
  }
  function hotel(){
   const q=group(buildings,550,0,-51);buildingSolid(550,-55,31,8,11);
   box(q,0xce8865,0,5.22,-4,31,10.4,8);
   box(q,0x563c33,0,10.51,-4,31.8,.21,8.8);
   for(let i=-5;i<=5;i++){
    const u=i*2.74;
    for(const s of [-1,1])box(q,0xce8865,u+s*1.28,1.56,.14,.2,2.67,.09);
    box(q,cream,u,1.5,.16,.08,2.67,.09);
    for(const h of [4.94,8.33]){
     pane(q,u,h,.04,1.94,2.1);
     if(i>=0){
      box(q,0xc98061,u,h-1.16,.61,2.75,.77,1.23);
      box(q,0xcf8863,u+1.29,h,.65,.18,3.3,1.28);
      box(q,iron,u,h-.72,1.22,2.75,.085,.099);
     }else{
      for(const s of [-1,1])box(q,cream,u+s*.99,h,.13,.1,2.23,.11);
      box(q,cream,u,h-1.07,.15,2.19,.14,.24);
     }
    }
   }
   for(const x of [-9,-5]){
    box(q,0x9d5139,x,1.49,1,.36,2.93,2);buildingSolid(550+x,-50,.36,2);
   }
   box(q,iron,-7,3.14,1.12,5.48,.59,2.6);
   text(q,'SEKAPARK OTEL',-7,3.15,2.45,5.22,.57,'#30393f');
   text(q,'ANTİK KÖFTE',8.22,2.57,1.72,5.66,.43,'#893428');
   for(const u of [-12.3,-2.4]){
    planterBox(q,u,.61,3);buildingSolid(550+u,-50.39,3,.66,1);
   }
   for(let i=0;i<4;i++)terrace(552+3*i,-47.7);
   detail.hotel(q);
  }
  cafe(720,-68,30,9,'mahal','mahal plus',0x935b40,0x392d2a,'#392d2a','#fff2dc');
  cafe(635,-23,19,6,'secafe','SECAFE',0x544332,iron,'#29383b','#ffd682');
  cafe(468,-16,22,9,'monte','MONTE AIR',0x928671,iron,'#273033','#fffaf1');
  cafe(498,-41,17,7,'mir','MİR İSKELE',0xd4bc91,0x19585c,'#19585c','#fff9df');
  cafe(518,-14,5,3,'ice','Çaymak Dondurma',cream,0xa22d33,'#a22d33','#fffceb');
  cafe(29,-54,39,12,'maide','KAFE  &  RESTORAN',0xcf9252,0x343c3c,'#343c3c','#74e8e6');
  cafe(131,-15,20,9,'garden','SEKA BAHÇE',cream,0x356152,'#356152','#fff3cd');
  hotel();
 // Factory halls with high steel sash windows, clerestories and portico.
 function hall(x,z,w,d,h,wall,trim,brick=false){
  const q=group(buildings,x,0,z+d/2);
  buildingSolid(x,z,w,d,h);box(q,wall,0,h/2,-d/2,w,h,d);
  box(q,trim,0,h,-d/2,w+.46,.29,d+.52);
  for(const s of [-1,1]){
   box(q,trim,0,h+.84,-d/2+s*d/4,w+.47,.16,d*.51).rotation.x=s*Math.atan(3.2/d);
   const side=group(q,s*w/2,0,-d/2,s*pi/2);
   for(let u=-d/2+2;u<d/2-1;u+=3.8){
    pane(side,u,h*.53,.07,3.34,h*.62);box(side,cream,u,h*.57,.16,3.4,.12,.13);
    box(side,iron,u,h*.53,.17,.076,h*.63,.14);
   }
  }
  const n=Math.max(3,Math.round(w/4)),l=w/n;
  for(let i=0;i<n;i++){
   const u=(i+.5)*l-w/2;
   if((brick&&w>50&&Math.abs(u)<11)||(x===612&&Math.abs(u)<18))continue;
   box(q,wall,u-l/2,h/2,.2,.37,h,.45);
   box(q,iron,u,h*.49,.09,l-.74,h*.65,.14);
   pane(q,u,h*.49,.18,l-.96,h*.63);
   for(const s of [-1,1])box(q,iron,u+s*(l-.93)/6,h*.49,.26,.059,h*.63,.07);
   for(let j=0;j<4;j++)box(q,iron,u,h*(.31+j*.125),.28,l-.8,.06,.075);
   box(q,cream,u,h*.162,.22,l-.58,.15,.39);
  }
  box(q,wall,0,h*.9,.21,w,.29,.47);
  detail.hall(q,x,z,w,d,h,n,l,brick);
  return q;
 }
 const main=hall(612,-132,78,30,10.25,0xeaddb9,0x75897c);
 hall(561,-144,24,24,8,0xc8b693,0x66756e);
 hall(646,-164,29,36,13,0xcfcac0,0x829087);
 hall(599,-165,64,30,11.2,0xb5ada2,0x576664);
 const port=group(main,0,0,.47);
 box(port,cream,0,4.21,1.45,39,.44,3.4);
 for(let j=-5;j<=5;j++){
  const u=j*3.75;
  box(port,0xe2e1d9,u,2,2.71,.43,4,.42);buildingSolid(612+u,-113.82,.44,.42,4);
  if(j<5){
   pane(port,u+1.87,7.29,.09,3.68,1.81,0x34535a);
   box(port,cream,u+1.86,7.29,.19,.083,1.8,.12);
  }
 }
 box(port,0xeceadf,0,5.34,2.82,39,1.91,.62);
 text(port,'KÂĞIT MÜZESİ',12,5.32,3.15,12,1.38,'#edece4','#283a3e');
 text(port,'BİLİM MERKEZİ',-12,5.32,3.15,12,1.38,'#edece4','#283a3e');
 text(port,'SEKA',0,5.32,3.16,6.7,1.72,'#edece4','#244b56');
 text(port,'KOCAELİ BÜYÜKŞEHİR BELEDİYESİ    •    SEKA KÜLTÜR ALANI',0,9.18,.23,35,1.02,'#e9e7db','#293a43');
 panel(port,flagMap,0,7.41,.38,3.19,2.13);
 detail.museum(main,port);
 for(let j=0;j<2;j++){
  const h=26-6*j;
  shape(buildings,tapered,0x98533a,565+j*6,h/2,-160,3.5,h,3.5);
  for(let k=1;k<=5;k++)rod(buildings,iron,565+j*6,h*k/5,-160,1.73-k*.125,.19);
  rod(buildings,cream,662+j*7,4,-104,2.4,7.8);
  for(const y of [1,3.8,7.85])rod(buildings,0x66757b,662+j*7,y,-104,2.46,.17);
  buildingSolid(662+j*7,-104,4,4,8);
 }
 const congress=hall(206,-93,62,22,9,0xa05338,0x424a4c,true);
 hall(164,-97,20,21,8,0xa95e40,0x424a4c,true);
 hall(246,-91,14,10,7.4,0x985239,0x424a4c,true);
 box(congress,iron,0,4.55,.44,25,9.05,.35);
 box(congress,iron,0,4.71,2,26,.36,4);
 text(congress,'KOCAELİ KONGRE MERKEZİ',0,5.4,3.89,18,1.27,'#25363d');
 detail.congress(congress);
 for(const [x,z,n] of [[526,-98,'MEVLEVİ EVİ'],[510,-85,'AZERBAYCAN KÜLTÜR EVİ'],[540,-81,'KOÜ KÜLTÜR EVİ'],[490,-88,'KÜLTÜR EVİ'],[585,-83,'GAZİ AKÇA KOCA ANI EVİ'],[562,-87,'TÜRK SÜSLEME SANATLARI'],[338,-133,'THÖKÖLY İMRE ANI EVİ'],[580,-57,'DÜĞÜN SALONU']]){
  const q=group(buildings,x,0,z);
  const profile=detail.house(q,x,z);
  buildingSolid(x,z,11,6,4.8);box(q,profile.wall,0,2,0,11,4,6);
  for(const s of [-1,1])box(q,profile.roof,0,4.51,s*1.64,11.7,.25,3.63).rotation.x=s*.33;
  for(const u of [-4,-2,2,4]){
   box(q,walnut,u,1.93,3.05,1.23,1.88,.18);pane(q,u,1.93,3.17,1.04,1.7);
   box(q,cream,u,1.94,3.24,.07,1.78,.063);
  }
  box(q,wood,0,1.43,3.08,1.62,2.86,.2);text(q,n,0,3.44,[526,585,338].includes(x)?4.56:3.13,[510,540,490,562].includes(x)?2.32:5,.55,'#275965');
 }
 const mosque=group(buildings,484,0,-46);
 buildingSolid(484,-46,9,9,7);
 box(mosque,cream,0,2.15,0,9,4.3,9);oval(mosque,0x7d9492,0,4.18,0,8.9,5.55,8.9);
 rod(mosque,cream,-4.3,5,-4,.43,10);rod(mosque,white,-4.3,8,-4,.74,.42);shape(mosque,cone,0x476969,-4.3,11,-4,1.1,2.3,1.1);
 box(mosque,wood,0,1.4,4.51,1.86,2.8,.2);text(mosque,'SEKAPARK MESCİDİ',0,3.44,4.63,5,.59,'#21605f');
 for(let j=0;j<38;j++){
  const x=-32+j*24,z=-186+22*Math.sin(j*.7),h=rand(7,20);
  if(x>515&&x<680||SekaTransit.reserved(x,z,11))continue;
  const w=rand(15,23);
  box(buildings,pick([0xcdb097,0xe6ddc7,0xbc8470,0xc2bdb0]),x,h/2,z,w,h,14);
  buildingSolid(x,z,w,14,h);
  for(let y=2;y<h-1;y+=3)for(let i=-2;i<=2;i++)pane(buildings,x+i*2.9,y,z+7.07,1.84,1.49);
 }
 // Continue the distant shoreline beyond the playable ends without loading city blocks.
 for(const [u,v] of [[-80,-10],[858,-88]]){
  const direction=u<0?-1:1;
  box(p,0x87a85a,u+direction*130,-.55,(v-260)/2,260,1.1,260+v);
  box(p,0xb9aea0,u+direction*130,-.53,v,260,1.14,.42);
  for(let j=0;j<15;j++){
   const a=u+direction*(8+j*17),h=9+6*Math.sin(j*4);
   box(p,[0xccc1ae,0xb6c6bf,0xc6a99a][j%3],a,h/2,v-65-9*Math.sin(j),15,h,15);
   lump(p,0x507553,a,3.2,v-12-4*Math.cos(j),9,8,9);
  }
 }
 for(let v=-120;v<=-88;v+=2)rod(p,iron,858.5,.5,v,.05,1);
 for(const y of [.45,.97])box(p,iron,858.5,y,-104,.07,.07,32);
 const returnSign=group(p,858.6,0,-94,-pi/2);
 rod(returnSign,iron,0,1.35,0,.06,2.7);
 box(returnSign,0x145758,0,2.45,0,3,.87,.12);
 text(returnSign,'İZMİT ÇARŞI',0,2.6,.068,2.85,.42,'#145758');
 text(returnSign,'Harita (M) · Bölge seç',0,2.24,.068,2.85,.29,'#145758');
 function palmTree(x,z){
  detail.shadeAt(x,z,2.25,1.91);
  const h=rand(4.4,6.7)*k;
  rod(p,0x865b3c,x,h/2,z,.168,h);
  for(let j=0;j<8;j++){
   const a=j*pi/4,g=group(p,x,h,z,a);
   lump(g,j%2?0x497733:0x749438,1,.08,0,2.45,.29,.69).rotation.z=j%2?.38:-.21;
   lump(g,0x4f7837,1.94,j%2?.19:-.6,0,1.1,.2,.38).rotation.z=-.67;
  }
  solid(x,z,.33,.33,h);
 }
 function seat(x,z){
  const p=furnishing(x,z);
  detail.shadeAt(x,z,1.6/k,.67/k,.46);
  solid(x,z,1.92/k,.62/k,1);
  x=z=0;
  for(let j=0;j<4;j++)box(p,0xbf7948,x,.51,z+(j-1.5)*.14,1.92,.081,.12);
  for(const y of [.77,.98])box(p,wood,x,y,z-.32,1.92,.17,.068);
  for(const a of [-.76,.76]){
   box(p,iron,x+a,.53,z-.35,.075,1.03,.078);box(p,iron,x+a,.25,z,.1,.5,.5);
  }
 }
 for(let i=0;i<shore.length-1;i++){
  const [a,b]=shore[i],[x,z]=shore[i+1],len=Math.hypot(x-a,z-b);
  box(p,0xb9aea0,(x+a)/2,-.53,(z+b)/2,len+.12,1.14,.42).rotation.y=-Math.atan2(z-b,x-a);
 }
 for(const [x,z,w,d] of decks){
  detail.jetty(x,z,w,d);
  box(p,walnut,x,-.2,z+d/2,w,.39,d);
  const n=Math.ceil(d/.41);
  for(let j=0;j<n;j++)box(p,j%3?0xb88a5c:0xc2986c,x,.013,z+(j+.5)*d/n,w,.059,d/n-.013);
  for(const s of [-1,1]){
   const join=x===666&&s>0;
   for(let j=1;j<=d;j+=2)if(!join||Math.abs(z+j+2)>1)rod(p,iron,x+s*(w/2-.1),.18,z+j,.065,1.81);
   for(const y of [.47,1.04])for(const [a,b] of join?[[z,-3.1],[-.9,z+d]]:[[z,z+d]])
    box(p,iron,x+s*(w/2-.1),y,(a+b)/2,.065,.075,b-a);
  }
 }
 const exterior=group(scene);
 SekaWaterfront.build({p,solid,text,furnishing,rim,shadeAt:detail.shadeAt});
 scene.userData.explore=SekaExplore.setup({text,rim,exterior});
 SekaPlaces.build({furnishing,solid,text,rim,shadeAt:detail.shadeAt});
 for(let x=-29,i=0;x<854;x+=9,i++){
  const z=promenade(x);
  if(decks.some(([a,b,w])=>Math.abs(a-x)<w/2+1.2))continue;
  if(x>=266&&x<=400&&i%2!==0)continue;
  if(i%2===0){
   if(Math.abs(x-367)<4)continue;
   rod(p,iron,x,2.08,z-1,.068,4.15);rod(p,iron,x,4.17,z-1,.35,.12);rod(p,cream,x,4.05,z-1,.25,.16);
   solid(x,z-1,.14,.14,4.1);
  }else if(free(x,z-1.3,1.4))seat(x,z-1.3);
  if(!stops.some(([a,b])=>Math.abs(x-a)<6&&Math.abs(z-9.8-b)<15)&&hill(x,z-9.8)<.04&&free(x,z-9.8,.65)&&Math.hypot(x-279,z-9.8+15)>35)palmTree(x,z-9.8);
 }
 for(let j=0;j<18;j++){
  const x=759+j*5.32,z=edge(x)+6+Math.sin(j)*1.8;
  const q=furnishing(x,z,-.25,rand(-.26,.24));
  oval(q,pick([0xc64b34,0x1f5365,0x227779]),0,.02,0,2.79,1.15,7.1);
  oval(q,white,0,.34,0,2.86,.67,7.18);
  box(q,cream,0,.97,.2,1.9,1.14,2.83);
  box(q,glass,0,1.26,.2,1.97,.45,2.96);box(q,white,0,1.62,.2,2.19,.18,3.2);
  rod(q,iron,.38,2.51,.21,.032,j%3?3.8:7);
  const tint=[0x2a646c,0x8f342e,0x5f7eaf,0x344752][j%4];
  box(q,tint,0,1.77,.2,2.27,.12,3.34);
  for(const s of [-1,1]){
   box(q,cream,.38*s,1.27,-1.32,.056,.58,.062);
   rod(q,iron,1.06*s,.79,-2.13,.029,.7);
   box(q,iron,1.06*s,1.14,-1.66,.046,.041,1.34);
   shape(q,rim,tint,s*.94,.47,-2.38,.46,.46,.19);
  }
  box(q,iron,0,1.14,-2.31,2.15,.036,.042);
  if(j%3===0){
   const sail=new T.BufferGeometry();
   sail.setAttribute('position',new T.Float32BufferAttribute([.32,5.88,.21,-1.69,2.15,1,.31,2.15,.21],3));
   sail.computeVertexNormals();
   q.add(new T.Mesh(sail,new T.MeshLambertMaterial({color:cream,side:T.DoubleSide})));
  }else{
   box(q,0xbe2e35,.09,3.99,.21,.65,.36,.042);rod(q,white,.38,4.43,.21,.066,.12);
  }
  for(const x of [-1,1])rod(q,iron,x,.77,2.23,.031,.82);
 }
 // Central lawns, north tree belts and the narrow avenues along the old factory.
 SekaOutdoors.build({p,furnishing,solid,rim,edge,shadeAt:detail.shadeAt,text});
 const transport=scene.userData.transport=SekaTransit.build({p,actors,solid,free,text});
 const reserved=plaza.concat(play,SekaExplore.docks.map(([x,z])=>[x,z,4,3]),SekaPlaces.reserved,[[345,-5,20,7],[404,-28,14,12],[249,-51,7,6],[399,-34,8,7],[230,-17,13,32]]);
 const clearWays=new Set();
 for(const [k,pts] of sekaWays)for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[a,b]=pts[i],n=Math.ceil(Math.hypot(a-x,b-z));
  for(let t=0;t<=n;t++)clearWays.add(Math.round((x+(a-x)*t/n)/3)*1000+Math.round((z+(b-z)*t/n)/3));
 }
 for(let i=0;i<3150;i++){
  const x=rand(-44,850),z=rand(-171,15),r=rand(.8,1.5);
  if(z>promenade(x)-13||SekaTransit.reserved(x,z)||Math.hypot(x-279,z+15)<36||clearWays.has(Math.round(x/3)*1000+Math.round(z/3))||
   reserved.some(([a,b,w,d])=>Math.abs(a-x)<w/2+2&&Math.abs(b-z)<d/2+2)||!free(x,z,2.35)||
   stops.some(([a,b])=>Math.hypot(a-x,b-z)<4))continue;
  const y=hill(x,z)-.03;
  if(i%3){
   detail.shadeAt(x,z,2.25*r,1.91*r,.34);
   rod(p,0x6e5137,x,y+1.54*r*k,z,.16*r,3.08*r*k);
   const color=pick([0x4b783f,0x668942,0x518343,0x799c42,0x406746]);
   lump(p,color,x,y+3.97*r*k,z,3.55*r,4.03*r*k,3.79*r);
   lump(p,color,x+1.22*r,y+3.63*r*k,z+.29,2.71*r,2.8*r*k,2.94*r);
   solid(x,z,.33,.33,3.9*r*k);
  }else lump(p,0x6f903a,x,y+.38,z,2*r,.95*r,1.29*r);
 }
 for(const x of [312,327,347,385,104,154,74]){
  const z=promenade(x)-17;
  for(const s of [-1,1])for(const v of [-1,1]){
   rod(p,white,x+2.65*s,1.46,z+v*2.65,.065,2.92);solid(x+2.65*s,z+v*2.65,.13,.13);
  }
  const roof=shape(p,tent,cream,x,3.63,z,7.9,1.85,7.9);
  roof.rotation.y=pi/4;seat(x,z);
 }
 const heart=group(buildings,346,.04,-5);
 box(heart,cream,0,.46,0,12,.88,.55);text(heart,'MUTLU ŞEHİR   KOCAELİ',0,1.49,.01,11.8,1.51,'#f9f5e7','#087878');
 for(const s of [-1,1])oval(heart,0xd9443c,.66+s*.34,2.72,0,.83,.98,.34).rotation.z=-s*.65;
 buildingSolid(346,-5,12,.55,2);
 for(const [u,z] of SekaExplore.docks){
  for(let i=-2;i<=2;i++){
   const q=furnishing(u+i*.83/k,z);
   for(const s of [-1,1])shape(q,rim,iron,0,.41,s*.56,.72,.72,.72).rotation.y=pi/2;
   box(q,0x138060,0,.58,0,.088,.112,1.29);
   box(q,iron,0,.86,.54,.065,.91,.085);box(q,iron,0,1.26,.54,.49,.085,.09);
   box(q,iron,0,.94,-.3,.25,.1,.35);
  }
  solid(u,z,4/k,1.9/k,1.3);
  const rack=furnishing(u,z);
  text(rack,'KOBİS',0,1.83,-.56,3,.66,'#008779');box(rack,iron,0,.9,-.63,.08,1.8,.08);
 }
 for(const x of [5,85,356,448,571,695,789,846]){
  const z=promenade(x)-10;
  if(!free(x,z,1.8))continue;
  const q=furnishing(x,z);
  for(const u of [-1.1,1.1])rod(q,iron,u,1.09,0,.064,2.18);
  box(q,0x235654,0,1.55,0,2.62,1.26,.13);
  text(q,'SEKAPARK',0,1.85,.075,2.49,.45,'#235654');
  text(q,x>345?'← Uçurtma Tepesi':'← Maide',0,1.46,.075,2.4,.28,'#235654');
  text(q,x<620?'Bilim Merkezi →':'İzmit merkez →',0,1.13,.075,2.4,.29,'#235654');
  solid(x,z,2.53/k,.16/k,2.15);
 }
 // Shade and low planting in the forecourt keep the museum entrance visible.
 for(const x of [579,586,634,641]){
  planterBox(p,x,-105,4.6);
  solid(x,-105,4.6,.66,1);
  for(const s of [-1,1]){
   rod(p,iron,x+s*2.6,1.76,-105,.044,3.5);
   oval(p,cream,x+s*2.6,3.56,-105,.34,.38,.34);
  }
 }
 detail.cycleMarks(cycleLane);
 terrain(p,detail);
 const activeLife=sekaActivities(actors,rim,promenade);
 for(let i=0;i<75;i++){
  const model=person(false,null,actors,scene);
  const x=i<53?i*15.85+1:0,phase=rand(0,tau);
  const item=i<53?[x,edge(x)]:[[600,-105],[617,-106],[205,-70],[484,-9],[712,-58],[532,-41],[223,-38],[288,-14],[326,1],[46,-39],[70,-28]][i%11];
  // Sample the same path for walking and for the end of the recovery animation.
  // Reuse each walker's sample rather than allocating 75 objects per frame.
  const sample={};
  function track(t){
   const a=t/k*(i%2?.084:.065)+phase,u=item[0]+Math.sin(a)*(i<53?14:3);
   // Curve out around the Secafe veranda before rejoining the promenade.
   const v=i<53?promenade(u)-3.6-(i%3)*.77+Math.max(0,1-Math.abs(u-643)/7)*2.55:item[1]+Math.cos(a)*1.7;
   sample.a=a;sample.u=u;sample.v=v;sample.x=worldX(v);sample.z=worldZ(u);
   return sample;
  }
  const activity=activeLife.assign(i,model);
  const route=activity?.track??track;
  const start=route(Online.clock());
  model.root.position.set(start.x,hill(start.u,start.v),start.z);
  crowd.push({model,track:route,timedRoute:true,promenade:i<53&&!activity,activity});
 }
 for(let i=0;i<5;i++){
  const x=260+i*9,v=-13-i%2*7,base=hill(x,v);
  const flyer=person(false,null,actors,scene);
  flyer.root.position.set(worldX(v),base,worldZ(x));
  flyer.root.rotation.y=.89;
  flyer.shadow.position.set(worldX(v),base+.04,worldZ(x));
  flyer.limbs[0].arm.rotation.x=-1.45;
  const q=group(actors,worldX(v),base+1.29,worldZ(x));q.userData.radius=24;
  branch(q,cream,vec(0,0,0),vec(5+i,9+i*.9,5),.013,pole);
  const kite=group(q,5+i,9+i*.9,5,.7);
  box(kite,pick([0xc34129,0x1e8081,0xe2aa24]),0,0,0,1.27,1.27,.048).rotation.z=.785;
  for(let k=0;k<11;k++)box(kite,k%2?0xf7b83b:0xcc382d,Math.sin(k*.55)*.29,-.82-k*.18,0,.12,.24,.058);
  crowd.push({model:flyer});
  decor.push({kite:q,flyer});
 }
 activeLife.bind(crowd);
 const drive=scene.userData.drive=createSekaparkDrive(scene,crowd);
 drive.traffic=transport.cars;
 scene.userData.akcaray=Akcaray.create(actors,transport.trams,true);
 let actorRange;
 function walk(actor,dt,t){
  const {model,track}=actor;
  if(!track){
   model.limbs[0].arm.rotation.x=-1.45;
   return;
  }
  const sample=track(t),{x,z,u,a}=sample;
  const active=Math.abs(z-pos.z)<actorRange&&Math.abs(x-pos.x)<actorRange;
  model.shadow.visible=active;model.root.position.set(x,hill(u,sample.v),z);
  if(!active)return;
  if(actor.activity){actor.activity.animate(model,sample,t,dt);return;}
  model.root.rotation.y=actor.promenade?Math.atan2(promenade(u+.16)-promenade(u-.16),-.32)+(Math.cos(a)<0?pi:0):Math.atan2(-1.7*Math.sin(a),-3*Math.cos(a));
  pose(model,actor.promenade?1.16:.46,dt,t);
 }
 batch(p,false,exterior);updateActors=batch(actors,true);scene.remove(actors);
 return (dt,t)=>{
  actorRange=HUD.actorRange();
  drive.updateActors(crowd,dt,t,walk);
  activeLife.update(t);
  decor.forEach(({kite,flyer},i)=>{
   const fp=flyer.root.position;
   flyer.shadow.visible=Math.abs(fp.x-pos.x)<actorRange&&Math.abs(fp.z-pos.z)<actorRange;
   kite.visible=flyer.shadow.visible;
   if(!kite.visible)return;
   kite.position.copy(fp);kite.position.y+=1.29;
   kite.rotation.z=Math.sin(t*.88+i)*.117;
  });
 };
 }
 function create(){
  createCoastalScene();
  createGulfWater(-100,1100,true);
  water.scale.set(k,1,k);
  water.position.x*=k;water.position.z*=k;
  const prev=seed;seed=99864;
  try{scene.userData.updateCrowd=build();renderer.shadowMap.needsUpdate=true;}finally{seed=prev;}
 }
 function update(dt,t){
  water.material.uniforms.clock.value=t;
  scene.userData.updateCrowd(dt,t);
 }
 function mini(c){
  c.save();c.scale(k,k);c.beginPath();c.rect(-80,57,500,963);c.clip();
  if(!scene.userData.sekaMap){
   const raster=document.createElement('canvas');
   raster.width=1940;raster.height=840;
   const pen=raster.getContext('2d');
   pen.setTransform(2,0,0,2,160,520);plan(pen,true);
   scene.userData.sekaMap=raster;
  }
  c.translate(worldX(0)/k,worldZ(0)/k);c.rotate(-pi/2);c.drawImage(scene.userData.sekaMap,-80,-260,970,420);c.restore();
 }
 function atlas(c,pins){
  const px=x=>44+x*.95,py=y=>225+y*.93;
  c.save();c.beginPath();c.rect(0,0,900,350);c.clip();c.translate(44,225);c.scale(.95,.93);plan(c,true);c.restore();
  c.fillStyle='#143e49';c.fillRect(0,0,900,35);
  c.fillStyle=whiteCSS; c.font='bold 16px Segoe UI';c.textAlign='left';c.fillText('SEKAPARK    •    Sahil ve kültür rotası',16,23);
  c.font='14px Segoe UI';c.fillText('İzmit merkez →',759,22);
  c.textAlign='center';pins.length=0;
  for(let i=0;i<6;i++)pins.push([-80,-80]);
  stops.forEach(([x,z,n],i)=>{
   const u=px(x),v=py(z);
   if(i>=firstPlace){
    const [bx,by]=[[515,90],[178,124],[191,167],[88,279],[246,274],[459,203],[30,202],[413,226],[828,167],[32,125],[621,96],[653,120],[585,108],[236,148],[309,242]][i-firstPlace];
    c.strokeStyle='#794925';c.lineWidth=1.6;c.beginPath();c.moveTo(u,v);c.lineTo(bx,by);c.stroke();
    c.fillStyle='#794925';c.beginPath();c.arc(u,v,3,0,tau);c.fill();
    c.beginPath();c.arc(bx,by,11,0,tau);c.fillStyle='#ffd18a';c.fill();c.stroke();
    c.fillStyle='#3d291f';c.font='bold 12px Segoe UI';c.fillText(i+7,bx,by+4);pins.push([bx,by,11]);return;
   }
   const [bx,by]=[[399,310],[581,61],[258,310],[752,232],[651,307],[502,241],[82,248],[178,84],[829,85],[412,145],[209,254],[443,83],[531,279],[112,182],[290,115],[379,267],[286,215],[377,177],[78,50],[363,50],[732,52],[125,215],[217,50]][i];
   c.beginPath();c.moveTo(u,v);c.lineTo(bx,by);c.strokeStyle='#15505d';c.lineWidth=1.7;c.stroke();
   c.fillStyle='#15505d';c.beginPath();c.arc(u,v,4.2,0,tau);c.fill();
   const caption=(i<3?i+7+'  ':'')+n;c.font='bold 13px Segoe UI';
   const w=Number(c.measureText(caption)?.width||98)+16;
   c.fillStyle='#123f4b';c.fillRect(bx-w/2,by-13,w,26);
   c.fillStyle=whiteCSS;c.fillText(caption,bx,by+4.6);pins.push([bx,by,w/2]);
  });
  if(Regions.current()==='seka'){
   c.beginPath();c.arc(px(east(pos.z)),py(south(pos.x)),6.5,0,tau);c.fillStyle='#dd5034';c.fill();c.strokeStyle=whiteCSS;c.lineWidth=2.2;c.stroke();
  }
 }
 const whiteCSS='#fff9ea';
 return {land,drivable,vehicleStarts,location,update,create,mini,atlas,stops,firstPlace,toWorld,height:(x,z)=>{
  const u=east(z),v=south(x);
  return v< -60?SekaPlaces.terrace(u,v):hill(u,v);
 }};
})();
