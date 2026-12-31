'use strict';
// Positions are sampled from the same clock as PlayerDrive recovery and online hits.
// A prop has its own batch owner so it can disappear during a fall.
function sekaActivities(actors,rim,promenade){
 const extras=[],teams=[];
 const {k:scale,x:worldX,z:worldZ}=SekaSpace;
 class Activity{
  constructor(kind,u,v,yaw){
   this.kind=kind;this.u=u;this.v=v;this.yaw=yaw;
   this.sample={};
   this.track=t=>{
    const s=this.sample;
    s.u=this.u;s.v=this.v;s.yaw=this.yaw;s.speed=0;
    this.move(s,t);
    s.x=worldX(s.v);s.z=worldZ(s.u);
    return s;
   };
  }
  move(){}
  prop(model){
   this.model=model;this.item=group(actors);extras.push(this);
   return this.item;
  }
  animate(m,s,t,dt){
   m.root.rotation.y=s.yaw;pose(m,s.speed,dt,t);
   this.gesture(m,s,t);
  }
  gesture(){}
 }
 class Runner extends Activity{
  constructor(u){super('run',u,0,0)}
  move(s,t){
   const phase=t*.215/scale+this.u,dir=Math.cos(phase)>0?1:-1;
   s.u+=13*Math.sin(phase);s.v=promenade(s.u)-4.1;
   s.yaw=Math.atan2(dir*(promenade(s.u+.24)-promenade(s.u-.24)),-.48*dir);
   s.speed=4.1*Math.abs(Math.cos(phase));
  }
  gesture(m){
   for(const l of m.limbs)l.arm.rotation.x-=.6;
  }
 }
 class Angler extends Activity{
  constructor(model,x,z){
   super('fish',x,z,pi/2);
   const q=this.prop(model);
   branch(q,0x39454c,vec(.15,.88,.32),vec(.15,2.57,3.21),.026);
   branch(q,0xffda83,vec(.15,2.57,3.21),vec(.15,2.68,3.48),.018);
   branch(q,0xd6e4df,vec(.15,2.68,3.48),vec(.15,-.52,3.88),.007);
   oval(q,0xc74d2d,.15,-.4,3.88,.1,.17,.11);
   oval(q,0x464f55,.15,1.03,.54,.14,.15,.15);
  }
  gesture(m,s,t){
   for(const l of m.limbs)l.arm.rotation.x=-1.1+l.side*.16;
   this.item.rotation.x=Math.sin(t*1.6+this.u)*.026;
  }
 }
 class Photographer extends Activity{
  constructor(model,x,z){
   super('photo',x,z,pi/2);
   const q=this.prop(model);
   box(q,0x26333a,0,0,0,.37,.24,.15);rod(q,0x536c6a,0,0,.118,.092,.12).rotation.x=pi/2;
   box(q,0xffecab,.114,.079,.078,.071,.038,.018);
  }
  gesture(m,s,t){
   const lift=clamp(1.9*Math.sin(t*.86+this.u)+.47,0,1);
   for(const l of m.limbs)l.arm.rotation.x=-.58-lift*1.37;
   this.lift=lift;
  }
  align(){
   this.item.position.y+=1.02+.62*this.lift;
   this.item.position.z+=.45*Math.cos(this.yaw);
   this.item.position.x+=.45*Math.sin(this.yaw);
  }
 }
 class Skater extends Activity{
  constructor(model){
   super('skate',231.95,-17,0);
   const q=this.prop(model);
   soft(q,0x17878d,0,.127,0,.34,.08,1.05);
   for(const x of [-.118,.118])for(const z of [-.37,.37])
    rod(q,0xf5b04e,x,.061,z,.065,.09).rotation.z=pi/2;
  }
  move(s,t){
   t/=scale;
   s.v+=6.95*Math.sin(t*.71);
   s.yaw=pi/2+.5*pi*(1-Math.tanh(6*Math.cos(t*.71)));
  }
  gesture(m,s,t){
   m.body.position.y=.157;
   m.body.rotation.y=.95;
   for(const l of m.limbs){
    l.leg.rotation.x=.19*l.side;l.arm.rotation.z=l.side*(.79+.16*Math.sin(t*2));
   }
  }
 }
 // A two-person rally and its ball use a single phase and court coordinate system.
 class Rally{
  constructor(kind,u,v,reach,period,across){
   Object.assign(this,{kind,u,v,reach,period,across});
   const q=this.ball=group(actors);
   this.members=[];teams.push(this);
   const size=kind==='tennis'?.136:.322;
   oval(q,kind==='tennis'?0xe4f65a:kind==='volley'?0xffdf68:0xf4eee1,0,0,0,size,size,size);
   if(kind!=='tennis'){
    const tint=kind==='volley'?0x136db6:0x202832;
    for(const angle of [0,pi/2])shape(q,rim,tint,0,0,0,.333,.333,.325).rotation.y=angle;
   }
  }
  update(t){
   const q=this.ball;
   q.visible=!this.members.some(a=>a.fall);
   if(!q.visible||Math.abs(pos.x-worldX(this.v))>HUD.actorRange()+16||Math.abs(pos.z-worldZ(this.u))>HUD.actorRange()+16)return;
   const f=t/this.period,step=Math.floor(f),p=f-step,dir=step%2?-1:1;
   const d=dir*(2*p-1)*(this.reach*scale-.58);
   const h=this.kind==='volley'?1.81+1.91*4*p*(1-p):
    this.kind==='tennis'?.99+.74*4*p*(1-p):.22+.106*Math.sin(pi*p);
   q.position.set(worldX(this.v)+(this.across?0:d),h,worldZ(this.u)-(this.across?d:0));
   q.rotation.x=t*4;q.rotation.z=t*1.5;
  }
 }
 class Player extends Activity{
  constructor(model,team,side){
   super(team.kind,team.u+(team.across?side*team.reach:0),team.v+(team.across?0:side*team.reach),
    team.across?(side===1?0:pi):-side*pi/2);
   this.side=side;this.team=team;
   if(this.kind==='tennis'){
    const q=this.prop(model);
    rod(q,0x322f27,.31,1.04,.61,.025,.47).rotation.x=pi/2;
    shape(q,rim,0xf6ae51,.31,1.04,.99,.47,.61,.53).rotation.y=pi/2;
    for(let i=-2;i<=2;i++)box(q,cream,.31,1.04+i*.084,.99,.014,.014,.31);
   }
  }
  move(s,t){
   const k=t/this.team.period;
   s.strike=Math.pow(Math.max(0,-this.side*Math.cos(pi*k)),8);
   const shift=.48*Math.sin(k*pi)*this.side/scale;
   if(this.team.across)s.v+=shift;else s.u+=shift;
   s.speed=.49;
  }
  gesture(m,s){
   for(const l of m.limbs){
    if(this.kind==='volley')l.arm.rotation.x=-.83-1.49*s.strike;
    if(this.kind==='football')l.leg.rotation.x=-.85*s.strike*(l.side===1?1:-.22);
    if(this.kind==='tennis'&&l.side===1){
     l.arm.rotation.x=-.73-.56*s.strike;
     this.item.rotation.x=.23*(1-s.strike);
    }
   }
  }
 }
 class Dribble extends Activity{
  constructor(m,u,v,side){
   super('basket',u,v,side>0?pi:0);
   const q=this.prop(m);
   oval(q,0xe46b22,0,0,0,.31,.31,.31);
   for(const a of [0,pi/2])shape(q,rim,0x3c2a23,0,0,0,.325,.325,.3).rotation.y=a;
  }
  move(s,t){s.v+=Math.sin(t*1.45)*1.46/scale;s.speed=1.35}
  gesture(m,s,t){
   this.bounce=Math.abs(Math.sin(t*4.91+this.u));
   m.limbs[1].arm.rotation.x=-.39-.73*this.bounce;
  }
  align(){
   const q=this.item;
   q.position.y+=.16+.82*this.bounce;q.position.x+=this.yaw?-.33:.33;q.position.z+=this.yaw?-.53:.53;
  }
 }
 const volleyball=new Rally('volley',372,6,5.6,1.44,true);
 const tennis=new Rally('tennis',240,-65,6.5,1.31,false);
 const football=new Rally('football',260,-78,6.8,1.99,false);
 function assign(i,m){
  if(i<53)return i%5===2?new Runner(i*15.85+1):null;
  if(i<59)return new Player(m,[volleyball,tennis,football][(i-53)>>1],i%2?-1:1);
  if(i<61)return new Dribble(m,i===59?375:408,-46,i===59?1:-1);
  if(i===61)return new Skater(m);
  if(i===62)return new Angler(m,502.6,26.9);
  if(i===63)return new Angler(m,539.1,24.9);
  if(i===64)return new Angler(m,741,-18.3);
  if(i===65)return new Photographer(m,284,23);
  if(i===66)return new Photographer(m,519,-3.8);
  return null;
 }
 function bind(crowd){
  for(const a of crowd){
   if(a.activity?.team)a.activity.team.members.push(a);
   if(a.activity?.item)a.activity.actor=a;
  }
 }
 function update(t){
  for(const a of extras){
   const root=a.model.root,q=a.item;
   q.visible=!a.actor.fall&&a.model.shadow.visible;
   if(q.visible){
    q.position.copy(root.position);q.rotation.y=root.rotation.y;
    a.align?.();
   }
  }
  for(const team of teams)team.update(t);
 }
 return {assign,bind,update};
}
