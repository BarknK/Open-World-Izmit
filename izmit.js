'use strict';
const $ = id => document.getElementById(id);
const view = $('view');
const hasMediaQuery=typeof matchMedia==='function';
const touchHardware=hasMediaQuery?matchMedia('(any-pointer:coarse)'):null;
const touchLayout=touchHardware;
const lowPower=!!touchHardware?.matches||
  (typeof navigator!=='undefined'&&(navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4));
let renderScale=1,frameWindow=0,frameCount=0,fastWindows=0;
const T = THREE;
const pi = Math.PI, tau = 2 * pi;
const clamp = T.MathUtils.clamp;
const vec = (x,y,z) => new T.Vector3(x,y,z);
let seed = 4139;
function rand(a=0,b=1) {
  seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
  return a + (b-a) * seed / 4294967296;
}
const pick = list => list[Math.floor(rand(0,list.length))];

let scene,town,moving,sun,trams,walkers,cars,traffic,bus33Visual,cyclists,updateActors;
let player,pos,afterPlayerSeed;
const camera = new T.PerspectiveCamera(59,1,.045,245);
let renderer;
try {
  renderer = new T.WebGLRenderer({canvas:view, alpha:true, antialias:!touchHardware?.matches, powerPreference:'high-performance'});
} catch (error) {
  $('error').hidden = false;
  throw error;
}
function resize() {
  const width=view.clientWidth||innerWidth,height=view.clientHeight||innerHeight;
  renderer.setPixelRatio(HUD.density(width,height)*renderScale);
  renderer.setSize(width,height,false);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  document.body.classList.toggle('touch-ui',HUD.mobile());
}
function adjustRenderScale(elapsed){
  if(elapsed<=0||elapsed>.25||document.hidden)return;
  frameWindow+=elapsed;
  frameCount++;
  if(frameWindow<1.8)return;
  const fps=frameCount/frameWindow;
  frameWindow=frameCount=0;
  fastWindows=fps>=56?fastWindows+1:0;
  const next=fps<43?Math.max(.55,renderScale-.12):
    fastWindows>=4?Math.min(1,renderScale+.08):renderScale;
  if(next===renderScale)return;
  renderScale=next;
  fastWindows=0;
  resize();
}
resize();
window.addEventListener('resize',resize);
const shadowSize=lowPower?1024:2048;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const lastShadow = vec(Infinity,0,Infinity);
// One sky draw for either region. A small tile of periodic value noise
// produces the whole cloud bank without transparent sprites or shadow passes.
const daylight=vec(48,51,35);
function daylightSky(root){
  const N=256,bytes=new Uint8Array(N*N*4);
  let seed=763;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=new Float32Array(N*N);
  for(let n=8;n<=128;n*=2){
    const grid=Float32Array.from({length:n*n},rand),weight=4/n;
    const ease=t=>t*t*(3-2*t);
    for(let j=0;j<N;j++){
      const y=j*n/N,v=Math.floor(y),b=ease(y-v),v1=(v+1)%n;
      for(let i=0;i<N;i++){
        const x=i*n/N,u=Math.floor(x),a=ease(x-u),u1=(u+1)%n;
        field[j*N+i]+=weight*((grid[v*n+u]*(1-a)+grid[v*n+u1]*a)*(1-b)+
         (grid[v1*n+u]*(1-a)+grid[v1*n+u1]*a)*b);
      }
    }
  }
  for(let i=0;i<field.length;i++){
    bytes[4*i]=field[i]*255;
    bytes[4*i+1]=field[(i+3*N+3)%field.length]*255;
    bytes[4*i+3]=255;
  }
  const clouds=new T.DataTexture(bytes,N,N);
  clouds.wrapS=clouds.wrapT=T.RepeatWrapping;
  clouds.generateMipmaps=true;clouds.minFilter=T.LinearMipmapLinearFilter;
  clouds.magFilter=T.LinearFilter;clouds.needsUpdate=true;
  const mat=new T.ShaderMaterial({
    uniforms:{clouds:{value:clouds},lightDir:{value:daylight.clone().normalize()},drift:{value:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D clouds;
      uniform vec3 lightDir;
      uniform float drift;
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec3 sky=mix(vec3(.87,.929,.947),vec3(.38,.736,.952),smoothstep(0.,.46,h));
        sky=mix(sky,vec3(.15,.49,.842),smoothstep(.28,1.,h));
        float r=length(d-lightDir);
        sky+=vec3(.47,.31,.115)*exp(-r*5.)+vec3(.36,.25,.11)*exp(-r*24.);
        sky=mix(sky,vec3(1.,.994,.864),1.-smoothstep(.037,.041,r));
        vec2 uv=.157*d.xz/(h+.026)+vec2(drift,.315);
        vec2 f=texture2D(clouds,uv).rg;
        float n=.86*f.r+.14*texture2D(clouds,uv*3.27).r;
        float a=smoothstep(.52,.63,n)*smoothstep(.03,.16,h);
        vec3 bank=mix(vec3(.756,.835,.90),vec3(1.,.994,.953),smoothstep(-.075,.115,n-f.g+.061));
        gl_FragColor=vec4(mix(sky,bank,a*.93),1.);
      }`
  });
  mat.addEventListener('dispose',()=>clouds.dispose());
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),mat);
  sky.frustumCulled=false;sky.renderOrder=999;
  sky.onBeforeRender=()=>mat.uniforms.drift.value=performance.now()*.000003;
  root.add(sky);
}
function moveSun(x,z) {
  if (Math.hypot(lastShadow.x-x,lastShadow.z-z)<12) return;
  lastShadow.set(x,0,z);
  sun.position.set(x,0,z).add(daylight);
  sun.target.position.set(x,0,z);
  renderer.shadowMap.needsUpdate = true;
}

function texture(w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return map;
}
function group(parent,x=0,y=0,z=0,angle=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  g.rotation.y = angle;
  parent.add(g);
  return g;
}
const cube = new T.BoxGeometry();
// A separate instanced pane lets the top of each window catch more skylight.
const paneGeometry = new T.BoxGeometry();
const paneColors=[];
for(let i=0;i<paneGeometry.attributes.position.count;i++){
  const top=paneGeometry.attributes.position.getY(i)>.0;
  paneColors.push(...(top?[1.28,1.41,1.47]:[.57,.66,.71]));
}
paneGeometry.setAttribute('color',new T.Float32BufferAttribute(paneColors,3));
const paneMaterial=new T.MeshLambertMaterial({vertexColors:true});
const ball = new T.DodecahedronGeometry(.5,0);
const orb = new T.SphereGeometry(.5,14,10);
const pole = new T.CylinderGeometry(.5,.5,1,10);
const tapered = new T.CylinderGeometry(.32,.5,1,9);
const cone = new T.CylinderGeometry(.015,.5,1,16);
const plane = new T.PlaneGeometry();
const rounded = new T.BoxGeometry(1,1,1,4,4,4);
const verts = rounded.attributes.position;
for (let i=0;i<verts.count;i++) {
  const p = vec().fromBufferAttribute(verts,i);
  const core = p.clone().clampScalar(-.29,.29);
  p.sub(core).normalize().multiplyScalar(.21).add(core);
  verts.setXYZ(i,p.x,p.y,p.z);
}
rounded.computeVertexNormals();
const matte = new T.MeshLambertMaterial();
function shape(parent,geo,color,x,y,z,w,h,d) {
  const m = new T.Mesh(geo,matte);
  m.userData.tint = color;
  m.position.set(x,y,z);
  m.scale.set(w,h,d);
  parent.add(m);
  return m;
}
const box = (p,c,...args) => shape(p,cube,c,...args);
const soft = (p,c,...args) => shape(p,rounded,c,...args);
const oval = (p,c,...args) => shape(p,orb,c,...args);
const lump = (p,c,...args) => shape(p,ball,c,...args);
const rod = (p,c,x,y,z,r,h) => shape(p,pole,c,x,y,z,2*r,h,2*r);
function branch(p,c,a,b,r,geo=tapered) {
  const delta = b.clone().sub(a);
  const mid = a.clone().lerp(b,.5);
  const m = shape(p,geo,c,mid.x,mid.y,mid.z,r*2,delta.length(),r*2);
  m.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize());
  return m;
}
function panel(parent,map,x,y,z,w,h,flat=false) {
  const material = new T.MeshBasicMaterial({map,side:T.DoubleSide});
  const m = new T.Mesh(plane,material);
  m.position.set(x,y,z);
  m.scale.set(w,h,1);
  if(flat) m.rotation.x=-pi/2;
  parent.add(m);
  return m;
}
function lettering(parent,word,bg,fg,x,y,z,w,h) {
  const map = texture(768,144,(c,W,H)=>{
    c.fillStyle=bg; c.fillRect(0,0,W,H);
    c.fillStyle=fg;
    c.font='bold 91px Arial';
    const logicalWidth=H*w/h;
    c.scale(W/logicalWidth,1);
    c.textAlign='center'; c.textBaseline='middle';
    c.fillText(word,logicalWidth/2,H/2+4,logicalWidth*.92);
  });
  return panel(parent,map,x,y,z,w,h);
}
// Instance static parts in street sections so distant blocks can be culled.
function batch(root,dynamic=false,targetScene=scene) {
  root.updateMatrixWorld(true);
  // Partition scaled maps in their source grid so expansion doesn't multiply draw calls.
  const grid=root.userData.batchScale||1;
  const batches = new Map();
  const actorGroups=new Map();
  root.traverse(m=>{
    if(!m.isMesh || m.material!==matte) return;
    const x=m.matrixWorld.elements[12],z=m.matrixWorld.elements[14];
    const key=dynamic?m.geometry.id:[m.geometry.id,Math.floor(z/(36*grid)),Math.floor((x/grid+36)/78)].join(':');
    if(!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(m);
  });
  const updates=[];
  for (const parts of batches.values()) {
    const geometry=parts[0].geometry;
    const mesh=new T.InstancedMesh(geometry,geometry===paneGeometry?paneMaterial:matte,parts.length);
    mesh.castShadow=!dynamic;
    mesh.receiveShadow=true;
    mesh.frustumCulled=!dynamic;
    targetScene.add(mesh);
    parts.forEach((m,i)=>{
      mesh.setColorAt(i,new T.Color(m.userData.tint));
      mesh.setMatrixAt(i,m.matrixWorld);
      m.visible=false;
    });
    if(dynamic) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      const groups=new Map();
      for(let i=0;i<parts.length;i++){
        const part=parts[i];
        let owner=part;
        while(owner.parent!==root)owner=owner.parent;
        if(!actorGroups.has(owner))actorGroups.set(owner,{owner,near:false});
        if(!groups.has(owner))groups.set(owner,[]);
        groups.get(owner).push({part,index:i});
      }
      const entries=Array.from(groups,([owner,items])=>({actor:actorGroups.get(owner),items}));
      const originalColors=mesh.instanceColor.array.slice();
      let previousSlots=[];
      updates.push(()=>{
        let count=0,colorsChanged=false;
        const colors=mesh.instanceColor.array;
        for(const {actor,items} of entries){
          if(!actor.near)continue;
          for(const {part,index} of items){
            mesh.setMatrixAt(count,part.matrixWorld);
            if(previousSlots[count]!==index){
              colors[count*3]=originalColors[index*3];
              colors[count*3+1]=originalColors[index*3+1];
              colors[count*3+2]=originalColors[index*3+2];
              previousSlots[count]=index;
              colorsChanged=true;
            }
            count++;
          }
        }
        mesh.visible=count>0;mesh.count=count;
        if(!count)return;
        if(colorsChanged){
          mesh.instanceColor.clearUpdateRanges();
          mesh.instanceColor.addUpdateRange(0,count*3);
          mesh.instanceColor.needsUpdate=true;
        }
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,count*16);
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  }
  if(!dynamic) {
    const signs=[];
    root.traverse(m=>{if(m.isMesh && m.material!==matte) signs.push(m)});
    for(const sign of signs) targetScene.attach(sign);
    scene.remove(root);
    root.clear();
  }
  return ()=>{
    const range=root.userData.actorRange||HUD.actorRange();
    const visible=HUD.frustum();
    for(const actor of actorGroups.values()){
      const p=actor.owner.position;
      // The source meshes are hidden after batching. Respect their owner's visibility
      // when compacting instances (seated players, hidden vehicles, etc.).
      actor.near=actor.owner.visible&&Math.abs(p.x-pos.x)<range&&Math.abs(p.z-pos.z)<range&&(Math.abs(p.y-pos.y)<20||Flight.active());
      if(actor.near){
        const radius=actor.owner.userData.radius||5;
        actor.near=visible.intersectsSphere(HUD.bounds(p,radius));
        if(actor.near)actor.owner.updateMatrixWorld(true);
      }
    }
    updates.forEach(update=>update());
  };
}
const obstacleCells=new Map();
function cellAt(x,z){
  return Math.floor(x/8)*1000+Math.floor(z/8);
}
function block(x,z,w,d,h=2) {
  const obstacle={x,z,w:w/2,d:d/2,h};
  for(let i=Math.floor((x-w/2-.3)/8);i<=Math.floor((x+w/2+.3)/8);i++){
    for(let j=Math.floor((z-d/2-.3)/8);j<=Math.floor((z+d/2+.3)/8);j++){
      const id=i*1000+j;
      if(!obstacleCells.has(id)) obstacleCells.set(id,[]);
      obstacleCells.get(id).push(obstacle);
    }
  }
}
const iron=0x263c41, wood=0xb06636, cream=0xf5ebd1, white=0xfaf9f2;
const pavement = texture(1024,1024,(c,w,h)=>{
  c.fillStyle='#a39e91';c.fillRect(0,0,w,h);
  for(let row=0;row<20;row++) for(let j=-1;j<10;j++) {
    const x=(j+(row%2)*.5)*w/10, y=row*h/20;
    const t=Math.floor(rand(184,214));
    c.fillStyle='rgb('+t+','+(t-3)+','+(t-12)+')';
    c.fillRect(x+1,y+1,w/10-2,h/20-2);
    c.fillStyle='#fff3';c.fillRect(x+1,y+1,101,1.3);
  }
  for(let i=0;i<62000;i++){
    c.fillStyle=pick(['#57472c12','#ffffff21']);
    c.fillRect(rand(0,w),rand(0,h),rand(1,3),1.5);
  }
});
function ground(map,x,width,repeatX,repeatZ,y=0) {
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(repeatX,repeatZ);
  const floor = new T.Mesh(plane,new T.MeshLambertMaterial({map}));
  floor.position.set(x,y,-80);
  floor.rotation.x=-pi/2;
  floor.scale.set(width,320,1);
  floor.receiveShadow=true;
  scene.add(floor);
}
const road=texture(512,512,(c,w,h)=>{
  c.fillStyle='#545960'; c.fillRect(0,0,w,h);
  for(let i=0;i<30000;i++){
    c.fillStyle=pick(['#0002','#fff2']);
    c.fillRect(rand(0,w),rand(0,h),1,1);
  }
});
function stripe(x,w,color,y=.012) {
  box(town,color,x,y-.02,-80,w,.04,320);
}
const bike = texture(256,384,(c,w,h)=>{
  c.lineWidth=9; c.strokeStyle='white'; c.lineJoin='round';
  for(const x of [59,197]){c.beginPath();c.arc(x,240,44,0,tau);c.stroke()}
  c.beginPath();
  for(const p of [[59,240],[100,164],[132,240],[59,240],[100,164],[170,164],[132,240],[170,164],[197,240],[161,139],[184,139]]) c.lineTo(...p);
  c.moveTo(78,156);c.lineTo(113,156);c.moveTo(128,110);c.lineTo(128,27);
  c.moveTo(91,62);c.lineTo(128,26);c.lineTo(165,62);c.stroke();
});
const shadowMap = texture(96,96,(c)=>{
  const g=c.createRadialGradient(48,48,2,48,48,48);
  g.addColorStop(0,'#25150d86');g.addColorStop(.55,'#22170f44');g.addColorStop(1,'#1f211700');
  c.fillStyle=g;c.fillRect(0,0,96,96);
});
const shadowMat = new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
function shade(parent,x,z,w,d) {
  const m=new T.Mesh(plane,shadowMat);
  m.position.set(x,.039,z); m.rotation.x=-pi/2; m.scale.set(w,d,1);
  parent.add(m);
  return m;
}

const shops = [];
const facades=[0xeccda6,0xebdfc9,0xd8b99d,0xf1e4c7,0xde9270,0xb5cbcd,0xedc593,0xeadbd0];
const signStyles = {
  red:['#b82728','#fff6db'], blue:['#174786','#ffffff'], gold:['#392d27','#ffdc8e'],
  green:['#116744','#ffffff'], ink:['#202f36','#fff9e9'], white:['#fff8e9','#283941']
};
const leftShops=[
  [-16,'Evkur','red'],[-5,'Ziraat Katılım','white'],[6,'Göznur Optik','blue'],
  [17,'KO-MEK','green'],[27,'Mimar Sinan Kurs Merkezi','ink'],
  [42,'Yapı Kredi','blue'],[53,'İzmit Saç Kaynak Merkezi','ink'],[64,'Garanti BBVA','green'],
  [75,'Bursa Kebapçısı','red'],[86,'Erdoğan Optik','white'],[105,'Portaviacoffee','gold'],
  [116,'Mavi Jeans','blue'],[127,'VakıfBank','gold'],[141,'Hacıoğlu','red'],
  [152,"Domino’s Pizza",'blue'],[163,'Barut Optik','ink'],[174,'FEYZA NUR ECZANESİ','red'],[185,'Doğan Optik','white']
];
const rightShops=[
  [-16,'Serbesler Dondurma','gold'],[-5,'Serbesler','white'],
  [42,"McDonald’s",'red'],[53,'Burç Erkek Kuaförü','ink'],[64,'Kültür Dershanesi','red'],
  [75,'Amerikan Kültür','blue'],[86,'Çetinkaya','white'],[105,'Halkbank','blue'],
  [116,'Zurich Sigorta','white'],[127,'Andante Tour','ink'],[141,'İzmit Simit Fırın','gold'],
  [152,'Türk Telekom','blue'],[163,'Çoban Katık Döner','red'],[174,'Gencallar','ink'],[185,'Hair Palace','gold']
];
const flagMap=texture(300,200,c=>{
  c.fillStyle='#dc172f';c.fillRect(0,0,300,200);
  function circle(x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  circle(103,100,52,'white');circle(117,100,42,'#dc172f');
  c.beginPath();
  for(let j=0;j<10;j++) {
    const r=j%2?10:26;
    c.lineTo(169-r*Math.cos(j*pi/5),100+r*Math.sin(j*pi/5));
  }
  c.fillStyle='white';c.fill();
});
function flag(parent,x,y,z) {
  rod(parent,iron,x,y-.3,z,.035,2.2);
  const banner=panel(parent,flagMap,x+.75,y,z,1.5,1);
  banner.rotation.y=-.38;
  banner.position.z+=.28;
}
function displayWindow(p,u,name,trim) {
  const bank=/Bank|bank|Kredi|Katılım|BBVA/.test(name);
  const salon=/Saç|Kuaför|Hair/.test(name);
  const fashion=/Mavi Jeans|Çetinkaya|Gencallar/.test(name);
  const office=/Kurs|MEK|Sigorta|Dershanesi|Tour|Kültür/.test(name);
  if(bank){
    box(p,trim,u,1.15,.01,1.92,2.27,.14);
    soft(p,0xced4cf,u,1.12,.13,1.12,1.97,.28);
    box(p,0x1f3741,u,1.44,.28,.87,.62,.04);
    box(p,0x70bbd1,u-.09,1.44,.308,.55,.43,.02);
    for(let j=0;j<4;j++) box(p,white,u+.325,1.29+j*.1,.315,.08,.044,.024);
    box(p,0x344047,u,.79,.284,.69,.073,.027);
    box(p,0x6a7d7d,u,1,.35,.42,.073,.21);
  } else if(salon){
    soft(p,0xb18b58,u,1.53,.045,1.21,1.72,.13);
    soft(p,0x9bb2b8,u,1.53,.13,1.09,1.6,.07);
    box(p,wood,u,.87,.21,1.69,.082,.36);
    rod(p,iron,u,.31,.34,.09,.62);
    soft(p,0x74382b,u,.58,.33,.74,.17,.51);
    soft(p,0x783a28,u,.86,.51,.74,.51,.13);
    for(const side of [-1,1]) for(let i=0;i<4;i++)
      oval(p,0xffe2aa,u+side*.72,1.14+i*.33,.12,.105,.105,.105);
  } else if(fashion){
    rod(p,0xcec7b5,u,.15,.12,.47,.24);
    for(const side of [-1,1]) {
      soft(p,0x304865,u+side*.12,.65,.12,.2,.83,.24);
      soft(p,cream,u+side*.35,1.35,.12,.16,.66,.19).rotation.z=side*.2;
    }
    soft(p,pick([0xc75633,0x378288,0xe5b249,0xe4d9bf]),u,1.34,.12,.56,.69,.36);
    oval(p,cream,u,1.91,.12,.33,.44,.32);
  } else if(office){
    box(p,0x78929b,u,1.3,.01,1.92,2.5,.12);
    for(let i=0;i<7;i++) box(p,0xc2cfcd,u,1.5+i*.14,.11,1.9,.066,.085);
    box(p,trim,u,1.13,.1,1.92,.21,.07);
    rod(p,0xb17554,u,.3,.31,.25,.54);
    for(let j=0;j<5;j++) lump(p,0x527738,u+.16*Math.sin(j*2),.81,.31,.21,.74,.26).rotation.z=j*.3;
  } else return false;
  return true;
}
function storefront(side,row,index) {
  const [,name,style]=row;
  const parcel=(side<0?northFronts:southFronts)[index];
  const [from,to,,,color]=parcel;
  const s=(from+to)/2;
  const w=10.94;
  const x=side===-1?-10.3:15.4;
  const p=group(town,x,0,-s,-side*pi/2);
  p.scale.x=(to-from)/w;
  const h=upperFloors(p,parcel,side,name);
  const [bg,fg]=name==='McDonald’s'?['#333438','#fffdf2']:signStyles[style];
  const trim=new T.Color(bg);
  const cafe=/Kebap|ffee|Simit|Dondurma|Donald|Döner|Pizza|Hacıoğlu/.test(name);
  shops.push({x,z:-s,w:to-from,name,cafe});
  block(x+side*5,-s,10.5,to-from,h);
  const door=parcel[3]==='bank'?-1:parcel[3]==='lattice'?0:index%3-1;
  box(p,0x363c3a,0,1.6,-.29,w,3.2,.25);
  for(let j=-2;j<=2;j++){
    const u=j*2.1;
    box(p,0x263c42,u,1.49,-.125,2,2.9,.09);
    box(p,0x657e82,u,2.62,-.06,1.92,.53,.06);
    if(j===door){
      box(p,0x415963,u,1.42,.005,1.84,2.68,.06);
      box(p,iron,u,1.42,.055,.06,2.7,.1);
      for(const sign of [-1,1]) rod(p,cream,u+sign*.16,1.33,.145,.025,.45);
    } else if(/Bank|bank|Kredi|Katılım|BBVA/.test(name) && j<1){
      windowBand(p,u,1.51,0,2.02,2.91,2,white,0x45636d,false);
    } else if(name==='McDonald’s'){
      windowBand(p,u,1.52,0,2.04,2.92,2,iron,0x42616b,false);
      if(Math.abs(j)===2) lettering(p,'McDonald’s','#923a25','#fff1c8',u,1.91,.195,1.32,.64);
    } else if(!displayWindow(p,u,name,trim)) {
      for(let k=0;k<3;k++){
        box(p,cafe?wood:0xa6afaa,u,.45+k*.58,.07,1.88,.06,.35);
        for(let a=-2;a<=2;a++){
          const itemColor=pick(cafe?[0xe9a04c,0xf4ce7f,0xad5a32]:[0xc9936b,0x88a4b0,0xeadcc3,0x859f91,0x982e39]);
          if(cafe) oval(p,itemColor,u+a*.35,.57+k*.58,.09,.31,.18,.28);
          else box(p,itemColor,u+a*.35,.67+k*.58,.04,.23,rand(.17,.42),.19);
        }
      }
    }
    box(p,iron,u-1.025,1.57,.1,.1,3.14,.32);
    box(p,0xffebac,u,2.97,.15,1.6,.07,.31);
  }
  const signHeight=style==='white'?.84:style==='gold'?1.21:1.05;
  const signWidth=parcel[3]==='lattice'?6.8:w;
  box(p,color,0,3.62,-.23,w,1.08,.39);
  box(p,trim,0,3.62,.03,signWidth,signHeight,.77);
  const sign=lettering(p,name,bg,fg,0,3.62,.427,signWidth*p.scale.x,signHeight);
  sign.scale.x=signWidth;
  if(parcel[3]==='restaurant') box(p,0xe9b650,0,4.18,.17,w,.085,.66);
  if(parcel[3]==='bank'||parcel[3]==='glass')
    box(p,0x567887,door*2.1,2.98,.82,3.13,.1,1.75);
  for(const j of [-1,1]) box(p,0xe8ddc5,j*5.33,1.55,.09,.26,3.1,.57);
  if((cafe && parcel[3]!=='restaurant') || /Optik/.test(name)){
    for(let j=0;j<24;j++){
      const shadeColor=parcel[3]==='cafe'||j%2?trim:cream;
      box(p,shadeColor,-5.06+j*.44,2.88,.84,.442,.085,1.57).rotation.x=.23;
      box(p,shadeColor,-5.06+j*.44,2.61,1.58,.442,.25,.07);
    }
  }
  if(cafe && parcel[3]!=='restaurant'){
    for(const u of [-3.3,2.9]){
      rod(p,iron,u,.41,1.97,.06,.82);
      rod(p,wood,u,.83,1.97,.51,.085);
      for(const v of [-.83,.83]){
        rod(p,iron,u+v,.25,1.97,.042,.5);
        rod(p,wood,u+v,.51,1.97,.28,.075);
        box(p,wood,u+v*1.25,.76,1.97,.09,.45,.51);
      }
      block(x-side*1.97,-s+side*u*p.scale.x,1.15,2.72*p.scale.x,1);
    }
  }
}

const greens=[0x447d38,0x649c3f,0x92b440,0x789c36,0x467738,0x82aa46,0xa3bf4e];
function tree(x,z,scale=1) {
  const p=group(town,x,0,z,rand(0,tau));
  p.scale.setScalar(scale);
  const bark=pick([0x776654,0x827162,0x85705b,0x675c4c]);
  const fork=vec(rand(-.33,.33),rand(3.2,4.5),rand(-.35,.35));
  branch(p,bark,vec(0,0,0),fork,.53);
  for(let j=0;j<6;j++){
    const a=j*tau/6;
    branch(p,bark,vec(.68*Math.sin(a),0,.68*Math.cos(a)),vec(0,1.4,0),.23);
  }
  for(let j=0;j<7;j++) {
    const a=j*tau/7+rand(-.34,.34);
    const mid=vec(Math.cos(a)*1.48,rand(4.8,6.3),Math.sin(a)*1.48);
    branch(p,bark,fork,mid,.24);
    for(const dir of [-1,1]) {
      const b=a+dir*.37, r=rand(2.65,4.7);
      const tip=vec(Math.cos(b)*r,rand(6.3,8.6),Math.sin(b)*r);
      branch(p,bark,mid,tip,.12);
      const diameter=rand(2.75,4.72);
      const crown=lump(p,pick(greens),tip.x,tip.y,tip.z,diameter,diameter*.86,diameter);
      crown.rotation.set(rand(-1,1),a,rand(-1,1));
      for(let k=0;k<5;k++){
        const pos=tip.clone().add(vec(rand(-1.6,1.6),rand(-1.48,1.45),rand(-1.6,1.6)));
        const d=rand(.65,1.9);
        lump(p,pick(greens),pos.x,pos.y,pos.z,d,d*.78,d).rotation.y=rand(0,tau);
      }
    }
  }
  lump(p,0x72a43c,0,8.2,0,6,5.6,6);
  rod(p,0x5a5640,0,.024,0,.93,.046);
  shade(town,x,z,3.7,3.7);
  block(x,z,1.22,1.22,6);
}
function planter(x,z,d) {
  const p=group(town,x,0,z);
  soft(p,0xddd4bf,0,.22,0,1.76,.44,d);
  box(p,0x625338,0,.45,0,1.5,.08,d-.35);
  for(let i=0;i<d*9;i++){
    const u=rand(-.66,.66), v=rand(-d/2+.2,d/2-.2);
    lump(p,pick(greens),u,.6,v,.55,rand(.37,.73),.59);
    lump(p,pick([0xff724a,0xfec84b,0xffeddb,0xd52454,0xff5c95]),u,rand(.77,.97),v,.21,.17,.21);
  }
  block(x,z,1.75,d,1);
}
function bench(x,z,side) {
  const p=group(town,x,0,z,side*pi/2);
  for(const u of [-.88,.88]){
    box(p,iron,u,.24,0,.09,.47,.66);
    box(p,iron,u,.76,-.29,.083,.65,.09).rotation.x=-.15;
    box(p,iron,u,.67,.03,.08,.072,.57);
    box(p,iron,u,.55,.27,.08,.3,.07);
  }
  for(let j=0;j<5;j++) box(p,wood,0,.465,j*.125-.25,2.26,.078,.108);
  for(let j=0;j<3;j++) box(p,wood,0,.68+j*.16,-.31-j*.02,2.26,.132,.078);
  shade(town,x,z,1.5,3);
  block(x,z,.85,2.3,1.1);
}
function lamp(x,z,sign) {
  const p=group(town,x,0,z);
  rod(p,iron,0,2.38,0,.066,4.76);
  rod(p,iron,0,.41,0,.125,.82);
  rod(p,iron,0,.09,0,.2,.18);
  const dir=x>0?-1:1;
  box(p,iron,dir*.48,4.69,0,1.04,.12,.16);
  soft(p,iron,dir*.95,4.63,0,.72,.14,.39);
  box(p,0xfff2ce,dir*.95,4.53,0,.57,.065,.3);
  if(sign){
    for(const side of [0,pi]){
      const face=group(p,0,0,0,side);
      lettering(face,sign,'#1b5b62','#ffffff',0,2.91,.088,2.36,.45);
      lettering(face,'İZMİT  •  KOCAELİ','#f2e5c9','#184a47',0,2.53,.09,1.76,.29);
    }
  }
  block(x,z,.24,.24,5);
}
function cart(z) {
  const p=group(town,-4.3,0,z,pi/2);
  for(const a of [-.76,.76]) for(const b of [-.37,.37]){
    rod(p,iron,a,.26,b,.249,.09).rotation.x=pi/2;
    rod(p,cream,a,.26,b*1.15,.12,.04).rotation.x=pi/2;
    rod(p,0xa82621,a,1.41,b,.038,1.79);
  }
  box(p,0xb12e24,0,.73,0,1.85,.68,1);
  box(p,cream,0,1.09,0,1.96,.09,1.09);
  lettering(p,'İZMİT SİMİDİ','#b22921','#fff3bd',0,.74,.512,1.79,.44);
  for(let j=0;j<10;j++) for(let k=0;k<3;k++){
    rod(p,0xa85120,(j%5)*.29-.58,1.18+k*.077,j<5?-.19:.19,.134,.071);
  }
  for(let i=0;i<10;i++) box(p,i%2?cream:0xc52b24,-.99+i*.22,2.27,0,.221,.16,1.46);
  shade(town,-4.3,z,2,2.9);
  block(-4.3,z,1.2,2.15,2.4);
}
const clothes=[0xefaa48,0x488187,0x48729c,0xa94831,0x72568a,0xd9857c,0x305344,0xffebc2,0x984959];
function person(hero=false,teacher=null,parent=moving,shadowParent=scene,inCar=false) {
  const root = group(parent);
  const body = group(root);
  const shirt = teacher?.color??(hero?0x147777:pick(clothes));
  const pants = hero?0x213c59:pick([0x263f54,0x38475e,0xc09873,0x51423b,0x44404e]);
  const hair = teacher?(teacher.hair??0x3b2a25):hero?0x392521:pick([0x39241d,0x302726,0x805138,0xb87f46,0x533020]);
  const skin = teacher?0xe0aa81:pick([0xf6bc8b,0xd5966b,0xf3b581,0xc38059]);
  const long = !teacher&&!hero && rand()<.38;
  const cap = hero||(!teacher&&rand()<.22);
  const hat = hero?0xf4bc43:pick(clothes);
  const limbs = [];
  soft(body,pants,0,.821,0,.425,.23,.31);
  soft(body,shirt,0,1.136,0,.505,.626,.365);
  soft(body,shirt,0,.882,0,.512,.092,.38);
  rod(body,skin,0,1.466,0,.099,.22);
  const head = group(body,0,1.675,.008);
  soft(head,skin,0,0,0,.407,.445,.392);
  if(teacher?.belly) oval(body,shirt,0,1.055,.1,.665,.566,.592);
  if(teacher){
    for(const s of [-1,1])box(body,0xf9eacd,s*.067,1.401,.188,.123,.066,.02).rotation.z=s*.53;
    box(body,cream,-.154,1.318,.201,.125,.078,.018);
    box(body,iron,-.154,1.329,.213,.092,.014,.011);
    soft(head,0xd09873,0,-.063,.199,.051,.058,.046);
  }
  if(teacher?.beard) soft(head,hair,0,-.19,.063,.412,.155,.358);
  if(teacher?.glasses)box(head,iron,0,-.011,.227,.071,.015,.017);
  if(!teacher?.bald){
    if(!cap) soft(head,hair,0,.156,-.03,.444,.193,.44);
    soft(head,hair,0,.01,-.149,.427,.286,.185);
  }
  if(long) soft(head,hair,0,-.12,-.196,.465,.46,.177);
  for(const side of [-1,1]){
    if(!teacher?.bald)soft(head,hair,side*.195,.063,0,.06,.194,.229);
    if(teacher?.beard)soft(head,hair,side*.165,-.102,.139,.078,.173,.149);
    if(teacher?.glasses){
      for(const j of [-1,1]){
        box(head,iron,side*.097,-.013+j*.057,.225,.151,.013,.019);
        box(head,iron,side*.097+j*.069,-.013,.225,.013,.11,.019);
      }
      box(head,iron,side*.18,-.013,.124,.015,.017,.204);
    }
    oval(head,skin,side*.207,-.035,0,.081,.107,.095);
    soft(head,0x302c2a,side*.093,-.012,.198,.037,.053,.021);
    soft(head,hair,side*.093,.044,.198,.061,.015,.025);
    const arm=group(body,side*.31,1.36,0);
    const leg=group(body,side*.115,.805,0);
    limbs.push({arm,leg,side});
    soft(arm,shirt,0,-.144,0,.171,.424,.209);
    soft(arm,hero?shirt:skin,0,-.425,.038,.147,.26,.165).rotation.x=-.18;
    soft(arm,skin,0,-.59,.078,.133,.163,.145);
    soft(leg,pants,0,-.327,0,.193,.715,.237);
    soft(leg,hero?white:0x343c43,0,-.697,.058,.207,.155,.345);
    soft(leg,0xeee6d8,0,-.77,.058,.214,.052,.35);
    if(hero) soft(leg,0xe89236,0,-.677,-.112,.158,.046,.023);
  }
  soft(head,0x944a38,0,-.113,.197,.092,.014,.012);
  if(cap){
    oval(head,hat,0,.206,-.005,.525,.302,.536);
    soft(head,hat,0,.155,.204,.443,.05,.31);
    soft(head,hat,0,.172,-.014,.495,.109,.498);
    soft(head,0x5d3927,0,.149,-.268,.137,.039,.018);
    oval(head,hat,0,.358,0,.055,.039,.055);
  }
  if(!inCar&&(hero || (!teacher&&!long && rand()<.24))){
    const bag=hero?0xc15b2a:pick([0x2b423d,0x947756,0x263446]);
    for(const side of [-1,1]) soft(body,0x553827,side*.168,1.262,0,.07,.426,.43);
    soft(body,bag,0,1.113,-.238,.449,.542,.237);
    soft(body,bag,0,1.014,-.354,.359,.218,.118);
    soft(body,0x693e27,0,1.081,-.419,.31,.018,.012);
    soft(body,0xf5cc83,0,1.264,-.365,.115,.078,.019);
    soft(body,0x774120,0,1.264,-.378,.064,.03,.012);
    soft(body,0x216367,0,1.412,-.061,.495,.117,.39);
  }
  const shadow=inCar?null:shade(shadowParent,0,0,1.08,.86);
  const phase=rand(0,tau);
  return {root,body,head,limbs,shadow,phase,basePhase:phase};
}
function pose(person,speed,dt,t) {
  const {root,body,limbs,shadow}=person;
  shadow.position.set(root.position.x,root.position.y+.055,root.position.z);
  if(Online.active()&&person!==player){
    person.phase=person.basePhase+t*(speed>3.5?12:7.9);
  }else person.phase+=dt*(speed>3.5?12:7.9);
  const swing = Math.sin(person.phase)*Math.min(speed*.29,.76);
  body.position.y=.012*Math.sin(t*2.7)+Math.abs(swing)*.089;
  body.rotation.y=swing*.12;
  for(const {leg,arm,side} of limbs) {
    leg.rotation.x=side*swing;
    arm.rotation.x=-side*swing*.85-.062;
  }
}
function car(i,parent=moving,shadowParent=scene,color=null) {
  const car=group(parent, i%2?7.63:10.29,0,20-i*31,pi);
  const wheels=[];
  const paint=color??pick([0xebbc35,0xa5402c,0x356778,0xf8f5e9,0x375577,0xc7d0cc]);
  soft(car,paint,0,.615,0,1.82,.689,4.09);
  soft(car,0x354e58,0,1.068,-.12,1.681,.787,2.54);
  soft(car,paint,0,1.447,-.21,1.61,.119,2.09);
  for(const side of [-1,1]){
    box(car,paint,side*.842,1.135,-.16,.065,.61,.124);
    soft(car,0xfff2ba,side*.586,.66,2.028,.476,.18,.067);
    soft(car,0xc22626,side*.602,.67,-2.032,.46,.205,.07);
    for(const z of [-1.3,1.3]){
      const joint=group(car,side*.894,.355,z);
      wheels.push({joint,front:z>0});
      rod(joint,0x252b2f,0,0,0,.345,.16).rotation.z=pi/2;
      rod(joint,0xb0b9bb,side*.088,0,0,.192,.055).rotation.z=pi/2;
      if(parent!==moving)for(let j=0;j<3;j++)box(joint,iron,side*.119,0,0,.014,.31,.03).rotation.x=j*pi/3;
    }
  }
  box(car,white,0,.525,-2.066,.47,.14,.035);
  if(parent!==moving){
    box(car,iron,0,.452,2.052,.85,.18,.05);
    box(car,0xf2e9d5,0,.46,2.085,.48,.108,.028);
    for(const side of [-1,1]){
      soft(car,paint,side*.946,1.036,.78,.245,.129,.193);
      box(car,0xd8dbde,side*.92,.757,-.49,.029,.034,.24);
      box(car,iron,side*.92,.576,.04,.018,.55,.017);
    }
  }
  return {root:car,wheels,shadow:shade(shadowParent,0,0,3.3,5.6),speed:i%2?5.4:6.8};
}

// WP05: representative city stop; geographic coordinates are reference only.
const bus33Route=Object.freeze({line:33,stopId:80067,stopName:'Alemdar Kuzey Yan Yol',
  reference:[40.7615148,29.9277377],returnReference:[40.8240889,29.9209926],
  destination:'KOÜ Umuttepe',campusAvailable:true});
const bus33Stop={x:5.85,z:-46.1};
const bus33={z:2,phase:'approach',wait:0,speed:0,boarded:false};
function canBoard33(b,x,z,floor,clear){
  return floor<0&&b.phase==='stop'&&!b.boarded&&clear&&x>=4.8&&x<=6.15&&Math.abs(z+45)<=2.8;
}
function makeBus33(){
  const root=group(scene,7.63,0,bus33.z,pi);
  const green=0x167b63,glass=0x284653;
  soft(root,green,0,1.38,0,2.48,2.35,10.8);
  box(root,0xf2f3e8,0,2.58,0,2.43,.32,10.55);
  for(const side of [-1,1]){
    for(let j=-4;j<=4;j++)box(root,glass,side*1.245,1.96,j*1.05,.045,.83,.91);
    for(const zz of [-3.45,3.45]){
      rod(root,0x22282a,side*1.12,.48,zz,.48,.29).rotation.z=pi/2;
      rod(root,0xaab6b5,side*1.29,.48,zz,.24,.05).rotation.z=pi/2;
    }
  }
  box(root,glass,0,1.95,5.42,2.22,.9,.05);
  box(root,glass,0,1.95,-5.42,2.22,.9,.05);
  for(const x of [-.85,.85])box(root,0xffedb4,x,.73,5.43,.38,.22,.06);
  lettering(root,'33 UMUTTEPE','#172a2a','#ffdc70',0,2.58,5.46,2.2,.34);
  const side=group(root,1.28,0,0,pi/2);
  lettering(side,'33 UMUTTEPE','#172a2a','#ffdc70',0,2.52,.02,4,.36);
  const door=box(root,0x203d42,1.26,1.35,2.9,.07,1.9,1.15);
  const sign=group(scene,bus33Stop.x,0,bus33Stop.z,pi/2);
  rod(sign,0x40585c,0,1.25,0,.055,2.5);
  lettering(sign,'33 • ALEMDAR 80067','#126c61','#ffffff',0,2.5,.08,2.9,.48);
  lettering(sign,'TEMSİLİ DURAK','#f6dfac','#18343c',0,2.02,.08,2.5,.34);
  // These small groups use independent materials, not the static town batch.
  for(const g of [root,sign])g.traverse(m=>{
    if(m.isMesh&&m.material===matte)m.material=new T.MeshLambertMaterial({color:m.userData.tint});
  });
  return {root,door};
}
function bus33Contains(x,z){
  return bus33.phase!=='reset'&&Math.abs(x-7.63)<1.5&&Math.abs(z-bus33.z)<5.75;
}
function updateBus33(dt){
  const net=Online.transit()?.bus;
  if(net)Object.assign(bus33,net);
  else if(!bus33.boarded){
    const lane=cars.filter(c=>Math.abs(c.root.position.x-7.63)<1);
    let clearance=Infinity;
    for(const car of lane){
      const z=car.root.position.z;
      if(z<=bus33.z)clearance=Math.min(clearance,bus33.z-z-9);
    }
    if(Math.abs(pos.x-7.63)<1.6&&pos.z<=bus33.z)clearance=Math.min(clearance,bus33.z-pos.z-7);
    const spawnClear=!lane.some(c=>Math.abs(c.root.position.z+12)<11)&&
      !(Math.abs(pos.x-7.63)<1.6&&Math.abs(pos.z+12)<11);
    World.stepBus(bus33,dt,clearance,spawnClear);
  }
  bus33Visual.root.position.z=bus33.z;
  bus33Visual.root.visible=bus33.phase!=='reset';
  bus33Visual.door.position.z=bus33.phase==='stop'?4.05:2.9;
}
function board33(){
  if(!canBoard33(bus33,pos.x,pos.z,floorIndex,walkable(pos.x,pos.z)))return false;
  return beginTransit('city');
}
function leaveBus33(){
  bus33.boarded=false;resetMovementInput();
}
function busAction(show){
  const button=$('action');
  if(show){
    const destination=campusActive?'İzmit':'Umuttepe';
    const label=HUD.mobile()?'33 · Bin':'R · 33 '+destination;
    if(button.textContent!==label){
      button.textContent=label;
      button.title='33 · '+destination+' otobüsüne bin';
      button.setAttribute('aria-label',button.title);
    }
    button.hidden=false;
  }else if(button.title){
    button.title='';button.removeAttribute('aria-label');
  }
  button.classList.toggle('bus-stop',show);
}
function updateCityAction(){
  const ready=floorIndex<0&&!bus33.boarded&&canBoard33(bus33,pos.x,pos.z,floorIndex,walkable(pos.x,pos.z));
  busAction(ready);
  if(!ready)updateAction();
}
function environmentTarget(){return !journey&&!bus33.boarded&&floorIndex<0?EnvironmentWP08.nearest(Regions.current(),pos):null;}
function environmentHint(){if(!$('action').hidden)return;const o=environmentTarget();if(o){$('action').hidden=false;$('action').textContent='R · '+o.name;}}
function openEnvironment(o){HUD.pauseInput();$('environmentTitle').textContent=o.name;$('environmentBody').textContent=o.body;$('environmentClose').textContent=o.type==='bench'?'Kalk':'Kapat';$('environmentDialog').showModal();}
function cityInteract(){
  if(Flight.active())return;
  if(Regions.current()==='seka'&&!journey&&!Regions.busy()&&!HUD.blocked()&&!activeDrive()?.driving&&!Online.riding()&&scene.userData.explore.hint(pos)){
    yaw=scene.userData.explore.use(pos);pitch=.1;player.root.rotation.y=pi+yaw;
    resetMovementInput();return;
  }
  if(!campusActive&&scene?.userData.akcaray?.interact())return;
  if(Regions.current()==='seka'||activeDrive()?.driving||Online.riding())return;
  if(bus33.boarded||document.querySelector('dialog[open]'))return;
  if(campusActive&&Cinema.toggleSeat())return;
  if(campusActive){if(Umuttepe.bridge.ride(pos,Umuttepe.alt)){resetMovementInput();yaw=Umuttepe.bridge.angle+pi;pitch=.1;return;}if(TransitWP07.near(pos))beginTransit('campus');else {const o=environmentTarget();if(o)openEnvironment(o);}return;}
  if(!board33()){updateAction();if(!$('action').hidden)interact();else {const o=environmentTarget();if(o)openEnvironment(o);}}
}

const birds=[];
const tyre = new T.TorusGeometry(.32,.029,6,24);
function cyclist(index) {
  const rider=person();
  const direction=index%2?1:-1;
  const bike=group(moving,direction===1?3.2:4.17,0,12-index*39,direction===1?0:pi);
  bike.add(rider.root);
  rider.root.position.set(0,.223,-.13);
  rider.body.rotation.x=.21;
  const color=pick([0xe69624,0x156b77,0xc63328]);
  const wheels=[];
  for(const z of [-.57,.57]){
    const wheel=group(bike,0,.354,z);
    wheels.push(wheel);
    shape(wheel,tyre,iron,0,0,0,1,1,1).rotation.y=pi/2;
    for(let i=0;i<6;i++) box(wheel,0x9aabac,0,0,0,.011,.64,.013).rotation.x=i*pi/6;
  }
  const rear=vec(0,.354,-.57),front=vec(0,.354,.57);
  const seat=vec(0,.92,-.18),pedal=vec(0,.375,.01),bar=vec(0,.91,.43);
  for(const [a,b] of [[rear,seat],[rear,pedal],[seat,pedal],[seat,bar],[pedal,bar],[bar,front],[bar,vec(0,1.19,.37)]])
    branch(bike,color,a,b,.03,pole);
  soft(bike,iron,0,.965,-.18,.22,.079,.31);
  box(bike,iron,0,1.2,.38,.68,.037,.042);
  for(const {arm} of rider.limbs) arm.rotation.x=-.98;
  return {bike,rider,wheels,direction,phase:0};
}
function animateStreet(dt,t) {
  for(const [i,c] of cyclists.entries()){
    const p=c.bike.position;
    const gap=(pos.z-p.z)*c.direction;
    const travel=gap>0 && gap<2.2 && Math.abs(pos.x-p.x)<.63 ? 0 : dt*4.1;
    if(Online.active()){
     p.z=World.wrap(12-i*39+t*4.1*c.direction+720,750)-720;
     c.phase=t*4.1*1.66;
    }else p.z+=travel*c.direction;
    if(p.z>30) p.z-=750;
    if(p.z< -720) p.z+=750;
    if(!Online.active())c.phase+=travel*1.66;
    for(const wheel of c.wheels) wheel.rotation.x+=travel/.32;
    for(const {leg,side} of c.rider.limbs){
      leg.rotation.x=-.24+side*.31*Math.cos(c.phase);
      leg.scale.y=.79+.18*side*Math.sin(c.phase);
    }
    c.rider.shadow.position.set(p.x,.04,p.z);
  }
  updateCoast(dt,t);
  for(const npc of walkers){
    if(Online.active()&&npc.p.distanceToSquared(pos)>HUD.actorRange()**2&&t<(npc.nextTick||0))continue;
    npc.nextTick=t+.22;
    if(!scene.userData.impacts.recover(npc,dt,t))npc.update(dt,t);
  }
  for(const [i,car] of cars.entries()){
    const p=car.root.position,z=Online.traffic()?.city?.[i];
    if(z!=null)p.z=Math.abs(z-p.z)>4?z:T.MathUtils.damp(p.z,z,20,dt);
    else if(!(Math.abs(pos.x-p.x)<1.25 && p.z>pos.z && p.z-pos.z<4) && !(bus33.phase!=='reset' && Math.abs(p.x-7.63)<1 && p.z>=bus33.z && p.z-bus33.z<9)) p.z-=dt*car.speed;
    if(p.z< -720) p.z+=753;
    car.shadow.position.set(p.x,.038,p.z);
  }
  for(const [i,b] of birds.entries()) {
    const p=b.bird.position;
    if(Online.active()){
     const phase=t*.64+i*1.815;
     const wash=Flight.wash(p.x,p.z);
     b.escape=wash||Math.sin(phase)>.79?1:0;
     p.set(b.home.x+.92*Math.sin(phase),Math.max(wash?1.6:0,Math.sin(phase)-.79)*6,b.home.z+Math.cos(phase));
     b.bird.rotation.y=phase+pi/2;
    }else{
    if(!b.escape && (p.distanceTo(pos)<2.55||Flight.wash(p.x,p.z))) {
      b.escape=2.4;
      b.bird.rotation.y=Math.atan2(p.x-pos.x,p.z-pos.z);
    }
    if(b.escape>0){
      b.escape=Math.max(0,b.escape-dt);
      b.bird.translateZ(dt*3.2);
      p.y=Math.sin(b.escape*pi/2.4)*1.86;
      p.x=clamp(p.x,-3,2.3);
      p.z=clamp(p.z,-187,17);
    }
    }
    b.wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(b.escape?Math.sin(t*23)*.98:-1));
  }
}

const keys=new Set();
const joystick={x:0,y:0};
let yaw=0, pitch=.218, zoom=4.55, firstPerson=false, running=false;
let stickId=null,touchBoost=false;
const cameraPointers=new Map();
let mouseLook=null;
const activeDrive=()=>(campusActive?campusScene:scene)?.userData.drive;
function toggleDrive(){
  if(Flight.active())return;
  if(journey||HUD.blocked()||Cinema.seated())return;
  activeDrive()?.toggle();
}
function leaveVehicle(){
  Social.cancel();Cinema.stand();
  scene?.userData.explore?.reset();
  Online.dismount();
  activeDrive()?.reset();
}
$('drive').onclick=toggleDrive;
const controlGuide=document.querySelector('footer');
function updateControlGuide(moving){
  controlGuide.classList.toggle('walking',moving);
}
const destinations=[
  [-.55,-39,0],[55.1,-17,2.05],[138,13,-2.03],[157,32,-1.57],
  [-3.6,entrance.z,-pi/2],[13,-streetEnd+8.5,-pi/2]
];
let mapRequest=0;
function showPlaces(open){
  if(journey)return;
  mapRequest++;
  if(open){
    Online.closeChat();HUD.pauseInput();
    if(campusActive)campusMap();
    else showCoastalTab(Regions.current()==='seka');
  }else{
    for(const id of ['campusPlan','places'])if($(id).open)$(id).close();
  }
  $('travel').setAttribute('aria-expanded',String(open));
}
function showCoastalTab(park){
  mapRequest++;
  if($('campusPlan').open)$('campusPlan').close();
  drawAtlas(park);
  if(!$('places').open)openPanel('places');
  $('travel').setAttribute('aria-controls','places');
}
async function showCampusTab(){
  const button=$('atlasCampus'),request=++mapRequest;
  if(Regions.busy()||journey)return;
  button.disabled=true;button.textContent='Yükleniyor…';
  try{
    const plan=campusActive?Umuttepe:await Regions.previewCampus();
    if(!plan||request!==mapRequest||!$('places').open){
      if(!campusActive)Regions.discardPreview();
      return;
    }
    const open=campusActive?campusMap:plan.init(
      ()=>({x:plan.stop.go[0],z:plan.stop.go[1]}),
      b=>travelTo('campus',()=>campusMove(b)),
      HUD.pauseInput,true);
    $('places').close();open();
    $('travel').setAttribute('aria-controls','campusPlan');
  }catch(err){
    Regions.discardPreview();
    $('regionHint').hidden=false;
    $('regionHint').textContent='Umuttepe haritası yüklenemedi. Yeniden dene.';
    console.error(err);
  }finally{
    button.disabled=false;button.textContent='Umuttepe';
  }
}
function travelTo(zone,arrive){
  if(Flight.active()){showPlaces(false);Online.message("Uçuşta bölge seçmek için Rota’yı kullan.");return;}
  if(journey||Regions.busy())return;
  showPlaces(false);
  leaveVehicle();
  if(floorIndex>=0)selectFloor(-1);
  resetMovementInput();
  startMusic();
  if(Regions.current()===zone)arrive();
  else Regions.change(zone,arrive);
}
function visit(index){
  travelTo(index>=6?'seka':'city',()=>placeDestination(index));
}
function placeDestination(index){
  const [x,z,angle]=index>=6?Sekapark.toWorld(index-6):destinations[index];
  pos.set(x,elevation(x,z),z);
  yaw=angle;
  player.root.rotation.y=pi+yaw;
  pitch=index>=6?(firstPerson?-.07:index===8?-.098:index===7?-.059:.09):index===4?-.18:index===5?-.125:firstPerson?.025:.19;
  const view=index>=6&&Sekapark.stops[index-6][4];
  if(view)pitch=firstPerson?view*1.8:view;
  if(Regions.current()==='city')updateAction();
  else $('action').hidden=true;
}
$('atlasSeka').onclick=$('kouSeka').onclick=()=>showCoastalTab(true);
$('atlasCity').onclick=$('kouCity').onclick=()=>showCoastalTab(false);
$('atlasCampus').onclick=showCampusTab;
Sekapark.stops.forEach(([, ,name],i)=>{
 const b=document.createElement('button');b.textContent=(i<3||i>=Sekapark.firstPlace?(i+7)+' · ':'')+name;
 b.onclick=()=>visit(i+6);$('parkStops').append(b);
});
$('travel').onclick=()=>showPlaces(true);
$('destinations').querySelectorAll('button').forEach((button,index)=>button.onclick=()=>visit(index));
const song=$('song');
const musicVolume=$('musicVolume');
function updateMusicVolume(){
  const percent=Math.max(0,Math.min(100,Number(musicVolume.value)));
  song.volume=percent/100*Cinema.musicLevel();
  $('volumeValue').textContent=percent+'%';
  $('mobileVolume').value=percent;
}
musicVolume.addEventListener('input',updateMusicVolume);
$('mobileVolume').oninput=e=>{musicVolume.value=e.target.value;updateMusicVolume();};
updateMusicVolume();
let musicStarted=false;
function startMusic() {
  if(musicStarted) return;
  musicStarted=true;
  song.play().catch(()=>musicStarted=false);
}
song.onplay=()=>$('music').setAttribute('aria-pressed','true');
song.onpause=()=>$('music').setAttribute('aria-pressed','false');
$('music').onclick=()=>{
  musicStarted=true;
  if(song.paused) song.play().catch(()=>musicStarted=false);
  else song.pause();
};
function toggleCamera(){
  if(Flight.active()){Flight.toggleCamera();return;}
  if(activeDrive()?.driving||Online.riding()){
    activeDrive()?.toggleCamera();return;
  }
  if(journey)return;
  if(floorIndex>=0)return;
  firstPerson=!firstPerson;
  pitch=firstPerson?.025:.218;
  player.root.scale.setScalar(firstPerson?.00001:1);
  player.shadow.visible=!firstPerson;
  $('touchCamera').setAttribute('aria-pressed',String(firstPerson));
}
$('touchCamera').onclick=toggleCamera;
window.addEventListener('keydown',e=>{
  if(!Online.canPlay()||Regions.busy()||e.isComposing||(e.ctrlKey&&!Flight.active())||e.metaKey||e.altKey)return;
  if(Online.chatOpen()){
    if(e.code==='Escape'){e.preventDefault();Online.closeChat();}
    else if((e.code==='Enter'||e.code==='NumpadEnter')&&e.target===$('worldChatText')){
      e.preventDefault();
      if(!e.repeat&&e.target.value.trim())$('worldChatForm').requestSubmit();
    }
    return;
  }
  if(e.target?.matches?.('input:not([type=range]),textarea,select,[contenteditable]'))return;
  const mapOpen=$('places').open||$('campusPlan').open;
  if(!mapOpen&&document.querySelector('dialog[open]'))return;
  if(!mapOpen){
    if(Voice.key(e)){e.preventDefault();return;}
    const volumeStep=['Minus','NumpadSubtract'].includes(e.code)?-5:
      ['Equal','NumpadAdd'].includes(e.code)?5:0;
    if(volumeStep){
      e.preventDefault();
      if(!Cinema.adjustVolume(volumeStep)){
        musicVolume.value=clamp(Number(musicVolume.value)+volumeStep,0,100);
        updateMusicVolume();
        Online.message('Oyun müziği %'+musicVolume.value);
      }
      return;
    }
    if(['KeyB','KeyF','KeyP','KeyY'].includes(e.code)){
      e.preventDefault();
      if(e.repeat)return;
      if(e.code==='KeyB')Cinema.open();
      if(e.code==='KeyF')$('full').click();
      if(e.code==='KeyP')$('music').click();
      if(e.code==='KeyY')$('cinemaAudio').click();
      return;
    }
  }
  if(Cinema.watching()){
    if(e.code==='Escape'){e.preventDefault();Cinema.exit();}
    return;
  }
  if(e.code==='KeyM'){
    e.preventDefault();
    if(!e.repeat)showPlaces(!mapOpen);
    return;
  }
  if(mapOpen){
    if($('places').open&&!e.repeat&&/^Digit[1-9]$/.test(e.code))visit(Number(e.code.at(-1))-1);
    return;
  }
  if(['Enter','NumpadEnter','KeyT'].includes(e.code)){
    e.preventDefault();if(!e.repeat)Online.openChat();return;
  }
  if(bus33.boarded){
    if(journey?.tram&&journey.arrived&&!e.repeat&&e.code==='KeyR')finishTransit();
    return;
  }
  if(Flight.key(e))return;
  if(campusActive&&(/^Digit[1-9]$/.test(e.code)||e.code==='KeyL'))return;
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyX'){Social.toss();return;}
  if(e.code==='KeyZ'){Social.menu();return;}
  if(e.code==='KeyG'){Online.mount();return;}
  if(e.code==='KeyV'){toggleDrive();return;}
  if(/^Digit[1-9]$/.test(e.code))visit(Number(e.code.at(-1))-1);
  else if(e.code==='KeyL')openLift();
  else if(e.code==='KeyR')cityInteract();
  else if(e.code==='KeyC')toggleCamera();
  else if(e.code==='Escape')HUD.unlock();
  else if(e.code!=='Space')startMusic();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
view.onpointerdown=e=>{
  if(Online.chatOpen())Online.closeChat();
  if(journey||HUD.blocked()||cameraPointers.size>=2)return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(document.activeElement===musicVolume)musicVolume.blur();
  showPlaces(false);
  startMusic();
  if(e.pointerType==='mouse'){
    if(Flight.active())AirTools.trigger(true);
    mouseLook={x:e.clientX,y:e.clientY};
    HUD.lock();
    return;
  }
  view.setPointerCapture(e.pointerId);
  cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
view.onpointermove=e=>{
  if(e.pointerType==='mouse'){
    if(!mouseLook||document.pointerLockElement===view||journey||HUD.blocked())return;
    HUD.look(e.clientX-mouseLook.x,e.clientY-mouseLook.y);
    mouseLook={x:e.clientX,y:e.clientY};
    return;
  }
  const pointer=cameraPointers.get(e.pointerId);
  if(!pointer)return;
  if(cameraPointers.size===2){
    const other=Array.from(cameraPointers.entries()).find(([id])=>id!==e.pointerId)[1];
    const before=Math.hypot(pointer.x-other.x,pointer.y-other.y);
    const after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
    if(before>10&&after>10)zoom=clamp(zoom*before/after,2.1,7);
  }else{
    yaw-=(e.clientX-pointer.x)*.005;
    pitch=clamp(pitch+(e.clientY-pointer.y)*.004,firstPerson?-.98:campusActive?-.94:-.18,1.03);
  }
  pointer.x=e.clientX;pointer.y=e.clientY;
};
view.onpointerenter=e=>{
  if(e.pointerType==='mouse'&&mouseLook)mouseLook={x:e.clientX,y:e.clientY};
};
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>cameraPointers.delete(e.pointerId);
view.onwheel=e=>{
  if(journey||HUD.blocked())return;
  zoom=clamp(zoom+e.deltaY*.004,2.1,7);
};
view.ondblclick=e=>{if(!view.requestPointerLock&&!e.sourceCapabilities?.firesTouchEvents)toggleCamera();};

const stick=$('stick'),stickZone=$('stickZone');
let stickOrigin=null,stickCapture=null;
function startStick(e){
  if(stickId!==null||journey||HUD.blocked()||Online.riding()||e.pointerType==='mouse'&&e.button!==0)return;
  startMusic();
  stickId=e.pointerId;
  stickCapture=e.currentTarget||stick;
  stickCapture.setPointerCapture(e.pointerId);
  if(stickCapture===stickZone&&!activeDrive()?.driving){
    // The logical origin follows the finger, even beside a screen edge.
    stickOrigin={x:e.clientX,y:e.clientY};
    stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';
    stick.setAttribute('data-active','');
  }
  moveStick(e);
}
function moveStick(e){
  if(stickId!==e.pointerId)return;
  const rect=stick.getBoundingClientRect();
  const x=e.clientX-(stickOrigin?.x??rect.left+rect.width/2);
  if(activeDrive()?.driving){
    const radius=Math.max(1,rect.width*.39);
    joystick.x=Math.sign(x)*clamp((Math.abs(x)/radius-.035)/.965,0,1);
    joystick.y=0;
    stick.firstElementChild.style.transform='translateX('+joystick.x*(stick.offsetWidth||rect.width)*.39+'px)';
    return;
  }
  const y=e.clientY-(stickOrigin?.y??rect.top+rect.height/2);
  const radius=Math.max(1,rect.width*.34),length=Math.hypot(x,y);
  const amount=clamp((length-radius*.1)/(radius*.9),0,1);
  joystick.x=length?x/length*amount:0;
  joystick.y=length?-y/length*amount:0;
  const travel=(stick.offsetWidth||rect.width)*.34;
  stick.firstElementChild.style.transform='translate('+joystick.x*travel+'px,'+(-joystick.y*travel)+'px)';
}
stickZone.onpointerdown=stick.onpointerdown=startStick;
stickZone.onpointermove=stick.onpointermove=moveStick;
function releaseStick(e){
  if(e&&stickId!==e.pointerId)return;
  const id=stickId;
  stickId=null;joystick.x=joystick.y=0;stick.firstElementChild.style.transform='';
  stickOrigin=null;stick.removeAttribute('data-active');
  if(id!==null&&stickCapture?.hasPointerCapture(id))stickCapture.releasePointerCapture(id);
  stickCapture=null;
}
for(const surface of [stick,stickZone]){
  surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=releaseStick;
}
window.addEventListener('orientationchange',()=>resetMovementInput());

function holdTouchButton(button,setPressed){
  let heldBy=null;
  function release(e){
    if(heldBy===null||(e&&e.pointerId!==heldBy))return;
    const id=heldBy;
    heldBy=null;setPressed(false);button.removeAttribute('data-held');
    if(button.hasPointerCapture(id))button.releasePointerCapture(id);
  }
  button.onpointerdown=e=>{
    if(heldBy!==null||journey||HUD.blocked())return;
    startMusic();
    heldBy=e.pointerId;button.setPointerCapture(heldBy);
    setPressed(true);button.setAttribute('data-held','');
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
  return release;
}
const releaseRun=holdTouchButton($('run'),value=>running=value);
const releaseBoost=holdTouchButton($('boost'),value=>touchBoost=value);
function resetMovementInput(){
  keys.clear();
  for(const id of cameraPointers.keys())if(view.hasPointerCapture(id))view.releasePointerCapture(id);
  cameraPointers.clear();
  releaseStick();releaseRun();releaseBoost();Flight.release();
}
window.addEventListener('blur',resetMovementInput);
touchLayout?.addEventListener('change',()=>{resetMovementInput();resize();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)HUD.pauseInput();
});
function walkable(x,z,radius=.27) {
  if(Regions.current()==='seka'){
    if(!Sekapark.land(x,z))return false;
    return !(obstacleCells.get(cellAt(x,z))??[]).some(b=>Math.abs(x-b.x)<b.w+radius&&Math.abs(z-b.z)<b.d+radius);
  }
  if(!Number.isFinite(x+z))return false;
  if(x>150.25 && (Math.abs(z-pierZ)>3.58 || x>176.45)) return false;
  for(const b of obstacleCells.get(cellAt(x,z))??[]) {
    if(Math.abs(x-b.x)<b.w+.27 && Math.abs(z-b.z)<b.d+.27) return false;
  }
  return true;
}
function insideTram(tram,x,z){
  const p=tram.root.position;
  return Math.abs(x-p.x)<1.63 && Math.abs(z-p.z)<12.74;
}
function allowed(x,z) {
  if(campusActive)return Umuttepe.allowed(x,z);
  if(Regions.current()==='seka'){
    const room=scene.userData.explore.indoor(pos);
    return room?room.walk(x,z):walkable(x,z)&&!scene.userData.transport.carAt(x,z);
  }
  if(floorIndex>=0)return classroomWalkable(x,z);
  return walkable(x,z) && !bus33Contains(x,z) && !trams.some(tram=>insideTram(tram,x,z)) &&
    !cars.some(({root})=>Math.abs(x-root.position.x)<1.17 && Math.abs(z-root.position.z)<2.31);
}
const down=(a,b)=>Number(keys.has(a)||keys.has(b));
function control(dt,t) {
  yaw+=(down('KeyQ','KeyQ')-down('KeyE','KeyE'))*dt*1.92;
  const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joystick.y;
  const right=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joystick.x;
  if(forward||right){Cinema.stand();Social.cancel();}
  const explore=scene?.userData.explore;
  const fast=running||down('ShiftLeft','ShiftRight');
  const speed=explore?.riding?(fast?10:7.2):fast?5.9:2.78;
  const amount=speed*dt/Math.max(1,Math.hypot(forward,right));
  const dx=(right*Math.cos(yaw)-forward*Math.sin(yaw))*amount;
  const dz=(-right*Math.sin(yaw)-forward*Math.cos(yaw))*amount;
  const lastX=pos.x,lastZ=pos.z;
  const room=explore?.indoor(pos);
  const crossed=room?false:campusActive?Umuttepe.bridge.move(pos,dx,dz,dt,Umuttepe.alt,Umuttepe.allowed):
    scene?.userData.transport?.move(pos,dx,dz);
  if(!crossed){
    if(allowed(pos.x+dx,pos.z))pos.x+=dx;
    if(allowed(pos.x,pos.z+dz))pos.z+=dz;
    pos.y=room?room.floor:campusActive?Umuttepe.alt(pos.x,pos.z):floorIndex>=0?floorIndex*storey:elevation(pos.x,pos.z);
  }
  const actual=Math.hypot(pos.x-lastX,pos.z-lastZ)/Math.max(.001,dt);
  if(dx||dz) {
    const angle=Math.atan2(dx,dz)-player.root.rotation.y;
    player.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*15);

  }
  updateControlGuide(actual>.05);
  if(Cinema.seated())Cinema.seatPose(player);
  else pose(player,actual,dt,t);
  explore?.animate(player,dt,t,actual);
  const look=vec(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  const target=pos.clone();
  target.y+=(firstPerson?1.67:1.31)-(Cinema.seated()?.63:0);
  if(campusActive&&!firstPerson&&World.nearCinema(pos)){
    // Lift the chase camera above the rows when facing the projection.
    const {x,z}=World.amphitheatre;
    const r=Math.hypot(pos.x-x*World.scale,pos.z-z*World.scale);
    const tv=campusScene.userData.cinema.surface.position;
    const facing=Math.cos(yaw-Math.atan2(pos.x-tv.x,pos.z-tv.z));
    target.y+=2.15*clamp((24-r)/4,0,1)*clamp((facing-.58)/.28,0,1);
  }
  if(firstPerson){
    camera.position.copy(target);
    camera.lookAt(target.sub(look));
  }else{
    const aimHigh=campusActive&&pitch<-.15;
    const orbit=aimHigh?vec(Math.sin(yaw)*Math.cos(.15),-Math.sin(.15),Math.cos(yaw)*Math.cos(.15)):look;
    let distance=zoom;
    for(let d=.25;d<zoom;d+=.17) {
      const x=pos.x+orbit.x*d, z=pos.z+orbit.z*d;
      if(room?!room.cameraClear(x,z,target.y+orbit.y*d):campusActive?(!Umuttepe.allowed(x,z,true)||Umuttepe.alt(x,z)+.22>target.y+orbit.y*d):trams?.some(tram=>insideTram(tram,x,z))||
        obstacleCells.get(cellAt(x,z))?.some(b=>b.h>target.y+look.y*d && Math.abs(x-b.x)<b.w+.08 && Math.abs(z-b.z)<b.d+.08)){
        distance=Math.max(.27,d-.16);break;
      }
    }
    camera.position.copy(target).addScaledVector(orbit,distance);
    camera.position.y=Math.max(.33+(room?room.floor:campusActive?Umuttepe.alt(camera.position.x,camera.position.z):elevation(camera.position.x,camera.position.z)),camera.position.y);
    camera.lookAt(aimHigh?camera.position.clone().sub(look):target);
    player.root.scale.setScalar(distance<1.05?.00001:1);
  }
}
const map=$('map').getContext('2d');
let lastMapDraw=-Infinity;
function drawMap() {
  const now=performance.now();
  if(now-lastMapDraw<75)return;
  lastMapDraw=now;
  const park=Regions.current()==='seka';
  const area=park?(scene.userData.explore.indoor(pos)?.name||(SekaPlaces.inside(pos)?'SEKA Kütüphanesi':Sekapark.location(pos.x,pos.z))):floorIndex>=0?'Analiz · '+(floorIndex+1)+'. Kat':pos.z< -666?'Milli İrade Meydanı':
    Math.abs(pos.z+schoolS)<13?'Analiz Özel Öğretim':pos.z< -405?'Cengiz Topel Caddesi':
    pos.z< -270?'Cumhuriyet Caddesi':pos.x>151?'1 Mart Vapur İskelesi':pos.x>118?'Nazmi Oğuz Parkı':
    pos.x>65?'Sahil üst geçidi':pos.x>38?'Fevziye Durağı':pos.x>15?'İzmit Çarşı':'Yürüyüş Yolu';
  if($('location').textContent!==area) $('location').textContent=area;
  if(HUD.mobile())return;
  if(floorIndex>=0){floorMap();return;}
  map.save();
  map.fillStyle='#e3e2ce';map.fillRect(0,0,320,320);
  map.translate(160,160);
  map.rotate(pi/2);
  map.scale(2.2,2.2);
  map.translate(-pos.x,-pos.z);
  if(park)Sekapark.mini(map);
  else drawCityMap();
  map.restore();
  drawMapPlayer();
}
function drawCityMap(){
  for(const s of shops) {
    map.fillStyle=s.cafe?'#d5a57e':'#bfbaa8';
    map.fillRect(s.x<0?s.x-22:s.x,s.z-s.w/2,s.x<0?22:10,s.w-.18);
  }
  map.fillStyle='#c0b8a9';
  for(const b of coastBlocks) map.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
  map.fillStyle='#94bb77';map.fillRect(107,-250,37,380);
  map.fillStyle='#55aec5';map.fillRect(151,-250,160,380);
  map.fillStyle='#d8b98d';map.fillRect(151,pierZ-4,26,8);
  map.fillStyle='#7a8586';map.fillRect(78,-250,14,380);map.fillRect(99,-250,7,380);
  map.fillStyle='#59666b';
  for(const x of [48,52,94,97]) map.fillRect(x-.55,-250,1.1,380);
  map.fillStyle='#087c83';
  for(const tram of trams) map.fillRect(tram.root.position.x-1.6,tram.root.position.z-12,3.2,24);
  map.fillStyle='#f7dc9e';map.fillRect(61,bridgeZ-3,90,6);
  map.fillRect(12,-36,46,4);
  map.fillStyle='#799e6a';map.fillRect(12,-32,20,32);
  map.fillStyle='#8b9799';map.fillRect(6.3,-740,5.4,790);
  map.fillRect(-32,-682,60,8);
  map.fillStyle='#a2c483';map.fillRect(17,-706,34,36);
  map.fillStyle='#f5ebd4';map.beginPath();map.arc(31,-688,10,0,tau);map.fill();
  map.fillStyle='#c46440';map.fillRect(16.6,-schoolS-7,14,14);
  map.fillStyle='#cd8774';map.fillRect(2.7,-740,2,790);
  for(let z=Math.floor((pos.z-78)/5)*5;z<Math.min(40,pos.z+78);z+=5){
    for(const x of [-4.2,5.45]){
      map.fillStyle='#669860';map.beginPath();map.arc(x,z,1.12,0,tau);map.fill();
    }
  }
  map.fillStyle='#126c61';map.fillRect(bus33Stop.x-.65,bus33Stop.z-.65,1.3,1.3);
  if(bus33.phase!=='reset')map.fillRect(6.4,bus33.z-5.4,2.48,10.8);
}
function drawMapPlayer(){
  map.save();map.translate(160,160);map.rotate(pi/2-yaw);
  map.beginPath();map.moveTo(0,-25);map.lineTo(16,16);map.lineTo(0,10);map.lineTo(-16,16);map.closePath();
  map.strokeStyle='white';map.lineWidth=6;map.lineJoin='round';map.stroke();
  map.fillStyle='#087485';map.fill();map.restore();
  // WP02: Cardinal directions follow the existing north-up mini map.
  map.save();
  map.textAlign='center';map.textBaseline='middle';map.font='bold 24px Segoe UI';
  for(const [label,x,y] of [['K',160,25],['D',295,160],['G',160,295],['B',25,160]]){
    map.fillStyle='#153b44';map.beginPath();map.arc(x,y,21,0,tau);map.fill();
    map.fillStyle='white';map.fillText(label,x,y);
  }
  map.restore();
  map.save();map.translate(160,160);Online.dots(map,pos.x,pos.z,2.2,pi/2);map.restore();
}
let last=performance.now(), time=0;
let campusActive=false,campusScene=null;
function createCampusScene(){
 const previousSeed=seed;seed=824789;
 const campus=Umuttepe.create(T);
 const crowd=group(campus);
 const walkers=campusWalkers(campus,crowd);
 const life=campusLife(campus,crowd);
 const crossers=Array.from({length:6},(_,i)=>new BridgeWalker(person(false,null,crowd,campus),Umuttepe.bridge,i));
 const actors=walkers.concat(life);
 const drive=campus.userData.drive=new CampusDrive(campus,crowd,actors.filter(a=>a.model));
 const update=batch(crowd,true,campus);
 campus.remove(crowd);
 function updateActor(actor,dt,t){
  const p=(actor.model?.root||actor.root).position;
  if(Online.active()&&p.distanceToSquared(pos)>Math.max(125,HUD.actorRange()+10)**2&&t<(actor.nextTick||0))return;
  actor.nextTick=t+.25;
  const sample=Online.active()&&actor.track?actor.track(t):null;
  const location=sample||p;
  if(Math.abs(pos.x-location.x)<Math.max(114,HUD.actorRange())&&Math.abs(pos.z-location.z)<Math.max(114,HUD.actorRange()))actor.update(dt,t,pos,sample);
  else if(sample)p.set(sample.x,Umuttepe.alt(sample.x,sample.z)+.045,sample.z);
 }
 let lastShadowFrame=-Infinity;
 campus.userData.updateCrowd=(dt,t)=>{
  const sun=campus.userData.sun;
  if(sun.target.position.distanceTo(pos)>12&&time-lastShadowFrame>(lowPower?.29:.17)){
   lastShadowFrame=time;
   sun.position.copy(pos).add(daylight);
   sun.target.position.copy(pos);
   renderer.shadowMap.needsUpdate=true;
  }
  campus.userData.updateSurface(pos);
  drive.animate(dt);
  if(Math.abs(pos.x-Umuttepe.bridge.head[0])<165&&Math.abs(pos.z-Umuttepe.bridge.head[1])<165)
   for(const student of crossers)student.update(dt,t);
  drive.updateActors(actors,dt,t,updateActor);
  update();
 };
 seed=previousSeed;
 return campus;
}
const avatarMats=new Map();
function campusAvatar(active){
 player.root.traverse(m=>{
  if(!m.isMesh||m.userData.tint===undefined)return;
  if(active&&!avatarMats.has(m.userData.tint))avatarMats.set(m.userData.tint,new T.MeshLambertMaterial({color:m.userData.tint}));
  m.material=active?avatarMats.get(m.userData.tint):matte;m.visible=active;
 });
 (active?campusScene:scene).add(player.shadow);
}
function campusMove(b){
 if(Flight.active()&&!Flight.moving())return;
 if(!campusActive||journey||!Umuttepe.allowed(...b.go))return;
 leaveVehicle();
 let [x,z]=b.go;
 if(b===Umuttepe.stop)x+=Online.offset();
 if(b.door&&!b.shop&&!b.store&&!b.nearEntrance)for(const extra of [18,14,10,8,6,4,2]){
  const a=x+extra*b.door[3],d=z+extra*b.door[4];
  if(Array.from({length:extra*2},(_,i)=>Umuttepe.allowed(x+(a-x)*(i+1)/(extra*2),z+(d-z)*(i+1)/(extra*2))).every(Boolean)){
   x=a;z=d;break;
  }
 }
 if(b.door&&!b.shop&&!b.store&&!firstPerson&&!b.nearEntrance){
  const [,a,c,nx,nz]=b.door;
  const side=Math.min(5.7,Math.hypot(x-a,z-c)*.31);
  for(const d of [side,-side,side*.6,-side*.6]){
   if(!Umuttepe.allowed(x+d*nz,z-d*nx))continue;
   x+=d*nz;z-=d*nx;break;
  }
 }
 pos.set(x,Umuttepe.alt(x,z),z);
 yaw=b.door?Math.atan2(b.door[3],b.door[4]):b.k==='poi'?Math.atan2(x-b.c[0],z-b.c[1]):b===Umuttepe.stop?-2.21:-.52;
 pitch=b.door?(/Kapısı/.test(b.n)?-.035:-.17):firstPerson?-.055:.125;
 if(b.nearEntrance)pitch=b.id===298540231?-.14:.018;
 if(b.id==='amfi'){yaw=b.view;pitch=firstPerson?-.178:-.086;}
 if(b.k==='bridge'){
  pos.y=Umuttepe.bridge.deck;yaw=Umuttepe.bridge.angle;pitch=.12;
 }
 if(b.shop)pitch=firstPerson?-.28:-.29;
 if(b.store){
  const [,a,c]=b.door;
  yaw=Math.atan2(x-a,z-c);
  pitch=firstPerson?-.19:.015;
 }
 if(b.k==='stairs'){yaw=Math.atan2(-13.02,-14.55);pitch=.29;}
 if(b.entries||b.block){
  const [,a,c]=b.door;
  // Frame the entrance above the avatar, including approaches on sloping ground.
  const distance=Math.hypot(x-a,z-c);
  if(firstPerson)yaw=Math.atan2(x-a,z-c);
  pitch=clamp(Math.atan2(pos.y+1.6-Umuttepe.alt(a,c)-4.7,distance),-.58,.08);
 }
 player.root.rotation.y=pi+yaw;
 resetMovementInput();$('action').hidden=true;Umuttepe.clear();
}
$('go33').onclick=()=>travelTo('city',()=>{
 pos.set(5.4,0,-46.3);yaw=-1.95;player.root.rotation.y=pi+yaw;
 pitch=firstPerson?.02:.18;
});
function switchCampus(){
 if(journey||floorIndex>=0||bus33.boarded||document.querySelector('dialog[open]'))return;
 return Regions.change(campusActive?Regions.campusReturn():'campus');
}
let journey=null,cabin=null;
function beginTransit(from){
 if(from!==Regions.current()||journey||document.querySelector('dialog[open]')||floorIndex>=0)return false;
 if(from==='campus'?(!campusActive||!TransitWP07.near(pos)):(from!=='city'||campusActive||!canBoard33(bus33,pos.x,pos.z,floorIndex,walkable(pos.x,pos.z))))return false;
 $('route33').textContent=from==='city'?'33  •  UMUTTEPE':'33  •  İZMİT';
 return Regions.change('bus');
}
function finishTransit(){
 if(journey?.tram)return Akcaray.exit(journey);
 return !!journey?.arrived&&Regions.change(journey.from==='city'?'campus':'city');
}
$('journeyExit').onclick=finishTransit;
$('tramNext').onclick=()=>{if(journey?.tram)Akcaray.proceed(journey);};
function render(now){
  if(!Online.canPlay()||Regions.busy()||document.hidden){last=now;requestAnimationFrame(render);return;}
  const elapsed=Math.max(0,(now-last)/1000);
  HUD.frame(now);
  adjustRenderScale(elapsed);
  const dt=Math.min(.065,elapsed);
  last=now; time+=dt;
  if(!campusActive&&Cinema.pinned())Cinema.draw();
  Social.restore(player);
  const paused=HUD.blocked();
  Online.update(dt,time);
  const worldTime=Online.clock();
  if(journey){
    TransitWP07.step(journey,elapsed);
    if(journey.tram)Akcaray.display(journey);
    else{
      const status=TransitWP07.info(journey);
      $('journeyStatus').textContent=(journey.arrived?'Varış: ': 'Güzergâh: ')+(journey.arrived?status.destination:status.current);
      $('journeyProgress').value=status.p;$('journeyExit').disabled=!journey.arrived;
    }
    cabin.draw(journey, camera.aspect);renderer.render(cabin.scene,cabin.camera);requestAnimationFrame(render);return;
  }
  const drive=activeDrive();
  if(Regions.current()==='seka'){
    const transport=scene.userData.transport;
    transport.update(worldTime);
    drive.button.style.visibility=!drive.driving&&!Online.riding()&&(scene.userData.explore.indoor(pos)||scene.userData.explore.riding||transport.on(pos))?'hidden':'';
  }
  if(Flight.active()){
    if(Flight.step(dt,paused)){requestAnimationFrame(render);return;}
  }
  else if(Online.riding())Online.follow(dt);
  else if(!paused&&!bus33.boarded){
    if(drive?.driving)drive.step(dt);else control(dt,time);
  }
  if(Regions.busy()){requestAnimationFrame(render);return;}
  StreetLife.update(dt,worldTime);
  Flight.update(dt,worldTime);
  Social.frame(worldTime);
  if(campusActive){
    drive.button.style.visibility=!drive.driving&&!Online.riding()&&(Cinema.seated()||Umuttepe.bridge.on(pos))?'hidden':'';
    campusScene.userData.updateCrowd(dt,worldTime);
    const action=$('action');
    action.hidden=!TransitWP07.near(pos)||drive.driving||Online.riding();
    busAction(!action.hidden);
    if(action.hidden&&!drive.driving&&!Online.riding()){
      const lift=Umuttepe.bridge.elevator(pos);
      if(lift){action.hidden=false;action.textContent='R · '+lift;}
      else if(Cinema.seated()||Cinema.seat()){
        action.hidden=false;
        const label=(HUD.mobile()?'':'R · ')+(Cinema.seated()?'Kalk':'Otur');
        if(action.textContent!==label)action.textContent=label;
      }else environmentHint();
    }
    Umuttepe.draw(map,pos,yaw);
    Cinema.beforeRender();
    Cinema.draw();
    HUD.render(campusScene);
    requestAnimationFrame(render);return;
  }
  if(Regions.current()==='seka'){
    Sekapark.update(dt,worldTime);
  }else{
    updateBus33(dt);
    animateStreet(dt,worldTime);
    updateClass(worldTime,dt);
  }
  const hint=Regions.current()==='seka'&&!drive.driving&&!Online.riding()&&scene.userData.explore.hint(pos);
  if(scene.userData.akcaray.update(dt,worldTime,hint)){requestAnimationFrame(render);return;}
  if(Regions.current()==='city'&&!scene.userData.akcaray.atPlatform()){
    updateCityAction();environmentHint();
  }
  updateActors();
  moveSun(pos.x,pos.z);
  drawMap();
  HUD.render(scene);
  requestAnimationFrame(render);
}
const citySeed=seed;
createCity();
setupSchool();
$('action').onclick=cityInteract;

$('environmentClose').onclick=()=>$('environmentDialog').close();
$('environmentDialog').addEventListener('close',resetMovementInput);
HUD.init();
Cinema.init();
Voice.init();
Social.init();
Flight.init();
Online.init(()=>{last=performance.now();render(last);});

