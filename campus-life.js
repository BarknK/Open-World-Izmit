'use strict';

function campusLandmarks({scene,part,board,alt,obstacle,buildings,roadClear,allowed,noise}){
 const bronze=0x99593b,stone=0xeee3ca,steel=0x243b41,oak=0xad673d;
 const column=new T.CylinderGeometry(.5,.5,1,14);
 const crown=new T.DodecahedronGeometry(.5,0);
 function flagpole(x,z,h){
  const y=alt(x,z);
  part(x,y+h*.5,z,.108,h,.108,0xd6dcdb,0,column);
  const flag=new T.Mesh(new T.PlaneGeometry(2.55,1.7),new T.MeshBasicMaterial({map:flagMap,side:T.DoubleSide}));
  flag.position.set(x+1.27,y+h-1,z);scene.add(flag);
 }
 function garden(x,z,length,angle){
  const dx=Math.cos(angle),dz=-Math.sin(angle);
  const y=alt(x,z);
  part(x,y+.07,z,length,.36,1.18,0xb9aba0,angle);
  part(x,y+.28,z,length-.18,.09,1,0x574334,angle);
  for(let j=0;j<length*5;j++){
   const l=noise()*(length-.36)-length/2+.18,v=noise()*.74-.37;
   const px=x+dx*l-dz*v,pz=z+dz*l+dx*v;
   part(px,y+.4,pz,.47,.33,.48,j%2?0x507443:0x789240,angle,crown);
   part(px,y+.54+noise()*.13,pz,.19,.15,.18,[0xe16354,0xffca50,0xffebd2,0xb678af][j%4],angle,crown);
  }
 }
 // Two traffic lanes and the pedestrian checkpoint share a continuous canopy.
 function gates(part,alt,obstacle,board){
 const gateY=alt(64,-1);
 for(const x of [52,62.8,74.95]){
  const y=alt(x,-1);
  part(x,y+2.1,-1,.64,4.74,6.4,steel);
  for(let j=0;j<7;j++)part(x,y+.4+j*.54,-1,.72,.085,6.45,0x718088);
  obstacle(x,-1,.7,6.35);
 }
 part(64,gateY+4.93,-1,26,1.27,8.94,steel);
 part(64,gateY+5.62,-1,26.4,.14,9.25,0xb9bdb8);
 for(const s of [-1,1]){
  board('A  KAPISI      •      KOCAELİ  ÜNİVERSİTESİ',64,gateY+4.96,-1+4.51*s,19,s<0?pi:0,'#20343e','#f7f5ee',1.08);
  for(const x of [54,61,65,73])part(x,gateY+4.26,-1+s*2.48,1.4,.08,.38,0xffebc0);
 }
 for(const x of [53.35,72.85]){
  const y=alt(x,-1);
  part(x,y+1.44,-1,1.95,3.1,4.5,0x385b65);
  for(const j of [.47,2.93])part(x,y+j,-1,2.08,.69,4.67,0x63747a);
  for(const s of [-1,1])part(x+s*.9,y+1.61,-1,.11,2.41,4.6,steel);
  obstacle(x,-1,2.04,4.52);
 }
 for(const x of [47,81])flagpole(x*S,-.5*S,9);
 // Central roundabout with a low pool, a tiered stone bowl and water jets.
 const centerY=alt(64,27.4);
 for(const [w,h,y,color] of [[14,.72,.05,0xb6aa96],[13.6,.22,.47,stone],[13,.1,.6,0x54adbc],[3.8,.75,.9,0xddd3bc],[1.3,1.8,1.54,stone],[4.2,.22,2.36,0xdad7c4],[3.99,.1,2.52,0x5dabb9]])
  part(64,centerY+y,27.4,w,h,w,color,0,column);
 const fountain=new T.Group();
 scene.add(fountain);
 const water=new T.MeshStandardMaterial({color:0xaddfee,roughness:.19,transparent:true,opacity:.72});
 for(let j=0;j<18;j++){
  const a=j*tau/18;
  const jet=new T.QuadraticBezierCurve3(vec(2,2.51,0),vec(4,3.43,0),vec(5.55,.57,0));
  const stream=new T.Mesh(new T.TubeGeometry(jet,14,.044,5,false),water);
  stream.scale.set(S,1,S);stream.position.set(64*S,centerY,27.4*S);stream.rotation.y=a;fountain.add(stream);
  part(64+5.55*Math.cos(a),centerY+.669,27.4-5.55*Math.sin(a),.61,.1,.41,0xc7ece8,a,crown);
 }
 obstacle(64,27.4,14,14,0,'round',5.8*S);

 const y=alt(373.72,87);
 for(const x of [363.37,373.72,384.07]){
  part(x,alt(x,87)+2,87,.9,4.85,5,steel);
  obstacle(x,87,.9,5);
 }
 part(373.72,y+4.59,87,22.4,1.25,7,steel);
 for(const sign of [-1,1])board('B KAPISI   •   KOCAELİ ÜNİVERSİTESİ',373.72,y+4.6,87+sign*3.54,19,sign<0?pi:0,'#20343e','#f7f5ee',.94);
 }
 const S=Umuttepe.scale;
 gates((x,y,z,w,h,d,...rest)=>part(x*S,y,z*S,w*S,h,d*S,...rest),
  (x,z)=>alt(x*S,z*S),(x,z,w,d,...rest)=>obstacle(x*S,z*S,w*S,d*S,...rest),
  (text,x,y,z,w,...rest)=>board(text,x*S,y,z*S,w*S,...rest));
 const focus=new Map([
  [299033350,['TEKNOLOJİ FAKÜLTESİ',0xa05d48,21]],
  [298540231,['KÜTÜPHANE',0x485761,22]],
  [299033668,['ÖĞRENCİ YEMEKHANESİ',0x9a4939,25]],
  [299203729,['SOSYAL TESİSLER',0x86604a,17]],
  [299032569,['REKTÖRLÜK',0x595d64,16]],
  [299033352,['KÜLTÜR VE KONGRE MERKEZİ',0x8e5432,28]],
  [299203727,['BİLGİ İŞLEM',0x31605f,11]],
  [5846753,['MÜHENDİSLİK FAKÜLTESİ',0x9d5943,14]]
 ]);
 for(const b of buildings){
  if(!focus.has(b.id))continue;
  const [title,accent,spanWidth]=focus.get(b.id),width=spanWidth*.85;
  const [,x,z,nx,nz]=b.door,angle=Math.atan2(nx,nz);
  const y=alt(x,z),top=Math.max(...b.r[0].map(p=>alt(...p)))+b.h-y;
  const point=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
  function fit(u,h,v,w,height,d,color,geo){
   const [a,c]=point(u,v);part(a,y+h,c,w,height,d,color,angle,geo);
  }
  const library=b.id===298540231,dining=b.id===299033668;
  const glassTop=library?top-1:Math.min(top-.8,7.72);
  for(const side of [-1,1]){
   const span=width/2-2.17;
   const middle=side*(2.17+span*.5);
   fit(middle,glassTop/2,.38,span,glassTop,.22,steel);
   const bays=Math.ceil(span/1.57);
   for(let k=0;k<bays;k++){
    const u=side*(2.17+span*(k+.5)/bays);
    const floors=Math.ceil(glassTop/1.95);
    for(let f=0;f<floors;f++){
     fit(u,(f+.5)*glassTop/floors,.51,span/bays-.094,glassTop/floors-.085,.08,
      [0x304757,0x445d6e,0x4e7086,0x63899b,0x7699a5,0x88abb0][Math.min(5,f)]);
    }
   }
   for(const u of [side*2.22,side*(width*.5)]){
    fit(u,glassTop/2,.64,.43,glassTop+.35,.73,library?stone:accent);
    for(let h=.6;h<glassTop;h+=.88)fit(u,h,.65,.46,.079,.76,library?0xc0afa0:0xd5bda4);
   }
   const [a,c]=point(side*(width*.5+1.5),3.3);
   if(allowed(a,c)&&roadClear(a,c,1))garden(a,c,3.7,angle);
   if(side<0)flagpole(...point(side*(width*.5-.88),2.53),7.82);
  }
  fit(0,glassTop+.32,.43,width+.85,.78,.94,stone);
  fit(0,glassTop+.76,.46,width+1.16,.15,1.17,accent);
  if(library){
   // The centre bay projects in two angled facets below the skylight.
   const lantern=new T.Mesh(new T.ConeGeometry(5.2,2.85,4),new T.MeshStandardMaterial({color:0x557a86,roughness:.25}));
   const [a,c]=point(0,-5);
   lantern.position.set(a,y+top+1.36,c);lantern.rotation.y=angle+pi/4;
   scene.add(lantern);
   for(const side of [-1,1]){
    const [a,c]=point(side*1.17,1.15);
    const tilt=angle+side*.36;
    part(a,y+glassTop/2+2.11,c,2.54,glassTop-4.18,.13,0x294657,tilt);
    for(let h=4.38;h<glassTop;h+=1.36)part(a,y+h,c,2.58,.091,.21,steel,tilt);
    part(a,y+glassTop+.21,c,2.62,.48,.33,stone,tilt);
   }
   fit(0,glassTop/2+2.11,1.63,.13,glassTop-4.18,.12,steel);
  }else if(dining){
   for(const s of [-1,1])for(let j=0;j<16;j++){
    const u=s*(3.8+j*.54);
    fit(u,3.26,1.45,.536,.165,1.97,j%2?0xffeaca:0xba4936);
    fit(u,3.09,2.39,.535,.34,.075,j%2?0xffeaca:0xba4936);
   }
   for(const u of [-11.8,-6.3,6.3,11.8])fit(u,1.67,2.24,.12,3.31,.12,oak,column);
   for(let i=0;i<3;i++)fit(0,top+.18*i,.14-i*.33,width+2.6-i*.52,.23,1.25,0x9f5140);
  }else if(b.id===299033350){
   for(const s of [-1,1]){
    for(let j=0;j<7;j++)fit(s*(7.51+j*.48),glassTop/2,.89,.126,glassTop,.75,0xc99169);
    for(let j=0;j<3;j++)fit(s*13.85,1.78+3.14*j,.23,6.25,.17,.48,accent);
   }
   fit(0,top+.15,.47,width+2,.39,1.67,bronze);
   for(let j=-5;j<=5;j++)fit(j*.65,3.21,2.08,.098,.115,3.62,steel);
  }else if(b.id===299033352||b.id===299032569){
   for(let j=-3;j<=3;j++){
    if(j===0)continue;
    fit(j*width/6,glassTop*.5,1.33,.53,glassTop,.53,stone,column);
   }
   fit(0,glassTop,1.19,width+1.07,.44,2.44,accent);
  }
  fit(0,1.38,.53,4.22,2.77,.38,steel);
  for(const s of [-1,1]){
   fit(s*.82,1.32,.78,1.56,2.46,.1,0x55798a);
   fit(s*.13,1.16,.9,.055,.91,.07,0xe1d0b2);
   fit(s*2.81,1.67,2.48,.24,3.34,.24,steel,column);
  }
  fit(0,3.41,1.69,7.14,.29,3.31,accent);
  fit(0,3.94,3.24,7.16,1,.19,steel);
  board(title,x+nx*3.36,y+3.95,z+nz*3.36,7.08,angle,'#20343d','#f7efd9',.95);
  for(let j=-3;j<=3;j++)fit(j,3.24,2.75,.49,.05,.34,0xffedbf);
  if(dining||library){
   for(const s of [-1,1])for(let j=0;j<3;j++){
    const [a,c]=point(s*(6.5+j*4.7),7.4);
    if(!allowed(a,c)||!roadClear(a,c,1.8))continue;
    const h=alt(a,c);
    part(a,h+.42,c,.102,.84,.102,steel,0,column);
    part(a,h+.83,c,1.69,.105,1.69,oak,0,column);
    part(a,h+1.83,c,.067,2.39,.067,steel,0,column);
    part(a,h+2.56,c,3.65,.65,3.65,j%2?0xdf9951:0x2b8983,0,cone);
   for(const k of [-1,1])part(a+k*.95,alt(a+k*.95,c)+.29,c,.55,.6,.55,bronze,0,column);
    obstacle(a,c,1.44,1.44);
   }
  }
 }
}


