'use strict';

// Each pedestrian owns its activity and its local state (route, waiting time, gestures).
class Pedestrian {
  constructor(x,z,activity,speed=rand(1,1.65)){
    this.model=person();
    this.activity=activity;
    this.speed=speed;
    this.scale=rand(.85,1.05);
    this.model.root.scale.setScalar(this.scale);
    this.p=this.model.root.position;
    this.p.set(x,elevation(x,z),z);
    this.stride=0;
    this.angle=0;
    this.gesture=null;
    this.onBoard=false;
    this.origin={x,z};
    this.offset=rand(0,1);
    if(activity instanceof WalkRoute){
      const [[a,b],[c,d]]=activity.points,length=Math.hypot(c-a,d-b);
      const forward=((x-a)*(c-a)+(z-b)*(d-b))/length;
      this.shift=clamp(forward,0,length)/speed;
      this.track=World.path(activity.points,0,true,speed,activity.rest);
    }else if(activity instanceof BrowseWindows){
      this.track=World.path(activity.destinations.map(d=>[activity.x,d]),0,true,speed,4);
      this.shift=this.model.phase;
    }
  }
  face(x,z){
    this.angle=Math.atan2(x-this.p.x,z-this.p.z);
  }
  approach(x,z,dt){
    const p=this.p;
    const dx=x-p.x,dz=z-p.z;
    const distance=Math.hypot(dx,dz);
    if(distance<.12) return true;
    let vx=dx/distance,vz=dz/distance;
    // Yield to the player and keep right when meeting another pedestrian.
    const avoid=(other,radius)=>{
      const ox=other.x-p.x,oz=other.z-p.z;
      if(Math.abs(ox)>radius || Math.abs(oz)>radius) return;
      const ahead=ox*vx+oz*vz;
      const lateral=ox*vz-oz*vx;
      if(ahead<=0 || ahead>=radius || Math.abs(lateral)>.64) return;
      const shift=(lateral<-.07?1:-1)*(1-ahead/radius)*1.9;
      const oldX=vx;
      vx+=vz*shift;
      vz-=oldX*shift;
    };
    avoid(pos,1.8);
    for(const other of walkers) if(other!==this && !other.onBoard) avoid(other.p,1.23);
    const step=Math.min(distance,this.speed*dt)/Math.hypot(vx,vz);
    const canGo=(x,z)=>walkable(x,z) && !trams.some(tram=>insideTram(tram,x,z));
    const oldX=p.x,oldZ=p.z;
    if(canGo(p.x+vx*step,p.z)) p.x+=vx*step;
    if(canGo(p.x,p.z+vz*step)) p.z+=vz*step;
    this.stride=Math.hypot(p.x-oldX,p.z-oldZ)/Math.max(.001,dt);
    if(this.stride>.02) this.angle=Math.atan2(p.x-oldX,p.z-oldZ);
    return false;
  }
  update(dt,t){
    this.stride=0;
    this.gesture=null;
    if(!Online.active())this.activity.update(this,dt,t);
    else{
      const a=this.activity;
      this.onBoard=false;
      if(this.track){
        const state=this.track(t+this.shift);
        this.p.x=state.x;this.p.z=state.z;this.angle=state.angle;
        this.stride=state.speed;
        if(a instanceof Jog){
          this.model.body.rotation.x=.12;this.gesture=-.6+.55*Math.sin(t*12+this.offset);
        }
        if(a instanceof BrowseWindows&&this.stride===0){this.angle=-pi/2;this.gesture=-.72+.12*Math.sin(t*3);}
      }else if(a instanceof Passenger){
        const tick=a.tram.time,side=a.tram.direction;
        const q=clamp((tick-1)/2,0,1);
        this.onBoard=tick>=3;
        this.p.x=a.waitX-side*1.36*q;this.p.z=a.door;
        this.angle=-side*pi/2;this.stride=q>0&&q<1?.9:0;
      }else{
        this.p.x=this.origin.x;this.p.z=this.origin.z;
        a.update(this,dt,t);
      }
    }
    const {root,limbs,shadow}=this.model;
    root.scale.setScalar(this.onBoard?.00001:this.scale);
    shadow.visible=!this.onBoard;
    if(this.onBoard) return;
    this.p.y=elevation(this.p.x,this.p.z);
    const diff=this.angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*9);
    pose(this.model,this.stride,dt,t);
    if(this.gesture!==null) limbs[1].arm.rotation.x=this.gesture;
  }
}
class WalkRoute {
  constructor(points,rest=0){
    this.points=points;
    this.rest=rest;
    this.index=0;
    this.wait=0;
  }
  update(npc,dt){
    if(this.wait>0){this.wait-=dt;return;}
    const [x,z]=this.points[this.index];
    if(npc.approach(x,z,dt)){
      this.index=(this.index+1)%this.points.length;
      this.wait=this.rest;
    }
  }
}
class Jog extends WalkRoute {
  update(npc,dt,t){
    super.update(npc,dt);
    npc.gesture=-.6+.55*Math.sin(npc.model.phase);
    npc.model.body.rotation.x=.12;
  }
}
class BrowseWindows {
  constructor(x,destinations){
    this.x=x;
    this.destinations=destinations;
    this.index=0;
    this.wait=0;
  }
  update(npc,dt,t){
    if(this.wait>0) {
      this.wait-=dt;
      npc.face(this.x-3,npc.p.z+Math.sin(t)*.9);
      npc.gesture=-.72+.12*Math.sin(t*3);
    } else if(npc.approach(this.x,this.destinations[this.index],dt)){
      this.index=(this.index+1)%this.destinations.length;
      this.wait=rand(3,8);
    }
  }
}
class Conversation {
  constructor(partnerX,phase){
    this.partnerX=partnerX;
    this.phase=phase;
  }
  update(npc,dt,t){
    const talking=Math.sin(t*1.12+this.phase)>0;
    npc.face(this.partnerX,npc.p.z+.07*Math.cos(t*2));
    npc.gesture=talking?-.92+.29*Math.sin(t*5):-.1;
    npc.model.body.rotation.x=talking?.054*Math.sin(t*4):0;
  }
}
class Passenger {
  constructor(tram,door){
    this.tram=tram;
    this.door=door;
    this.waitX=tram.root.position.x+tram.direction*3.05;
    this.state='waiting';
  }
  update(npc,dt,t){
    const tram=this.tram,side=tram.direction;
    const doorX=tram.root.position.x+side*1.69;
    if(this.state==='waiting'){
      npc.face(doorX,this.door+Math.sin(t*.75));
      if(tram.open>.9 && tram.time<4) this.state='boarding';
    } else if(this.state==='boarding'){
      if(tram.open<.7) this.state='leaving';
      else if(npc.approach(doorX,this.door,dt)){
        npc.onBoard=true;
        this.state='riding';
      }
    } else if(this.state==='riding'){
      if(tram.time>10) this.state='nextStop';
    } else if(this.state==='nextStop'){
      if(tram.open>.9){
        npc.onBoard=false;
        npc.p.set(doorX,0,this.door);
        this.state='leaving';
      }
    } else if(npc.approach(this.waitX,this.door,dt) && tram.open===0){
      this.state='waiting';
    }
  }
}
class Fishing {
  constructor(){
    this.rod=null;
  }
  update(npc,dt,t){
    npc.angle=pi/2;
    const pull=Math.pow(Math.max(0,Math.cos(t*.75+npc.model.phase)),9);
    npc.gesture=-1.19-.55*pull;
    this.rod.rotation.x=-.19-.35*pull;
  }
}
function createPedestrians(){
  const crowd=[];
  for(let i=0;i<44;i++){
    const lane=i%5;
    const x=[-5.74,-2.1,-.85,.52,1.68][lane];
    const ends=[[x,-185],[x,17]];
    if(lane%2) ends.reverse();
    crowd.push(new Pedestrian(x,14-Math.floor(i/5)*23-lane*3.6,new WalkRoute(ends,rand(.2,2))));
  }
  for(const z of [-9,-59,-110,-163]){
    crowd.push(new Pedestrian(-6.83,z,new BrowseWindows(-6.83,[z-16,z+12,z-4])));
  }
  for(const [x,z] of [[-5.7,-37],[40,-19],[130,21],[146,-42],[146,38]]){
    crowd.push(new Pedestrian(x,z,new Conversation(x+1.31,0)));
    crowd.push(new Pedestrian(x+1.31,z,new Conversation(x,pi)));
  }
  for(const tram of trams) for(const door of [-22,-14,-6]){
    const activity=new Passenger(tram,door);
    crowd.push(new Pedestrian(activity.waitX,door,activity));
  }
  for(let i=0;i<8;i++){
    const x=i%2?147.8:146.7;
    const ends=[[x,54],[x,-182]];
    if(i%2) ends.reverse();
    crowd.push(new Pedestrian(x,47-i*29,new Jog(ends),rand(3.05,3.65)));
  }
  for(let i=0;i<9;i++){
    const x=i%2?149.15:145.75;
    crowd.push(new Pedestrian(x,40-i*25,new WalkRoute([[x,i%2?-182:50],[x,i%2?50:-182]],2)));
  }
  for(let i=0;i<6;i++){
    const z=bridgeZ+(i%2?.65:-.65);
    const route=[[60,z],[143,z]];
    if(i%2) route.reverse();
    crowd.push(new Pedestrian(67+i*11,z,new WalkRoute(route,1.2)));
  }
  for(const z of [-83,-12,8,43]){
    const activity=new Fishing();
    const angler=new Pedestrian(149.8,z,activity);
    activity.rod=group(angler.model.root,.3,1.13,.48);
    branch(activity.rod,iron,vec(0,0,0),vec(0,.82,3.3),.032,pole);
    branch(activity.rod,0x9eaeb2,vec(0,.82,3.3),vec(0,-3,3.3),.007,pole);
    crowd.push(angler);
  }
  return crowd;
}
