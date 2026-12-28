'use strict';

// Procedural materials and street furniture use the campus metre grid.
function buildCampusGround({scene,roads,alt,allowed,part,obstacle,noise,roadClear}){
 const walkingRoutes=[],fixtures=scene.userData.fixtures=[];
 const major=new Set(['trunk','primary','secondary','tertiary','residential','unclassified','service']);
 const outsideTraffic=campusRoadClear(roads.filter(([kind])=>major.has(kind)));
 for(const [kind,points,,,width] of roads){
  const foot=['footway','steps','path','pedestrian'].includes(kind);
  if(!foot&&!major.has(kind))continue;
  const half=width/2;
  let route=[],nextBench=10+noise()*29;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[bx,bz]=points[i],length=Math.hypot(bx-x,bz-z);
   if(length<.08)continue;
   const dx=(bx-x)/length,dz=(bz-z)/length;
   const offset=foot?0:half+.71;
   for(let j=0;j<length;j+=1.5){
    const px=x+dx*j-dz*offset,pz=z+dz*j+dx*offset;
    const previous=route.at(-1);
    const walkable=Math.hypot(px-Umuttepe.spawn.x,pz-Umuttepe.spawn.z)>2.4&&outsideTraffic(px,pz,.28)&&allowed(px,pz);
    if(!walkable||(previous&&Math.hypot(px-previous[0],pz-previous[1])>3.7)){
     if(route.length>=8)walkingRoutes.push(route);
     route=[];
    }
    if(walkable)route.push([px,pz]);
   }
   if(kind==='trunk'||(!foot&&kind!=='service'))continue;
   for(;nextBench<length;nextBench+=28+noise()*36){
    const px=x+dx*nextBench-dz*(half+2.4),pz=z+dz*nextBench+dx*(half+2.4);
    if(!allowed(px,pz)||Umuttepe.destinations.some(b=>Math.hypot(b.go[0]-px,b.go[1]-pz)<4)||!roadClear(px,pz,.74)||Math.hypot(px-Umuttepe.spawn.x,pz-Umuttepe.spawn.z)<11)continue;
    // Check the entire bench, bin and buffer against both sides of junctions.
    const footprint=[[-.88,0,.69],[0,0,.71],[.88,0,.69],[1.6,.09,.55]].map(([u,v,r])=>[px+dx*u-dz*v,pz+dz*u+dx*v,r]);
    if(!footprint.every(([a,b,r])=>roadClear(a,b,r+.55)&&allowed(a,b,false,.55)))continue;
    fixtures.push(...footprint);
    const y=alt(px,pz),angle=-Math.atan2(dz,dx);
    const fit=(u,v,f,w,h,d,color,geometry)=>part(px+dx*u-dz*f,y+v,pz+dz*u+dx*f,w,h,d,color,angle,geometry);
    for(const u of [-.78,.78]){
     fit(u,.22,0,.11,.54,.64,0x26383b);
     fit(u,.7,.31,.095,.86,.095,0x26383b);
    }
    for(let k=0;k<5;k++)fit(0,.48,k*.14-.28,2.02,.072,.125,0xa9673d);
    for(let k=0;k<3;k++)fit(0,.68+k*.15,.31,2.02,.11,.08,0xbe8050);
    fit(1.6,.42,.09,.43,.86,.42,0x2e473e);
    fit(1.6,.86,.09,.46,.07,.45,0x577063);
    obstacle(px,pz,2.02,.68,angle);
    obstacle(px+dx*1.6-dz*.09,pz+dz*1.6+dx*.09,.46,.46,angle);
   }
   nextBench-=length;
  }
  if(route.length>=8)walkingRoutes.push(route);
 }
 return walkingRoutes;
}

