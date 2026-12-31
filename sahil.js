'use strict';
// X increases towards the Gulf. Positive Z is west, towards the ferry pier.
const bridgeZ=14;
const pierZ=32;
const shoreX=151;
const tramCrossings=[-134,-98,-34,14];
const coastBlocks=[];
const boats=[];
const gulls=[];
let water;
function elevation(x,z) {
  if(Regions.current()==='seka')return Sekapark.height(x,z);
  if(Math.abs(z-bridgeZ)<2.6 && x>=65 && x<=118)
    return Math.min(5.6,(x-65)*5.6/12,(118-x)*5.6/12);
  if(x>=151) return .12;
  return 0;
}
function streetSign(x,z,angle,title,subtitle) {
  const p=group(town,x,0,z,angle);
  rod(p,iron,0,1.63,0,.067,3.26);
  block(x,z,.15,.15,3.1);
  for(const side of [0,pi]){
    const face=group(p,0,0,0,side);
    lettering(face,title,'#08656a','#ffffff',0,2.99,.09,3.85,.55);
    lettering(face,subtitle,'#f6dfac','#1a3f44',0,2.43,.09,3.68,.46);
  }
}
// Street elevations and landmark geometry are defined in binalar.js.
function tramway(){
  stripe(50,7.85,0x939b97,.018);
  for(const x of [48,52]){
    for(const side of [-1,1]){
      stripe(x+side*.73,.17,0x3d454a,.033);
      stripe(x+side*.73,.08,0xb5bdbf,.048);
      stripe(x+side*1.52,.064,cream,.024);
    }
    box(town,iron,x,5.11,-80,.035,.035,320);
  }
  for(let z=-216;z<=70;z+=18) {
    rod(town,0x485a60,50,2.86,z,.085,5.72);
    box(town,iron,50,5.17,z,5.34,.095,.09);
    block(50,z,.22,.22,6);
  }
  for(const side of [-1,1]){
    const x=50+side*6.2;
    stripe(50+side*4.15,.27,0xe8bb4e,.038);
    for(let z=-26;z<=-2;z+=6){
      rod(town,iron,x,1.63,z,.075,3.26);
      block(x,z,.18,.18,3.26);
    }
    box(town,0x187d86,x,3.28,-14,3.34,.21,25.1);
    box(town,0xf0f3d9,x,3.15,-14,3.1,.055,24.95);
    for(const angle of [0,pi]){
      const end=group(town,x,0,-14,angle);
      lettering(end,'FEVZİYE','#006e72','white',0,3.04,12.59,3.41,.63);
    }
    for(const z of [-23,-5]){
      bench(x,z,-side);
      for(const direction of [-1,1]){
        const sign=group(town,x,0,z,direction*pi/2);
        lettering(sign,'AKÇARAY  •  FEVZİYE','#0c7079','white',0,2.34,.14,4.6,.68);
      }
    }
    for(let z=-198;z<60;z+=2) {
      if(tramCrossings.some(c=>Math.abs(z-c)<4)||Math.abs(z+14)<14) continue;
      const edge=50+side*3.96;
      rod(town,iron,edge,.495,z,.045,.99);
      box(town,iron,edge,.91,z,.062,.083,2.04);
      box(town,iron,edge,.44,z,.045,.06,2.04);
      block(edge,z,.1,2,.95);
    }
  }
  for(const z of tramCrossings) for(let i=0;i<12;i++) box(town,white,46.4+i*.65,.052,z,.33,.013,3.4);
  streetSign(15.4,-31.1,-pi/2,'Fevziye Durağı','Sahil • Vapur İskelesi');
  streetSign(39,-28.7,-pi/2,'Şahabettin Bilgisu Cd.','Akçaray • Fevziye');
  streetSign(57,-30.2,-pi/2,'Sahil üst geçidi','Batı yönü • Halkevi');
  streetSign(63,11,-pi/2,'Sahil üst geçidi','Nazmi Oğuz Parkı');
}
function buildBridge(){
  for(const [x,width] of [[85,13],[102.55,6.6]]){
    stripe(x,width,0x51575b,.016);
    for(let z=-230;z<78;z+=5) {
      for(const lane of width>10?[-3,3]:[0]) box(town,white,x+lane,.028,z,.105,.012,2.75);
    }
  }
  stripe(85,.35,0xb8b7a7,.37);
  stripe(95.5,6.6,0x80796b,.041);
  for(const x of [93.9,97.1]) {
    for(let z=-235;z<78;z+=1.13) box(town,wood,x,.083,z,2.66,.1,.23);
    for(const side of [-1,1]) stripe(x+side*.72,.13,iron,.17);
  }
  for(const x of [77.8,92,99,106.2]){
    for(let z=-226;z<68;z+=8) {
      rod(town,iron,x,.53,z,.056,1.06);
      box(town,0x869395,x,.88,z,.14,.25,8.1);
    }
  }
  for(const [a,b] of [[65,77],[77,106],[106,118]]){
    const ya=elevation(a,bridgeZ),yb=elevation(b,bridgeZ);
    const slope=Math.atan2(yb-ya,b-a);
    const length=Math.hypot(b-a,yb-ya);
    const span=group(town,(a+b)/2,(ya+yb)/2,bridgeZ);
    span.rotation.z=slope;
    box(span,0xe2d7bb,0,-.21,0,length+.08,.42,5.12);
    for(const side of [-1,1]){
      box(span,0x16868e,0,-.24,side*2.55,length+.06,.55,.16);
      for(const height of [.38,.72,1.06]) box(span,iron,0,height,side*2.39,length,.064,.074);
      for(let i=0;i<=Math.ceil(length);i++) rod(span,0x28737c,-length/2+i*length/Math.ceil(length),.54,side*2.39,.038,1.08);
    }
    for(let u=-length/2+.35;u<length/2;u+=.72) box(span,0xb8ad94,u,.003,0,.029,.009,4.8);
  }
  for(const x of [77,91.8,106.6]){
    for(const dz of [-1.8,1.8]) rod(town,0xb0aca2,x,2.61,bridgeZ+dz,.33,5.22);
  }
  for(const angle of [0,pi]){
    const g=group(town,91.5,0,bridgeZ,angle);
    lettering(g,'İZMİT  •  SAHİL','#105c67','white',0,5.34,2.68,9,.83);
  }
  for(let z=-200;z<64;z+=21) lamp(85,z);
}
function createTraffic(){
  return Array.from({length:25},(_,i)=>{
    const vehicle=car(i);
    const lane=i%6;
    vehicle.direction=[1,1,-1,-1,1,-1][lane];
    vehicle.speed=[10,14,13,11,7,8][lane];
    vehicle.root.rotation.y=vehicle.direction<0?pi:0;
    vehicle.root.position.set([80.4,83.4,86.65,89.62,101,104.1][lane],0,64-i*11.4);
    return vehicle;
  });
}

