'use strict';

// Short, reusable Web Audio samples. A listener hears the launch and the
// strike from their separate world positions, with a short propagation delay.
const ShotSound=(()=>{
 const samples=new Map(),voices=new Set();
 let bus;
 function make(ctx,kind,variant){
  const rate=ctx.sampleRate;
  const length={launch:.86,gun:.28,blast:2.25,splash:1.1,clink:.31,dust:.24,pass:.33}[kind];
  const buffer=ctx.createBuffer(1,Math.ceil(rate*length),rate);
  const data=buffer.getChannelData(0);
  let seed=31867+variant*23141,slow=0,mid=0,hi=0,last=0,peak=.001;
  const low=1-Math.exp(-520/rate),band=1-Math.exp(-5190/rate),bright=1-Math.exp(-21900/rate);
  for(let i=0;i<data.length;i++){
   const t=i/rate;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const n=seed/2147483648-1;
   slow+=low*(n-slow);mid+=band*(n-mid);hi+=bright*(n-hi);
   const bass=slow*10,body=(mid-slow)*4,air=(hi-mid)*2.5,crack=(n-last)*.8;
   last=n;
   let v;
   if(kind==='blast'){
    // An initial crack, a falling low thump and several diffuse reflections.
    const r=Math.max(0,t-.046);
    v=(crack+.78*air)*Math.exp(-38*t)+body*Math.exp(-8*t)
     +1.22*Math.sin(2*Math.PI*(42*t+2.65*(1-Math.exp(-32*t))))*Math.exp(-6.8*t)
     +bass*(.9+.22*Math.sin(49*t)+.12*Math.sin(87*t))*Math.exp(-2.85*r)
     +.33*body*Math.exp(-2.2*t)*(1-Math.exp(-18*t));
   }else if(kind==='launch'){
    const jet=Math.min(1,t*23)*Math.exp(-4*t);
    v=(.74*air+body)*Math.exp(-42*t)+(.94*bass+.8*body+.45*air)*jet
      +Math.sin(2*Math.PI*(59*t+2*(1-Math.exp(-53*t))))*Math.exp(-13*t);
   }else if(kind==='gun'){
    const snap=Math.exp(-94*t);
    v=(.9*crack+air)*snap+1.12*body*Math.exp(-39*t)+bass*.66*Math.exp(-19*t)
     +.93*Math.sin(2*Math.PI*(103*t+1.07*(1-Math.exp(-175*t))))*Math.exp(-54*t)
     +.29*air*Math.exp(-225*Math.abs(t-.034))+.14*body*Math.exp(-50*Math.abs(t-.094));
   }else if(kind==='clink'){
    v=(body+air+crack)*Math.exp(-104*t)+(.19*Math.sin(15127*t)+.12*Math.sin(9812*t))*Math.exp(-23*t);
   }else if(kind==='splash'){
    v=(body+.57*air+.22*crack)*Math.min(t*25,1)*Math.exp(-4*t)+bass*Math.exp(-9*t);
   }else if(kind==='pass'){
    v=(air+.6*body+.25*Math.sin(2*Math.PI*(1350*t-1380*t*t)))*Math.sin(Math.PI*t/length)**4;
   }else v=(body+.6*air+.38*crack)*Math.exp(-27*t);
   data[i]=Math.tanh(v)*Math.min(1,t*3400,(length-t)*100);
   peak=Math.max(peak,Math.abs(data[i]));
  }
  for(let i=0;i<data.length;i++)data[i]/=peak;
  return buffer;
 }
 function play(kind,source,age,inside,variant=0){
  const ctx=Rotorcraft.soundContext();
  if(!ctx||ctx.state!=='running'||document.hidden)return;
  const d=source.distanceTo(camera.position);
  const radius=kind==='blast'?310:kind==='launch'?190:kind==='gun'?148:kind==='splash'?110:75;
  const delay=d/343-age;
  if(d>=radius||delay<-.35)return;
  if(!bus){
   bus=ctx.createDynamicsCompressor();
   bus.threshold.value=-13;bus.ratio.value=5;bus.attack.value=.004;bus.release.value=.21;
   bus.connect(ctx.destination);
  }
  if(voices.size>=(lowPower?14:28)){
   if(kind!=='blast')return;
   const old=voices.values().next().value;old.stop();voices.delete(old);
  }
  const key=kind+(kind==='gun'?variant%3:0);
  if(!samples.has(key))samples.set(key,make(ctx,kind,variant));
  const s=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
  s.buffer=samples.get(key);s.playbackRate.value=.973+(variant%7)*.009;
  const level={gun:.28,launch:.42,blast:.72,clink:.17,dust:.15,splash:.42,pass:.17}[kind];
  gain.gain.value=level*(inside?.68:1)*(1-d/radius)**1.4/(1+d/(radius*.32));
  filter.type='lowpass';filter.frequency.value=(inside?2900:14800)/(1+d*.058);filter.Q.value=.23;
  s.connect(filter).connect(gain);
  if(ctx.createStereoPanner){
   const pan=ctx.createStereoPanner(),right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
   pan.pan.value=clamp(source.clone().sub(camera.position).dot(right)/Math.max(d,3),-.93,.93);
   gain.connect(pan).connect(bus);
  }else gain.connect(bus);
  voices.add(s);
  s.onended=()=>{voices.delete(s);s.disconnect();filter.disconnect();gain.disconnect();};
  s.start(ctx.currentTime+Math.max(0,delay));
 }
 function stop(){for(const s of voices)s.stop();voices.clear();}
 return {play,stop};
})();
