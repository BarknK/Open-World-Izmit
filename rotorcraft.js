'use strict';

// Rigid parts share the car's instance packing and seated avatar renderer.
// The rotor phase, lights and downwash never cross the network.
const Rotorcraft=(()=>{
 const navy=0x163846,teal=0x008c8a,white=0xf5f2dc,amber=0xffaf35,black=0x13232b;
 const glass=new THREE.MeshPhongMaterial({color:0x98d7e9,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
 const lamp=[0xff3323,0x30ff94,0xfff8cb].map(color=>new THREE.MeshBasicMaterial({color}));
 const seats=[[.49,.64],[-.49,.64],[.49,-.49],[-.49,-.49]];
 function create(parent){
  const root=group(parent),body=group(root),detail=group(body),hull=group(body),inside=group(detail),gear=group(detail);
  soft(hull,teal,0,.72,0,2.18,.69,3.57);
  oval(hull,teal,0,.875,1.31,2.14,.98,1.85);
  oval(hull,navy,0,1.29,-1.34,2.1,1.93,2.06);
  soft(hull,white,0,2.25,.06,2.02,.28,3.07);
  oval(hull,teal,0,2.39,-.49,1.44,.67,2.33);
  soft(hull,teal,0,1.62,-3.77,.39,.42,4.45).rotation.x=.157;
  soft(hull,white,0,2.35,-5.83,.16,1.91,.83).rotation.x=-.32;
  box(hull,amber,0,3.06,-6.04,.17,.32,.83).rotation.x=-.32;
  soft(hull,navy,0,1.84,-4.96,2.19,.11,.53);
  rod(hull,black,0,2.7,0,.102,.67);
  MotorCar.pack(hull);
  const rotor=group(body,0,3.03,0),tail=group(body,.21,2.33,-5.82);
  for(let i=0;i<4;i++){
   const arm=group(rotor,0,0,0,i*pi/2);
   box(arm,black,0,0,2.2,.19,.045,4.4);
   box(arm,amber,0,0,4.39,.2,.046,.33);
  }
  for(let i=0;i<3;i++){
   const arm=group(tail);arm.rotation.x=i*tau/3;
   box(arm,navy,0,.41,0,.05,.85,.11);
   box(arm,white,0,.77,0,.052,.15,.12);
  }
  MotorCar.pack(rotor);MotorCar.pack(tail);
  const mounts=seats.map(([x,z],i)=>{
   const chair=group(inside,x,0,z,i>=2?(i===2?pi/2:-pi/2):0);
   soft(chair,black,0,1.01,0,.75,.18,.71);
   soft(chair,navy,0,1.41,-.32,.72,.86,.17);
   soft(chair,0xd78747,0,1.79,-.31,.49,.3,.21);
   return {mount:group(detail,x,.49,z,chair.rotation.y)};
  });
  const guns=[];
  for(const side of [-1,1]){
   box(inside,white,side*1.08,1.03,0,.055,.18,3.06);
   box(inside,amber,side*1.1,.87,.13,.045,.09,2.84);
   box(inside,navy,side*1.006,1.63,0,.08,1.12,.095);
   box(inside,white,side*.98,1.7,1.43,.095,1.25,.095).rotation.x=-.41;
   box(detail,white,side*1.022,1.62,.715,.025,1.08,1.25).material=glass;
   // Sliding door parked behind the gunner, with jamb, rail and step.
   box(inside,white,side*.982,1.62,-1.12,.085,1.15,.09);
   box(inside,navy,side*1.043,2.14,-.96,.09,.09,1.94);
   soft(inside,teal,side*1.02,1.55,-1.51,.115,1.12,.78);
   box(inside,navy,side*1.086,1.73,-1.51,.024,.58,.62);
   box(inside,amber,side*1.12,1.34,-1.29,.05,.04,.2);
   box(inside,black,side*1.17,.72,-.5,.38,.075,1.2);
   const mount=group(detail,side*1.07,1.32,-.49,side*pi/2);
   rod(inside,black,side*1.085,1.09,-.49,.074,.49);
   soft(inside,navy,side*1.06,1.32,-.49,.48,.27,.34);
   for(let n=0;n<6;n++){
    const a=n*pi/3;
    rod(mount,black,.079*Math.cos(a),.079*Math.sin(a),.51,.031,.89).rotation.x=pi/2;
   }
   for(const z of [.28,.8])rod(mount,0x667781,0,0,z,.123,.073).rotation.x=pi/2;
   MotorCar.pack(mount);guns.push({mount,seat:side>0?2:3});
   box(inside,navy,side*1.26,.78,.64,.63,.15,.29);
   rod(inside,black,side*1.42,.78,.96,.237,1.27).rotation.x=pi/2;
   for(const u of [-1,1])for(const v of [-1,1]){
    rod(inside,0x79949a,side*1.42+.09*u,.78+.09*v,1.595,.08,.042).rotation.x=pi/2;
    rod(inside,black,side*1.42+.09*u,.78+.09*v,1.62,.056,.042).rotation.x=pi/2;
   }
   for(const z of [.2,-.93])box(inside,black,side*1.094,1.16,z,.06,.049,.2);
   for(const z of [1.02,-1.12]){
    rod(gear,navy,side*.76,.42,z,.056,.61).rotation.z=side*.54;
    rod(gear,black,side*.907,.172,z,.174,.14).rotation.z=pi/2;
    rod(gear,white,side*.918,.172,z,.078,.151).rotation.z=pi/2;
   }
   rod(inside,black,side*.6,2.42,-1.13,.124,.85).rotation.x=1.32;
   for(let j=0;j<5;j++)box(inside,black,side*.715,2.44,-.38+j*.121,.04,.2,.061);
   oval(detail,white,side*1.03,2.22,-.89,.14,.13,.15).material=lamp[side>0?0:1];
  }
  box(detail,white,0,1.69,1.435,1.94,1.09,.031).rotation.x=-.41;
  detail.children.at(-1).material=glass;
  box(inside,navy,0,1.73,1.437,.049,1.15,.05).rotation.x=-.41;
  soft(inside,black,0,1.32,1.413,1.71,.43,.36);
  for(const x of [-.46,0,.46]){
   box(inside,0x237887,x,1.358,1.223,.37,.238,.023);
   box(inside,0x83eded,x,1.368,1.211,.31,.012,.01);
   for(let j=0;j<4;j++)box(inside,j?white:amber,x-.12+j*.08,1.186,1.222,.034,.038,.025);
  }
  rod(inside,black,.49,1.23,.962,.029,.37).rotation.x=-.3;
  oval(detail,white,0,.78,2.19,.42,.24,.12).material=lamp[2];
  const beacon=oval(detail,white,0,3.24,-6.1,.14,.14,.14);beacon.material=lamp[0];
  MotorCar.pack(inside);MotorCar.pack(gear);
  const dust=new T.InstancedMesh(orb,new T.MeshBasicMaterial({color:0xe3c79e,transparent:true,depthWrite:false}),lowPower?5:12);
  const shadow=oval(parent,black,0,0,0,2.75,.015,4.3);
  shadow.material=new T.MeshBasicMaterial({color:0x101d26,opacity:.25,transparent:true,depthWrite:false});
  dust.frustumCulled=false;parent.add(dust);
  const particle=new T.Object3D();
  let phase=0;
  function draw(p,colors,eye,dt,t,base,distance){
   root.visible=distance<Math.min(camera.far,lowPower?190:390);
   shadow.visible=dust.visible=false;
   if(!root.visible)return;
   root.position.set(p.x,p.y,p.z);root.rotation.y=p.angle;
   phase=(phase+dt*p.rpm*31)%tau;
   rotor.rotation.y=phase;tail.rotation.x=phase*4.1;
   body.rotation.set(p.tilt,0,p.bank);
   detail.visible=distance<(lowPower?52:96);
   if(!detail.visible)return;
   MotorCar.occupySeats(mounts,colors,eye);
   for(const gun of guns)if(colors[gun.seat]!=null)gun.mount.rotation.z=t*9;
   const h=Math.max(0,p.y-base);
   gear.position.y=clamp((h-2)/5,0,1)*.49;
   beacon.visible=t%1<.18;
   shadow.visible=h<32;shadow.position.set(p.x,base+.065,p.z);shadow.rotation.y=p.angle;
   shadow.material.opacity=.26*(1-h/32);
   if(h>6||p.rpm<.4)return;
   dust.visible=true;dust.material.opacity=.31*(1-h/6)*p.rpm;
   dust.position.set(p.x,base,p.z);
   for(let i=0;i<dust.count;i++){
    const a=i*2.4+t*.45,r=(t*1.26+i*.379)%1;
    particle.position.set(Math.sin(a)*(2+r*3),.12+r*.56,Math.cos(a)*(2+r*3));
    particle.scale.setScalar(.72*Math.sin(pi*r));particle.scale.y*=.48;
    particle.updateMatrix();dust.setMatrixAt(i,particle.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
  }
  function dispose(){
   MotorCar.dispose(root);dust.dispose();dust.material.dispose();shadow.material.dispose();
   root.removeFromParent();dust.removeFromParent();shadow.removeFromParent();
  }
  return {draw,dispose,root};
 }
 function eye(i){const [x,z]=seats[i];return [i>=2?x*1.45:x,1.78,z+.04];}
 // One spatially attenuated engine mix per listener, even in a crowded area.
 let context,engine;
 function unlock(){
  if(!window.AudioContext)return;
  context??=new window.AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
 }
 function audio(rpm,volume,inside){
  if(!context)return;
  if(!volume||!rpm){
   if(engine){
    const t=context.currentTime;
    engine.out.gain.setTargetAtTime(0,t,.04);
    for(const node of engine.sources)node.stop(t+.22);
    engine=null;
   }
   return;
  }
  if(!engine){
   const out=context.createGain(),filter=context.createBiquadFilter(),mix=context.createGain();
   out.gain.value=0;mix.gain.value=.5;
   const sources=['sawtooth','triangle','sine'].map(type=>{
    const o=context.createOscillator();o.type=type;o.start();return o;
   });
   const pulse=context.createGain();pulse.gain.value=.43;
   sources[0].connect(mix);sources[1].connect(mix);sources[2].connect(pulse).connect(mix.gain);
   mix.connect(filter).connect(out).connect(context.destination);
   engine={out,filter,sources};
  }
  const t=context.currentTime;
  [66,134,19].forEach((hz,i)=>engine.sources[i].frequency.setTargetAtTime(hz*rpm,t,.065));
  engine.filter.frequency.setTargetAtTime(inside?188:475,t,.08);
  engine.out.gain.setTargetAtTime(.115*volume*rpm,t,.08);
 }
 function burst(rocket,level){
  if(!context||context.state!=='running')return;
  const t=context.currentTime,d=rocket?.33:.078,o=context.createOscillator(),g=context.createGain();
  o.type='triangle';o.frequency.setValueAtTime(rocket?320:510,t);
  o.frequency.exponentialRampToValueAtTime(rocket?48:128,t+d);
  g.gain.setValueAtTime(.105*level,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(context.destination);o.start();o.stop(t+d);
 }
 return {create,eye,unlock,audio,burst};
})();