function createGulfWater(start,end,coastal=false){
  // Moving geometric waves, with a second layer of bright, broken reflections.
  const length=end-start;
  // In SEKA even the outermost pier ends before x=290 in the unscaled
  // grid. At x=435 every camera is past the fog and far plane. Retain the
  // original vertex spacing for all visible waves, with one last offshore strip.
  const surface=new T.PlaneGeometry(445,length,coastal?81:124,Math.ceil(length/4.16));
  if(coastal){
    const attr=surface.attributes.position;
    for(let i=0;i<attr.count;i++){
      const j=i%82;
      if(j<81)attr.setX(i,-222.5+j*445/124);
    }
  }
  surface.rotateX(-pi/2);
  water=new T.Mesh(surface,new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`
      uniform float clock;
      varying vec3 point;
      void main(){
        vec3 p=position;
        p.y+=.087*sin(p.x*.81+clock*1.7+p.z*.31)+.05*sin(p.z*1.65-clock);
        point=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      uniform float clock;
      void main(){
        float d=length(cameraPosition-point);
        float ripple=sin(point.x*3.2+sin(point.z*1.8+clock)+clock*2.)*.5+
                     sin(point.z*.77+point.x*4.3-clock)*.36;
        float crest=smoothstep(.67,.83,ripple);
        vec3 sea=mix(vec3(.018,.415,.48),vec3(.035,.205,.34),smoothstep(0.,48.,point.x-151.-110.*smoothstep(60.,560.,point.z)));
        sea+=.037*ripple+vec3(.36,.49,.45)*crest*exp(-d*.039);
        gl_FragColor=vec4(mix(sea,vec3(.52,.73,.83),smoothstep(35.,170.,d)),1.);
        #include <colorspace_fragment>
      }`
  }));
  water.position.set(370.5,-.51,(start+end)/2);
  scene.add(water);
}
function gulf(){
  createGulfWater(-425,290);
  box(town,0x9d9586,150.82,-.69,-80,.49,1.45,320);
  for(let z=-225;z<=70;z+=2) {
    if(Math.abs(z-pierZ)<4.7) continue;
    rod(town,iron,150.65,.51,z,.047,1.02);
    for(const y of [.46,.98]) box(town,iron,150.65,y,z,.064,.069,2.02);
  }
  for(let z=-300;z<155;z+=12){
    lump(town,pick([0x598087,0x709595,0x427881]),rand(269,290),-4,z,63,rand(17,41),rand(45,88));
    for(let j=0;j<10;j++){
      const h=rand(1.1,4.65);
      box(town,pick(facades),rand(233,244),h/2-.52,z+rand(-6,6),3.5,h,2.43);
    }
  }
  box(town,wood,164,.001,pierZ,26.1,.22,8.1);
  for(let i=0;i<65;i++)
    box(town,i%2?0xd0a575:0xc69462,151.2+i*.4,.11,pierZ,.389,.045,8.13);
  for(const side of [-1,1]) {
    for(let x=151;x<=177;x+=2){
      rod(town,iron,x,.05,pierZ+side*3.94,.089,1.98);
      rod(town,cream,x,1.04,pierZ+side*3.94,.117,.078);
    }
    for(const y of [.45,.97]) box(town,iron,164,y,pierZ+side*3.94,26,.062,.072);
  }
  for(const z of [28.2,35.8]){
    rod(town,0x126473,152,1.93,z,.13,3.86);
    block(152,z,.32,.32,4);
  }
  const arch=group(town,152,0,pierZ,-pi/2);
  lettering(arch,'1 MART VAPUR İSKELESİ','#0c556d','white',0,3.68,.08,8.18,.98);
  flag(town,175,3.7,pierZ+3.7);
  rod(town,iron,175,1.83,pierZ+3.7,.049,3.61);
}
function palm(x,z){
  const p=group(town,x,0,z,rand(0,tau));
  const height=rand(4.1,6.6);
  branch(p,0x926647,vec(0,0,0),vec(.25,height,0),.23);
  for(let i=0;i<13;i++){
    const crown=group(p,.25,height,0,i*2.4);
    const color=pick([0x297355,0x488943,0x75ac47]);
    const rise=rand(.12,1.22);
    branch(crown,color,vec(0,0,0),vec(1.49,rise,0),.19);
    const leaf=lump(crown,color,1.65,rise-.23,0,2.48,.28,.69);
    leaf.rotation.z=-.39;
  }
  block(x,z,.54,.54,6);
  shade(town,x,z,2.4,2.4);
}
function park(){
  for(let z=-185;z<59;z+=16) {
    for(const x of [124,138]) {
      if(Math.abs(z-bridgeZ)<9||Math.abs(z-pierZ)<8) continue;
      const w=x===124?6.1:9.8;
      box(town,0x8eaf54,x,.011,z,w,.022,13);
      if(x===124) tree(x,z,.81);
      else {
        palm(x+3,z+3.2);
        for(let i=0;i<11;i++) lump(town,pick(greens),x-3.6,.38,z-5+i,.98,.96,1.44);
      }
    }
    bench(144.3,z,1);
    lamp(144.25,z+3.6);
  }
  for(const z of [-32,-16,0,18,38,53]){
    palm(141.3,z);
    planter(135,z+2,3.6);
  }
  for(let z=-196;z<=59;z+=15) {
    if(Math.abs(z-bridgeZ)>7 && Math.abs(z-pierZ)>7) tree(114,z,.67);
  }
  for(const z of [-7,45]){
    const p=group(town,126,0,z);
    for(const x of [-2,2]) for(const v of [-3,3]) {
      box(p,wood,x,1.65,v,.15,3.3,.15);
      block(126+x,z+v,.2,.2,3.3);
    }
    for(const x of [-2,2]) box(p,wood,x,3.21,0,.19,.24,7.6);
    for(let i=-8;i<=8;i++) box(p,wood,0,3.45,i*.43,5.23,.24,.21);
    bench(126,z,1);
  }
  streetSign(120,11,-pi/2,'Nazmi Oğuz Parkı','1 Mart Vapur İskelesi');
  streetSign(143.5,28,-pi/2,'İzmit Körfezi','1 Mart Vapur İskelesi');
  streetSign(146.5,57.8,pi,'SEKAPARK','Harita (M) · Bölge seç');
  for(let x=118;x<=150;x+=2)rod(town,iron,x,.5,57.65,.05,1);
  for(const y of [.45,.97])box(town,iron,134,y,57.65,32,.07,.07);
}
function buildCoast(){
  for(const [from,to] of [[-204,-139],[-128,-103],[-93,-39],[23,65]]){
    const count=Math.ceil((to-from)/18);
    const size=(to-from)/count;
    for(let i=0;i<count;i++)
      tramBlock(32,from+(i+.5)*size,12,size-.16,rand(10,17),pick(facades));
  }
  for(const [z,d,name] of [[-13,29,'HALKEVİ GENÇLİK MERKEZİ'],[-49,19,'Üçcan Pişmaniye'],[-76,31,'Aras Kargo'],[37,22,'Kemal Çanta'],[-119,25,''],[-150,24,''],[-178,28,'']]){
    if(z===-13) halkevi();
    else tramBlock(65.6,z,12.2,d,rand(7,13),pick(facades),name);
  }
  tramway();
  buildBridge();
  park();
  gulf();
}
function launchBoat(x,z,ferry){
  const b=group(moving,x,0,z);
  b.userData.radius=ferry?15:9;
  if(ferry){
    soft(b,0x173b59,0,-.12,0,6.7,1.55,23);
    soft(b,white,0,.62,0,6.8,.72,22.9);
    for(let i=0;i<2;i++){
      const y=1.93+2.16*i;
      soft(b,white,0,y,0,5.86,2.15,18-i*3);
      box(b,0x107c94,0,y+1.04,0,6.28,.21,18.7-i*3);
      for(const side of [-1,1]){
        for(let j=-5+i;j<=5-i;j++)
          soft(b,0x244655,side*2.94,y+.12,j*1.43,.08,1.11,1.12);
        box(b,0x254459,0,y+.17,side*(9.03-i*1.5),4.6,1,.08);
      }
    }
    rod(b,iron,0,6.13,0,.079,3.1);
    box(b,white,0,7.24,0,2.6,.23,.38);
    for(const side of [-1,1]) rod(b,0xd28834,side*1.57,5.8,-4,.58,1.73);
  } else {
    soft(b,pick([0xd44828,0x197e9c,white]),0,-.31,0,2.77,1.16,7.48);
    box(b,cream,0,.235,0,2.52,.16,6.59);
    rod(b,iron,0,4,0,.053,8);
    const sail=new T.BufferGeometry();
    sail.setAttribute('position',new T.Float32BufferAttribute([0,1,0,0,7.9,0,0,1,3.17,0,1,-2.9,0,6.3,-.16,0,1,-.16],3));
    sail.setIndex([0,1,2,2,1,0,3,4,5,5,4,3]);
    sail.setAttribute('normal',new T.Float32BufferAttribute(Array(6).fill([-1,0,0]).flat(),3));
    shape(b,sail,cream,0,0,0,1,1,1);
  }
  boats.push({root:b,x,z,ferry});
}

