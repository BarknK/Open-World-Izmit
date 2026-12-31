'use strict';

// A single instanced pass for smoke, fire, tracer streaks and sparks.
// The noise atlas and all instance buffers live only in the current region.
const AirFX=(()=>{
 const events=[],missiles=[];
 let batch;
 const upAxis=new THREE.Vector3(0,0,1);
 function noiseAtlas(){
  const n=128,pixels=new Uint8Array(n*n*4);
  const lattice=new Float32Array(n*n);
  let seed=164;
  for(let i=0;i<lattice.length;i++){
   seed=Math.imul(seed,1664525)+1013904223>>>0;
   lattice[i]=seed/4294967296;
  }
  function value(x,y,scale){
   x/=scale;y/=scale;
   const a=x|0,b=y|0;
   let u=x-a,v=y-b;
   u*=u*(3-2*u);v*=v*(3-2*v);
   const i=a+n*b;
   return (1-v)*((1-u)*lattice[i]+u*lattice[i+1])+v*((1-u)*lattice[i+n]+u*lattice[i+n+1]);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(x+y*n)*4;
   pixels[i]=255*(.38*value(x,y,35)+.29*value(x,y,15)+.2*value(x,y,7)+.13*value(x,y,3));
   pixels[i+3]=255;
  }
  const tex=new T.DataTexture(pixels,n,n);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
 }
 function particles(parent){
  const capacity=lowPower?400:1050;
  const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);
  g.setIndex(plane.index);g.setAttribute('position',plane.attributes.position);
  function attribute(name){
   const a=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4);
   a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a;
  }
  const center=attribute('centerSize'),color=attribute('tint'),axis=attribute('stretch');
  const tex=noiseAtlas();
  const mat=new T.ShaderMaterial({
   uniforms:{atlas:{value:tex}},transparent:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`
    attribute vec4 centerSize,tint,stretch;
    varying vec2 coord;
    varying vec4 shade;
    varying float style;
    void main(){
     vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
     coord=position.xy*2.;shade=tint;style=stretch.w;
     if(style>2.5){
      vec3 tangent=mat3(modelViewMatrix)*stretch.xyz;
      vec2 normal=vec2(-tangent.y,tangent.x);
      normal/=max(.00001,length(normal));
      p.xyz+=position.y*tangent;
      p.xy+=normal*position.x*max(centerSize.w,-p.z*.0017);
     }else{
      float c=cos(stretch.x),s=sin(stretch.x);
      p.xy+=mat2(c,s,-s,c)*position.xy*centerSize.w;
     }
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform sampler2D atlas;
    varying vec2 coord;
    varying vec4 shade;
    varying float style;
    void main(){
     float r=dot(coord,coord);
     if(r>1.)discard;
     float a=shade.a;
     vec3 rgb=shade.rgb;
     if(style<1.5){
      float cloud=texture2D(atlas,.5+.5*coord).r;
      float d=cloud*.88+.24-r;
      a*=smoothstep(.0,.47,d);
      if(style<.5){
       a*=.48+.64*cloud;
       rgb*=.74+cloud*.56+coord.y*.15;
       gl_FragColor=vec4(rgb*a,a);
      }else{
       rgb=mix(rgb,vec3(1.,.97,.65),smoothstep(.31,.93,d));
       gl_FragColor=vec4(rgb*a,a*.73);
      }
     }else{
      float glow=style<2.5?pow(1.-sqrt(r),2.7):pow(1.-r,1.4);
      gl_FragColor=vec4(rgb*glow*a,0.);
     }
    }`
  });
  const mesh=new T.Mesh(g,mat);mesh.name='Uçuş efektleri';
  mesh.frustumCulled=false;mesh.renderOrder=8;parent.add(mesh);
  let count=0;
  function add(style,x,y,z,size,rgb,opacity,a=0,b=0,c=0){
   if(count===capacity||opacity<=.004||size<=0)return;
   center.setXYZW(count,x,y,z,size);
   color.setXYZW(count,(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255,opacity);
   axis.setXYZW(count,a,b,c,style);count++;
  }
  function flush(){
   g.instanceCount=count;mesh.visible=count>0;
   if(count)center.needsUpdate=color.needsUpdate=axis.needsUpdate=true;
   count=0;
  }
  function dispose(){mesh.removeFromParent();g.dispose();mat.dispose();tex.dispose();}
  return {add,flush,dispose};
 }
 function rocket(parent){
  let m=missiles.find(m=>!m.visible);
  if(!m){
   if(missiles.length>=(lowPower?3:7))return null;
   m=group(parent);m.name='Roket';
   rod(m,0x5a6968,0,0,-.07,.097,1.08).rotation.x=pi/2;
   rod(m,0xe2aa42,0,0,.285,.1,.095).rotation.x=pi/2;
   rod(m,0x26343b,0,0,-.596,.108,.124).rotation.x=pi/2;
   shape(m,cone,0xe7e3d5,0,0,.584,.192,.282,.192).rotation.x=pi/2;
   for(let i=0;i<4;i++){
    const fin=group(m);fin.rotation.z=i*pi/2;
    box(fin,0x344348,0,.145,-.5,.018,.158,.27).rotation.x=-.34;
   }
   MotorCar.pack(m);missiles.push(m);
  }
  m.visible=true;return m;
 }
 function spawn(parent,e,start){
  const end=vec(e.x,e.y,e.z),dir=end.clone().sub(start),length=dir.length();
  if(length<.01||!Number.isFinite(length))return;
  dir.normalize();
  const listener=camera.position;
  const near=clamp(listener.clone().sub(start).dot(dir),0,length);
  const closest=start.clone().addScaledVector(dir,near);
  if(listener.distanceTo(closest)>Math.min(camera.far,320))return;
  const max=lowPower?21:52;
  if(events.length>=max){
   const old=events.findIndex(v=>!v.big);
   if(old===-1)return;
   events.splice(old,1);
  }
  const big=e.seat===0;
  const duration=World.airTime(e.seat,Math.hypot(e.x-e.sx,e.y-e.sy,e.z-e.sz));
  const v={big,at:e.at,start,end,dir,length,duration,kind:e.kind,port:e.port,
   phase:Math.abs(Math.floor(e.at*1000))%113,first:true,impact:false};
  if(near>8&&near<length-3&&listener.distanceTo(closest)<8){
   v.pass=closest;v.passAt=duration*near/length;
  }
  events.push(v);
  if(!batch)batch=particles(parent);
 }
 function drawFlight(v,age,add,parent){
  const {big,start:o,dir:d,length,duration,phase}=v;
  const progress=clamp(age/duration,0,1);
  const fraction=big?progress*(.58+.42*progress):progress;
  const s=fraction*length,x=o.x+s*d.x,y=o.y+s*d.y,z=o.z+s*d.z;
  const flash=1-age/(big?.135:.074);
  if(flash>0){
   const r=big?1.55:.85;
   add(2,o.x,o.y,o.z,r*2.1,0xff8b27,1.7*flash);
   add(1,o.x,o.y,o.z,r*.57,0xffac38,flash,phase);
   for(let i=0;i<4;i++){
    const a=i*pi/2+phase,L=(i===0?1.16:.61)*r;
    const u=d.x*L+.21*r*Math.cos(a),w=d.z*L+.19*r*Math.sin(a),h=d.y*L+.2*r*Math.sin(a);
    add(3,o.x+u*.36,o.y+h*.36,o.z+w*.36,.12*r,0xffeb99,flash*2,u,h,w);
   }
  }
  if(age<.35)add(0,o.x+.39*age,o.y+age,o.z,.22+age*2,0xbac1bd,.35*(1-age/.35),phase+age);
  if(big){
   if(progress<1){
    if(!v.model){v.model=rocket(parent);v.model?.quaternion.setFromUnitVectors(upAxis,d);}
    if(v.model)v.model.position.set(x,y,z);
   }else if(v.model){v.model.visible=false;v.model=null;}
   const n=Math.min(lowPower?30:65,Math.ceil(length/.66));
   for(let i=0;i<n;i++){
    const t=i/n,lag=age-duration*t;
    if(lag<0||lag>1.16)continue;
    const k=t*(.58+.42*t)*length;
    const radius=(.48+lag*1.28+Math.min(.94,k*.022))*(.94+.14*Math.cos(i*9));
    add(0,o.x+k*d.x+lag*(.46+.26*Math.sin(i*4)),o.y+k*d.y+lag*.54,
     o.z+k*d.z+lag*.23*Math.cos(i),radius,0xd5d2c9,.65*(1-lag/1.16)**2,i+lag);
   }
   if(progress<1){
    const plume=1.26+.26*Math.sin(92*age);
    add(3,x-d.x*1.12,y-d.y*1.12,z-d.z*1.12,.35,0xff922f,1.9,d.x*plume,d.y*plume,d.z*plume);
    add(2,x-d.x*.71,y-d.y*.71,z-d.z*.71,1.38,0xffcc63,2.25);
   }
  }else if(age<duration+.04){
   const f=Math.max(0,(age-.032)/duration),tail=Math.max(f*length,s-7,0);
   const l=Math.max(.09,s-tail),a=Math.min(1,1-(age-duration)/.04);
   add(3,x-d.x*l*.5,y-d.y*l*.5,z-d.z*l*.5,.106,0xff7028,a,d.x*l,d.y*l,d.z*l);
   add(3,x-d.x*l*.45,y-d.y*l*.45,z-d.z*l*.45,.039,0xffed9a,a*2.1,d.x*l*.92,d.y*l*.92,d.z*l*.92);
   add(2,x,y,z,.28,0xffbb44,a*1.4);
  }
 }
 function strike(v,t,add){
  const {end,kind,big,phase,dir}=v;
  const water=kind==='water',wall=kind==='wall';
  const x=end.x-dir.x*.09,y=end.y-dir.y*.09,z=end.z-dir.z*.09;
  const scale=big?1:.17;
  const dust=water?0xd3f4ff:wall?0x969999:0xc6ab84;
  const life=big?2.35:.42;
  // Rolling smoke expands upward as the hot core cools.
  if(big&&!water){
   for(let i=0;i<(lowPower?8:14);i++){
    const a=i*2.4+phase,u=t-.026*i;
    if(u<=0)continue;
    const radius=(.32+Math.min(1,u*2))*(1+.32*Math.cos(i*8));
    add(0,x+Math.cos(a)*radius+u*.78,y+u*(1.3+.47*(i%4))+.59,z+Math.sin(a)*radius,
      1.8+u*2.45,i%2?0x45413e:0x656159,.85*(1-t/life)**1.36,a+u*.8);
   }
  }
  if(t<life*.72){
   const q=t/(life*.72),r=(1-Math.exp(-7*q))*4.95*scale;
   for(let i=0;i<(big?14:5);i++){
    const a=phase+2.4*i,s=r*(.73+.31*Math.sin(i*7));
    const h=water?Math.max(0,4*q*(1-q)*(2.2+(i%4))):q*.96;
    add(0,x+Math.cos(a)*s,y+(.22+h)*scale,z+Math.sin(a)*s,
      (.95+2.6*q)*scale,dust,(1-q)*.68,a+q);
   }
  }
  if(!water){
   const hot=t/(big?.56:.092);
   if(hot<1){
    if(big)for(let i=0;i<(lowPower?7:13);i++){
     const a=i*2.4+phase,q=hot+i*.019,r=(1-Math.exp(-6*hot))*(1.3+.5*Math.sin(i*9));
     add(1,x+r*Math.cos(a),y+.31+hot*(1+i%4),z+r*Math.sin(a),
      (2.82+Math.sin(i*3)*.83)*(1.27-q*.72),q<.48?0xff9724:0xf0470d,
      Math.min(1,(1-q)*2.3),a+q*1.4);
    }
    add(2,x,y+.26*scale,z,scale*(9+hot*4),0xff6a1c,1.55*(1-hot)**2);
    add(2,x,y+.45*scale,z,scale*5,0xffeeac,2.75*(1-hot)**5);
   }
  }
  if(t>(big?1.26:.28))return;
  const count=big?(lowPower?17:35):wall?10:5;
  for(let i=0;i<count;i++){
   const a=phase+i*2.39996,f=.5+.5*Math.sin(i*53+phase);
   const speed=(big?8:4)*(.3+.84*f);
   const vx=Math.sin(a)*speed-dir.x*(wall?speed*.6:0);
   const vz=Math.cos(a)*speed-dir.z*(wall?speed*.6:0);
   const vy=(big?9:3.4)*(.26+.74*Math.cos(i*17)**2);
   const h=t*(vy-5.7*t);
   if(h<-.04)continue;
   const fade=1-t/(big?.51+f*.79:.12+f*.15);
   const k=big?.065:.036;
   add(3,x+t*vx,y+.07+h,z+t*vz,(big?.069:.042)*(water?1.65:1),
    water?0xbceeff:f>.5?0xffda72:0xff7927,1.8*fade,vx*k,(vy-11.4*t)*k,vz*k);
  }
 }
 function frame(parent,t,inside){
  if(!batch)return;
  for(let i=events.length-1;i>=0;i--){
   const v=events[i],age=Math.max(0,t-v.at),hitAge=age-v.duration;
   if(hitAge>(v.big?2.35:.56)){
    if(v.model)v.model.visible=false;
    events.splice(i,1);continue;
   }
   if(v.first){
    ShotSound.play(v.big?'launch':'gun',v.start,age,inside,v.phase);
    v.first=false;
   }
   if(v.pass&&age>=v.passAt){
    ShotSound.play('pass',v.pass,age-v.passAt,inside,v.phase);v.pass=null;
   }
   drawFlight(v,age,batch.add,parent);
   if(hitAge<0||v.kind==='miss')continue;
   if(!v.impact){
    const sound=v.kind==='water'?'splash':v.big?'blast':v.kind==='wall'?'clink':'dust';
    ShotSound.play(sound,v.end,hitAge,inside,v.phase);
    v.impact=true;
   }
   strike(v,hitAge,batch.add);
  }
  batch.flush();
 }
 function dispose(){
  ShotSound.stop();
  for(const m of missiles){MotorCar.dispose(m);m.removeFromParent();}
  missiles.length=events.length=0;
  batch?.dispose();batch=null;
 }
 return {spawn,frame,dispose};
})();
