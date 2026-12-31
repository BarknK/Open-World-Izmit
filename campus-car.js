'use strict';

// Only human-driven cars get a cabin. Pack rigid parts in vehicle-local
// coordinates so steering, wheels and occupants can move independently.
const MotorCar=(()=>{
 const rim=new THREE.TorusGeometry(.18,.022,8,32);
 const glass=new THREE.MeshLambertMaterial({color:0x97d5e4,transparent:true,opacity:.105,depthWrite:false,side:THREE.DoubleSide});
 const stop=new THREE.MeshBasicMaterial({color:0xff3623});
 const reverse=new THREE.MeshBasicMaterial({color:0xffffde});
 const trim=0x172831,seat=0x33444e,leather=0xc68149,silver=0xcad3cc;
 function pack(root){
  const groups=new Map();
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(m=>{
   if(!m.isMesh||m.material!==matte||m.isInstancedMesh)return;
   if(!groups.has(m.geometry))groups.set(m.geometry,[]);
   groups.get(m.geometry).push(m);
  });
  root.clear();
  for(const [geo,parts] of groups){
   const mesh=new T.InstancedMesh(geo,matte,parts.length);
   parts.forEach((m,i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    mesh.setColorAt(i,new T.Color(m.userData.tint));
   });
   root.add(mesh);
  }
 }
 function driver(parent,color,front){
  const saved=seed;
  const m=person(true,null,parent,null,true);
  seed=saved;
  m.root.scale.setScalar(.72);m.root.position.y=-.012;
  const shirt=[];
  m.body.traverse(o=>{if(o.userData.tint===0x147777)shirt.push(o);});
  for(const o of shirt)o.userData.tint=color;
  for(const {leg,arm,side} of m.limbs){
   leg.rotation.x=-1.32;
   arm.rotation.set(front?-1.37:-.78,0,-side*(front?.19:.28));
  }
  // Keep the head separate for the first-person camera.
  m.head.removeFromParent();
  pack(m.body);pack(m.head);
  m.body.add(m.head);
  return m;
 }
 function make(parent,paint){
  const root=group(parent),shell=group(root),wheels=[],seats=[];
  const shadow=shade(parent,0,0,3.3,5.6);
  const brake=group(root),back=group(root);
  const light=(parent,material,x,y,z,w,h,d)=>{
   const m=box(parent,0,x,y,z,w,h,d);m.material=material;
  };
  // Low belt line, separate windshield and open sight lines across both rows.
  soft(shell,paint,0,.36,0,1.833,.199,4.075);
  box(shell,trim,0,.46,-.12,1.65,.064,2.95);
  soft(shell,paint,0,.861,1.562,1.78,.134,.896);
  soft(shell,paint,0,.874,-1.734,1.79,.158,.58);
  soft(shell,paint,0,1.663,-.183,1.807,.126,2.31);
  box(shell,trim,0,1.599,-.18,1.591,.032,2.085);
  const pane=(x,y,z,w,h,a=0,b=0)=>{
   const m=new T.Mesh(plane,glass);m.position.set(x,y,z);m.scale.set(w,h,1);
   m.rotation.set(a,b,0);root.add(m);
  };
  for(const z of [-1.278,.913])box(shell,trim,0,1.607,z,1.724,.071,.073);
  pane(0,1.245,1.083,1.61,.864,-.59);
  pane(0,1.255,-1.369,1.62,.77,.32);
  for(const s of [-1,1]){
   const x=s*.828;
   pane(x,1.25,-.184,2.11,.731,0,pi/2);
   box(shell,trim,x,1.253,-.218,.077,.77,.11);
   box(shell,paint,x,1.25,1.084,.089,.897,.097).rotation.x=-.59;
   box(shell,paint,x,1.25,-1.369,.124,.845,.18).rotation.x=.32;
   box(shell,trim,x,.915,-.09,.099,.055,2.83);
   soft(shell,paint,s*.938,1.014,.928,.244,.145,.159);
   box(shell,silver,s*.949,1.023,.844,.186,.081,.021);
   box(shell,trim,s*.917,.646,-.219,.016,.483,.015);
   box(shell,trim,s*.92,.439,0,.028,.126,2.29);
   for(const z of [-1.012,-.075])box(shell,silver,s*.913,.78,z,.047,.043,.216);
   for(const z of [-1.3,1.3]){
    const joint=group(root,s*.892,.355,z);
    wheels.push({joint,front:z>0});
    rod(joint,0x20252a,0,0,0,.345,.167).rotation.z=pi/2;
    rod(joint,0x61717a,s*.088,0,0,.229,.038).rotation.z=pi/2;
    rod(joint,trim,s*.13,0,0,.063,.04).rotation.z=pi/2;
    for(let j=0;j<4;j++)box(joint,silver,s*.113,0,0,.024,.376,.035).rotation.x=j*pi/4;
    pack(joint);
   }
   soft(shell,0xfaf2c7,s*.588,.712,2.022,.52,.137,.067);
   soft(shell,0x8d201c,s*.581,.725,-2.026,.54,.151,.07);
   light(brake,stop,s*.59,.735,-2.067,.46,.092,.02);
   light(back,reverse,s*.418,.586,-2.046,.142,.066,.023);
   box(shell,0xeeac51,s*.789,.617,2.028,.102,.041,.023);
  }
  light(brake,stop,0,1.585,-1.299,.476,.042,.04);
  for(const s of [-1,1]){
   box(shell,trim,0,.448,s*2.037,1.594,.14,.065);
   box(shell,0xf4f2de,0,.511,s*2.072,.498,.13,.025);
   box(shell,0x284b84,.224*s,.511,s*2.086,.047,.128,.01);
  }
  box(shell,trim,0,.72,2.038,.618,.168,.045);
  for(let i=-1;i<=1;i++)box(shell,silver,0,.719+.048*i,2.066,.56,.011,.018);
  for(const side of [-1,1]){
   box(shell,paint,side*.865,.644,-.058,.095,.499,2.927);
   soft(shell,paint,0,.609,side*1.71,1.829,.582,.656);
   box(shell,trim,side*.796,.746,-.094,.065,.275,2.669);
   box(shell,leather,side*.755,.77,-.121,.049,.082,2.42);
  }
  for(let i=0;i<4;i++){
   const x=i%2?-.409:.409,z=i<2?.185:-.739;
   const mount=group(root,x,0,z);
   seats.push({mount});
   soft(shell,seat,x,.513,z+.052,.687,.117,.612);
   soft(shell,seat,x,.854,z-.18,.672,.669,.154);
   soft(shell,leather,x,.853,z-.092,.439,.547,.066);
   soft(shell,seat,x,1.16,z-.207,.304,.206,.117);
  }
  // Dashboard, console, instrument cluster and wheel.
  soft(shell,trim,0,.838,1.138,1.656,.266,.539);
  box(shell,leather,0,.873,.861,1.524,.057,.03);
  soft(shell,trim,0,.619,.405,.185,.212,.86);
  rod(shell,iron,0,.771,.484,.022,.151);
  oval(shell,trim,0,.861,.484,.092,.102,.094);
  box(shell,trim,0,.986,.933,.306,.208,.065);
  box(shell,0x1e666e,0,.987,.896,.269,.157,.016);
  for(const s of [-1,1])for(let j=0;j<3;j++)box(shell,silver,s*.665,.926-.024*j,.864,.126,.007,.036);
  for(let j=0;j<5;j++)box(shell,0x91e1d9,-.097+j*.047,.99,.882,.021,.035+.06*Math.abs(Math.sin(j)),.012);
  soft(shell,trim,.41,.984,.967,.406,.178,.179);
  for(const s of [-1,1]){
   rod(shell,silver,.41+s*.092,.995,.873,.072,.022).rotation.x=pi/2;
   rod(shell,0x15262d,.41+s*.092,.995,.86,.066,.01).rotation.x=pi/2;
  }
  for(const x of [.318,.502])for(let j=-4;j<=4;j++){
   const a=j*.57;
   box(shell,0xd5e8de,x+.054*Math.sin(a),.995+.054*Math.cos(a),.851,.003,.011,.004).rotation.z=-a;
  }
  box(shell,0xf4b550,.309,1.013,.85,.005,.047,.004).rotation.z=.52;
  const needle=group(root,.502,.995,.85);
  box(needle,0xff612e,0,.025,0,.007,.054,.006).material=stop;
  const wheel=group(root,.409,.961,.657);
  shape(wheel,rim,trim,0,0,0,1,1,1);
  box(wheel,silver,0,0,0,.351,.038,.034);
  box(wheel,silver,0,-.092,0,.048,.151,.035);
  soft(wheel,trim,0,0,-.016,.157,.114,.061);
  box(wheel,0xf2b552,0,.18,0,.028,.049,.052);
  pack(shell);pack(wheel);
  const occupy=(colors,eye)=>occupySeats(seats,colors,eye);
  function controls(steer,speed,braking){
   wheel.rotation.z=-steer*3.2;
   needle.rotation.z=2.25-Math.abs(speed)*.131;
   brake.visible=braking;back.visible=speed<-.1;
   for(const {joint,front} of wheels)if(front){
    joint.rotation.order='YXZ';joint.rotation.y=steer;
   }
  }
  return {root,shadow,wheels,seats,wheel,brake,back,controls,occupy};
 }
 function dispose(root){
  root.traverse(m=>{if(m.isInstancedMesh)m.dispose();});
 }
  function occupySeats(seats,colors,eye=-1){
   for(const [i,s] of seats.entries()){
    const color=colors[i];
    s.mount.visible=color!=null;
    if(color==null)continue;
    if(s.color!==color){
     if(s.model){dispose(s.model.root);s.model.root.removeFromParent();}
     s.model=driver(s.mount,color,i===0);s.color=color;
    }
    s.model.head.visible=i!==eye;
   }
  }
 return {make,dispose,pack,occupySeats};
})();