class Tram {
  constructor(x,direction,offset){
    this.root=group(moving,x,0,-14);
    this.root.userData.radius=15;
    this.direction=direction;
    this.time=offset;
    this.doors=[];
    this.open=0;
    this.labels=[];
    const teal=0x08a1a6;
    const glass=0x183845;
    for(const offset of [-8,0,8]){
      const cab=group(this.root,0,0,offset);
      soft(cab,teal,0,.74,0,2.61,1.23,7.77);
      soft(cab,white,0,1.77,0,2.62,2.13,7.75);
      soft(cab,glass,0,1.94,0,2.66,1.52,7.78);
      box(cab,teal,0,2.85,0,2.59,.18,7.65);
      soft(cab,0x75868b,0,3.12,0,1.87,.44,4.1);
      for(const side of [-1,1]){
        for(const z of [-3.35,-2,-.92,.92,2,3.35])
          box(cab,0x53727a,side*1.333,1.92,z,.035,1.42,.073);
        box(cab,0x0b2632,side*1.336,1.51,0,.025,2.29,1.7);
        for(const sign of [-1,1]){
          const leaf=group(cab,side*1.367,0,.414*sign);
          box(leaf,teal,0,1.49,0,.06,2.35,.809);
          box(leaf,glass,side*.04,1.78,0,.041,1.56,.63);
          box(leaf,0xffd763,side*.051,.84,0,.029,.059,.64);
          this.doors.push({leaf,sign,side});
        }
        for(const z of [-2.65,2.65]) rod(cab,iron,side*.82,.35,z,.34,.21).rotation.z=pi/2;
      }
      if(offset!==8) box(cab,0x35464c,0,1.55,4,2.36,2.54,.4);
    }
    for(const side of [-1,1]){
      const end=group(this.root,0,0,side*11.84,side>0?0:pi);
      soft(end,teal,0,.71,0,2.6,1.18,1.22);
      soft(end,glass,0,1.91,0,2.59,1.91,1.13);
      for(const u of [-.91,.91]) soft(end,0xffefae,u,.8,.61,.44,.19,.066);
      box(end,0xc2eeeb,0,.41,.612,1.98,.061,.032);
      const label=lettering(scene,direction<0?'AKÇARAY • OTOGAR':'AKÇARAY • KURUÇEŞME','#102835','#fed374',x,2.44,0,2.34,.445);
      label.rotation.y=side>0?0:pi;
      this.labels.push({label,side});
    }
    branch(this.root,iron,vec(0,3.29,0),vec(0,4.1,1.7),.064,pole);
    branch(this.root,iron,vec(0,4.1,1.7),vec(0,5.04,0),.064,pole);
    box(this.root,iron,0,5.04,0,1.71,.068,.11);
    this.update(0);
  }
  positionAt(t){
    return World.tram(t,this.direction);
  }
  update(dt){
    const p=this.root.position;
    const sync=Online.transit()?.trams?.[this.direction>0?1:0];
    const next=sync??((this.time+dt)%50);
    const z=this.positionAt(next);
    const blocked=Math.abs(pos.x-p.x)<1.8 && Math.abs(pos.z-z)<13.6;
    if(sync!=null||!blocked){
      this.time=next;
      p.z=z;
    }
    this.open=clamp(Math.min(this.time,8-this.time)*1.8,0,1);
    for(const {leaf,sign,side} of this.doors) {
      if(side===this.direction) leaf.position.z=sign*(.414+.796*this.open);
    }
    for(const {label,side} of this.labels) label.position.z=p.z+side*12.42;
  }
}
function createSeasideLife(){
  launchBoat(181,32,true);
  launchBoat(174,-37,false);
  launchBoat(191,-92,false);
  launchBoat(166,5,false);
  for(let i=0;i<15;i++){
    const root=group(moving);
    const wings=[];
    lump(root,white,0,0,0,.18,.17,.49);
    for(const side of [-1,1]){
      const wing=group(root);
      lump(wing,white,side*.35,0,0,.83,.073,.23);
      lump(wing,iron,side*.744,0,0,.21,.052,.16);
      wings.push(wing);
    }
    gulls.push({root,wings,z:rand(-145,48),height:rand(3,11),phase:rand(0,tau)});
  }
}
function updateCoast(dt,t){
  water.material.uniforms.clock.value=t;
  scene.fog.density=(.017-.009*clamp((pos.x-80)/53,0,1))/HUD.viewRatio();
  for(const tram of trams) tram.update(dt);
  for(const vehicle of traffic){
    const p=vehicle.root.position;
    if(Online.active()){
     vehicle.initialZ??=64-traffic.indexOf(vehicle)*11.4;
     p.z=World.wrap(vehicle.initialZ+228+vehicle.direction*vehicle.speed*t,300)-228;
    }else p.z+=vehicle.direction*vehicle.speed*dt;
    if(p.z>72) p.z-=300;
    if(p.z< -228) p.z+=300;
    vehicle.shadow.position.set(p.x,.035,p.z);
  }
  for(const boat of boats){
    boat.root.position.y=.066*Math.sin(t*1.4+boat.z);
    boat.root.rotation.z=.027*Math.sin(t+boat.z);
    if(!boat.ferry) {
      boat.root.position.z=boat.z+Math.sin(t*.041+boat.x)*12;
      boat.root.rotation.y=.17*Math.cos(t*.19+boat.x);
    }
  }
  for(const g of gulls){
    const a=g.phase+t*.26;
    g.root.position.set(158+12*Math.sin(a),g.height+Math.sin(a*3),g.z+14*Math.cos(a));
    g.root.rotation.y=a+pi/2;
    g.wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.15+.42*Math.sin(t*5+g.phase)));
  }
}