// The two directions of the campus ring follow separate mapped carriageways.
class CampusDrive {
 constructor(campus,parent,people){
  this.people=people;
  this.people.forEach((a,i)=>{a.netId=i;a.homePose=a.model.root.position.clone();});
  this.driving=false;
  this.speed=0;
  this.traffic=[];
  const roads=Umuttepe.roads;
  this.streets=roads.filter(([k,,id])=>['service','residential','secondary','unclassified','trunk'].includes(k)&&id!==299332017);
  for(const [k,curve] of World.rings(T,KOUMAP).entries()){
   const length=curve.getLength();
   for(let i=0;i<12;i++){
    const vehicle=car(i,parent,campus);
    this.traffic.push({...vehicle,curve,length,distance:length*(i+.42*k)/12,velocity:7.4+.6*k});
   }
  }
  this.vehicle=car(99,parent,campus,0x177d88);
  this.vehicle.root.scale.setScalar(.00001);this.vehicle.shadow.visible=false;
  this.button=$('drive');
  this.button.onclick=()=>this.toggle();
 }
 clear(x,z,angle){
  return Umuttepe.carClear(World.carBox(x,z,angle));
 }
 nearest(){
  const candidates=[];
  if(TransitWP07.near(pos))for(const z of [-20,-26,-14,-8]){
   candidates.push({x:59*Umuttepe.scale,z,angle:0,distance:-1,gate:true});
  }
  for(const [,points] of this.streets)for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b,length=Math.hypot(dx,dz);
   if(length<3.8)continue;
   const t=clamp(((pos.x-a)*dx+(pos.z-b)*dz)/(length*length),.07,.93);
   const x=a+dx*t,z=b+dz*t;
   const angle=Math.atan2(dx,dz);
   for(const shift of [0,-5,5,-10,10,-16,16]){
    if(t*length+shift<0||t*length+shift>length)continue;
    const a=x+shift*dx/length,b=z+shift*dz/length;
    candidates.push({x:a,z:b,angle,distance:Math.hypot(pos.x-a,pos.z-b)});
   }
  }
  const sorted=candidates.sort((a,b)=>a.distance-b.distance);
  let fallback;
  for(const start of sorted){
   const {x,z,angle}=start;
   if(!this.clear(x,z,angle)||this.vehicleAt(x,z,angle)||this.pedestrianAt(x,z,angle)||
      this.traffic.some(v=>Math.hypot(v.root.position.x-x,v.root.position.z-z)<6))continue;
   const heading=angle+(!start.gate&&Math.cos(angle-yaw)>0?pi:0);
   fallback??={...start,angle:heading};
   for(const a of [heading,heading+pi]){
    const free=Array.from({length:25},(_,i)=>(i+1)*.4).every(d=>{
     const px=x+d*Math.sin(a),pz=z+d*Math.cos(a);
     return this.clear(px,pz,a)&&!this.pedestrianAt(px,pz,a,1)&&!this.vehicleAt(px,pz,a);
    });
    if(free)return {...start,angle:a};
   }
   if(start.distance>Math.max(40,fallback.distance+25))break;
  }
  return fallback;
 }
 toggle(){
  if(!campusActive||journey||document.querySelector('dialog[open]'))return;
  if(Online.riding()){Online.dismount();return;}
  Online.dismount();
  if(this.driving){
   for(const r of [1.84,2.6,3.5,5])for(let i=0;i<12;i++){
    const angle=this.heading+pi/2+i*pi/6;
    const x=pos.x+Math.sin(angle)*r,z=pos.z+Math.cos(angle)*r;
    if(!Umuttepe.allowed(x,z)||this.pedestrianAt(x,z,angle)||this.vehicleAt(x,z,angle))continue;
    this.reset();
    pos.set(x,Umuttepe.alt(x,z),z);pitch=.16;
    return;
   }
   return;
  }
  const start=this.nearest();
  if(!start)return;
  this.driving=true;this.speed=0;this.heading=start.angle;
  this.steer=this.roll=this.dive=this.spin=0;this.viewAngle=this.heading;
  this.previousCamera=firstPerson;
  player.root.visible=false;player.shadow.visible=false;
  pos.set(start.x,Umuttepe.alt(start.x,start.z),start.z);
  this.vehicle.root.scale.setScalar(1);this.vehicle.shadow.visible=true;
  document.body.classList.add('driving');
  this.button.textContent='V  ·  Araçtan in';
  $('run').textContent='Fren';
  resetMovementInput();startMusic();this.step(0);
 }
 reset(){
  if(!this.driving)return;
  this.driving=false;this.speed=0;
  this.vehicle.root.scale.setScalar(.00001);this.vehicle.shadow.visible=false;
  player.root.visible=true;firstPerson=this.previousCamera;
  player.root.scale.setScalar(firstPerson?.00001:1);player.shadow.visible=!firstPerson;
  document.body.classList.remove('driving');
  this.button.textContent='V  ·  Araca bin';$('run').textContent='Koş';resetMovementInput();
 }
 place(vehicle,x,z,heading){
  const y=Umuttepe.alt(x,z),dx=Math.sin(heading),dz=Math.cos(heading);
  const slope=(sx,sz)=>Math.atan2(Umuttepe.alt(x+sx,z+sz)-Umuttepe.alt(x-sx,z-sz),2);
  vehicle.root.position.set(x,y+.057,z);
  vehicle.root.rotation.set(-slope(dx,dz),heading,slope(dz,-dx),'YXZ');
  vehicle.shadow.position.set(x,y+.072,z);
  vehicle.shadow.quaternion.copy(vehicle.root.quaternion);
  vehicle.shadow.rotateX(-pi/2);
 }
 vehicleAt(x,z,a,previous=null){
  const car=World.carBox(x,z,a);
  const blocked=(p,b)=>Math.abs(p.x-x)<5&&Math.abs(p.z-z)<5&&
   World.blockedByCar(car,World.carBox(p.x,p.z,b),previous);
  return this.traffic.some(v=>v.ready&&blocked(v.root.position,v.root.rotation.y))||
   Online.nearby().some(v=>v.car&&blocked(v,v.angle));
 }
 pedestrianAt(x,z,a,sign=0){
  const u=Math.sin(a),v=Math.cos(a);
  const inside=p=>{
   const dx=p.x-x,dz=p.z-z;
   if(Math.abs(dx)>3||Math.abs(dz)>3)return false;
   const front=dx*u+dz*v;
   return front*sign>=0&&Math.abs(front)<2.44&&Math.abs(dx*v-dz*u)<1.29;
  };
  return Online.nearby().find(v=>!v.car&&!v.riding&&inside(v))||
   this.people.find(actor=>!actor.fall&&!(actor.cooldown>0)&&inside(actor.model.root.position));
 }
 sit(actor,angle=this.heading){
  if(!actor?.model||actor.seated||actor.fall||actor.cooldown>0||Math.abs(this.speed)<.15)return;
  const p=actor.model.root.position;
  const side=((p.x-pos.x)*Math.cos(angle)-(p.z-pos.z)*Math.sin(angle))<0?-1:1;
  const forward=angle+(this.speed<0?pi:0);
  for(const d of [2.6,2.15])for(const turn of [1.09,1.36,.79,-1.13,-1.46,.5,0]){
   const a=forward+turn*side*Math.sign(this.speed),dx=d*Math.sin(a),dz=d*Math.cos(a);
   if(![.16,.32,.48,.64,.8,1].every(k=>Umuttepe.allowed(p.x+dx*k,p.z+dz*k,false,.39)))continue;
   const hit={id:actor.netId,x:p.x,z:p.z,dx,dz};
   actor.fall={...hit,elapsed:0,at:Online.active()?Online.clock():null};
   Online.impact(hit);return;
  }
 }
 receive(hits){
  for(const h of hits){
   const actor=this.people[h.id];
   if(!actor||actor.seated||actor.lastHit===h.at)continue;
   actor.lastHit=h.at;
   actor.fall={...h,elapsed:0};
  }
 }
 recover(actor,dt){
  if(actor.cooldown>0)actor.cooldown-=dt;
  if(!actor.fall)return false;
  const m=actor.model,f=actor.fall;
  const shared=f.at!=null&&Online.active();
  f.elapsed=shared?Math.max(0,Online.clock()-f.at):f.elapsed+dt;
  const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
  const flight=clamp(f.elapsed/.62,0,1),arc=4*flight*(1-flight);
  const sit=smooth(f.elapsed/.27)*(1-smooth((f.elapsed-1.14)/.64));
  const p=m.root.position;
  const resume=smooth((f.elapsed-1.78)/1.55);
  const target=shared&&actor.track?actor.track(Online.clock()):{x:f.x,z:f.z};
  const x=f.x+f.dx*smooth(flight),z=f.z+f.dz*smooth(flight);
  p.x=x+(target.x-x)*resume;p.z=z+(target.z-z)*resume;
  const ground=Umuttepe.alt(p.x,p.z);
  p.y=ground+.04+arc*.76;
  m.shadow.position.set(p.x,ground+.055,p.z);
  if(resume>0){
   m.body.rotation.x=0;m.body.position.z=0;
   for(const {leg,arm} of m.limbs)leg.rotation.z=arm.rotation.z=0;
   m.root.rotation.y=Math.atan2(target.x-x,target.z-z);
   pose(m,2.1,dt,shared?Online.clock():time);
   if(f.elapsed>=3.33){
    actor.fall=null;actor.cooldown=1.7;
    if(!actor.track)p.copy(actor.homePose);
    return false;
   }
   return true;
  }
  // Rotate around the hips. Feet come forward as the pelvis reaches the ground.
  const lean=sit*(-.16+.39*smooth((f.elapsed-1)/.43));
  m.body.rotation.set(lean,0,0);
  m.body.position.set(0,.805*(1-Math.cos(lean))-.646*sit,-.805*Math.sin(lean));
  for(const {leg,arm,side} of m.limbs){
   leg.rotation.set(-1.52*sit-lean,0,side*.13*sit);
   arm.rotation.set(-.72*sit,0,side*.52*sit);
  }
  return true;
 }
 step(dt){
  const throttle=clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joystick.y,-1,1);
  // The accelerator also works while the joystick is used just for steering.
  const pedal=touchBoost&&throttle>=-.15?1:throttle;
  const turn=clamp(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joystick.x,-1,1);
  const braking=keys.has('Space')||running;
  const oldSpeed=this.speed;
  const boost=touchBoost||keys.has('ShiftLeft')||keys.has('ShiftRight');
  const vmax=boost?34:23;
  const slices=Math.max(1,Math.ceil(dt*90)),h=dt/slices;
  for(let i=0;i<slices;i++){
   const s=Math.abs(this.speed);
   const resist=.66+.002*s*s;
   const brake=braking?25:pedal*this.speed<0?15:0;
   this.steer=T.MathUtils.damp(this.steer,-turn*(.61/(1+.007*s*s)),turn?6:10,h);
   const ux=Math.sin(this.heading),uz=Math.cos(this.heading);
   const grade=(Umuttepe.alt(pos.x+ux,pos.z+uz)-Umuttepe.alt(pos.x-ux,pos.z-uz))*.5;
   const motor=brake?0:pedal*(pedal>0?(boost?15:9):5.4)*Math.max(0,1-.62*(s/vmax)**3);
   const force=motor-((s>.25||motor)&&!brake?8*grade:0);
   this.speed+=force*h;
   this.speed=Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-(resist+brake+(s>vmax?6:0))*h);
   this.speed=clamp(this.speed,-8,Math.max(vmax,s));
   if(!this.speed)continue;
   const travel=this.speed*h;
   const omega=clamp(this.speed*Math.tan(this.steer)/2.6,-1.38,1.38);
   const angle=this.heading+omega*h;
   const x=pos.x+Math.sin(angle)*travel,z=pos.z+Math.cos(angle)*travel;
   const person=this.pedestrianAt(x,z,angle,Math.sign(travel));
   if((person&&!person.model)||!this.clear(x,z,angle)||this.vehicleAt(x,z,angle,World.carBox(pos.x,pos.z,this.heading))){
    this.speed=0;break;
   }
   if(person)this.sit(person,angle);
   pos.set(x,Umuttepe.alt(x,z),z);this.heading=angle;
   this.spin+=travel/.345;
  }
  this.place(this.vehicle,pos.x,pos.z,this.heading);
  this.dive=T.MathUtils.damp(this.dive,clamp((oldSpeed-this.speed)/Math.max(.01,dt)*.004,-.033,.06),10,dt);
  this.roll=T.MathUtils.damp(this.roll,clamp(this.steer*this.speed**2*.002,-.052,.052),7,dt);
  this.vehicle.root.rotation.x+=this.dive;
  this.vehicle.root.rotation.z+=this.roll;
  for(const {joint,front} of this.vehicle.wheels)joint.rotation.set(this.spin,front?this.steer:0,0,'YXZ');
  this.viewAngle=T.MathUtils.damp(this.viewAngle,this.heading,8,dt);
  yaw=this.viewAngle+pi;
  this.camera();
 }
 camera(speed=this.speed){
  const target=pos.clone();target.y+=1.12;
  const back=vec(Math.sin(yaw),0,Math.cos(yaw));
  let distance=7.75+Math.abs(speed)*.085;
  for(let d=1.5;d<distance;d+=.35)if(!Umuttepe.allowed(pos.x+back.x*d,pos.z+back.z*d,true)){distance=d-.35;break;}
  camera.position.copy(target).addScaledVector(back,distance);
  camera.position.y=Math.max(target.y+3.22,Umuttepe.alt(camera.position.x,camera.position.z)+2.6);
  camera.lookAt(target.addScaledVector(back,-2.65));
  if(this.driving){
   const label=Math.round(Math.abs(this.speed)*3.6)+' km/sa';
   if($('speed').textContent!==label)$('speed').textContent=label;
  }
 }
 animate(dt){
  const shared=Online.traffic()?.ring;
  for(const [index,vehicle] of this.traffic.entries()){
   const {curve,length}=vehicle;
   if(shared){
    const delta=World.wrap(shared[index]-vehicle.distance+length/2,length)-length/2;
    vehicle.distance=World.wrap(vehicle.distance+delta*(Math.abs(delta)>3?1:1-Math.exp(-19*dt)),length);
    const u=vehicle.distance/length,p=curve.getPointAt(u),dir=curve.getTangentAt(u);
    this.place(vehicle,p.x,p.z,Math.atan2(dir.x,dir.z));vehicle.ready=true;
    for(const {joint} of vehicle.wheels)joint.rotation.x=vehicle.distance/.345;
    continue;
   }
   const queued=this.traffic.some(other=>other!==vehicle&&other.curve===curve&&
    (other.distance-vehicle.distance+length)%length<6.7);
   if(queued)continue;
   const nextDistance=(vehicle.distance+vehicle.velocity*dt)%length;
   const p=curve.getPointAt(nextDistance/length);
   const dir=curve.getTangentAt(nextDistance/length);
   const gap=Math.hypot(pos.x-p.x,pos.z-p.z);
   const lateral=Math.abs((pos.x-p.x)*dir.z-(pos.z-p.z)*dir.x);
   if(gap<(this.driving?5.3:3.2)&&lateral<(this.driving?2.1:1.32)&&
      (pos.x-p.x)*dir.x+(pos.z-p.z)*dir.z>0&&vehicle.ready)continue;
   const a=Math.atan2(dir.x,dir.z);
   if(vehicle.ready&&this.driving&&gap<5&&World.blockedByCar(
    World.carBox(p.x,p.z,a),World.carBox(pos.x,pos.z,this.heading),
    World.carBox(vehicle.root.position.x,vehicle.root.position.z,vehicle.root.rotation.y)))continue;
   if(vehicle.ready&&gap<110&&this.pedestrianAt(p.x,p.z,a,1))continue;
   vehicle.distance=nextDistance;vehicle.ready=true;
   for(const {joint} of vehicle.wheels)joint.rotation.x=nextDistance/.345;
   this.place(vehicle,p.x,p.z,Math.atan2(dir.x,dir.z));
  }
 }
}


