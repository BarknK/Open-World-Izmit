'use strict';
// Shared flight constants and character poses. Animation uses seconds on the game clock.
const Social=(()=>{
 const range=18,cooldown=.95,duration=10;
 const dances=['Horon','Zeybek','Robot','Disko','Shuffle'];
 function onFoot(p){return p.zone!=='bus'&&!p.air&&!p.pilot&&!p.car&&!p.bike&&!p.riding&&!p.sitting;}
 function flight(from,aim,at){
  const d=aim.distance;
  return {at,x:from.x,y:from.y+1.43,z:from.z,
   tx:from.x+Math.sin(aim.angle)*d,ty:from.y+aim.height,tz:from.z+Math.cos(aim.angle)*d,
   travel:.2+d/24,arc:.24+d*.083};
 }
 // Only the server determines who was still at the landing point on impact.
 function service(rooms){
  const shots=[];
  let serial=0;
  function update(slot,data,now){
   const p=slot.pose,request=data.tomato;
   if(request&&Number.isSafeInteger(request.seq)&&request.seq>(slot.shotSeq||0)){
    slot.shotSeq=request.seq;
    const {angle,distance,height}=request;
    if(onFoot(p)&&now>=(slot.nextThrow||0)&&[angle,distance,height].every(Number.isFinite)&&
       distance>=.35&&distance<=range&&Math.abs(height)<=7){
     slot.nextThrow=now+cooldown;
     shots.push({...flight(p,request,now),id:++serial,owner:slot.uid,zone:p.zone,floor:p.floor});
    }
   }
   const out={};
   if(request)out.tomatoAck=slot.shotSeq;
   if(!shots.length)return out;
   const full=!data.delta||!slot.seq||data.ack!==slot.seq||slot.lastZone!==p.zone;
   for(let i=shots.length-1;i>=0;i--){
    const s=shots[i],age=now-s.at-.14-s.travel;
    if(age>.75){shots.splice(i,1);continue;}
    if(age>=0&&s.hit===undefined){
     s.hit=0;s.version=++serial;
     let best=.89;
     for(const peer of rooms.get(s.zone).values()){
      const q=peer.pose;
      if(peer.uid===s.owner||q.floor!==s.floor||q.car||q.riding||q.bike)continue;
      const d=Math.hypot(q.x-s.tx,q.z-s.tz);
      if(d<best&&s.ty>=q.y-.2&&s.ty<=q.y+(q.sitting?1.55:2.15)){s.hit=peer.uid;best=d;}
     }
    }
    if((full||(s.version||s.id)>(slot.shotSeen||0))&&s.zone===p.zone&&s.floor===p.floor&&
      Math.abs(s.x-p.x)<55&&Math.abs(s.z-p.z)<55)(out.tomatoes??=[]).push(s);
   }
   slot.shotSeen=serial;
   return out;
  }
  return update;
 }
 function restore(m){
  if(!m?.socialPose)return;
  m.socialPose=false;
  m.body.rotation.set(0,0,0);m.body.position.set(0,0,0);
  m.head.rotation.set(0,0,0);
  for(const {arm,leg} of m.limbs){arm.rotation.set(0,0,0);leg.rotation.set(0,0,0);}
 }
 function animate(m,id,t){
  if(!id||t<0||t>=duration)return;
  m.socialPose=true;
  const b=m.body,h=m.head,f=t*Math.PI*2;
  const beat=Math.sin(f*2),sway=Math.sin(f),up=Math.abs(sway);
  const tick=Math.round(beat*2)*.5;
  h.rotation.y=.18*sway;
  for(const {leg,arm,side:k} of m.limbs){
   const step=Math.max(0,k*beat);
   if(id===1){ // Horon, quick alternating kicks and linked raised hands.
    b.position.y=.095*Math.abs(beat);b.position.x=.115*sway;b.rotation.x=.12;
    arm.rotation.z=k*(1.92+.24*beat);arm.rotation.x=-.24;
    leg.rotation.x=-.84*step;leg.rotation.z=.19*k;
   }else if(id===2){ // Zeybek, wide wings and a slow knee lift.
    const lift=Math.max(0,k*Math.sin(.5*f))**3;
    b.rotation.y=.58*Math.sin(.5*f);b.rotation.z=.095*Math.cos(.5*f);
    b.position.y=-.08*up;h.rotation.x=-.12;
    arm.rotation.z=k*(1.63+.34*Math.cos(.5*f));arm.rotation.x=-.38;
    leg.rotation.x=-1.15*lift;leg.rotation.z=k*.26;
   }else if(id===3){
    b.rotation.y=.42*tick;b.position.y=.055*Math.abs(tick);
    h.rotation.y=-.6*tick;h.rotation.x=.18*Math.round(sway);
    arm.rotation.x=-1.2+k*.84*tick;arm.rotation.z=.38*k;
    leg.rotation.x=.49*k*tick;
   }else if(id===4){
    b.rotation.z=.19*sway;b.position.x=.14*sway;b.position.y=.05*up;
    arm.rotation.z=k*(1.5+1.24*k*sway);arm.rotation.x=-.5;
    leg.rotation.z=k*.26+.15*sway;leg.rotation.x=.24*k*beat;
   }else if(id===5){
    b.position.y=.13*Math.abs(beat);b.rotation.x=.16;b.rotation.y=.26*sway;
    b.position.x=.14*sway;leg.rotation.x=.92*k*beat;leg.rotation.z=k*.24*up;
    arm.rotation.x=-.56-.86*k*beat;arm.rotation.z=.24*k;
   }
  }
 }
 let dance=0,start=0,uid=0,seq=0,pending=null,next=0;
 const active=new Map();
 function ready(){
  return !Flight.active()&&!journey&&!bus33.boarded&&!activeDrive()?.driving&&!Online.riding()&&
   !scene?.userData.explore?.riding&&!Cinema.seated()&&!Cinema.watching();
 }
 function cancel(){
  dance=0;restore(player);
 }
 function choose(id){
  if(!ready()||!Number.isInteger(id)||id<0||id>dances.length)return;
  if($('danceMenu').open)$('danceMenu').close();
  cancel();dance=id;start=Online.clock();
  if(id&&firstPerson)toggleCamera();
  Online.refresh();
 }
 function menu(){
  if(!ready()||HUD.blocked())return;
  if(dance){choose(0);return;}
  HUD.pauseInput();$('danceMenu').showModal();
 }
 function aim(){
  const direction=yaw+Math.PI;
  let best=Infinity,target=null;
  for(const peer of Online.targets()){
   if(peer.zone!==Regions.current()||peer.floor!==floorIndex||peer.car||peer.bike||peer.riding)continue;
   const x=peer.x-pos.x,z=peer.z-pos.z,d=Math.hypot(x,z);
   if(d<.35||d>range||Math.abs(peer.y-pos.y)>5)continue;
   const dot=(x*Math.sin(direction)+z*Math.cos(direction))/d;
   if(dot<.92)continue;
   const score=(1-dot)*95+d*.17;
   if(score<best){
    target={distance:d,angle:Math.atan2(x,z),height:peer.y-pos.y+(peer.sitting?.65:1.21)};
    best=score;
   }
  }
  const a=target||{distance:Math.max(3,Math.min(range,14-12*pitch)),angle:direction,height:.12};
  // Clip the throw to the first obstacle on this map, including indoor walls.
  const sx=Math.sin(a.angle),sz=Math.cos(a.angle);
  for(let d=.45;d<a.distance;d+=.32){
   const x=pos.x+sx*d,z=pos.z+sz*d;
   if(!allowed(x,z)){
    a.distance=Math.max(.35,d-.2);a.height=1.15;return a;
   }
  }
  if(!target&&floorIndex<0){
   const x=pos.x+sx*a.distance,z=pos.z+sz*a.distance;
   const y=campusActive?Umuttepe.alt(x,z):scene?.userData.explore?.indoor(pos)?.floor??elevation(x,z);
   a.height=Math.max(-7,Math.min(7,y-pos.y+.12));
  }
  return a;
 }
 function toss(){
  const t=Online.clock();
  if(!ready()||HUD.blocked()||pending||t<next)return;
  cancel();
  const a=aim();player.root.rotation.y=a.angle;next=t+cooldown;
  if(Online.active()){
   pending={...a,seq:++seq};Online.refresh();
  }else active.set(--localId,{...flight(pos,a,t),id:localId,owner:0,floor:floorIndex});
 }
 let localId=0,mesh,part,color;
 function receive(data){
  uid=data.uid;
  if(pending&&data.tomatoAck===pending.seq)pending=null;
  for(const shot of data.tomatoes||[]){
   const old=active.get(shot.id);
   if(!old&&active.size>=32)active.delete(active.keys().next().value);
   active.set(shot.id,shot);
   if(shot.hit&&old?.hit!==shot.hit){
    if(shot.hit===uid||shot.owner===uid){
     const badge=$('tomatoResult');
     badge.textContent=shot.hit===uid?'🍅 Domates sana geldi!':'🍅 İsabet!';
     badge.hidden=false;noticeUntil=Online.clock()+1.1;
    }
   }
  }
 }
 let noticeUntil=0;
 function gesture(m,who,t){
  for(const shot of active.values()){
   if(shot.floor!==floorIndex)continue;
   const age=t-shot.at,impact=age-.14-shot.travel;
   if(shot.owner===who&&age>=0&&age<.4){
    const arm=m.limbs[1].arm;
    m.socialPose=true;
    arm.rotation.x=age<.14?1.3-3.3*age/.14:-2*(1-(age-.14)/.26);
    arm.rotation.z=.43;m.body.rotation.y=-.38*Math.cos(age*9);
   }
   if(shot.hit&&shot.hit===who&&impact>=0&&impact<.37){
    m.socialPose=true;
    m.head.rotation.x=-.32*Math.sin(impact*Math.PI/.37);
   }
  }
 }
 // Reuse a single draw call for all fruit, leaves and short-lived seeds.
 function draw(t){
  if(!active.size){if(mesh)mesh.visible=false;return;}
  if(!mesh){
   mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial(),32*16);
   mesh.frustumCulled=false;part=new T.Object3D();color=new T.Color();
   (campusActive?campusScene:scene).add(mesh);
  }
  let n=0;
  function dot(c,x,y,z,w,h,d,angle=0){
   part.position.set(x,y,z);part.rotation.set(0,0,angle);part.scale.set(w,h,d);part.updateMatrix();
   mesh.setColorAt(n,color.setHex(c));mesh.setMatrixAt(n++,part.matrix);
  }
  for(const [id,s] of active){
   const age=t-s.at-.14,u=Math.min(1,age/s.travel),v=age-s.travel;
   if(v>.65){active.delete(id);continue;}
   if(s.floor!==floorIndex||age<0)continue;
   if(v<0){
    const x=s.x+(s.tx-s.x)*u,y=s.y+(s.ty-s.y)*u+4*s.arc*u*(1-u),z=s.z+(s.tz-s.z)*u;
    dot(0xff4222,x,y,z,.184,.161,.184);
    for(let j=0;j<4;j++){
     const a=age*11+j*Math.PI/2;
     dot(0x558a2d,x+.064*Math.sin(a),y+.148,z+.064*Math.cos(a),.068,.029,.068);
    }
    dot(0x35792a,x,y+.19,z,.022,.065,.022,.33);
   }else{
    for(let i=0;i<14;i++){
     const a=i*2.4,r=(.45+(i%4)*.21)*v*2,w=(1-v/.65)*(i%3?.065:.038);
     const y=s.ty+v*(1.4+i%5*.51)-6.7*v*v;
     dot([0xffcc50,0xff6826,0xee4622,0x72ad36][i%4],s.tx+r*Math.sin(a),y,s.tz+r*Math.cos(a),w,w*1.48,w,i+v*9);
    }
   }
  }
  mesh.visible=n>0;mesh.count=n;
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
 }
 function frame(t){
  const can=ready();
  if($('socialBar').hidden===can)$('socialBar').hidden=!can;
  if(dance&&(!can||t-start>=duration))cancel();
  if(can){
   animate(player,dance,t-start);
   gesture(player,uid,t);
  }
  const button=$('danceButton');
  if(button.title!==(dance?'Dansı durdur (Z)':'Danslar (Z)')){
   button.title=dance?'Dansı durdur (Z)':'Danslar (Z)';
   button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(!!dance));
  }
  const cooling=!!pending||t<next;
  if($('tomatoButton').disabled!==cooling)$('tomatoButton').disabled=cooling;
  if(noticeUntil&&t>=noticeUntil){$('tomatoResult').hidden=true;noticeUntil=0;}
  draw(t);
 }
 function remote(m,s,t){
  if(!s.bike&&!s.sitting)animate(m,s.dance,t-s.danceAt);
  gesture(m,s.uid,t);
 }
 function reset(){
  cancel();next=0;pending=null;uid=0;active.clear();noticeUntil=0;
  $('tomatoResult').hidden=true;$('socialBar').hidden=true;
  if(mesh){
   mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
   mesh=part=color=null;
  }
 }
 function init(){
  $('tomatoButton').onclick=toss;$('danceButton').onclick=menu;
  const el=$('danceMenu');
  $('danceClose').onclick=()=>el.close();
  dances.forEach((label,i)=>{
   const b=document.createElement('button'),key=document.createElement('kbd');
   key.textContent=String(i+1);
   b.textContent=label;b.append(key);b.onclick=()=>choose(i+1);
   $('danceChoices').append(b);
  });
  el.addEventListener('keydown',e=>{
   if(!e.repeat&&/^[1-5]$/.test(e.key)){
    e.preventDefault();e.stopPropagation();choose(Number(e.key));
   }
  });
 }
 return {service,onFoot,dances,init,menu,choose,toss,frame,cancel,restore,remote,reset,receive,
  action:()=>pending||undefined,dance:()=>dance||undefined};
})();
if(typeof module!=='undefined')module.exports=Social;