// Material masks stay in world space. Only the nearby road network needs a fine raster.
function campusSurfaces(T,scene,roads,buildings,areas,stops,canvas,noise){
 const maskSize=lowPower?1024:2048,pixelsPerMetre=maskSize/128;
 const mask=canvas(maskSize),c=mask.getContext('2d');
 const local=new T.CanvasTexture(mask);
 local.generateMipmaps=false;
 local.minFilter=T.LinearFilter;
 const origin=new T.Vector2(Infinity,Infinity);
 const grass=canvas(1024),g=grass.getContext('2d');
 g.fillStyle='#86a850';g.fillRect(0,0,1024,1024);
 for(let i=0;i<140000;i++){
  g.strokeStyle=['#31472248','#c8d67861','#e8d98444','#495f364d'][i%4];
  const x=noise()*1024,y=noise()*1024;
  g.lineWidth=.7+noise()*1.75;g.beginPath();g.moveTo(x,y);
  g.lineTo(x+noise()*5-2.5,y-1-noise()*6);g.stroke();
 }
 const lawn=new T.CanvasTexture(grass);
 lawn.wrapS=lawn.wrapT=T.RepeatWrapping;lawn.anisotropy=8;lawn.colorSpace=T.SRGBColorSpace;
 const bounds=r=>r.reduce(([left,top,right,bottom],[x,z])=>
  [Math.min(left,x),Math.min(top,z),Math.max(right,x),Math.max(bottom,z)],
  [Infinity,Infinity,-Infinity,-Infinity]);
 const near=(bounds,x,z)=>bounds[0]<x+72&&bounds[1]<z+72&&bounds[2]>x-72&&bounds[3]>z-72;
 const lines=roads.map(([k,r,,,w])=>({r,w,bounds:bounds(r),foot:['steps','footway','path','pedestrian','track'].includes(k)}));
 const lots=areas.filter(([kind])=>['parking','pitch','water'].includes(kind))
  .map(([kind,[r]])=>({kind,r,bounds:bounds(r)}));
 const facades=buildings.map(b=>({building:b,bounds:bounds(b.r[0])}));
 function path(r,close=false){
  c.beginPath();for(const [x,z] of r)c.lineTo(x,z);if(close)c.closePath();
 }
 function update(p){
  if(Math.abs(p.x-origin.x)<29&&Math.abs(p.z-origin.y)<29)return;
  origin.set(Math.round(p.x),Math.round(p.z));
  c.setTransform(pixelsPerMetre,0,0,pixelsPerMetre,
   maskSize/2-pixelsPerMetre*origin.x,maskSize/2-pixelsPerMetre*origin.y);
  c.fillStyle='#000';c.fillRect(origin.x-65,origin.y-65,130,130);
  c.lineJoin='round';c.lineCap='round';
  for(const {kind,r,bounds} of lots)if(near(bounds,origin.x,origin.y)){
   path(r,true);c.fillStyle=kind==='parking'?'#0f0':'#00ffff';c.fill();
  }
  for(const {building:b,bounds} of facades){
   if(!near(bounds,origin.x,origin.y))continue;
   path(b.r[0],true);c.strokeStyle='#f00';c.lineWidth=7;c.stroke();
   if(b.door){
    const [,x,z,nx,nz]=b.door;
    path([[x,z],[x+nx*12,z+nz*12]]);c.lineWidth=6;c.stroke();
   }
  }
  c.fillStyle='#f00';
  for(const {go:[x,z]} of stops)c.fillRect(x-11,z-8,22,16);
  const nearbyRoads=lines.filter(({bounds})=>near(bounds,origin.x,origin.y));
  for(const {r,w,foot} of nearbyRoads){
   path(r);c.strokeStyle='#f00';c.lineWidth=w+(foot?.55:2.74);c.stroke();
  }
  for(const {r,w,foot} of nearbyRoads)if(!foot){
   path(r);c.strokeStyle='#00f';c.lineWidth=w+.43;c.stroke();
  }
  for(const {r,w,foot} of nearbyRoads)if(!foot){
   path(r);c.strokeStyle='#0f0';c.lineWidth=w;c.stroke();
  }
  c.setLineDash([2.8,4.7]);c.lineCap='butt';
  for(const {r,w,foot} of nearbyRoads)if(!foot&&w>=5.5){
   path(r);c.strokeStyle='#fff';c.lineWidth=.13;c.stroke();
  }
  c.setLineDash([]);
  local.needsUpdate=true;
 }
 scene.userData.updateSurface=update;
 scene.userData.surfaceTextures=[local,lawn];
 return map=>{
  const material=new T.MeshLambertMaterial({map});
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{campusOrigin:{value:origin},groundMask:{value:local},
    lawn:{value:lawn},pavers:{value:pavement},asphalt:{value:road}});
   shader.vertexShader='varying vec2 groundXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\ngroundXZ=position.xz;');
   shader.fragmentShader='varying vec2 groundXZ; uniform vec2 campusOrigin; uniform sampler2D groundMask,lawn,pavers,asphalt;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 q=(groundXZ-campusOrigin)/128.;
    vec3 m=texture2D(groundMask,vec2(.5+q.x,.5-q.y)).rgb;
    vec3 turf=texture2D(lawn,groundXZ/6.).rgb;
    float clouds=sin(groundXZ.x*.19+sin(groundXZ.y*.3))*sin(groundXZ.y*.33+groundXZ.x*.09);
    turf*=.95+clouds*.125;
    vec3 tile=texture2D(pavers,groundXZ/6.4).rgb;
    vec3 street=texture2D(asphalt,groundXZ/4.).rgb;
    float stripe=min(m.r,min(m.g,m.b));
    m-=vec3(stripe);
    vec3 surface=turf*max(0.,1.-dot(m,vec3(1.))-stripe)+tile*m.r+street*m.g+vec3(.58,.54,.45)*m.b+vec3(.94,.9,.74)*stripe;
    float preserve=max(min(m.g,m.b),smoothstep(.34,.49,max(abs(q.x),abs(q.y))));
    diffuseColor.rgb=mix(surface,diffuseColor.rgb,preserve);
   `);
  };
  return material;
 };
}

function campusFacade(b){
 if(b.shop)return {wall:b.wall,pattern:'shop'};
 if(b.id===390581372)return {wall:0xe8e7df,trim:0xa66442,glass:0x29434e,pattern:'hospital'};
 if(b.id===298540231)return {wall:0xc7b79f,trim:0x575047,glass:0x263e4d,pattern:'library'};
 if(b.id===5846753)return {wall:0xcec9bb,trim:0xa87257,glass:0x384846,pattern:'engineering'};
 if(/Kapısı/.test(b.n))return {wall:0x27373c,trim:0x14282a,glass:0x537d8a,pattern:'gate'};
 if(b.k==='hospital')return {wall:0xdfdfd7,trim:0xa76b49,glass:0x35515e,pattern:'hospital'};
 if(b.k==='dormitory')return {wall:0xd9c2a7,trim:0x9b574d,glass:0x506a75,pattern:'dorm'};
 const palettes=[[0xcfc4ac,0xa4715c],[0xe4dbca,0x9d654b],[0xd9d6c4,0x567372],[0xd4cbbd,0x9a765d]];
 const [wall,trim]=palettes[b.id%palettes.length];
 return {wall,trim,glass:0x39535c,pattern:'faculty'};
}

function addCampusFacade({b,base,top,part,board,alt}){
 const style=campusFacade(b),{wall,trim,glass,pattern}=style;
 for(const [ringIndex,ring] of b.r.entries())for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length];
  const length=Math.hypot(ex-x,ez-z);
  if(length<1.3)continue;
  const dx=(ex-x)/length,dz=(ez-z)/length;
  // Orient details outward regardless of the input ring winding.
  const winding=ring.reduce((sum,[ax,az],j)=>{
   const [bx,bz]=ring[(j+1)%ring.length];return sum+ax*bz-bx*az;
  },0);
  const sign=(winding>0?1:-1)*(ringIndex===0?1:-1);
  const nx=dz*sign,nz=-dx*sign;
  const angle=-Math.atan2(dz,dx);
  const mount=(u,y,depth,w,h,d,c)=>part(x+dx*u+nx*depth,y,z+dz*u+nz*depth,w,h,d,c,angle);
  const floors=pattern==='gate'?1:Math.max(1,Math.round((top-base)/3.25));
  const floorHeight=(top-base)/floors;
  const entrance=ringIndex===0&&b.door?.[0]===i;
  const glazed=pattern==='gate'||(pattern==='library'&&length>6)||(pattern==='engineering'&&entrance);
  const frontGround=alt(x+dx*length/2+nx*.8,z+dz*length/2+nz*.8);
  if(base-frontGround>1.1&&pattern!=='gate'){
   mount(length/2,base-.13,.097,length,.26,.24,trim);
   const n=Math.floor(length/3.05);
   for(let j=0;j<n;j++){
    const u=(j+.5)*length/n;
    if(entrance&&Math.abs(u-length/2)<2.8)continue;
    const localGround=alt(x+dx*u+nx*.75,z+dz*u+nz*.75);
    if(base-localGround<1.65)continue;
    const height=Math.min(1.45,(base-localGround)*.5);
    mount(u,base-.42-height/2,.13,1.51,height,.10,glass);
    mount(u,base-.42-height/2,.23,.052,height,.06,0xc7c4b2);
   }
  }
  mount(length/2,top-.17,.06,length,.34,.39,pattern==='gate'?trim:wall);
  if(glazed){
   const height=top-base-(pattern==='gate'?.7:1.1);
   mount(length/2,base+height/2+.21,.10,length-.65,height,.22,glass);
   mount(length/2,base+height*.76,.24,length-.7,height*.32,.043,pattern==='gate'?0x7196a0:0x415966);
   const count=Math.ceil(length/1.65);
   for(let j=0;j<=count;j++)mount(.32+(length-.64)*j/count,base+height/2+.21,.26,.074,height,.09,trim);
   for(let y=base+1.25;y<base+height;y+=1.45)mount(length/2,y,.26,length-.65,.065,.08,trim);
   if(pattern==='library'&&entrance){
    board('KÜTÜPHANE',x+dx*length*.5+nx*.27,top-.61,z+dz*length*.5+nz*.27,Math.min(length-1,8),Math.atan2(nx,nz),'#c7b79f','#263635');
   }
  }else if(length>2.5){
   const ribbon=pattern==='hospital';
   const count=Math.max(1,Math.round(length/(ribbon?4.4:3.05)));
   const bay=length/count;
   for(let floor=0;floor<floors;floor++){
    const y=base+(floor+.57)*floorHeight;
    if(pattern==='engineering'||pattern==='faculty'||ribbon&&floor===0)
     mount(length*.5,base+(floor+.17)*floorHeight,.064,length,.18,.20,trim);
    for(let j=0;j<count;j++){
     if(entrance&&floor===0&&Math.abs(j+.5-count/2)<.8)continue;
     const u=(j+.5)*bay,w=bay*(ribbon?.98:pattern==='engineering'?.59:.71);
     const h=floorHeight*(ribbon?.41:.52);
     mount(u,y,.114,w+.15,h+.17,.22,pattern==='dorm'?0xe1d8c3:0x393f3d);
     mount(u,y,.235,w,h,.07,floor%2?glass:0x46626d);
     if(!ribbon)mount(u,y,.284,.055,h,.07,0xb3b4a6);
     mount(u,y-h*.55,.214,w+.24,.10,.32,wall);
    }
   }
  }
  if(pattern==='hospital'&&length>14){
   for(const u of [1,length-1])mount(u,(top+base)/2,.13,.6,top-base,.32,wall);
  }
 }
 if(b.door&&pattern!=='gate'){
  const [,x,z,nx,nz]=b.door,angle=Math.atan2(nx,nz);
  const y=alt(x,z), canW=pattern==='hospital'?8:pattern==='library'?5.6:4.6;
  for(const side of [-1,1]){
   const s=side*(canW/2-.21);
   part(x+nx*1.48+nz*s,y+1.43,z+nz*1.48-nx*s,.24,2.86,.24,trim,angle);
  }
  part(x+nx*1.15,y+2.94,z+nz*1.15,canW,.25,2.5,wall,angle);
  const landing=alt(x+nx*1.15,z+nz*1.15);
  part(x+nx*1.15,landing-.06,z+nz*1.15,canW+1,.24,2.3,0xa9a397,angle);
 }

}

function campusRoadClear(roads){
 const cells=new Map(),key=(x,z)=>Math.floor(x/16)*10000+Math.floor(z/16);
 for(const [,points,,,width] of roads)for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[bx,bz]=points[i],dx=bx-x,dz=bz-z;
  const length2=dx*dx+dz*dz;
  if(!length2)continue;
  const half=width/2,pad=half+5;
  const line={x,z,dx,dz,length2,half};
  for(let a=Math.floor((Math.min(x,bx)-pad)/16);a<=Math.floor((Math.max(x,bx)+pad)/16);a++){
   for(let b=Math.floor((Math.min(z,bz)-pad)/16);b<=Math.floor((Math.max(z,bz)+pad)/16);b++){
    const id=a*10000+b;
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(line);
   }
  }
 }
 return (x,z,clearance)=>!(cells.get(key(x,z))||[]).some(line=>{
  const dx=x-line.x,dz=z-line.z;
  const t=Math.max(0,Math.min(1,(dx*line.dx+dz*line.dz)/line.length2));
  return Math.hypot(dx-t*line.dx,dz-t*line.dz)<line.half+clearance;
 });
}

// Stone retaining walls and railings along the approaches to A and B.
function campusWalls({alt,part,obstacle,rows}){
 for(const row of rows)for(let j=1;j<row.length;j++){
  const [ax,az]=row[j-1],[bx,bz]=row[j];
  const len=Math.hypot(bx-ax,bz-az),count=Math.ceil(len/2.45),w=len/count;
  const dx=(bx-ax)/len,dz=(bz-az)/len,angle=-Math.atan2(dz,dx);
  for(let i=0;i<count;i++){
   const x=ax+(i+.5)*w*dx,z=az+(i+.5)*w*dz;
   const y=alt(x,z);
   part(x,y+.25,z,w+.09,1.35,.52,0x817d69,angle);
   for(let course=0;course<3;course++)for(let brick=0;brick<4;brick++){
    const u=(brick-1.5+(course%2?.16:0))*w/4;
    const color=[0x9b917b,0xa89e88,0x807f6e,0xb4aa93][(i+brick*3+course)%4];
    for(const s of [-1,1])part(x+dx*u-dz*s*.26,y+.07+course*.31,z+dz*u+dx*s*.26,w*.237,.28,.075,color,angle);
   }
   part(x,y+.99,z,w+.065,.135,.68,0xc5bfb0,angle);
   for(const h of [1.27,1.91])part(x,y+h,z,w+.06,.051,.052,0x304743,angle);
   for(let k=0;k<9;k++){
    const u=(k/9-.49)*w;
    part(x+dx*u,y+1.52,z+dz*u,k===0?.085:.035,.98,k===0?.085:.04,0x304743,angle);
   }
   obstacle(x,z,w+.09,.52,angle,'wall');
  }
 }
}


function campusPlanting({T,part,roads,allowed,alt,noise,roadClear,stops,obstacle,cinemaSightline}){
 const leaf=new T.DodecahedronGeometry(1,0);
 const trunk=new T.CylinderGeometry(.7,1,1,7);
 const blades=[];
 for(let j=0;j<8;j++){
  const a=j*2.4,x=.62*Math.sin(a),z=.62*Math.cos(a);
  const tip=[x*1.8,.18+.32*(j%3)/2,z*1.8];
  const left=[x-.13,-.5,z-.08],right=[x+.13,-.5,z+.08];
  blades.push(...left,...right,...tip,...tip,...right,...left);
 }
 const tuft=new T.BufferGeometry();
 tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3));
 tuft.computeVertexNormals();
 const plants=[0x57783b,0x6e9145,0x77954d,0x466f42,0x93a35b];
 const position=(x,z,w,clearance)=>roadClear(x,z,clearance)&&allowed(x,z)&&
  w.every(([a,b])=>allowed(x+a,z+b))&&
  stops.every(({go:[a,b]})=>Math.abs(x-a)>12||Math.abs(z-b)>9);
 for(const [kind,points,,,width] of roads){
  if(!['footway','service','residential','secondary'].includes(kind))continue;
  let toTree=5+noise()*13;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[bx,bz]=points[i],len=Math.hypot(bx-x,bz-z);
   if(len<.02)continue;
   const dx=(bx-x)/len,dz=(bz-z)/len;
   for(let d=2;d<len;d+=5.3){
    const side=noise()<.5?-1:1,offset=side*(width/2+1.75+noise()*1.7);
    const px=x+dx*d-dz*offset,pz=z+dz*d+dx*offset;
    if(!position(px,pz,[[.45,0],[-.45,0],[0,.45],[0,-.45]],1.54))continue;
    const y=alt(px,pz);
    for(let j=0;j<5;j++){
     const gx=px+(noise()-.5)*1.75,gz=pz+(noise()-.5)*1.12,h=.1+.35*noise();
     part(gx,alt(gx,gz)+h*.4,gz,.084,h,.12,plants[Math.floor(noise()*plants.length)],noise()*6,tuft);
    }
    if(noise()<.24)for(let j=0;j<3;j++){
     const a=j*.44;
     part(px+a,y+.28,pz,.72,.48,.63,plants[j],a,leaf);
    }
   }
   for(;toTree<len;toTree+=17+noise()*19){
    const offset=(noise()<.5?-1:1)*(width/2+3.8+noise()*2);
    const px=x+dx*toTree-dz*offset,pz=z+dz*toTree+dx*offset;
    if(!position(px,pz,[[2,0],[-2,0],[0,2],[0,-2]],2.65))continue;
    if(Umuttepe.destinations.some(b=>Math.hypot(px-b.go[0],pz-b.go[1])<2))continue;
    const y=alt(px,pz),size=.72+noise()*.61;
    if(cinemaSightline?.(px,pz))continue;
    obstacle(px,pz,.58*size,.58*size,0,'round',.145*size);
    part(px,y+1.75*size,pz,.29*size,3.6*size,.29*size,0x755b44,0,trunk);
    for(let j=0;j<7;j++){
     const a=j*Math.PI/3,r=j===6?0:1.24*size;
     part(px+Math.cos(a)*r,y+(3.8+noise()*1.7)*size,pz+Math.sin(a)*r,
      (1.1+noise()*.45)*size,(1.28+noise()*.68)*size,1.41*size,plants[j%5],a,leaf);
    }
   }
   toTree-=len;
  }
 }
}

class CampusPedestrian {
 constructor(model,route,point,direction,speed){
  Object.assign(this,{model,route,point,direction,speed,wait:0});
  this.track=World.path(route,point,direction>0,speed,1+model.phase*.22);
 }
 update(dt,time,player,sample=null){
  const {root}=this.model,p=root.position;
  if(Online.active()){
   const state=sample||this.track(time);
   p.set(state.x,Umuttepe.alt(state.x,state.z)+.045,state.z);
   root.rotation.y=state.angle;
   pose(this.model,state.speed,dt,time);return;
  }
  if(this.wait>0){
   this.wait-=dt;
   pose(this.model,0,dt,time);
   return;
  }
  const next=this.point+this.direction;
  if(next<0||next>=this.route.length){
   this.direction*=-1;
   this.wait=1+Math.sin(this.model.phase)*.52;
   return;
  }
  const [x,z]=this.route[next];
  const dx=x-p.x,dz=z-p.z,distance=Math.hypot(dx,dz);
  if(distance<.025){this.point=next;return;}
  const isAhead=(player.x-p.x)*dx+(player.z-p.z)*dz>0;
  const gap=Math.hypot(player.x-p.x,player.z-p.z);
  if(isAhead&&gap<.86){this.direction*=-1;this.point=next;this.wait=.55;return;}
  const speed=isAhead&&gap<1.6?this.speed*.5:this.speed;
  const step=Math.min(1,speed*dt/distance);
  const px=p.x+dx*step,pz=p.z+dz*step;
  if(Umuttepe.allowed(px,pz)){
   p.set(px,Umuttepe.alt(px,pz)+.075,pz);
   const turn=Math.atan2(dx,dz)-root.rotation.y;
   root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*9);
   pose(this.model,speed,dt,time);
  }else{
   this.point=next;
   this.direction*=-1;
   this.wait=.9;
  }
 }
}