const simitRing=new THREE.TorusGeometry(.109,.026,7,21);
class CampusBreak {
 constructor(crowd,campus,x,z,angle,coffee,seated=false){
  this.model=person(false,null,crowd,campus);
  const m=this.model;
  m.root.position.set(x,Umuttepe.alt(x,z)+(seated?-.63:.025),z);
  m.root.rotation.y=angle;
  this.seated=seated;this.coffee=coffee;
  if(seated){
   for(const {leg,side} of m.limbs){
    leg.rotation.x=-pi/2;leg.rotation.z=side*.17;
   }
   m.shadow.visible=false;
  }
  this.arm=m.limbs[1].arm;
  this.food=group(m.body);
  if(coffee){
   rod(this.food,0xd79e67,0,0,0,.074,.178);
   rod(this.food,0xf8efd9,0,.093,0,.082,.029);
   rod(this.food,0x225747,0,-.012,0,.076,.068);
  }else{
   shape(this.food,simitRing,0xb75b23,0,0,0,1,1,1);
   for(let i=0;i<16;i++)box(this.food,0xffdb95,Math.sin(i*pi/8)*.109,Math.cos(i*pi/8)*.109,.025,.013,.006,.006);
  }
 }
 update(dt,t){
  const m=this.model;
  const bite=Math.pow(Math.max(0,Math.sin(t*.94+m.basePhase)),2);
  if(!this.seated)pose(m,0,dt,t);
  else m.body.rotation.x=.075+.04*Math.sin(t+m.phase);
  this.arm.rotation.x=-1.04-bite*1.05;
  this.arm.rotation.z=-.12-.35*bite;
  this.food.position.set(.238-.18*bite,1.12+.4*bite,.53-.19*bite);
  this.food.rotation.x=this.coffee?-.09-.52*bite:.17+.25*bite;
 }
}

