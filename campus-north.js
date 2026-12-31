'use strict';

// Survey coordinates are in the same east/south frame as KOUMAP.
// Heights below are game elevations, after vertical compression of the DEM.
function campusNorth({point,S,bound,roads,buildings,areas}){
 const east=bound.findIndex(([x])=>Math.abs(x/S-693.65)<.1);
 const west=bound.findIndex(([x])=>Math.abs(x/S-315.37)<.1);
 bound.splice(east+1,west-east-1,...[[687,-90],[681,-217],[640,-264],[532,-285],[438,-243],[392,-177]].map(point));
 // Join the two clipped parts of the service road and continue to the forecourt.
 const access=[[426.51,37.56,370.7],[442,-4,367.4],[463,-59,359.7],[472.73,-85.46,356],
  [477,-92,355.6],[484,-94,355.2],[513,-90.43,352.4],[531.47,-85.71,350.6],
  [537,-94,349.4],[550,-119,347.6],[554,-132,347.6]];
 const loop=[[550,-119,347.6],[577,-115,346.9],[591,-119,345],[625,-148,340.7],
  [641,-168,338.7],[642,-183,338.4],[624,-215,338.1],[589,-236,338.1],[537,-221,338.8]];
 for(let i=roads.length-1;i>=0;i--)if([911231443,1058533457,588869409,588869412].includes(roads[i][2]))roads.splice(i,1);
 roads.push(['service',access.map(point),911231443,'Gazi Süleyman Paşa Yurt Yolu',5.65],
  ['service',loop.map(point),'gazi-loop','Yurt çevre yolu',4.7],
  ['service',[[531.47,-85.71],[556,-32],[579,38],[574,72],[553,86]].map(point),'gazi-east','Avlu bağlantısı',4.5]);
 const outline=[[509,-158],[524,-199],[544,-191],[535,-171],[564,-159],[601,-181],[591,-199],[609,-209],[627,-174],[566,-135]];
 const dorm={n:'Gazi Süleyman Paşa Erkek Öğrenci Yurdu',alias:'KYK Gazi Süleymanpaşa Gazisüleymanpaşa 518',id:'gazi',k:'dormitory',
  r:[outline.map(point)],c:point([548,-155]),h:27,src:'estimate'};
 const facade=boulevardEdge(dorm,9);
 dorm.door=[9,...facade.at(13,0),facade.nx,facade.nz];
 dorm.go=facade.at(13,5);
 const annex={id:'gazi-hall',n:'',k:'building',c:point([558,-203]),r:[[[535,-205],[580,-218],[584,-203],[544,-192]].map(point)],h:6,src:'estimate'};
 buildings.push(dorm,annex);
 areas.push(['parking',[[[505,-159],[563,-136],[558,-128],[550,-119],[547,-114],[493,-126]].map(point)]]);
 const bridge=northBridge(point,S);
 const routes=[access,loop];
 function grade(G){
  const mix=k=>Math.min(1,Math.max(0,k));
  const smooth=k=>mix(k)**2*(3-2*mix(k));
  for(let j=0;j<G.d;j++)for(let i=0;i<G.w;i++){
   const x=(G.x+i*G.step)/S,z=(G.z+j*G.step)/S;
   if(x<396||x>694||z>45||z< -284)continue;
   const k=i+j*G.w;
   let y=389+(G.cm[k]*.01-389)*S;
   // Lower rear floor is exposed on the valley side. Keep the entrance terrace level.
   const back=z+.403*(538-x)+147;
   const terrace=smooth(Math.min((x-470)/30,(592-x)/28,(z+188)/20,(-z-95)/20));
   y+=(347.6-y)*terrace;
   const downhill=smooth((-back-4)/38)*smooth((x-491)/24)*smooth((641-x)/23)*smooth((z+264)/30);
   y+=(338.55-y)*downhill;
   let near=Infinity,target=y;
   for(const path of routes)for(let q=1;q<path.length;q++){
    const [a,b,h]=path[q-1],[c,d,t]=path[q],u=c-a,v=d-b;
    const f=mix(((x-a)*u+(z-b)*v)/(u*u+v*v));
    const dist=Math.hypot(x-a-f*u,z-b-f*v);
    if(dist<near){near=dist;target=h+(t-h)*f;}
   }
   y+=(target-y)*smooth((24-near)/17);
   G.cm[k]=Math.round((389+(y-389)/S)*100);
  }
 }
 function approach(x,z){
  return (x>482*S&&x<649*S&&z< -78*S&&z> -235*S)||bridge.near(x,z);
 }
 // Grade the actual carriageways *after* the shop terraces. Project DEM
 // vertices to the survey lines. Blend junctions, then relax ridges across
 // the whole road width. Heights remain shared by tyres, terrain and traffic.
 function smoothRoads(G){
  const routes=new Map([
   [911231443,access],['gazi-loop',loop],
   ['gazi-east',[[531.47,-85.71,350.6],[556,-32,355.7],[579,38,362.2],[574,72,364.4],[553,86,365.5]]]
  ]);
  const heights=[[184,384.7],[260,380],[350,375.5],[468,371.2],[585,366.6],[681,361.6],[760,357.7]];
  function profile(x){
   let i=1;
   while(i<heights.length-1&&heights[i][0]<x)i++;
   const [a,b]=heights[i-1],[u,v]=heights[i];
   return b+(v-b)*(x-a)/(u-a);
  }
  for(const [,path,id] of roads){
   if(![48578103,228871591,505401265,1149497098,1149497100].includes(id))continue;
   routes.set(id,path.map(([a,b])=>{
    const x=a/S,z=b/S;
    // The side road is lower than the boulevard near the dorm junction.
    const cut=id===505401265?Math.max(0,1-Math.abs(x-426.5)/155)*2.1:0;
    return [x,z,profile(x)-cut];
   }));
  }
  const cells=[],heightsCM=G.cm.slice(),mix=v=>Math.max(0,Math.min(1,v));
  for(let j=1;j<G.d-1;j++)for(let i=1;i<G.w-1;i++){
   const x=(G.x+i*G.step)/S,z=(G.z+j*G.step)/S;
   if(x<184||x>775||z>189||z< -265)continue;
   let weight=0,target=0,near=Infinity;
   for(const line of routes.values()){
    let d2=27*27,y;
    for(let m=1;m<line.length;m++){
     const [a,b,h]=line[m-1],[u,v,t]=line[m],dx=u-a,dz=v-b;
     const f=mix(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
     const dist=(x-a-f*dx)**2+(z-b-f*dz)**2;
     if(dist<d2){d2=dist;y=h+(t-h)*f;}
    }
    if(y===undefined)continue;
    const d=Math.sqrt(d2),w=(1-d/27)**4;
    weight+=w;target+=w*y;near=Math.min(near,d);
   }
   if(!weight)continue;
   const q=i+j*G.w,k=mix((26-near)/15)*mix((x-184)/66)*mix((775-x)/50);
   const blend=k*k*(3-2*k);
   heightsCM[q]+=blend*((389+(target/weight-389)/S)*100-G.cm[q]);
   cells.push([q,blend]);
  }
  relaxGrade(G,cells,heightsCM,7);
 }
 return {grade,smoothRoads,bridge,approach,facade,access};
}

function northBridge(point,S){
 // Keep two independent surfaces at the same XZ. Only a pedestrian entering
 // from either end (or the lift) can acquire the upper surface.
 const start=point([385,78.5]),turn=point([421.11,78.21]),head=point([430.5,45.1]);
 const dx=turn[0]-head[0],dz=turn[1]-head[1],length=Math.hypot(dx,dz);
 const sx=dx/length,sz=dz/length,angle=Math.atan2(sx,sz);
 const at=(u,v)=>[head[0]+u*sz+v*sx,head[1]-u*sx+v*sz];
 const local=(x,z)=>[(x-head[0])*sz-(z-head[1])*sx,(x-head[0])*sx+(z-head[1])*sz];
 const deck=379.8,run=14.1,landing=1.88,foot=at(run+landing,0);
 const span=turn[0]-start[0]-1.7,lift=at(-3.14,.24);
 const near=(x,z)=>x>380*S&&x<457*S&&z>39*S&&z<83*S;
 let low,high;
 const path=[start,turn,head,foot];
 function init(alt){
  low=alt(...foot);high=alt(...start);
 }
 const approachY=x=>high+(deck-high)*Math.max(0,Math.min(1,(x-start[0])/span));
 const stepY=u=>deck-(deck-low)*Math.min(1,Math.max(0,(u-landing)/run));
 function surface(x,z){
  if(!near(x,z))return;
  const [u,v]=local(x,z);
  if(u>=-1.59&&u<=1.59&&v>=-1.59&&v<=length+1.58)return deck;
  if(u>=1.45&&u<=run+landing&&Math.abs(v)<=1.59)return stepY(u);
  if(x>=start[0]&&x<=turn[0]+.2&&Math.abs(z-turn[1])<=1.56)return approachY(x);
 }
 function on(p){
  const y=surface(p.x,p.z);return y!==undefined&&Math.abs(p.y-y)<.52;
 }
 function move(p,dx,dz,dt,alt,allowed){
  if(!near(p.x,p.z))return false;
  const above=on(p);
  if(above){
   const [u,v]=local(p.x,p.z);
   // Retain the selected lane between the two handrails until the next landing.
   if(u>landing&&u<run+landing){
    const along=dx*sz-dz*sx,side=dx*sx+dz*sz;
    const [left,right]=v<.24?[-1.55,.065]:v<1.05?[.44,.85]:[1.25,1.58];
    const shift=Math.max(left,Math.min(right,v+side))-v;
    dx=sz*along+sx*shift;dz=-sx*along+sz*shift;
   }
   if(u>landing&&u<run+landing&&v>.24){
    const push=v>1.05?.82:-.82;
    dx+=sz*push*dt;dz-=sx*push*dt;
   }
  }
  function step(x,z){
   const y=surface(x,z),ground=alt(x,z);
   if(y!==undefined&&Math.abs(y-p.y)<.52&&(above||Math.abs(y-ground)<.43)){
    p.set(x,y,z);return true;
   }
   if(above&&Math.abs(p.y-ground)>.46)return false;
   if(!allowed(x,z))return false;
   p.set(x,ground,z);return true;
  }
  if(!step(p.x+dx,p.z+dz)){step(p.x+dx,p.z);step(p.x,p.z+dz);}
  return true;
 }
 function elevator(p){
  if(!near(p.x,p.z))return '';
  const [u,v]=local(p.x,p.z);
  if(on(p))return u<-.2&&Math.abs(v)<1.55?'Asansörle in':'';
  return Math.hypot(u+3.14,v-2.28)<1.65?'Asansörle çık':'';
 }
 function ride(p,alt){
  if(!elevator(p))return false;
  if(on(p)){
   const [x,z]=at(-3.14,2.53);p.set(x,alt(x,z),z);
  }else{
   const [x,z]=at(-.84,.25);p.set(x,deck,z);
  }
  return true;
 }
 const destination={id:'bridge-b',n:'Şehit Polis Serdar Gökbayrak Üst Geçidi',alias:'B Kapısı köprü üstgeçit asansör',
  k:'bridge',c:at(0,length/2),go:at(0,length-3.4)};
 return {at,local,deck,length,run,landing,foot,head,turn,start,span,angle,near,path,init,surface,move,on,elevator,ride,destination,
  stepY,approachY,lift};
}


// The red panels wrap the ends of both wings. Use the same roof datum
// all round so that progressively more floors show below the front door.
function renderGazi({b,top,part,board,geometry,alt,scene,T}){
 const red=0x94363f,white=0xf4efe4,glass=0x405668;
 const rear=b.id==='gazi-hall';
 for(const i of b.r[0].keys()){
  const {at,width:w,angle}=boulevardEdge(b,i);
  function box(u,y,v,width,h,d,color,g,tilt){
   const [x,z]=at(u,v);part(x,y,z,width,h,d,color,angle,g,tilt);
  }
  const main=i===9,side=i===8;
  const count=main?24:Math.max(3,Math.round(w/1.88)),unit=w/count;
  const eaves=top-2.55;
  box(0,top+.06,.14,w+.33,.22,.46,white);
  box(0,eaves,.31,w+.42,.26,.82,white);
  box(0,eaves-.18,.21,w,.1,.55,0x795d57);
  box(0,top-1.25,.035,w,2.49,.12,white);
  for(let col=0;col<count;col++){
   const u=(col+.5)*unit-w/2,y=alt(...at(u,0));
   const stripe=main?[1,2,7,8,13,14,20,21].includes(col):side?col%6<2:i===0||i===7||col%7<2;
   if(stripe&&!rear){
    box(u,eaves-7.42,.052,unit+.017,10.93,.14,white);
    box(u,eaves-7.42,.138,unit-.038,10.65,.092,red);
   }
   const floors=rear?2:Math.min(9,Math.ceil((eaves-y-.4)/2.67));
   for(let k=-1;k<floors;k++){
    const level=k<0?top-1.51:eaves-1.02-2.67*k;
    if(level<y+.62||(main&&u>7.1&&level<350.4))continue;
    const width=k<0?.76:.91,h=k<0?.91:1.23;
    const depth=stripe?.212:.127;
    box(u,level,depth,width+.12,h+.14,.098,white);
    box(u,level,depth+.065,width,h,.052,(col+k*3)%5===0?0x7a8d93:glass);
    if(main||side||i===0||i===7)box(u,level,depth+.107,.048,h,.04,white);
   }
  }
  if(main||side){
   // Shallow segmented barrel roof and rows of exhaust stacks.
   for(let k=0;k<10;k++){
    const v=(k+.5)*1.36-6.8;
    box(0,top+.16+1.22*(1-v*v/46.24),v-6.8,w+.26,.18,1.46,0xe6e3d8,undefined,Math.atan(2.44*v/46.24));
   }
   for(let j=-1;j<=1;j++)for(let k=0;k<3;k++){
    const u=j*w*.31+k*.62;
    box(u,top+1.59,-6.55,.4,.94,.44,0x9c9b93);
    box(u,top+2.1,-6.55,.54,.12,.56,0x505e69);
   }
  }
  if(!main)continue;
  const label=(txt,u,y,v,width,h,bg)=>{
   const [x,z]=at(u,v);board(txt,x,y,z,width,angle,bg,'#fff9ee',h);
  };
  box(0,top-5.32,.39,21.8,1.61,.31,white);
  label('GAZİ SÜLEYMAN PAŞA ÖĞRENCİ YURDU',0,top-5.32,.57,21.54,1.43,'#972334');
  const base=alt(...at(13,0));
  box(13,base+1.7,.19,12.84,3.56,.37,red);
  box(13,base+1.44,.416,4.48,2.91,.135,glass);
  for(const du of [-2.2,-1,0,1,2.2])box(13+du,base+1.44,.52,.084,2.88,.1,white);
  for(const du of [-4.5,4.5]){
   box(13+du,base+1.72,.409,2.61,1.55,.16,white);
   box(13+du,base+1.72,.51,2.44,1.38,.081,glass);
   box(13+du,base+1.72,.596,.074,1.39,.06,white);
  }
  box(13,base+3.71,1.86,13.39,.24,4.15,white,undefined,.094);
  box(13,base+3.43,3.94,13.47,.25,.21,red);
  label('GSB   •   GAZİ SÜLEYMAN PAŞA YURDU',13,base+3.17,4.08,7,.61,'#a21b31');
  for(let j=0;j<7;j++)box(7.6+j*1.8,base+3.39,2.87,.31,.054,.33,0xffdd91);
  box(4,base+4.4,3,.097,8.8,.097,0xa7a6a1,geometry.column);
  const flag=new T.Mesh(new T.PlaneGeometry(2.36,1.57),new T.MeshBasicMaterial({map:flagMap,side:T.DoubleSide}));
  const [fx,fz]=at(5.22,3);
  flag.position.set(fx,base+7.81,fz);flag.rotation.y=angle;scene.add(flag);
 }
}

function renderNorthGround({north,poles,point,part,geometry,alt,obstacle,roadClear,allowed,board}){
 const {at,angle}=north.facade;
 const steel=0x394749,wood=0xa35e36;
 const fit=(u,v,h,w,dy,d,color,g)=>{
  const [x,z]=at(u,v);part(x,alt(x,z)+h,z,w,dy,d,color,angle,g);
 };
 for(const u of [6.66,19.34]){
  fit(u,3.62,1.73,.17,3.49,.17,steel);
  obstacle(...at(u,3.62),.17,.17,angle);
 }
 for(const u of [4,8,9.3,10.6,15.4,16.7,18]){
  const v=u===4?3:6.7;
  if(!roadClear(...at(u,v),.32))continue;
  if(u!==4){
   fit(u,v,.43,.149,.86,.149,0xc34925,geometry.column);
   fit(u,v,.68,.16,.12,.16,0xf8e4cb,geometry.column);
  }
  obstacle(...at(u,v),.19,.19,angle,'round');
 }
 // Painted bays and parked compact cars leave the driveway open.
 for(let i=0;i<=9;i++)fit(-19+i*2.56,7.78,.023,.071,.039,4.73,0xf1ede1);
 for(const [i,color] of [[0,0x28536e],[2,0x842c29],[3,0xe7e7e1],[6,0x526063],[8,0xefe5c6]]){
  const u=-17.72+i*2.56,v=7.8;
  if(!roadClear(...at(u,v),2.5))continue;
  fit(u,v,.58,1.84,.72,3.99,color);
  fit(u,v-.17,1.17,1.62,.61,2.33,0x253640);
  fit(u,v-.17,1.52,1.65,.13,2.34,color);
  fit(u,v+2.013,.48,.45,.151,.036,0xece9da);
  fit(u,v+2.006,.32,1.82,.1,.094,0x292e30);
  for(const s of [-1,1]){
   fit(u+s*.816,v-.17,1.19,.052,.59,.1,color);
   fit(u+s*.93,v-.93,1.1,.21,.122,.21,color);
   fit(u+s*.61,v+2,.67,.44,.19,.07,0xb21c20);
   for(const end of [-1,1]){
    const [x,z]=at(u+s*.845,v+end*1.3),y=alt(x,z)+.35;
    part(x,y,z,.707,.305,.707,0x202224,angle+Math.PI/2,geometry.column,Math.PI/2);
    part(x,y,z,.406,.321,.406,0xbac1bf,angle+Math.PI/2,geometry.column,Math.PI/2);
   }
  }
  obstacle(...at(u,v),1.85,4.03,angle);
 }
 for(const u of [-16,-8,-1]){
  fit(u,2.1,.47,2.2,.12,.55,wood);
  for(const side of [-1,1])fit(u+side*.8,2.1,.23,.13,.46,.45,steel);
  fit(u,1.86,.83,2.19,.38,.09,wood);
  obstacle(...at(u,2.1),2.2,.57,angle);
 }
 // Low retaining rail around the elevated parking apron.
 for(let i=0;i<14;i++){
  const u=-21+i*2.1,v=15.81;
  if(!roadClear(...at(u,v),1.25)||!allowed(...at(u,v),false,.7))continue;
  fit(u,v,.17,2.09,.4,.36,0xaba28f);
  fit(u,v,.65,.075,1.14,.08,steel);
  for(const y of [.71,1.12])fit(u,v,y,2.11,.07,.066,steel);
  obstacle(...at(u,v),2.09,.34,angle);
 }
 for(const u of [-18.9,-12,-5,1.63]){
  fit(u,2,.27,.75,.55,.75,0x885443,geometry.column);
  fit(u,2,.71,.84,.71,.84,0x4b753c,geometry.crown);
  obstacle(...at(u,2),.74,.74,angle,'round');
 }
 // Forest band beyond the low, open side of the dorm.
 for(let i=0;i<260;i++){
  const x=point([373+(i*29.827)%312,0])[0];
  const z=point([0,-238-(i*i*5.71)%75])[1];
  const s=.78+Math.cos(i*14)*.29,y=alt(x,z);
  part(x,y+s*2,z,.39*s,4.67*s,.39*s,0x594434,0,geometry.column);
  for(const k of [0,1])part(x,y+(4.2+k*2.4)*s,z,5.9*s,7.8*s,5.8*s,[0x355636,0x3e6d4d,0x5e7b36][i%3],i,geometry.pine);
  obstacle(x,z,.38*s,.38*s,0,'round');
 }
 // Orchard and wooded slopes around the turning circle, with deterministic spacing.
 for(let i=0;i<289;i++){
  const orchard=i<45,j=i-45;
  const [x,z]=orchard?point([479+(i%9)*5, -111+Math.floor(i/9)*3.7+(i%9)*.95]):
   point([385+((j*127.87)%295),-266+((j*57.78+j*j*.31)%220)]);
  if(!roadClear(x,z,2.25)||!allowed(x,z,false,1.35)||north.bridge.near(x,z))continue;
  if(!orchard&&x>350&&x<450&&z> -163&&z< -66)continue;
  const y=alt(x,z),s=orchard?.56:1+Math.cos(i*6.84)*.26;
  part(x,y+s*1.31,z,.33*s,3.77*s,.33*s,0x62472f,0,geometry.column);
  for(let k=0;k<2;k++){
   const size=(k?3.2:4.3)*s;
   part(x,y+(k?4.89:3.37)*s,z,size,size*1.18,size,[0x375c3e,0x537634,0x426934,0x64833d][(i+k)%4],i*.52,
    orchard||i%3===0?geometry.crown:geometry.pine);
  }
  obstacle(x,z,.32*s,.32*s,0,'round');
 }
 const road=north.access;
 for(let i=1;i<road.length;i++){
  const [a,b]=point(road[i-1]),[x,z]=point(road[i]);
  const len=Math.hypot(a-x,b-z),dx=(x-a)/len,dz=(z-b)/len;
  if(len<8)continue;
  for(let d=4;d<len;d+=14){
   const px=a+dx*d-dz*4.4,pz=b+dz*d+dx*4.4;
   if(!roadClear(px,pz,.84)||!allowed(px,pz,false,.6)||Math.hypot(px-point([550,0])[0],pz-point([0,-123])[1])<15)continue;
   const base=alt(px,pz);
   poles.register(px,base,pz,[
    part(px,base+2.95,pz,.136,6.03,.136,steel,0,geometry.column),
    part(px,base+5.99,pz,1.24,.115,.21,steel),
    ...[-1,1].map(s=>part(px+s*.5,base+5.91,pz,.45,.11,.31,0xffedc0))
   ],null,'dorm-lamp');
  }
 }
 const [x,z]=point([437,22]),y=alt(x,z);
 const mast=part(x,y+1.32,z,.09,2.72,.09,steel);
 const sign=board('↑   GAZİ SÜLEYMAN PAŞA YURDU',x,y+2.52,z,4.5,-.35,'#214a79','#fff',.68);
 poles.register(x,y,z,[mast],sign,'sign');
}

function renderFootbridge({bridge:b,part,board,alt,geometry,obstacle}){
 const {at,angle,deck,length,landing,run,turn,start,span}=b;
 const steel=0x747f85,rail=0xb9c3c2,white=0xf3f0e6,glass=0x6b9899,blue=0x214459,concrete=0xabaaa2;
 const box=(u,y,v,w,h,d,color,g,tilt)=>{
  const [x,z]=at(u,v);part(x,y,z,w,h,d,color,angle,g,tilt);
 };
 // Slanted parts use local +Z as the long axis.
 function beam(a,c,h,end,w,thick,color){
  const dx=c[0]-a[0],dz=c[1]-a[1],dy=end-h;
  part((a[0]+c[0])/2,(h+end)/2,(a[1]+c[1])/2,w,thick,Math.hypot(dx,dz,dy)+.018,
   color,Math.atan2(dx,dz),undefined,-Math.atan2(dy,Math.hypot(dx,dz)));
 }
 function railing(a,c,h,end){
  for(const y of [.22,.5,.79,1.11])beam(a,c,h+y,end+y,.057,y===1.11?.088:.058,y===1.11?white:rail);
  const n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/1.6);
  for(let i=0;i<=n;i++){
   const t=i/n;
   part(a[0]+(c[0]-a[0])*t,h+(end-h)*t+.55,a[1]+(c[1]-a[1])*t,.071,1.13,.071,steel);
  }
 }
 const h=b.approachY(start[0]);
 beam([start[0],turn[1]],[start[0]+span,turn[1]],h-.29,deck-.29,3.84,.58,concrete);
 part(turn[0]-1,deck-.29,turn[1],2.2,.58,3.84,concrete);
 box(0,deck-.34,length/2,3.84,.68,length+3.84,concrete);
 for(const s of [-1,1]){
  const end=s===1?length+1.82:-.87;
  const begin=s===1?1.84:-1.84;
  railing(at(s*1.82,begin),at(s*1.82,end),deck,deck);
  box(s*1.86,deck-.37,length/2,.19,.82,length+3.75,steel);
  const finish=at(s*1.82,s>0?length+1.82:length-1.9);
  railing([start[0],turn[1]+s*1.81],finish,h,deck);
  for(let i=0;i<6;i++){
   const v=1.6+i*(length-3)/5;
   box(s*1.81,deck+1.64,v,.066,3.28,.066,steel);
   box(s*1.81,deck+3.28,v,.32,.14,.32,white);
  }
  const [x,z]=at(s*1.98,length*.5);
  board('ŞEHİT POLİS SERDAR GÖKBAYRAK ÜST GEÇİDİ',x,deck-.34,z,length*.83,angle+s*Math.PI/2,'#d6d2c5','#273b41',.76);
 }
 railing(at(-1.82,-1.82),at(1.82,-1.82),deck,deck);
 // Leave an opening opposite the lift doors.
 railing(at(-1.82,1.38),at(-1.82,length-1.9),deck,deck);
 for(const v of [3.12,length+1.39]){
  const [x,z]=at(0,v),base=alt(x,z);
  for(const s of [-1,1]){
   const p=at(s*.81,v);
   beam([x,z],p,deck-2.4,deck-.62,.51,.63,concrete);
  }
  box(0,(base+deck-1.89)/2,v,.8,deck-base-1.64,.92,concrete);
  obstacle(x,z,.8,.92,angle);
 }
 // Y-shaped decorative steelwork and municipal medallions on both faces.
 for(const side of [-1,1]){
  const u=side*1.91,v=length/2;
  for(const s of [-1,1]){
   let previous=at(u,v+s*.46),y=deck-.25;
   for(const [dy,dv] of [[1.12,.12],[2.58,.2],[3.47,.57],[4.23,1.29],[4.63,2.41]]){
    const p=at(u,v+s*dv);
    beam(previous,p,y,deck+dy,.105,.115,rail);
    previous=p;y=deck+dy;
   }
  }
  const [x,z]=at(side*2.01,v);
  box(u,deck+3.76,v,.086,.92,.091,rail);
  part(x,deck+4.16,z,.85,.85,.85,0x1480a0,angle,geometry.crown);
  board('KBB',x+side*.42*Math.cos(angle),deck+4.15,z-side*.42*Math.sin(angle),.62,angle+side*Math.PI/2,'#177b96','#fff',.36);
 }
 // Expansion joints and an ochre guidance strip on the pedestrian deck.
 for(let j=0;j<length;j+=1.35)box(0,deck+.006,j,3.64,.014,.024,0x8b8984);
 for(const u of [-.1,.1])box(u,deck+.017,length/2,.073,.018,length-.6,0xe1b75c);
 // Approach piers sit outside the two carriageways.
 for(let d=7;d<span;d+=7.5){
  const x=start[0]+d,z=turn[1]+1.19,base=alt(x,z),roof=b.approachY(x)-.24;
  part(x,(base+roof)/2,z,.58,roof-base+.18,.76,concrete);
  obstacle(x,z,.58,.76);
 }
 const bottom=b.stepY(landing+run),steps=Math.ceil((deck-bottom)/.18),stride=run/steps;
 // Three flights share a landing, with two narrow powered lanes to the road side.
 for(let i=0;i<steps;i++){
  const u=landing+(i+.5)*stride,y=b.stepY(u);
  box(u,y-.123,0,stride+.011,.25,3.71,0xa7a9a7);
  box(u,y-.01,1.03,stride+.008,.03,1.56,0x565f61);
  box(u+stride*.44,y+.013,1.03,.038,.023,1.53,0xf7c544);
  box(u+stride*.43,y+.007,-.86,.046,.016,1.97,white);
 }
 for(const v of [-1.83,.24,1.05,1.84]){
  const a=at(landing,v),c=at(landing+run,v);
  if(v<0)railing(a,c,deck,bottom);
  else{
   beam(a,c,deck+.42,bottom+.42,.087,.81,glass);
   beam(a,c,deck+.91,bottom+.91,.12,.1,0x283337);
  }
  beam(a,c,deck-.29,bottom-.29,.15,.57,steel);
 }
 beam(at(landing,0),at(landing+run,0),deck-.35,bottom-.35,3.7,.28,concrete);
 for(let j=0;j<2;j++){
  const u=landing+3.7+6*j,y=b.stepY(u),base=alt(...at(u,0));
  box(u,(y+base-.24)/2,0,.51,y-base-.24,2.36,concrete);
  obstacle(...at(u,0),.51,2.36,angle);
 }
 // Glass elevator tower, door frames, striped threshold and call panels.
 const [lx,lz]=b.lift,base=alt(lx,lz),height=deck-base+2.93;
 box(-3.14,base+height/2,.24,2.52,height,2.48,glass);
 box(-3.14,base+height,.24,2.96,.4,2.92,steel);
 obstacle(lx,lz,2.54,2.51,angle);
 for(const s of [-1,1])for(const k of [-1,1])box(-3.14+s*1.28,base+height/2,.24+k*1.24,.135,height,.135,rail);
 for(let j=0;j<=5;j++)box(-3.14,base+j*height/5,.24,2.59,.103,2.57,rail);
 for(const upper of [true,false]){
  const [x,z]=upper?at(-1.82,.24):at(-3.14,1.55),a=angle+(upper?Math.PI/2:0),y=upper?deck:base;
  for(const side of [-1,1])part(x+side*.4*Math.cos(a),y+1.06,z-side*.4*Math.sin(a),.77,2.11,.11,steel,a);
  board('↕   ASANSÖR',x+.118*Math.sin(a),y+2.42,z+.118*Math.cos(a),1.87,a,'#184762','#ffffff',.44);
 }
}

// Crossers use the shared world clock on both clients. They never join
// the ground traffic's collision list or spawn on the asphalt below.
class BridgeWalker {
 constructor(model,bridge,index){
  this.model=model;
  this.bridge=bridge;
  const lateral=(index%2?-.43:.43),{start,turn,at,length,landing,run}=bridge;
  const path=[[start[0]+1.5,turn[1]+lateral],at(lateral,length+lateral*.61),
   at(lateral,-.82),at(landing+run-.5,-.82)];
  this.sample=World.path(path,0,true,1.13+index*.065,.8);
  this.offset=index*14.82;
  this.locate(0);
 }
 locate(time){
  const {x,z,angle,speed}=this.sample(time+this.offset);
  this.model.root.position.set(x,this.bridge.surface(x,z)+.044,z);
  this.model.root.rotation.y=angle;
  return speed;
 }
 update(dt,time){
  pose(this.model,this.locate(time),dt,time);
 }
}
