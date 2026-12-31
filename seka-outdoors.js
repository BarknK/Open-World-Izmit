'use strict';
// Local metres east/south. Referenced against the SEKA beach, stadiums and
// coastal piers in Google Maps satellite view. The beach path is from seka-plan.
const SekaOutdoors=(()=>{
 const beach=sekaWays.find(([k,p])=>k==='walk'&&p[0][0]===276.3&&p[0][1]===30.8)[1];
 const courts=[
  [260,-78,14,20,'#438c60','football'],[240,-65,10,17,'#bc6451','tennis'],
  [378,-46,14,10,'#4c8882','basket'],[405,-46,14,10,'#568b78','basket'],
  [372,6,16,8,'#ecd198','volley']
 ];
 const mounds=[[279,-15,30,30,7.2],[118,-35,9,7,1.46],[298,-54,12,6,1.06],
  [333,-36,15,10,1.83],[367,-24,9,11,1.48],[417,-29,11,9,1.63],
  [315,-38,5,5,.86],[352,-30,5.7,5,.78],[382,-28,4.7,6,.91]];
 function hill(x,z){
  if(x<109||x>428||z>15||z< -60)return .03;
  if(x>231&&x<237&&z> -25&&z< -20){
   const r=Math.max(0,1-((x-234)/2.05)**2-((z+22.5)/2.33)**2);
   return .03-.39*r*r;
  }
  let h=.03;
  for(let i=0;i<mounds.length;i++){
   const m=mounds[i],dx=(x-m[0])/m[2];
   if(Math.abs(dx)>=1)continue;
   const dz=(z-m[1])/m[3],r=1-dx*dx-dz*dz;
   if(r>0)h+=m[4]*SekaSpace.k*r*r;
  }
  return h;
 }
 // Use the same approach for the rendered planks, pedestrians and the map.
 // Angles advance out to sea from the ends of the winding beach promenade.
 const arcs=[[288.3,32,12,3.33,2.46,-1],[373.6,20.9,23.2,-.41,1.52,1]];
 const point=(a,t)=>[a[0]+a[2]*Math.cos(a[3]+t*a[5]),a[1]+a[2]*Math.sin(a[3]+t*a[5])];
 function onPier(x,z){
  if(x<274||x>399||z<10||z>46)return false;
  for(const a of arcs){
   const dx=x-a[0],dz=z-a[1],r=a[2];
   if(Math.abs(dx*dx+dz*dz-r*r)>2*r*1.14)continue;
   const t=((Math.atan2(dz,dx)-a[3])*a[5]+Math.PI*2)%(Math.PI*2);
   if(t<a[4])return true;
  }
  return false;
 }
 function setback(x){
  if(x<237||x>444)return 0;
  // Leave a green strip on the landward side of the sand.
  const pts=offsets;
  let i=1;while(pts[i][0]<x)i++;
  const a=pts[i-1],b=pts[i];
  return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 }
 const offsets=[[237,0],[260,6],[276,10],[295,13],[318,13],[337,16],[360,17],[381,17],[398,11],[420,9],[444,0]];
 function paint(c,mini,stroke){
  if(!mini)for(const [x,z,w,d] of mounds){
   c.save();c.translate(x,z);c.scale(w,d);
   const g=c.createRadialGradient(-.3,-.28,.05,0,0,1);
   g.addColorStop(0,'#b9cb65');g.addColorStop(.68,'#73a44e');g.addColorStop(1,'#89af5600');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  c.fillStyle='#e8c690';c.beginPath();
  for(const [x,z] of beach)c.lineTo(x,z);
  c.lineTo(395.4,55);c.lineTo(276.3,55);c.fill();
  stroke(beach,2.65,'#b49973');stroke(beach,2.28,'#f3e4bf');
 }
 function mapPiers(stroke){
  for(const a of arcs)stroke(Array.from({length:28},(_,i)=>point(a,a[4]*i/27)),2.8,'#bf9062');
 }
 // The far shore uses a single vertex-coloured mesh, with no shadows or updates.
 function oppositeBank(p,edge){
  const xyz=[],rgb=[],ids=[];
  function quad(x,y,z,u,v,h,color,base=-1){
   const i=xyz.length/3;
   xyz.push(x,base,z,u,base,h,u,v,h,x,y,z);
   for(let k=0;k<4;k++)rgb.push(color.r,color.g,color.b);
   ids.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(let j=0;j<2;j++){
   const col=new T.Color(j?0x356261:0x46647c);
   function top(x){
    return (j?8:15)+3.6*Math.sin(x*.051)+2.55*Math.sin(x*.119+j)+1.13*Math.sin(x*.38)+1.26*Math.cos(x*1.09);
   }
   for(let x=-220;x<1030;x+=3){
    const z=edge(x)+144-j*25;
    quad(x,top(x),z,x+3,top(x+3),edge(x+3)+144-j*25,col);
   }
  }
  const palette=[0xcba77a,0x97a5ab,0xc97558,0xab9a82,0xfad7ae].map(c=>new T.Color(c));
  const windows=new T.Color(0x526576),roof=new T.Color(0x994939);
  for(let j=0;j<293;j++){
   const x=j*3.85-131,z=edge(x)+112+2*Math.cos(j);
   if(Math.sin(j*.19)<-.42)continue;
   const h=1.82+3.11*(1+Math.sin(j*76.1))*.5+(j%31===3?3:0);
   quad(x,h,z,x+3.87,h,z,palette[j%5]);
   quad(x,h+.19,z-.03,x+3.87,h+.19,z-.03,roof,h-.07);
   if(!lowPower)for(let y=h-.65;y>.54;y-=1.13)quad(x+.39,y,z-.08,x+3.51,y,z-.08,windows,y-.32);
   if(j%23===0)quad(x+.45,h+3,z-.1,x+.7,h+3,z-.1,palette[4]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(ids);
  p.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 }
 function build({p,furnishing,solid,rim,edge,shadeAt,text}){
  oppositeBank(p,edge);
  const steel=0x26434a,teal=0x167678,ivory=0xfff2d2,orange=0xe77c35;
  const inks=new Map();
  function lining(kind,w,d){
   if(inks.has(kind))return inks.get(kind);
   const tex=texture(lowPower?256:512,lowPower?256:512,(c,W,H)=>{
    c.scale(W/w,H/d);c.translate(w/2,d/2);
    c.lineWidth=.091;c.strokeStyle='#fffde6';c.lineCap='round';
    const line=(x,z,u,v)=>{c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke()};
    const circle=(x,z,r,start=0,end=tau)=>{c.beginPath();c.arc(x,z,r,start,end);c.stroke()};
    const a=w/2-.48,b=d/2-.48;
    c.strokeRect(-a,-b,a*2,b*2);
    if(kind==='football'){
     for(let i=0;i<10;i+=2){c.fillStyle='#acdb802e';c.fillRect(-a,-b+2*b*i/10,2*a,b/5);}
     line(-a,0,a,0);circle(0,0,2.14);
     for(const s of [-1,1]){
      c.strokeRect(-4.4,s*b,8.8,-s*3.3);c.strokeRect(-2.2,s*b,4.4,-s*1.4);
      circle(0,s*(b-2.4),.09);
     }
    }else if(kind==='tennis'){
     c.fillStyle='#526e78';c.fillRect(-a,-b,2*a,2*b);
     c.strokeRect(-a+.8,-b,2*a-1.6,2*b);
     c.strokeRect(-a+.8,-4.63,2*a-1.6,9.26);line(0,-4.63,0,4.63);
    }else{
     line(0,-b,0,b);circle(0,0,1.18);
     for(const s of [-1,1]){
      const u=s*(a-2.88);
      c.fillStyle='#ca7044';c.fillRect(s*a,-1.42,-s*2.88,2.84);
      c.strokeRect(s*a,-1.42,-s*2.88,2.84);circle(u,0,1.12);
      circle(s*(a-.62),0,3.96,s<0?-pi/2:pi/2,s<0?pi/2:pi*1.5);
     }
    }
   });
   inks.set(kind,tex);return tex;
  }
  // A cutout net uses a single textured plane instead of hundreds of strands.
  let meshTex;
  // Collect the cutout fence panels by court. One material and one draw per court.
  const wireGroups=new Map();
  function net(q,x,y,z,w,h,yaw=0,wire=false){
   if(!meshTex)meshTex=texture(512,128,c=>{
    c.strokeStyle='#f7f0d9';c.lineWidth=1.8;c.beginPath();
    for(let i=0;i<=512;i+=10){c.moveTo(i,0);c.lineTo(i,128);}
    for(let i=0;i<=128;i+=10){c.moveTo(0,i);c.lineTo(512,i);}
    c.stroke();
   });
   if(wire){
    const zone=q.position.x<300?0:1;
    if(!wireGroups.has(zone))wireGroups.set(zone,{xyz:[],uv:[],index:[]});
    const {xyz,uv,index}=wireGroups.get(zone),i=xyz.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     const local=vec(x+(a-.5)*w,y+(b-.5)*h,z).applyQuaternion(q.quaternion).add(q.position);
     xyz.push(local.x,local.y,local.z);uv.push(a,b);
    }
    index.push(i,i+1,i+2,i,i+2,i+3);return;
   }
   const mesh=panel(q,meshTex,x,y,z,w,h);
   mesh.rotation.y=yaw;mesh.material.alphaTest=.36;
  }
  function fence(x,z,w,h,alongZ){
   // Identical visual and collision spans. Leave real entrances on each side.
   const q=group(p,x,0,z,alongZ?pi/2:0),n=Math.ceil(w/2.8);
   solid(x,z,alongZ?.1:w,alongZ?w:.1,h);
   for(let j=0;j<=n;j++)box(q,steel,w*(j/n-.5),h/2,0,.092,h,.092);
   for(const y of [.21,h-.08])box(q,teal,0,y,0,w,.104,.079);
   net(q,0,h/2,0,w,h-.2,0,true);
  }
  for(const [x,z,w,d,col,kind] of courts){
   const a=w/2,b=d/2;
   if(kind!=='volley'){
    const mark=panel(p,lining(kind,w,d),x,.057,z,w,d,true);
    mark.material.alphaTest=.32;
   }
   shadeAt(x,z,w*.68,d*.69,.08);
   for(const s of [-1,1]){
    if(kind==='basket'){
     const u=x+s*(a-.33);
     box(p,steel,u,1.48,z,.16,2.93,.18);solid(u,z,.2,.2,3);
     box(p,steel,u-s*.44,2.89,z,.95,.14,.14);
     box(p,ivory,u-s*.9,3.09,z,.12,1.17,1.88);
     box(p,teal,u-s*.97,2.96,z,.04,.53,.79);
     box(p,ivory,u-s*1,2.96,z,.04,.44,.69);
     const hoop=u-1.29*s;
     shape(p,rim,0xd75725,hoop,2.76,z,.64,.64,.78).rotation.x=pi/2;
     for(let k=0;k<8;k++){
      const t=k*pi/4;
      branch(p,ivory,vec(hoop+.3*Math.cos(t),2.75,z+.3*Math.sin(t)),vec(hoop+.171*Math.cos(t),2.35,z+.171*Math.sin(t)),.014);
     }
     shape(p,rim,ivory,hoop,2.35,z,.36,.36,.35).rotation.x=pi/2;
     fence(x+s*(a+.23),z,d,2.25,true);
    }else if(kind==='football'){
     const v=z+s*(b-.46);
     for(const side of [-1,1]){
      box(p,ivory,x+side*1.72,1,v,.101,2,.12);solid(x+side*1.72,v,.12,.12,2);
      branch(p,ivory,vec(x+side*1.72,2,v),vec(x+side*1.72,0,v+s*.96),.041);
     }
     box(p,ivory,x,2,v,3.52,.11,.11);net(p,x,1,v+s*.91,3.43,1.94);
     solid(x,v+s*.91,3.44,.09,2);
    }
    if(kind==='football'||kind==='tennis'){
     fence(x,z+s*(b+1.1),w+1.2,3.8,false);
     for(const t of [-1,1])fence(x+s*(a+.6),z+t*(b*.5+1.18),b-.24,3,true);
    }
    if(kind==='volley'||kind==='tennis'){
     const sand=kind==='volley',h=sand?2.38:1.12;
     const u=x+(sand?0:s*(a-.21)),v=z+(sand?s*(b+.44):0);
     rod(p,sand?orange:steel,u,h/2,v,.076,h);solid(u,v,.15,.15,h);
     if(sand){
      box(p,ivory,x,.06,z+s*b,w,.025,.092);box(p,ivory,x+s*a,.06,z,.092,.025,d);
     }
     if(s>0){
      net(p,x,sand?1.86:.56,z,sand?d+.8:w-.46,sand?.92:1.02,sand?pi/2:0);
      box(p,ivory,x,h-.055,z,sand?.055:w-.46,.088,sand?d+.8:.055);
      solid(x,z,sand?.065:w-.46,sand?d+.8:.065,h);
     }
    }
   }
  }
  // Low bleachers along the pitch, service gates and twin floodlights.
  for(const [x,z] of [[251,-68],[269,-68],[269,-88],[251,-88],[392,-51],[392,-41]]){
   rod(p,steel,x,3.21,z,.097,6.42);solid(x,z,.2,.2,6.6);
   for(const s of [-1,1]){
    box(p,steel,x+s*.38,6.32,z,.72,.43,.3);
    box(p,0xffedcb,x+s*.38,6.29,z+.144,.62,.31,.08).rotation.x=.19;
   }
  }
  for(const [x,z] of [[378,-39.1],[405,-39.1],[240,-54.1]]){
   const q=group(p,x,0,z);
   shadeAt(x,z,4,1.88,.29);
   for(let r=0;r<2;r++){
    box(q,steel,0,.41+r*.44,.62*r,6.14,.17,.61);
    for(let j=-4;j<=4;j++)box(q,(j+r)%3?teal:orange,j*.66,.54+.44*r,.62*r,.58,.104,.49);
    for(const s of [-1,1])box(q,steel,2.72*s,.21+.21*r,.62*r,.14,.42+.44*r,.43);
   }
   solid(x,z+.3,6.14,1.27,1);
  }
  for(const [x,z,name] of [[240,-55.18,'TENİS'],[260,-66.78,'FUTBOL'],[373,-40.61,'BASKETBOL'],[410,-40.61,'BASKETBOL']]){
   const y=name==='BASKETBOL'?1.43:2.6;
   for(const s of [-1,1])box(p,steel,x+s*1.52,y/2,z,.078,y,.078);
   box(p,teal,x,y,z,3.65,.66,.123);
   text(p,name,x,y,z+.071,3.46,.55,'#165961');
   solid(x,z,3.65,.13,y);
  }
  // Fenced returns leave a gap on both sidelines for pedestrians.
  for(const [x,z,w,d,,kind] of courts){
   if(kind==='tennis'){
    for(const s of [-1,1]){
     fence(x,z+s*8.73,10.6,3.12,false);
     for(const j of [-1,1])fence(x+s*5.27,z+j*4.92,7.56,2.84,true);
    }
    // Umpire's chair, ladder and high seat.
    const u=x-5.94;
    for(const s of [-1,1]){
     box(p,steel,u,1,z+s*.44,.064,2.08,.058).rotation.z=-.33;
     box(p,steel,u+.3,1,z+s*.44,.065,2,.066);
    }
    for(let j=0;j<6;j++)box(p,steel,u-.31+j*.11,.19+j*.31,z,.11,.06,.95);
    box(p,teal,u+.26,2.07,z,.72,.13,1);solid(u,z,1.05,1,2.2);
   }else if(kind==='basket'){
    for(const s of [-1,1]){
     for(const j of [-1,1])fence(x+j*5.24,z+s*5.24,3.52,2.25,false);
     box(p,teal,x+s*(w/2-.33),.79,z,.37,1.5,.37);
    }
   }else if(kind==='football'){
    for(const s of [-1,1]){
     for(const j of [-1,1]){
      const u=x+s*6.36,v=z+j*9.29;
      box(p,ivory,u,.77,v,.046,1.54,.046);
      box(p,orange,u+s*.22,1.41,v,.46,.33,.032);
     }
     // Touchline shelters with clear side panels.
     const a=group(p,x+s*9.51,0,z,-s*pi/2);
     box(a,steel,0,2.34,0,6.23,.16,1.42).rotation.x=.08;
     for(const j of [-1,1])box(a,steel,j*2.91,1.15,-.47,.09,2.3,.09);
     for(let j=-3;j<=3;j++){
      box(a,teal,j*.75,.48,0,.67,.17,.58);
      box(a,teal,j*.75,.86,-.28,.67,.8,.11);
     }
     solid(x+s*9.51,z,1.29,6.15,2.4);
    }
   }
  }
  for(const {xyz,uv,index} of wireGroups.values()){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
   p.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:meshTex,color:0x547878,side:T.DoubleSide,alphaTest:.61})));
  }
  // Low coping around the moulded depression on the east side.
  for(let i=0;i<24;i++){
   const a=tau*i/24;
   box(p,steel,234+2.08*Math.cos(a),.067,-22.5+2.35*Math.sin(a),.086,.09,.63).rotation.y=-a;
  }
  for(let i=0;i<4;i++)box(p,0x94a3a6,227.46,.14+i*.12,-12.48+i*.5,1.58,.24+i*.24,.51);
  solid(227.46,-11.73,1.58,2,.97);
  for(const z of [-12.86,-10.54])box(p,steel,226.63,.63+(z+12.86)*.18,z,.083,1.17,.084);
  box(p,orange,226.63,1.4,-11.7,.1,.1,2.66).rotation.x=-.18;
  // Low plantings, kept outside the spiral and the kite line.
  for(const [u,v] of [[309,-41],[319,-34],[351,-37],[384,-35]]){
   for(let j=0;j<5;j++){
    const a=u+j*1.06,b=v+Math.sin(j)*.56;
    lump(p,j%2?0x719246:0x54793c,a,hill(a,b)+.32,b,1.56,.99,1.39);
   }
  }
  // Trim and park graphics on the broad ramp faces.
  for(const s of [-1,1]){
   const z=-17+12.17*s;
   for(let k=-5;k<=5;k++)box(p,k%3===0?orange:teal,231+k*.72,1,z,.41,1.91,.035).rotation.z=-.38;
  }
  text(p,'İZMİT   /   SKATE PARK',231,1.07,-4.78,6.8,.82,'#18474f');
  // Opposing curved timber piers with a clear centre lane and marker lights.
  for(const arc of arcs){
   const n=Math.ceil(arc[2]*arc[4]/1.32);
   for(let j=0;j<n;j++){
    const [x,z]=point(arc,j*arc[4]/n),[u,v]=point(arc,(j+1)*arc[4]/n);
    const len=Math.hypot(u-x,v-z),q=group(p,(u+x)/2,0,(v+z)/2,-Math.atan2(v-z,u-x));
    box(q,0x704631,0,-.18,0,len+.18,.39,2.86);
    for(let i=0;i<3;i++)box(q,(j+i)%2?0xbd8754:0xc99463,(i-1)*len/3,.03,0,len/3+.037,.048,2.83);
    for(const s of [-1,1]){
     box(q,steel,0,1.03,s*1.34,len+.18,.078,.084);
     box(q,steel,0,.49,s*1.34,len+.18,.043,.043);
     box(q,steel,0,.19,s*1.34,.088,1.75,.088);
     if(j%5===0){
      box(q,0x785639,0,.17,s*1.32,.19,1.87,.19);
      box(q,0xffdf90,0,1.17,s*1.32,.184,.14,.184);
      box(q,steel,0,1.26,s*1.32,.23,.06,.23);
     }
    }
   }
  }
  // Compact lifebuoy stations beside the two pier approaches.
  for(const [x,z] of [[280,29],[392,11]]){
   const q=furnishing(x,z);
   box(q,steel,0,.76,0,.1,1.46,.11);
   box(q,teal,0,1.59,0,1.13,.24,.12);
   for(const s of [-1,1]){
    shape(q,rim,0xef5526,0,.92,s*.16,.91,.91,1.82);
    for(let j=0;j<4;j++){
     const a=pi*.25+j*pi*.5;
     box(q,ivory,.435*Math.sin(a),.92+.435*Math.cos(a),s*.16,.15,.115,.188).rotation.z=-a;
    }
   }
   solid(x,z,.92/SekaSpace.k,.34/SekaSpace.k,1.69);shadeAt(x,z,.86/SekaSpace.k,.68/SekaSpace.k);
  }
  // Revetment in the intertidal band. Reuse the existing rock geometry.
  for(let i=0;i<225;i++){
   const x=246+.82*i,z=edge(x),a=Math.sin(i*149.32);
   if(Math.abs(x-276)<2.25||Math.abs(x-395)<2.25)continue;
   lump(p,[0x9e957f,0x8c8a7d,0xa49f8b,0x687574][i%4],x,-.31,z+.27+.22*a,1.53,.77+.26*a,1.43+.38*a);
  }
  for(const [x,z] of [[504,10],[538,16],[538,21]]){
   box(p,0x76523f,x,2.75,z,4.53,.157,4.82);
   for(const s of [-1,1]){
    for(const t of [-1,1])box(p,steel,x+s*2.03,1.4,z+t*2.14,.1,2.8,.1);
    box(p,ivory,x,3.17,z+s*1.19,4.76,.126,2.57).rotation.x=s*.305;
    box(p,0xaa6842,x+s*1.83,.53,z,.49,.15,3.7);
    for(const t of [-1,1])box(p,steel,x+s*1.83,.25,z+t*1.42,.42,.5,.14);
    solid(x+s*1.87,z,.56,4.36,1);
   }
  }
  // A fabric shelter at the hilltop, matching the spiral's inner landing.
  const y=hill(279,-15);
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=279+s*2.21,v=-15+t*2.2;
   rod(p,steel,u,y+1.34,v,.064,3.18);solid(u,v,.13,.13,10);
  }
  shape(p,cone,ivory,279,y+3.16,-15,6.96,1.28,6.96);
  rod(p,orange,279,y+3.89,-15,.073,.38);
  // Banked skate ramps, coping, central grind rail and sloped funbox.
  for(const s of [-1,1]){
   const z=-17+s*11;
   box(p,steel,231,.97,z,9,1.9,2.3);
   box(p,0xb3c3bb,231,1.94,z,9,.11,2.35);
   for(let j=0;j<7;j++){
    const a=(j+.5)*pi/14;
    box(p,j===6?teal:0x8dabb1,231,2.01-1.96*Math.cos(a),z-s*(3.1-1.96*Math.sin(a)),9,.114,.467).rotation.x=-s*a;
   }
   box(p,orange,231,1.99,z-s*1.13,9,.092,.092);
   for(const u of [-4,0,4])box(p,steel,231+u,2.43,z+s,.086,.95,.086);
   box(p,steel,231,2.9,z+s,8.17,.08,.08);
   solid(231,z-s,9,4.3,2.1);
   box(p,0x9fb7b9,229,.41,-17+s*2.06,3.1,.13,2.56).rotation.x=s*.32;
   box(p,steel,234,.33,-17+2*s,.08,.66,.08);
  }
  box(p,teal,229,.403,-17,3.11,.81,1.86);solid(229,-17,3.1,6.52,.85);
  box(p,orange,234,.69,-17,.1,.12,4.66);solid(234,-17,.1,4.66,.7);
  text(p,'SEKA   •   İZMİT',231,1.07,-26.83,5.6,.76,'#18474f');
 }
 return {hill,onPier,paint,mapPiers,courts,build,setback};
})();