class KiteFlyer {
 constructor(crowd,campus,x,z,index){
  this.model=person(false,null,crowd,campus);
  this.model.root.position.set(x,Umuttepe.alt(x,z),z);
  this.kite=group(crowd);
  this.string=box(crowd,0xebe2cb,0,0,0,.017,1,.017);
  const sail=[0xd85439,0x0287ac,0xffbc38,0x87468b];
  for(let i=0;i<4;i++){
   const g=new T.BufferGeometry();
   const corner=[[0,1,0],[.83,0,0],[0,-1.36,0],[-.83,0,0]];
   g.setAttribute('position',new T.Float32BufferAttribute([0,0,.11,...corner[i],...corner[(i+1)%4]],3));
   g.setIndex([0,1,2,0,2,1]);g.computeVertexNormals();
   shape(this.kite,g,sail[(index+i)%4],0,0,0,1,1,1);
  }
  this.tail=[];
  for(let i=0;i<13;i++){
   const ribbon=box(this.kite,sail[(i+index)%4],0,-1.35-i*.19,0,.085,.26,.055);
   this.tail.push(ribbon);
  }
 }
 update(dt,t){
  const m=this.model,p=m.root.position;
  pose(m,0,dt,t);
  m.limbs[1].arm.rotation.x=-1.85-.13*Math.sin(t*2);
  const phase=t*.86+m.basePhase;
  this.kite.position.set(p.x+4*Math.sin(phase*.68),p.y+10.3+1.26*Math.sin(phase),p.z+6.4+Math.cos(phase));
  this.kite.rotation.set(-.39,.27*Math.cos(phase),.36*Math.cos(phase*.82));
  const hand=vec(p.x+.31,p.y+1.52,p.z+.55),line=this.kite.position.clone().sub(hand);
  this.string.position.copy(hand).addScaledVector(line,.5);
  this.string.scale.y=line.length();this.string.quaternion.setFromUnitVectors(vec(0,1,0),line.normalize());
  this.tail.forEach((r,i)=>{r.position.x=Math.sin(phase*4-i*.5)*i*.024;r.rotation.z=.36*Math.cos(phase*4-i*.5);});
 }
}

