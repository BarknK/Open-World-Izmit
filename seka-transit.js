'use strict';
// SEKA local coordinates (east, south). Map, scenery and motion share these lines.
// Indices are contiguous ways in the bundled OSM extract, in travel order.
const SekaTransit=(()=>{
 const {k:scale,x:worldX,z:worldZ,east,south}=SekaSpace;
 // Distances along paths use plan units. Wheel gauge, carriage spacing and
 // vehicle dimensions are in metres, independent of cartographic compression.
 const rails=[-.71/scale,.71/scale];
 const tramMargin=1.295+1.38/scale;
 const join=(kind,...ids)=>ids.flatMap(id=>{
  const [k,pts]=sekaWays[Math.abs(id)];
  if(k!==kind)throw Error('SEKA '+kind+' '+id);
  return id<0?pts.slice().reverse():pts;
 }).filter(([x],i,a)=>!i||x!==a[i-1][0]);
 const rail=[[-240,-186],...join('rail',419,425,421),[1090,-92]];
 // Give opposite trams clearance on the compressed 1:2.5 map.
 const tram=[[-240,-190],...join('tram',-435,-439,-437),[1090,-168]];
 const road=[[-240,-174],[-35,-146],[45,-135],...join('road',-47,48,51,27,97,100,81,156,45),[1090,-70]];
 const stations=[[70,'Eğitim Kampüsü'],[232,'Kongre Merkezi'],[402,'SEKA Devlet Hastanesi'],[705,'Sekapark']];
 // Deck centre, north and south landings, steelwork and stair direction.
 const bridges=[[55,-160,-126,false,1],[269,-133,-88,false,1],[455,-104,-54,true,1],
  [612,-97,-35,true,-1],[721,-130,-79,false,-1]];
 const lines=[[rail,0],[tram,-.45],[tram,2.14]];
 const rows=[];
 // A row starts at the centre of its first bay. d is the uphill slope of the aisle.
 function row(x,z,d,count,spacing=2.7){
  const a=Math.atan(d)+(d<-1?Math.PI:0);
  // Divide longer rows into car-sized bays without spawning any extra cars.
  const slots=Math.max(1,Math.round(spacing*scale/2.45));
  rows.push({x,z,a,count,spacing,slots,c:Math.cos(a),s:Math.sin(a)});
 }
 for(let i=0;i<7;i++)row(164.6+7.23*i,-50.8+1.15*i,-6.25, i<2?8:17,2.55);
 row(274,-92,.2,14);row(326,-81,.22,14);
 row(498,-62.7,.15,8);row(669,-72.1,-.33,9);row(694,-79.6,-.24,10);
 row(729,-89,-.095,12);row(763,-92.2,-.09,10);
 function segment(arr,x,key){
  let a=0,b=arr.length-1;
  while(a+1<b){
   const i=(a+b)>>1;
   if((key?arr[i][0]:arr[i])>x)b=i;else a=i;
  }
  return a;
 }
 function at(line,x){
  const i=segment(line,x,true),p=line[i],q=line[i+1];
  return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]);
 }
 function reserved(x,z,r=0){
  if(z>=at(tram,x)-6-r&&z<=at(rail,x)+3+r||Math.abs(at(road,x)-z)<3.6+r)return true;
  if(x>=155&&x<=222&&z>=-59&&z<=5)return true;
  for(const b of bridges)if(Math.abs(x-b[0])<15+r&&z>b[1]-3-r&&z<b[2]+3+r)return true;
  for(const a of rows){
   const u=x-a.x,v=z-a.z,t=u*a.c+v*a.s;
   if(t>=-3-r&&t<a.count*a.spacing+r&&Math.abs(v*a.c-u*a.s)<4+r)return true;
  }
  return false;
 }
 function tracks(x,z){
  return Math.abs(z-at(rail,x))<1.75||Math.abs(z-at(tram,x)-.845)<tramMargin;
 }
 // A marked crossing at the east end of each pair of platforms.
 function crossingAt(x,z){
  if(Math.abs(z-at(tram,x)-.845)>tramMargin||Math.abs(z-at(rail,x))<1.75)return false;
  for(const [u] of stations)if(Math.abs(x-u-13.8)<1.18)return true;
  return false;
 }
 function paint(c,mini,stroke){
  c.save();
  c.translate(161,-59);c.rotate(.157);c.fillStyle='#818786';
  c.fillRect(0,0,63,56);c.restore();
  for(const {x,z,a,count,spacing,slots} of rows){
   c.save();c.translate(x,z);c.rotate(a);
   c.fillStyle='#7b8283';c.fillRect(-spacing/2,-2.65,count*spacing,5.3);
   if(x<225){
    c.fillStyle='#387a96';c.fillRect(-spacing/2,-1.44,spacing,2.88);
    c.fillStyle='#e6f0e5';
    for(let i=0;i<slots;i++){
     const u=-spacing/2+(i+.5)*spacing/slots;
     c.beginPath();c.arc(u,0,.34,0,Math.PI*2);c.fill();
    }
   }
   c.fillStyle='#edead6';
   for(let i=0;i<=count*slots;i++)c.fillRect((i/slots-.5)*spacing,-2.52/scale,.14,5.04/scale);
   c.restore();
  }
  stroke(road,5.9,'#cbcbc1');stroke(road,5.15,'#595f60');
  c.save();c.lineCap='butt';c.setLineDash([2.5,3.2]);stroke(road,.19,'#fff5cf');c.restore();
  for(const [x] of bridges){
   const z=at(road,x);
   for(let k=-3;k<=3;k++)stroke([[x+k*.5,z-2.25],[x+k*.5,z+2.25]],.24,'#e3dfcf');
  }
  for(const [line,d] of lines){
   const path=line.map(([x,z])=>[x,z+d]);
   stroke(path,2.68,line===rail?'#887f76':'#8c9780');
   c.save();c.lineCap='butt';c.setLineDash([.32,.54]);stroke(path,2.15,'#635f58');c.restore();
   for(const side of rails)stroke(path.map(([x,z])=>[x,z+side]),.17,'#d8d5c8');
  }
  for(const [u] of stations){
   const x=u+13.8,z=at(tram,x);
   for(let j=-5;j<=6;j++)stroke([[x-1.17,z+j*.74],[x+1.17,z+j*.74]],.38,'#f7e9be');
  }
  if(mini){
   for(const [x,n,s,,dir] of bridges)stroke([[x+dir*11,n],[x,n],[x,s],[x+dir*11,s]],3,'#fff1c4');
   c.fillStyle='#06698b';
   for(const [x] of stations)c.fillRect(x-7,at(tram,x)-2,14,5);
  }
 }
 // Arc lengths are built once. Each vehicle samples the shared clock directly,
 // so frame skips, joining late and scene reloads need no network snapshots.
 function route(line){
  const lengths=[0];
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   lengths.push(lengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));
  }
  function distance(x){
   const i=segment(line,x,true);
   return lengths[i]+(lengths[i+1]-lengths[i])*(x-line[i][0])/(line[i+1][0]-line[i][0]);
  }
  function place(root,d,lane,dir,span,y){
   const i=segment(lengths,d),a=line[i],b=line[i+1],f=(d-lengths[i])/(lengths[i+1]-lengths[i]);
   const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
   span/=scale;
   root.position.set(worldX(lane+z),y,worldZ(x));
   root.rotation.y=Math.atan2(dir*(at(line,x+span)-at(line,x-span)),-dir*2*span);
  }
  return {length:lengths.at(-1),distance,place};
 }
 
 const street=route(road),light=route(tram),heavy=route(rail);
 function timetable(dir){
  const points=[0,...stations.map(([x])=>light.distance(x)),light.length];
  if(dir<0)points.reverse();
  const legs=[],speed=13.5/scale,ramp=2.8;
  let total=0;
  for(let i=1;i<points.length;i++){
   const start=points[i-1],len=Math.abs(points[i]-start),time=len/speed+ramp;
   legs.push({start,len,time,at:total});total+=time+5;
  }
  function sample(clock){
   const t=World.wrap(clock,total);
   let leg=legs[0];
   for(let i=1;i<legs.length&&legs[i].at<=t;i++)leg=legs[i];
   const u=t-leg.at,r=Math.max(0,leg.time-u);
   const d=u<ramp?speed*u*u/(2*ramp):r<ramp?leg.len-speed*r*r/(2*ramp):speed*(u-ramp/2);
   return leg.start+dir*d;
  }
  const arrivals=stations.map((_,i)=>{
   const leg=legs[dir>0?i:stations.length-1-i];
   return leg.at+leg.time;
  });
  const since=(clock,index)=>World.wrap(clock-arrivals[index],total);
  return {total,sample,since,arrivals};
 }

 const steel=0x364958,windowBlue=0x254354,ivory=0xeeeede,cyan=0x10a5b5,red=0xc3303c;
 const paints=[0xb94437,0xe6e6de,0x546e82,0x377d82,0x36404b,0xeceada,0xb4b8bb,0xffb83f];
 function automobile(q,i){
  const color=paints[i%paints.length],van=i%5===3;
  box(q,color,0,.62,0,1.82,.72,4.06);
  box(q,windowBlue,0,1.11,-.22,1.66,van?.9:.68,van?3.15:2.2);
  if(!van){
   box(q,windowBlue,0,1.142,.94,1.64,.72,.25).rotation.x=-.58;
   box(q,windowBlue,0,1.15,-1.34,1.64,.65,.21).rotation.x=.46;
  }
  box(q,steel,0,.56,2.042,.58,.21,.035);
  box(q,0x424343,0,.014,0,1.84,.014,3.87);
  box(q,color,0,van?1.58:1.46,-.24,1.68,.12,van?3.2:2.27);
  for(const s of [-1,1]){
   box(q,color,s*.83,1.16,-.28,.06,.54,.13);
   box(q,0xffefb0,s*.58,.69,2.04,.48,.19,.06);
   box(q,red,s*.58,.69,-2.04,.48,.19,.06);
   for(const z of [-1.31,1.31]){
    rod(q,0x202930,s*.87,.34,z,.32,.18).rotation.z=pi/2;
    box(q,0xb2babe,s*.966,.34,z,.025,.26,.26).rotation.x=pi/4;
   }
  }
  box(q,ivory,0,.54,-2.043,.49,.15,.04);
 }
 function coach(parent,train,end,panto){
  const q=group(parent),l=train?13:7,w=train?2.52:2.14,h=train?3.12:2.73;
  q.userData.radius=l*.6;
  if(!train)q.userData.leaves=[];
  const color=train?0x284f87:cyan;
  box(q,steel,0,.47,0,w-.23,.59,l-.17);
  box(q,train?ivory:cyan,0,h*.54,0,w,h*.85,l-.29);
  box(q,windowBlue,0,h*.69,0,w+.035,h*.34,l-.24);
  box(q,ivory,0,h-.1,0,w+.05,.22,l-.25);
  box(q,0x8c9ba0,0,h+.12,0,w-.71,.24,l*.62);
  box(q,train?red:ivory,0,h*.483,0,w+.04,.12,l-.27);
  box(q,color,0,.66,0,w+.03,.25,l-.23);
  for(const side of [-1,1]){
   const x=side*(w/2+.035);
   for(let k=-2;k<=2;k++)box(q,train?ivory:steel,x,h*.69,k*l/6,.06,h*.35,.12);
   const door=l*.305;
   box(q,train?0xeee8db:steel,x,h*.52,door,.09,h*.72,1.39);
   for(const v of [-1,1]){
    if(train||side>0)box(q,windowBlue,x+side*.06,h*.62,door+v*.32,.05,.91,.55);
    else{
     const leaf=group(q,x-.064,0,door+v*.34);
     box(leaf,cyan,0,h*.52,0,.062,h*.72,.66);
     box(leaf,windowBlue,-.04,h*.62,0,.04,.89,.53);
     q.userData.leaves.push({leaf,door,v});
    }
   }
   box(q,0x232c31,0,.29,side*l*.31,w-.26,.34,1.67);
  }
  if(end){
   for(const s of [-1,1]){
    box(q,train?red:ivory,s*(w/2+.035),h*.28,end*l*.36,.06,.19,l*.18);
    box(q,steel,s*(w/2-.19),.34,end*l*.34,.19,.38,1.17);
   }
   const z=end*(l/2-.06);
   box(q,windowBlue,0,h*.686,z,w-.22,h*.42,.16).rotation.x=-end*.14;
   box(q,train?ivory:cyan,0,h*.37,z,w-.12,h*.25,.23);
   box(q,0xffc454,0,h*.827,z+end*.056,1.08,.125,.04);
   for(const s of [-1,1])box(q,end>0?0xffffdf:red,s*.69,h*.4,z+end*.14,.39,.14,.07);
  }
  if(end!==-1)box(q,steel,0,1.56,-l/2,w-.29,2.25,.43);
  if(panto){
   for(const s of [-1,1])box(q,steel,0,h+.62+s*.23,0,.12,.1,1.26).rotation.x=s*.39;
   box(q,steel,0,h+1.09,.55,1.5,.08,.13);
  }
  return q;
 }
 const deck=6.15,run=11.2;
 function bridge(p,solid,[x,n,s,brown,dir]){
  const q=group(p,x,0,n),l=s-n,frame=brown?0x985037:ivory,posts=Math.ceil(l/4);
  box(q,steel,0,deck-.24,l/2,3.38,.44,l+3);
  box(q,0xd2b993,0,deck-.03,l/2,3.14,.06,l+3);
  for(const side of [-1,1]){
   const u=side*1.56;
   box(q,frame,u,deck+1.16,l/2,.14,.16,l+3);
   box(q,steel,u,deck+.5,l/2,.08,.07,l+3);
   box(q,frame,u,deck-.33,l/2,.17,.46,l+3);
   for(let i=0;i<=posts;i++){
    const d=l/posts;
    box(q,frame,u,deck+.57,i*d,.14,1.21,.14);
    if(i<posts)box(q,frame,u,deck+.55,(i+.5)*d,.13,.12,Math.hypot(d,1.16)).rotation.x=(i%2?1:-1)*Math.atan(1.16/d);
   }
  }
  for(const z of [0,l]){
   box(q,0x85959a,0,deck/2-.21,z,2.37,deck-.42,2.25);solid(x,n+z,2.37,2.25,deck);
   box(q,windowBlue,-dir*1.93,4.23,z,1.6,8.46,2.64);
   solid(x-dir*1.93,n+z,1.6,2.64,8.46);
   for(const y of [1,3,5,deck,8.52])box(q,frame,-dir*1.93,y,z,1.77,.16,2.8);
   for(const a of [-1,1])box(q,frame,-dir*2.74,4.23,z+a*1.31,.13,8.46,.14);
   const count=30,h=deck/count,d=run/count;
   for(let i=0;i<count;i++)box(q,0xd2c6af,dir*(1.4+d*(i+.5)),deck-(i+1)*h,z,d+.01,h*2,2.57);
   const slope=-dir*Math.atan(deck/run);
   for(const side of [-1,1]){
    for(const y of [-.29,1.05])box(q,frame,dir*(1.4+run/2),deck/2+y,z+side*1.28,Math.hypot(deck,run),y<0?.35:.13,.14).rotation.z=slope;
    for(let j=0;j<=6;j++)box(q,frame,dir*(1.4+run*j/6),deck*(1-j/6)+.42,z+side*1.28,.1,1.28,.1);
   }
   // Keep vehicles and pedestrians under the high end clear of the steps.
   solid(x+dir*9.9,n+z,4.2,2.52,2.51);
  }
 }
 // The deck is a second walkable layer. Only the foot of each stair admits
 // ground-level walkers. A vehicle or a walker below never snaps up to it.
 function crossing(){
  function locate(pos){
   const x=east(pos.z),z=south(pos.x);
   if(pos.y<=.031)return;
   for(const b of bridges){
    const u=(x-b[0])*b[4];
    if(u>=-1.16&&u<=run+1.41&&z>=b[1]-1.07&&z<=b[2]+1.07)return b;
   }
  }
  function move(pos,dx,dz){
   const current=locate(pos),u0=east(pos.z),old=south(pos.x);
   for(const b of bridges){
    if(current&&current!==b)continue;
    const [x,n,s,,dir]=b;
    if(!current&&Math.abs(u0-x)>14)continue;
    const start=(u0-x)*dir,end=run+1.4;
    let u=start-dz*dir/scale,v=old+dx/scale;
    if(!current&&(start<end||u>=end||Math.min(Math.abs(v-n),Math.abs(v-s))>1.02))continue;
    const near=old<(n+s)/2?n:s;
    if(u>=end){
     if(walkable(worldX(v),worldZ(x+dir*u))){
      pos.set(worldX(v),.03,worldZ(x+dir*u));
     }
     return true;
    }
    u=clamp(u,-1.1,Math.abs(old-near)<=1.02?end:1.1);
    v=u>1.1?clamp(v,near-1.02,near+1.02):clamp(v,n-1.02,s+1.02);
    pos.set(worldX(v),Math.max(.04,Math.min(1,(end-u)/run)*deck),worldZ(x+dir*u));
    return true;
   }
   return false;
  }
  return {on:locate,move};
 }

 function infrastructure(p,solid,text){
  for(const [line,offset] of lines){
   for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i];
    if(u< -42||x>867)continue;
    const angle=-Math.atan2(v-z,u-x),length=Math.hypot(u-x,v-z);
    for(const side of rails){
     box(p,0xaeb6b8,(u+x)/2,.069,(v+z)/2+side+offset,length+.03,.095,.11).rotation.y=angle;
    }
    box(p,steel,(u+x)/2,line===tram?4.26:4.55,(v+z)/2+offset,length+.03,.035,.035).rotation.y=angle;
   }
  }
  // Railway cantilevers and contact wire are independent of the two tram tracks.
  for(let x=-25;x<852;x+=23){
   const v=at(rail,x);
   if(bridges.some(([u])=>Math.abs(x-u)<5)||crossingAt(x,v))continue;
   box(p,steel,x,2.85,v-1.95,.14,5.7,.17);
   box(p,steel,x,5.36,v-1,.093,.093,2.48);
   box(p,steel,x,4.45,v-1.08,.1,.1,2.34).rotation.x=-.76;
   box(p,steel,x,4.95,v,.062,.83,.071);
   solid(x,v-1.95,.17,.17,5.7);
  }
  for(const b of bridges)bridge(p,solid,b);
  for(const [x,name] of stations){
   const z=at(tram,x),a=-Math.atan((at(tram,x+9)-at(tram,x-9))/18);
   for(const side of [-1,1]){
    const q=group(p,x,0,z+.845+side*3.7,a);
    const lip=1.245*(1-1/scale);
    box(q,0xbababa,0,.043,-side*lip/2,24,.08,2.32+lip);
    box(q,0xffc942,0,.091,-side*(1.16+lip-.17/scale),24,.034,.19/scale);
    box(q,steel,0,3.18,0,16,.2,2.46);
    box(q,cyan,0,3.28,0,16.15,.11,2.56);
    for(const u of [-7,-3,3,7]){
     box(q,steel,u,1.76,side*.88,.13,2.97,.13);
     solid(x+u*Math.cos(a)+side*.88*Math.sin(a),q.position.z-u*Math.sin(a)+side*.88*Math.cos(a),.15,.15,3.1);
    }
    for(const u of [-5,5]){
     box(q,0x557a80,u,.78,side*.92,3.93,.64,.07);
     box(q,steel,u,2.56,side*.92,3.93,.09,.08);
     box(q,ivory,u,.59,side*.45,2.8,.14,.49);
     for(const r of [-1,1])box(q,steel,u+r,.32,side*.45,.12,.49,.37);
     // Seats block feet. Use small colliders along the rotated bench.
     for(const r of [-1,0,1]){
      solid(x+(u+r)*Math.cos(a)+side*.59*Math.sin(a),q.position.z-(u+r)*Math.sin(a)+side*.59*Math.cos(a),.97,.69,1.08);
     }
    }
    box(q,steel,0,2.88,side*1.23,9,.8,.11);
    // Recessed platform light strips and the direction indicator.
    for(const j of [-1,1]){
     box(q,0xffebbc,j*4.19,3.05,0,6.64,.06,.19);
     box(q,windowBlue,j*6.8,2.46,side*.94,1.78,.58,.17);
     box(q,0xffc451,j*6.8,2.48,side*1.045,1.27,.088,.058);
    }
    const label='AKÇARAY  •  '+name.toLocaleUpperCase('tr');
    const board=text(q,label,0,2.88,side*1.3,8.93,.73,'#086677');
    if(side<0)board.rotation.y=pi;
   }
  }
  for(let x=-31;x<864;x+=26){
   const z=at(tram,x)-5.3;
   if(bridges.some(([u])=>Math.abs(u-x)<4)||stations.some(([u])=>Math.abs(u-x)<13))continue;
   box(p,steel,x,2.48,z,.135,5,.135);solid(x,z,.14,.14,5);
   box(p,steel,x,4.79,z+4.2,.1,.12,8.5);
   for(const v of [4.85,7.45])box(p,steel,x,4.51,z+v,.08,.55,.08);
  }
 }
 function parking(p,solid,free,text){
  let parked=0;
  for(const [j,r] of rows.entries()){
   const {x,z,a,c,s,spacing,count,slots}=r;
   for(let i=0;i<count;i++){
    const k=i*13+j*7;
    if(k%11>2)continue;
    const center=(i-.5+(k%slots+.5)/slots)*spacing;
    const u=x+center*c,v=z+center*s;
    if(!free(u,v,2.3)||Math.abs(v-at(road,u))<5.4||bridges.some(([b,n,t])=>Math.abs(u-b)<15&&v>=n-3&&v<=t+3))continue;
    const q=group(p,u,.03,v,-a+(k%2?pi:0));
    q.scale.set(1/scale,1,1/scale);
    automobile(q,k);
    // Low wheel stops wholly inside the existing parked-car collision footprint.
    for(const side of [-1,1])box(q,0xecd995,side*.62,.094,-1.91,.55,.18,.21);
    solid(u,v,(1.92*Math.abs(c)+4.09*Math.abs(s))/scale,(4.09*Math.abs(c)+1.92*Math.abs(s))/scale,1.52);
    parked++;
   }
  }
  for(const [x,z] of [[162,-52],[205,-3],[309,-83],[359,-72],[520,-58],[696,-77],[745,-86]]){
   if(!free(x,z,.5))continue;
   box(p,steel,x,1.28,z,.11,2.56,.11);solid(x,z,.11,.11,2.56);
   box(p,ivory,x,2.46,z,1.2,1.31,.14);
   text(p,'P',x,2.46,z+.08,1.07,1.18,'#155ba0');
  }
  return parked;
 }
 function build({p,actors,solid,free,text}){
  infrastructure(p,solid,text);
  const parked=parking(p,solid,free,text),cars=[],trams=[],trains=[];
  for(const dir of [-1,1]){
   const schedule=timetable(dir);
   for(let j=0;j<3;j++){
    const parts=[1,0,-1].map(end=>coach(actors,false,end,!end));
    trams.push({parts,dir,schedule,offset:(j/3+.05)*schedule.total});
   }
   for(let i=0;i<9;i++){
    const root=group(actors);automobile(root,i+(dir+1)*2);
    cars.push({root,ready:true,dir,offset:(i+.18+(i*7%5)*.082)*street.length/9});
   }
  }
  for(let j=0;j<2;j++){
   const parts=[1,0,0,0,-1].map((end,i)=>coach(actors,true,end,i===1||i===3));
   trains.push({parts,offset:(j+.27)*heavy.length/2});
  }
  function update(t){
   for(const car of cars){
    const d=World.wrap(car.offset+t*car.dir*8.8/scale,street.length);
    street.place(car.root,d,car.dir*1.24,car.dir,2,.03);
   }
   for(const tram of trams){
    const {dir,parts,offset,schedule}=tram;
    tram.clock=t+offset;
    const d=schedule.sample(tram.clock);
    let open=0;
    for(let i=0;i<stations.length;i++){
     const e=schedule.since(tram.clock,i);
     if(e<5){open=clamp(Math.min(e,5-e)*2.6,0,1);break;}
    }
    if(tram.open!==open){
     tram.open=open;
     for(const part of parts)for(const {leaf,door,v} of part.userData.leaves)
      leaf.position.z=door+v*(.34+open*.68);
    }
    for(let i=0;i<parts.length;i++)light.place(parts[i],d+dir*(1-i)*7/scale,dir>0?2.14:-.45,dir,3,.065);
   }
   for(const {parts,offset} of trains){
    const d=World.wrap(t*21/scale+offset,heavy.length);
    for(let i=0;i<parts.length;i++)heavy.place(parts[i],d+(2-i)*13/scale,0,1,6,.065);
   }
  }
  function railAt(x,z,r=.28){
   for(const list of [trams,trains]){
    const length=list===trams?7:13,width=list===trams?2.2:2.6;
    for(const vehicle of list)for(const part of vehicle.parts){
     const p=part.position;
     if(Math.abs(p.z-z)<length/2+r+1&&Math.abs(p.x-x)<length/2+r+1&&
        World.touchesCircle(World.box(p.x,p.z,width,length,part.rotation.y),x,z,r))return true;
    }
   }
   return false;
  }
  function carAt(x,z){
   if(railAt(x,z))return true;
   for(const {root} of cars){
    const p=root.position;
    if(Math.abs(p.x-x)<2.7&&Math.abs(p.z-z)<2.7&&World.touchesCircle(World.carBox(p.x,p.z,root.rotation.y),x,z,.27))return true;
   }
   return false;
  }
  update(0);
  return {cars,trains,trams,parked,update,carAt,railAt,...crossing()};
 }
 return {paint,reserved,tracks,crossingAt,build,bridges,stations,stopZ:x=>at(tram,x)};
})();
