'use strict';
const T=require('./three.min.js');
const map=require('./umuttepe-osm.js');
const World=require('./world.js');
const curves=World.rings(T,map);
const round=n=>Math.round(n*1000)/1000;
class Traffic {
 constructor(){
  this.ring=curves.flatMap((curve,k)=>Array.from({length:12},(_,i)=>({
   curve,length:curve.getLength(),d:curve.getLength()*(i+.42*k)/12,v:7.4+.6*k
  })));
  this.city=Array.from({length:19},(_,i)=>20-i*31);
  this.trams=[0,21];
  this.bus={z:2,phase:'approach',wait:0,speed:0};
 }
 step(dt,players){
  const campus=players.filter(p=>p.zone==='campus'&&!p.riding);
  const city=players.filter(p=>p.zone==='city'&&p.floor===-1);
  if(campus.length)for(const v of this.ring){
   const {curve,length}=v;
   if(this.ring.some(o=>o!==v&&o.curve===curve&&World.wrap(o.d-v.d,length)<6.4))continue;
   const d=(v.d+dt*v.v)%length,p=curve.getPointAt(d/length),a=curve.getTangentAt(d/length);
   const blocked=campus.some(o=>{
    const x=o.x-p.x,z=o.z-p.z,f=x*a.x+z*a.z;
    if(f>0&&f<(o.car?5.6:3.1)&&Math.abs(x*a.z-z*a.x)<(o.car?2.05:1.36))return true;
    if(!o.car||x*x+z*z>25)return false;
    const old=curve.getPointAt(v.d/length),dir=curve.getTangentAt(v.d/length);
    return World.blockedByCar(World.carBox(p.x,p.z,Math.atan2(a.x,a.z)),
      World.carBox(o.x,o.z,o.angle),World.carBox(old.x,old.z,Math.atan2(dir.x,dir.z)));
   });
   if(!blocked)v.d=d;
  }
  if(!city.length)return;
  for(let i=0;i<2;i++){
   const time=(this.trams[i]+dt)%50,z=World.tram(time,i?1:-1);
   if(!city.some(p=>Math.abs(p.x-(48+4*i))<1.8&&Math.abs(p.z-z)<13.6))this.trams[i]=time;
  }
  const b=this.bus;
  const busy=(z,r)=>this.city.some((value,i)=>i%2&&Math.abs(z-value)<r)||
   city.some(p=>Math.abs(p.x-7.63)<1.6&&Math.abs(p.z-z)<r);
  let clearance=Infinity;
  this.city.forEach((z,i)=>{if(i%2&&z<=b.z)clearance=Math.min(clearance,b.z-z-9);});
  for(const p of city){
   if(Math.abs(p.x-7.63)<1.6&&p.z<=b.z)clearance=Math.min(clearance,b.z-p.z-7);
  }
  World.stepBus(b,dt,clearance,!busy(-12,11));
  for(let i=0;i<this.city.length;i++){
   const z=this.city[i],x=i%2?7.63:10.29;
   if(city.some(p=>Math.abs(x-p.x)<1.3&&z>p.z&&z-p.z<4))continue;
   if(i%2&&b.phase!=='reset'&&z>=b.z&&z-b.z<9)continue;
   if(this.city.some((other,j)=>i!==j&&i%2===j%2&&World.wrap(z-other,753)<5.8))continue;
   this.city[i]=World.wrap(z+720-dt*(i%2?5.4:6.8),753)-720;
  }
 }
 snapshot(zone){
  if(zone==='bus')return {};
  if(zone==='campus')return {ring:this.ring.map(v=>round(v.d))};
  return {city:this.city.map(round),trams:this.trams.map(round),bus:{...this.bus,z:round(this.bus.z),wait:round(this.bus.wait)}};
 }
}
module.exports=Traffic;