class CampusAnimal {
 constructor(crowd,campus,x,z,type){
  this.root=group(crowd);this.type=type;this.home=vec(x,0,z);
  this.phase=rand(0,tau);this.angle=this.phase;this.legs=[];this.wings=[];
  const bird=type==='bird',cat=type==='cat',small=type==='squirrel';
  const color=bird?0x8194a4:small?0xb05f31:cat?pick([0xe19444,0x63574f,0xe6dcd0]):pick([0xb08153,0xd2a263,0x594536]);
  this.root.position.set(x,Umuttepe.alt(x,z),z);
  const m=this.body=group(this.root);
  const scale=bird?.59:small?.55:cat?.93:1.43;
  m.scale.setScalar(scale);
  oval(m,color,0,.299,0,.291,.328,.576);
  oval(m,bird?0x345464:color,0,.481,.243,.279,.284,.269);
  oval(m,bird?0xe6a442:0xf2dab2,0,.452,.383,.151,.107,.147);
  if(!bird)oval(m,0x342e2b,0,.476,.455,.061,.044,.038);
  for(const s of [-1,1]){
   oval(m,0x17191d,s*.086,.52,.344,.037,.042,.036);
   if(bird){
    const wing=group(m,s*.11,.373,0);
    oval(wing,0x394d66,s*.14,0,-.074,.39,.071,.293);
    this.wings.push(wing);
   }else if(!cat&&!small){
    oval(m,0x573626,s*.134,.48,.198,.105,.283,.163);
    rod(m,0xc04c3a,0,.386,.208,.137,.04);
   }else shape(m,cone,color,s*.083,.622,.222,.122,.174,.127);
   for(const k of bird?[0]:[-1,1]){
    const leg=group(m,s*.08,.243,.168*k);
    rod(leg,bird?0xe4953c:color,0,-.095,0,bird?.016:.049,.23);
    oval(leg,bird?0xca7a29:0xeee1ce,0,-.207,.026,.094,.074,.139);
    this.legs.push(leg);
   }
  }
  this.tail=group(m,0,.329,-.236);
  if(small){
   oval(this.tail,0x90471e,0,.2,-.141,.19,.49,.231).rotation.x=-.54;
   oval(this.tail,color,0,.386,-.188,.218,.26,.28);
  }else oval(this.tail,color,0,.105,-.145,.063,.068,.461).rotation.x=.59;
  this.shadow=shade(campus,x,z,scale*.77,scale*.97);
 }
 update(dt,t){
  const {root,type,phase,home}=this,p=root.position;
  const online=Online.active();
  if(online){
   const a=t*.56+phase;
   const x=home.x+1.65*Math.cos(a),z=home.z+1.15*Math.sin(a*1.4);
   if(Umuttepe.allowed(x,z))p.set(x,0,z);else p.copy(home);
   this.angle=Math.atan2(-1.65*Math.sin(a),1.61*Math.cos(a*1.4));
   this.flight=type==='bird'&&Math.sin(.41*t+phase)>.88?1:0;
  }
  const close=!online&&Math.hypot(pos.x-p.x,pos.z-p.z)<2.65;
  if(!online){
  if(close)this.angle=Math.atan2(p.x-pos.x,p.z-pos.z);
  else if(Math.hypot(p.x-home.x,p.z-home.z)>5.3)this.angle=Math.atan2(home.x-p.x,home.z-p.z);
  else this.angle+=dt*.72*Math.sin(t+phase);
  }
  const walking=online||close||Math.sin(.79*t+phase)>-.21;
  const v=close?2.4:walking?(type==='dog'?1.14:.55):0;
  const x=p.x+Math.sin(this.angle)*v*dt,z=p.z+Math.cos(this.angle)*v*dt;
  if(!online){if(Umuttepe.allowed(x,z)){p.x=x;p.z=z;}else this.angle+=pi*.63;}
  root.rotation.y=this.angle;
  this.flight=Math.max(0,(this.flight||0)-dt);
  if(close&&type==='bird')this.flight=1.28;
  p.y=Umuttepe.alt(p.x,p.z)+.042;
  this.shadow.position.set(p.x,p.y+.009,p.z);
  this.body.position.y=T.MathUtils.damp(this.body.position.y,this.flight>0?1.4:0,5,dt);
  this.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(t*10+phase)*(i===0||i===3?.56:-.56):0);
  this.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(this.flight>0?Math.sin(t*22)*1.1:-1.16));
  this.tail.rotation.y=.49*Math.sin(t*4+phase);
 }
}

