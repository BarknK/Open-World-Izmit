'use strict';
const TransitWP07=(()=>{
const stops=['Alemdar Kuzey Yan Yol','Mimar Sinan','15 Temmuz Milli İrade','Doğu Kışla çevresi','Eski İstanbul Caddesi','Prof. Baki Komsuoğlu Bulvarı','Üçtepeler Kavşak','Tonbul Sokak 1','Umuttepe B Kapısı 1','Umuttepe A Kapısı','KOÜ Hastane'];
const back=['Umuttepe Peronlar','Umuttepe B Kapısı 2','Kabaoğlu Kavşağı','Tonbul Sokak','Üçtepeler Kavşak 1','Prof. Baki Komsuoğlu Bulvarı','Eski İstanbul Caddesi','Asri Mezarlık','Gazanfer Bilge Bulvarı','Fevziye Kuzey Yan Yol 1'];
const duration=5;
function start(from){if(!['city','campus'].includes(from))throw Error('Invalid origin');return {from,elapsed:0,arrived:false};}
function step(t,dt){if(Number.isFinite(dt)&&dt>0)t.elapsed=Math.min(duration,t.elapsed+dt);t.arrived=t.elapsed>=duration;return t;}
function info(t){const p=t.elapsed/duration, route=t.from==='city'?stops:back;return {p,current:route[Math.min(route.length-1,Math.floor(p*(route.length-1)))],destination:t.from==='city'?'KOÜ Hastane':'Fevziye · İzmit merkez'};}
function near(p){return Math.hypot(p.x-Umuttepe.spawn.x,p.z-Umuttepe.spawn.z)<4.8;}
function create(T,tram=false){
const scene=new T.Scene();scene.background=new T.Color(0xb8d9ee);scene.fog=new T.Fog(0xb8d9ee,45,135);
scene.add(new T.HemisphereLight(0xffffff,0x829477,2));
const cube=new T.BoxGeometry(), mats=new Map();
function box(parent,x,y,z,w,h,d,c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));const m=new T.Mesh(cube,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
box(scene,0,0,0,2.6,.15,10,0x53605d);box(scene,0,2.65,0,2.6,.15,10,0xe4e6dc);
for(const side of [-1,1]){box(scene,side*1.3,.55,0,.12,1.1,10,tram?0x0b9da6:0x18785f);for(let z=-4;z<=4;z+=2){box(scene,side*1.3,1.85,z,.12,1.5,.13,0x40565a);box(scene,side*.85,.52,z,.65,.18,.7,0x356c79);box(scene,side*.85,.95,z+.32,.65,.85,.12,0x356c79);}}
for(const [x,z,c] of [[-.85,-2,0x9a6654],[.85,-4,0x586b9c],[.85,0,0x9b8650]]){box(scene,x,.95,z,.42,.65,.35,c);box(scene,x,1.45,z,.29,.32,.29,0xc79d80);}
box(scene,0,-.4,0,200,.4,240,0x7f9d65);box(scene,0,-.16,0,7,.1,240,0x60696d);
if(tram){
 // Share the moving panorama, with Akçaray handrails and straps in the cabin.
 for(const side of [-1,1]){
  box(scene,side*.61,2.34,0,.045,.05,9.8,0xfabf43);
  box(scene,side*.92,2.54,0,.31,.044,9.8,0xfff4cb);
  for(const z of [-3.6,-.5,2.5]){
   box(scene,side*.61,1.21,z,.05,2.31,.05,0xfabf43);
   box(scene,side*.61,2.17,z+.7,.03,.3,.04,0x32474d);
   box(scene,side*.61,2,z+.7,.03,.05,.22,0xfabf43);
  }
  box(scene,side*.74,-.09,-48,.1,.09,96,0xbcc4c4);
 }
 box(scene,0,2.27,-4.8,1.94,.39,.12,0x124d58);
 for(let i=-3;i<=3;i++)box(scene,i*.25,2.27,-4.73,.11,.11,.03,i===-2?0xffab35:0xf7f8ea);
}
const scenery=[];
for(let i=0;i<28;i++){const g=new T.Group();scene.add(g);const side=i%2?1:-1;g.position.set(side*(8+i%4*3),0,-110+i*8);
const building=box(g,0,3,0,5,6,5,0xd1c1a5);const hill=box(g,0,2,0,8,4,8,0x63894f);hill.rotation.y=.4;box(g,side*3,1,0,.3,2,.3,0x73563b);box(g,side*3,3,0,2.5,3,2.5,0x487b48);scenery.push({g,building,hill,z:g.position.z});}
const camera=new T.PerspectiveCamera(70,1,.05,160);camera.position.set(.1,1.65,3.7);camera.lookAt(-.35,1.5,-5);
function draw(t,aspect){const p=t.elapsed/duration,urban=tram?Math.max(t.index,t.index+t.dir)===4:t.from==='city'?p<.43:p>.57;for(const a of scenery){a.g.position.z=((a.z+110+(tram?(t.index*t.dir+p)*60:t.elapsed*12))%224)-110;a.building.visible=urban;a.hill.visible=!urban;}camera.aspect=aspect;camera.updateProjectionMatrix();}
return {scene,camera,draw};
}
return {start,step,info,near,create,duration};
})();if(typeof module!=='undefined')module.exports=TransitWP07;