function campusLife(campus,crowd){
 const actors=[],occupied=[];
 const clear=campusRoadClear(Umuttepe.roads);
 const homeSpots=[[25,-28],[64,26],[-58,281],[76,297],[585,343],[94,211],[-43,192],[26,184],[155,380],[378,412],[-216,53],[373,98],[198,111],[325,245]].map(Umuttepe.point);
 function site(x,z,radius,lawn){
  for(let i=0;i<160;i++){
   const a=i*2.39996,d=radius+2+Math.sqrt(i)*2.6,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
   if(lawn&&(!clear(px,pz,radius+1.2)||!campus.userData.onGrass(px,pz,radius)))continue;
   if(!lawn&&radius>.6&&!clear(px,pz,.12))continue;
   if(occupied.some(([u,v,r])=>Math.hypot(px-u,pz-v)<radius+r))continue;
   if(!Umuttepe.allowed(px,pz))continue;
   let fits=true;
   for(let j=0;j<12;j++){
    const a=tau*j/12;
    if(!Umuttepe.allowed(px+Math.cos(a)*radius,pz+Math.sin(a)*radius)){fits=false;break;}
   }
   if(!fits)continue;
   occupied.push([px,pz,radius]);return [px,pz];
  }
 }
 for(const [i,[x,z]] of homeSpots.entries()){
  const open=site(x,z,2.7,true);
  if(open){
   const [u,v]=open,y=Umuttepe.alt(u,v);
   const rug=group(crowd,u,y+.077,v);
   rug.rotation.x=-Math.atan2(Umuttepe.alt(u,v+1)-Umuttepe.alt(u,v-1),2);
   rug.rotation.z=Math.atan2(Umuttepe.alt(u+1,v)-Umuttepe.alt(u-1,v),2);
   box(rug,0xc55946,0,0,0,3.46,.044,2.84);
   for(let j=-4;j<=4;j++)box(rug,0xffe5b1,j*.379,.024,0,.064,.006,2.84);
   for(let j=-3;j<=3;j++)box(rug,0xffe5b1,0,.028,j*.4,3.46,.005,.064);
   for(const s of [-1,1]){
    actors.push(new CampusBreak(crowd,campus,u+1.16*s,v,-s*pi/2,s>0,true));
    rod(rug,cream,s*.29,.066,.28,.195,.041);
    shape(rug,simitRing,0xb86a2f,s*.29,.114,.28,1,1,1).rotation.x=pi/2;
   }
   box(rug,0xb58146,0,.216,-.42,.57,.37,.38);
   box(rug,0xe4bd81,0,.427,-.42,.63,.066,.421);
  }
  const kite=site(x,z,1.5,true);
  if(kite)actors.push(new KiteFlyer(crowd,campus,...kite,i));
  for(let k=0;k<4;k++){
   const p=site(x,z,.82,false);
   if(p)actors.push(new CampusBreak(crowd,campus,...p,k*1.8,k%2===0));
  }
  for(const type of ['bird','bird','bird','cat','dog','squirrel']){
   const p=site(x,z,.36,type==='squirrel');
   if(p)actors.push(new CampusAnimal(crowd,campus,...p,type));
  }
 }
 return actors;
}

