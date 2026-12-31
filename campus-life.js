'use strict';

function campusLandmarks({scene,poles,part,board,alt,obstacle,buildings,roadClear,allowed,noise}){
 const bronze=0x99593b,stone=0xeee3ca,steel=0x243b41,oak=0xad673d;
 const column=new T.CylinderGeometry(.5,.5,1,14);
 const crown=new T.DodecahedronGeometry(.5,0);
 function flagpole(x,z,h){
  const y=alt(x,z);
  const mast=part(x,y+h*.5,z,.108,h,.108,0xd6dcdb,0,column);
  const flag=new T.Mesh(new T.PlaneGeometry(2.55,1.7),new T.MeshBasicMaterial({map:flagMap,side:T.DoubleSide}));
  flag.position.set(x+1.27,y+h-1,z);scene.add(flag);
  poles.register(x,y,z,[mast],flag);
 }
 function garden(x,z,length,angle){
  const dx=Math.cos(angle),dz=-Math.sin(angle);
  const y=alt(x,z);
  part(x,y+.07,z,length,.36,1.18,0xb9aba0,angle);
  part(x,y+.28,z,length-.18,.09,1,0x574334,angle);
  for(let j=0;j<length*5;j++){
   const l=noise()*(length-.36)-length/2+.18,v=noise()*.74-.37;
   const px=x+dx*l-dz*v,pz=z+dz*l+dx*v;
   part(px,y+.4,pz,.47,.33,.48,j%2?0x507443:0x789240,angle,crown);
   part(px,y+.54+noise()*.13,pz,.19,.15,.18,[0xe16354,0xffca50,0xffebd2,0xb678af][j%4],angle,crown);
  }
 }
 // Two traffic lanes and the pedestrian checkpoint share a continuous canopy.
 function gates(part,alt,obstacle,board){
 for(const x of [47,109])flagpole(x*S,-.5*S,9);
 // Central roundabout with a low pool, a tiered stone bowl and water jets.
 const centerY=alt(64,27.4);
 for(const [w,h,y,color] of [[14,.72,.05,0xb6aa96],[13.6,.22,.47,stone],[13,.1,.6,0x54adbc],[3.8,.75,.9,0xddd3bc],[1.3,1.8,1.54,stone],[4.2,.22,2.36,0xdad7c4],[3.99,.1,2.52,0x5dabb9]])
  part(64,centerY+y,27.4,w,h,w,color,0,column);
 const fountain=new T.Group();
 scene.add(fountain);
 const water=new T.MeshStandardMaterial({color:0xaddfee,roughness:.19,transparent:true,opacity:.72});
 for(let j=0;j<18;j++){
  const a=j*tau/18;
  const jet=new T.QuadraticBezierCurve3(vec(2,2.51,0),vec(4,3.43,0),vec(5.55,.57,0));
  const stream=new T.Mesh(new T.TubeGeometry(jet,14,.044,5,false),water);
  stream.scale.set(S,1,S);stream.position.set(64*S,centerY,27.4*S);stream.rotation.y=a;fountain.add(stream);
  part(64+5.55*Math.cos(a),centerY+.669,27.4-5.55*Math.sin(a),.61,.1,.41,0xc7ece8,a,crown);
 }
 obstacle(64,27.4,14,14,0,'round',5.8*S);

 }
 const S=Umuttepe.scale;
 gates((x,y,z,w,h,d,...rest)=>part(x*S,y,z*S,w*S,h,d*S,...rest),
  (x,z)=>alt(x*S,z*S),(x,z,w,d,...rest)=>obstacle(x*S,z*S,w*S,d*S,...rest),
  (text,x,y,z,w,...rest)=>board(text,x*S,y,z*S,w*S,...rest));
 // The A entrance has a brick tower with an oculus and a sweeping
 // concrete name wall. B is a glazed pedestrian pavilion. In the game
 // both openings stay traversable, including the accessible side paths.
 const logo=(c,x,y,r)=>{
  c.save();c.translate(x,y);c.scale(r,r);
  for(const [radius,color] of [[1,'#dee5de'],[.94,'#28584a'],[.89,'#f5f8ed'],[.68,'#136546']]){
   c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,tau);c.fill();
  }
  c.fillStyle='#edf4d8';c.fillRect(-.49,-.09,.98,.09);
  for(const u of [-.36,0,.36]){
   c.fillRect(u-.045,-.28,.09,.56);
   for(const v of [-.29,.29]){c.beginPath();c.arc(u,v,.097,0,tau);c.fill();}
  }
  c.fillStyle='#183949';c.font='bold .145px Arial';c.textAlign='center';
  for(const [str,dir] of [['KOCAELİ ÜNİVERSİTESİ',1],['1992',-1]]){
   for(let j=0;j<str.length;j++){
    c.save();c.rotate((j-(str.length-1)/2)*.16*dir);
    c.fillText(str[j],0,dir>0?-.735:.846);c.restore();
   }
  }
  c.restore();
 };
 function sign(x,y,z,w,h,yaw,letter){
  const map=texture(1536,192,(c,w,h)=>{
   if(letter==='wall'){
    c.fillStyle='#ede7d8';c.font='bold 50px Arial';c.textAlign='center';
    c.fillText('T.C.',825,53);
    c.font='bold 92px Arial';c.fillText('K O C A E L İ   Ü N İ V E R S İ T E S İ',848,152,1240);
    logo(c,111,100,78);return;
   }
   c.fillStyle='#192833';c.fillRect(0,0,w,h);logo(c,525,96,80);
   c.fillStyle='#f3f2e8';c.textAlign='center';c.font='bold 72px Arial';
   c.fillText('KOCAELİ',864,83);c.fillText('ÜNİVERSİTESİ',864,161);
   for(const u of [46,1306]){
    c.font='150px Arial';c.textAlign='left';c.fillText(letter,u,147);
    c.font='bold 32px Arial';c.fillText('KAPISI',u+103,145);
   }
  });
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.35}));
  panel.position.set(x,y,z);panel.rotation.y=yaw;scene.add(panel);
 }
 function gateway(gate){
  const A=gate.letter==='A',B=gate.letter==='B',D=gate.letter==='D';
  const [ax,az]=gate.posts[0],[bx,bz]=gate.posts[2],x=(ax+bx)/2,z=(az+bz)/2;
  const angle=-Math.atan2(bz-az,bx-ax),sn=Math.sin(angle),cs=Math.cos(angle);
  const at=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];
  const span=Math.hypot(bx-ax,bz-az),half=span/2;
  const ground=Math.max(...gate.posts.map(p=>alt(...p))),roof=ground+(B?3.68:D?4.28:4.78);
  const deep=B?4.68:D?2.99:3.17,trim=0xc3c6bb,glass=0x507886,coal=0x25333a;
  function box(u,h,v,w,t,d,color,g,tilt){
   const [a,b]=at(u,v);part(a,h,b,w,t,d,color,angle,g,tilt);
  }
  for(const [a,b] of gate.posts){
   const u=(a-x)*cs-(b-z)*sn,base=alt(a,b),mid=Math.abs(u)<1;
   const w=mid?(A?1.16:1.65):B?.74:1.04,d=B?(mid?4.75:deep*2-.65):4.54;
   obstacle(a,b,w,d,angle);
   box(u,base-.07,0,w,.85,d,0xb3afa6);
   box(u,base+.61,0,w-.1,.61,d-.17,A?bronze:coal);
   box(u,base+1.69,0,w-.15,1.62,d-.21,glass);
   box(u,base+2.57,0,w,.17,d,trim);
   for(const side of [-1,1]){
    for(let i=-2;i<=2;i++)box(u+side*(w/2-.06),base+1.69,i*(d-.2)/4,.095,1.67,.105,coal);
    box(u,(base+roof)/2,side*(d/2-.24),w-.06,roof-base,.37,coal);
    const end=side*(d/2-.028);
    box(u,base+1.66,end,w-.2,1.46,.073,0x618896);
    box(u,base+2.22,end+side*.042,w-.18,.18,.04,0x88a7ac);
    box(u,base+1.66,end+side*.054,.055,1.46,.044,coal);
    box(u,base+.94,end,w+.04,.095,.21,trim);
    box(u,base+.65,end,w-.18,.38,.085,mid?bronze:steel);
    if(!B){
     box(u,base+3.32,end,w-.16,.43,.152,0x111d23);
     for(const j of [-1,0,1])box(u+j*.13,base+3.35-.106*Math.abs(j),end+side*.09,.13,.135,.04,0x8cee91);
    }
    if(B&&!mid){
     for(let i=0;i<3;i++)box(u,base+.12*i,side*(deep+i*.23),w+.21,.21,.26,0xbab3a8);
     box(u,base+.61,side*deep,w+.06,.11,.12,steel);
    }
   }
   if(mid)board('GÜVENLİK',a-sn*d/2,base+2.84,b-cs*d/2,w+.13,angle+pi,'#172b39','#fff',.35);
  }
  const thickness=A?.35:B?1.56:1.13;
  box(0,roof,0,span+1.06,.23,2*deep,trim);
  for(let i=0;i<13;i++)box((i-6)*span/13,roof-.16,0,.078,.16,2*deep,coal);
  for(const side of [-1,1]){
   box(0,roof+thickness/2-.13,side*deep,span+1.32,thickness,.24,coal);
   box(0,roof+thickness-.12,side*deep,span+1.4,.067,.32,trim);
   for(const j of [-1,1])box(j*span*.245,roof-.26,side*deep*.64,1.68,.084,.38,0xffefc8);
   if(!A)sign(x+sn*side*(deep+.13),roof+thickness/2-.13,z+cs*side*(deep+.13),
    span+1.25,thickness,angle+(side<0?pi:0),gate.letter);
   if(B){
    // Glazed transoms, split into two bays on either side of the booth.
    for(const bay of [-1,1]){
     const center=bay*half*.5;
     box(center,roof-.41,side*(deep-.18),half-.41,.49,.095,0x7696a0);
     for(let j=-2;j<=2;j++)box(center+j*half/5,roof-.41,side*(deep-.18),.056,.53,.145,coal);
     box(center,roof-.684,side*(deep-.18),half-.41,.067,.16,coal);
    }
    box(side*half,roof+.56,0,.94,1.49,deep*2,coal);
    for(let j=-3;j<=3;j++)box(side*half,roof+.62,j*1.28,.986,1.31,.05,0x566167);
   }
  }
  if(B){
   for(const s of [-1,1]){
    const u=s*(half-.32),v=-deep-.74,y=alt(...at(u,v));
    for(let i=0;i<4;i++)box(u,y+.51,v+i*.55,.068,1.14,.068,steel);
    for(const h of [.45,.79,1.06])box(u,y+h,v+.8,.07,.064,1.68,steel);
    obstacle(...at(u,v+.8),.08,1.68,angle);
   }
  }
  if(D){
   for(const s of [-1,1]){
    box(s*half,roof+.37,0,1.21,1.02,deep*2,bronze);
    box(s*half,roof+1,0,1.42,.17,deep*2+.36,trim);
    for(let j=0;j<4;j++)box(s*half,roof+.39,j*1.35-2,.1,1.07,.19,stone);
    // Low stone wing walls taper into the sloping verges.
    for(let j=0;j<5;j++){
     const u=s*(half+.97+j*.97),y=alt(...at(u,0)),h=1.33-j*.14;
     box(u,y+h/2-.22,0,1,h+.44,.68,0x927b66);
     box(u,y+h,0,1,.13,.78,stone);
     obstacle(...at(u,0),1,.68,angle);
    }
   }
  }
  if(!A)return;
  const u=half+1.96;
  obstacle(x+u,z,4.56,5.94);
  box(u,ground+1.29,0,4.33,3.38,5.54,0x233945);
  box(u,ground+3.12,0,4.57,.6,5.87,trim);
  box(u,ground+5.21,0,4.51,3.66,5.54,0x884737);
  for(let j=1;j<18;j++)for(const s of [-1,1])box(u,ground+3.37+j*.197,s*2.78,4.14,.015,.025,0x9e5942);
  box(u,ground+7.13,0,4.7,.22,5.94,coal);
  box(u,ground+7.61,0,4.36,.95,4.36,0x526477,new T.ConeGeometry(.68,1,4));
  for(const side of [-1,1]){
   for(const s of [-1,1]){
    box(u+side*2.18,ground+3.49,s*2.75,.78,8.26,.78,0xadb5b3,column);
    for(let j=1;j<=5;j++)box(u+side*2.18,ground+j*1.39,s*2.75,.82,.118,.82,coal,column);
   }
   for(let j=-2;j<=2;j++)box(u+j*.76,ground+1.29,side*2.79,.086,3.09,.095,0x738283);
   for(const [r,v,c] of [[2.33,2.795,stone],[2.1,2.872,coal],[1.93,2.93,0x18313e]])
    box(u,ground+5.25,side*v,r,.086,r,c,column,pi/2);
   board('A   KAPISI',x+u,ground+3.09,z+side*2.95,3.12,side<0?pi:0,'#cbc9be','#1c313c',.55);
  }
  // Return the sign wall into the perimeter on its eastern end.
  for(let j=0;j<18;j++){
   const a=Math.max(0,j-12)*.123,px=x+u+2.68+j*.83-.07*Math.max(0,j-13)**2,pz=z-1.45+Math.max(0,j-12)**2*.056;
   part(px,ground+1.86,pz,.85,6.6,.6,0xaea79a,-a);
   part(px,ground+5.17,pz,.88,.13,.69,0xcec5b2,-a);
   obstacle(px,pz,.85,.6,-a);
   if(j%2===0)part(px,alt(px,pz-1)+.67,pz-1.17,1.55,2.06,1.43,0x456a36,0,crown);
  }
  sign(x+u+8.01,ground+3.63,z-1.77,9.5,1.57,pi,'wall');
 }
 // Use a median post only where the two lanes are far enough apart.
 for(const {gate} of buildings){
  if(!gate)continue;
  if(gate.letter!=='C'){gateway(gate);continue;}
  const left=gate.posts[0],right=gate.posts.at(-1);
  const x=(left[0]+right[0])/2,z=(left[1]+right[1])/2;
  const dx=right[0]-left[0],dz=right[1]-left[1],span=Math.hypot(dx,dz);
  const angle=-Math.atan2(dz,dx),nx=-dz/span,nz=dx/span;
  const y=Math.max(...gate.posts.map(p=>alt(...p)))+4.42;
  for(const [a,c] of gate.posts){
   const base=alt(a,c);
   part(a,(base+y)/2-.16,c,.72,y-base+.32,3.5,steel,angle);
   for(const s of [-1,1]){
    part(a+s*nx*2,base+.22,c+s*nz*2,.89,.49,1.06,0xbeb6a4,angle);
    part(a+s*nx*1.79,base+1,c+s*nz*1.79,.54,.18,.08,0xefbd51,angle);
   }
   obstacle(a,c,.79,5.1,angle);
  }
  part(x,y,z,span+1.1,1.2,5.05,steel,angle);
  part(x,y+.66,z,span+1.34,.14,5.28,0xb9bdb8,angle);
  for(const s of [-1,1]){
   board(gate.letter+' KAPISI   •   KOCAELİ ÜNİVERSİTESİ',x+s*nx*2.55,y,z+s*nz*2.55,
    span-.85,angle+(s<0?pi:0),'#20343e','#f7f5ee',.94);
   for(const side of [-1,1]){
    part(x+side*nz*span/4+nx*s*1.52,y-.63,z-side*nx*span/4+nz*s*1.52,1.13,.08,.4,0xffedbf,angle);
   }
  }
 }
 const focus=new Map([
  [298540231,['KÜTÜPHANE',0x485761,22]],
  [299033668,['ÖĞRENCİ YEMEKHANESİ',0x9a4939,10]],
  [299203729,['SOSYAL TESİSLER',0x86604a,17]],
  [299032569,['REKTÖRLÜK',0x595d64,16]],
  [299033352,['KÜLTÜR VE KONGRE MERKEZİ',0x8e5432,28]],
  [299203727,['BİLGİ İŞLEM',0x31605f,11]]
 ]);
 for(const b of buildings){
  if(!focus.has(b.id))continue;
  const [title,accent,spanWidth]=focus.get(b.id),width=spanWidth*.85;
  const [,x,z,nx,nz]=b.door,angle=Math.atan2(nx,nz);
  const y=alt(x,z),top=Math.max(...b.r[0].map(p=>alt(...p)))+b.h-y;
  const point=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
  function fit(u,h,v,w,height,d,color,geo){
   const [a,c]=point(u,v);part(a,y+h,c,w,height,d,color,angle,geo);
  }
  const library=b.id===298540231,dining=b.id===299033668;
  const glassTop=library?top-1:Math.min(top-.8,7.72);
  for(const side of [-1,1]){
   const span=width/2-2.17;
   const middle=side*(2.17+span*.5);
   fit(middle,glassTop/2,.38,span,glassTop,.22,steel);
   const bays=Math.ceil(span/1.57);
   for(let k=0;k<bays;k++){
    const u=side*(2.17+span*(k+.5)/bays);
    const floors=Math.ceil(glassTop/1.95);
    for(let f=0;f<floors;f++){
     fit(u,(f+.5)*glassTop/floors,.51,span/bays-.094,glassTop/floors-.085,.08,
      [0x304757,0x445d6e,0x4e7086,0x63899b,0x7699a5,0x88abb0][Math.min(5,f)]);
    }
   }
   for(const u of [side*2.22,side*(width*.5)]){
    fit(u,glassTop/2,.64,.43,glassTop+.35,.73,library?stone:accent);
    for(let h=.6;h<glassTop;h+=.88)fit(u,h,.65,.46,.079,.76,library?0xc0afa0:0xd5bda4);
   }
   const [a,c]=point(side*(width*.5+1.5),3.3);
   if(allowed(a,c)&&roadClear(a,c,1))garden(a,c,3.7,angle);
   if(side<0&&!dining)flagpole(...point(side*(width*.5-.88),2.53),7.82);
  }
  fit(0,glassTop+.32,.43,width+.85,.78,.94,stone);
  fit(0,glassTop+.76,.46,width+1.16,.15,1.17,accent);
  if(library){
   // The centre bay projects in two angled facets below the skylight.
   const lantern=new T.Mesh(new T.ConeGeometry(5.2,2.85,4),new T.MeshStandardMaterial({color:0x557a86,roughness:.25}));
   const [a,c]=point(0,-5);
   lantern.position.set(a,y+top+1.36,c);lantern.rotation.y=angle+pi/4;
   scene.add(lantern);
   for(const side of [-1,1]){
    const [a,c]=point(side*1.17,1.15);
    const tilt=angle+side*.36;
    part(a,y+glassTop/2+2.11,c,2.54,glassTop-4.18,.13,0x294657,tilt);
    for(let h=4.38;h<glassTop;h+=1.36)part(a,y+h,c,2.58,.091,.21,steel,tilt);
    part(a,y+glassTop+.21,c,2.62,.48,.33,stone,tilt);
   }
   fit(0,glassTop/2+2.11,1.63,.13,glassTop-4.18,.12,steel);
  }else if(dining){
   // Short facets follow the concave edge of Gençlik Meydanı.
   for(const edge of [19,22,23]){
    const [ax,az]=b.r[0][edge],[bx,bz]=b.r[0][(edge+1)%b.r[0].length];
    const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
    const a=Math.atan2(dz,-dx),count=Math.ceil(length/.55);
    for(let j=0;j<count;j++){
     const along=(j+.5)*length/count,px=ax+dx*along,pz=az+dz*along;
     const tone=j%2?0xffeaca:0xba4936;
     part(px+dz*1.09,y+3.14,pz-dx*1.09,length/count+.008,.15,2.2,tone,a);
     part(px+dz*2.14,y+2.99,pz-dx*2.14,length/count+.008,.31,.08,tone,a);
    }
    const px=(ax+bx)/2+dz*2,pz=(az+bz)/2-dx*2,grade=alt(px,pz);
    part(px,(grade+y+3.14)/2,pz,.19,3.2+y-grade,.19,stone,a,column);
   }
   for(let i=0;i<3;i++)fit(0,top+.18*i,.14-i*.33,width+2.6-i*.52,.23,1.25,0x9f5140);
  }else if(b.id===299033352||b.id===299032569){
   for(let j=-3;j<=3;j++){
    if(j===0)continue;
    fit(j*width/6,glassTop*.5,1.33,.53,glassTop,.53,stone,column);
   }
   fit(0,glassTop,1.19,width+1.07,.44,2.44,accent);
  }
  fit(0,1.38,.53,4.22,2.77,.38,steel);
  for(const s of [-1,1]){
   fit(s*.82,1.32,.78,1.56,2.46,.1,0x55798a);
   fit(s*.13,1.16,.9,.055,.91,.07,0xe1d0b2);
   fit(s*2.81,1.67,2.48,.24,3.34,.24,steel,column);
  }
  fit(0,3.41,1.69,7.14,.29,3.31,accent);
  fit(0,3.94,3.24,7.16,1,.19,steel);
  board(title,x+nx*3.36,y+3.95,z+nz*3.36,7.08,angle,'#20343d','#f7efd9',.95);
  for(let j=-3;j<=3;j++)fit(j,3.24,2.75,.49,.05,.34,0xffedbf);
  if(dining||library){
   for(const s of [-1,1])for(let j=0;j<(dining?1:3);j++){
    const [a,c]=point(s*(6.5+j*4.7),7.4);
    if(!allowed(a,c)||!roadClear(a,c,1.8))continue;
    const h=alt(a,c);
    part(a,h+.42,c,.102,.84,.102,steel,0,column);
    part(a,h+.83,c,1.69,.105,1.69,oak,0,column);
    part(a,h+1.83,c,.067,2.39,.067,steel,0,column);
    part(a,h+2.56,c,3.65,.65,3.65,j%2?0xdf9951:0x2b8983,0,cone);
   for(const k of [-1,1])part(a+k*.95,alt(a+k*.95,c)+.29,c,.55,.6,.55,bronze,0,column);
    obstacle(a,c,1.44,1.44);
   }
  }
 }
}


// The two directions of the campus ring follow separate mapped carriageways.
// Poles use the static scenery batches. Only struck instances move.
class CampusPoles {
 constructor(obstacle){
  this.items=[];
  this.falling=new Set();
  this.register=(x,y,z,parts,attachment,type=attachment?'flag':'lamp',existing=null)=>{
   const pole=existing||obstacle(x,z,parts[0][3],parts[0][5],0,'pole');
   const panels=[].concat(attachment||[]).map(mesh=>{
    mesh.updateMatrix();
    mesh.matrixAutoUpdate=false;
    return {mesh,start:mesh.matrix.clone()};
   });
   Object.assign(pole,{kind:'pole',type,id:World.firstPole+this.items.length,y,parts,panels});
   this.items.push(pole);
   for(const part of parts)part.movable=true;
   return pole;
  };
 }
 strike(p,dx,dz,age=0){
  if(p.broken)return;
  p.broken=true;
  p.age=age;
  p.at=null;
  p.axis=new T.Vector3(dz,0,-dx).normalize();
  p.origin=new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z);
  this.falling.add(p);
 }
 receive(h){
  const p=this.items[h.id-World.firstPole];
  if(!p||Math.hypot(p.x-h.x,p.z-h.z)>.15||p.lastHit===h.at)return;
  p.lastHit=h.at;
  const age=Math.max(0,Online.clock()-h.at);
  if(p.broken)p.age=Math.max(age,Math.min(p.age,1.6));
  else this.strike(p,h.dx,h.dz,age);
  p.at=h.at;
 }
 update(dt){
  if(!this.falling.size)return;
  const move=new T.Matrix4(),matrix=new T.Matrix4();
  for(const p of this.falling){
   p.age+=dt;
   const restore=(p.at!==null&&Online.active()?Online.clock()-p.at:p.age)>=World.poleLifetime;
   if(restore&&Math.hypot(pos.x-p.x,pos.z-p.z)<2.6)continue;
   if(restore){
    p.broken=false;
    this.falling.delete(p);
    move.identity();
   }else{
    if(p.hidden)continue;
    const t=Math.min(1,p.age/.52);
    const angle=1.55*(.36*t+.64*t*t);
    const scale=Math.min(1,Math.max(0,(1.65-p.age)/.45));
    p.hidden=scale===0;
    move.makeRotationAxis(p.axis,angle).scale(new T.Vector3(scale,scale,scale));
    move.setPosition(p.x,p.y+.13*t,p.z).multiply(p.origin);
   }
   if(restore)p.hidden=false;
   for(const {mesh,index,start} of p.parts){
    mesh.setMatrixAt(index,matrix.multiplyMatrices(move,start));
    mesh.instanceMatrix.needsUpdate=true;
   }
   for(const {mesh,start} of p.panels){
    mesh.matrix.multiplyMatrices(move,start);
    mesh.matrixWorldNeedsUpdate=true;
    mesh.visible=!p.hidden;
   }
  }
 }
}

class CampusDrive extends PlayerDrive {
 constructor(campus,parent,people){
  super(campus,people,{
   alt:Umuttepe.alt,
   clear:(x,z,angle,contacts)=>Umuttepe.carClear(World.carBox(x,z,angle),contacts),
   walkable:(x,z,r)=>Umuttepe.allowed(x,z,false,r),
   cameraClear:(x,z)=>Umuttepe.allowed(x,z,true),
   noEntry:p=>Umuttepe.bridge.on(p),
   fallback:Umuttepe.stop.go,
   poles:campus.userData.poles
  });
  const roads=Umuttepe.roads;
  this.streets=roads.filter(CampusTraffic.street);
  this.slots=CampusTraffic.build(T,World,KOUMAP,TrafficPlan);
  for(const [i,slot] of this.slots.entries()){
   const vehicle=car(i,parent,campus);
   this.traffic.push({...vehicle,slot,distance:slot.d});
  }
 }
 nearest(){
  const candidates=[];
  if(TransitWP07.near(pos))for(const z of [-20,-26,-14,-8]){
   candidates.push({x:59*Umuttepe.scale,z,angle:0,distance:-1,gate:true});
  }
  for(const [,points] of this.streets)for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b,length=Math.hypot(dx,dz);
   if(length<3.8)continue;
   const t=clamp(((pos.x-a)*dx+(pos.z-b)*dz)/(length*length),.07,.93);
   const x=a+dx*t,z=b+dz*t;
   const angle=Math.atan2(dx,dz);
   for(const shift of [0,-5,5,-10,10,-16,16]){
    if(t*length+shift<0||t*length+shift>length)continue;
    const a=x+shift*dx/length,b=z+shift*dz/length;
    candidates.push({x:a,z:b,angle,distance:Math.hypot(pos.x-a,pos.z-b)});
   }
  }
  const sorted=candidates.sort((a,b)=>a.distance-b.distance);
  let fallback;
  for(const start of sorted){
   const {x,z,angle}=start;
   if(!this.free(x,z,angle)||
      this.traffic.some(v=>v.ready&&Math.hypot(v.root.position.x-x,v.root.position.z-z)<6))continue;
   const heading=angle+(!start.gate&&Math.cos(angle-yaw)>0?pi:0);
   fallback??={...start,angle:heading};
   for(const a of [heading,heading+pi]){
    const free=Array.from({length:25},(_,i)=>(i+1)*.4).every(d=>{
     const px=x+d*Math.sin(a),pz=z+d*Math.cos(a);
     return this.free(px,pz,a,1);
    });
    if(free)return {...start,angle:a};
   }
   if(start.distance>Math.max(40,fallback.distance+25))break;
  }
  return fallback;
 }
 animate(dt){
  this.poles.update(dt);
  const shared=Online.traffic()?.ring;
  if(!shared)CampusTraffic.advance(this.slots,dt,(p,old)=>{
   const x=pos.x-p.x,z=pos.z-p.z,gap=Math.hypot(x,z);
   if(!old&&gap<5)return true;
   if(gap<(this.driving?5.3:3.2)&&Math.abs(x*p.dir.z-z*p.dir.x)<(this.driving?2.1:1.32)&&
     x*p.dir.x+z*p.dir.z>0&&!Umuttepe.bridge.on(pos))return true;
   if(old&&this.driving&&gap<5&&World.blockedByCar(World.carBox(p.x,p.z,p.angle),
    World.carBox(pos.x,pos.z,this.heading),World.carBox(old.x,old.z,old.angle)))return true;
   return gap<85&&!!this.pedestrianAt(p.x,p.z,p.angle,1);
  });
  for(const [index,vehicle] of this.traffic.entries()){
   const {slot}=vehicle,{length}=slot;
   let d=slot.d;
   if(Number.isFinite(shared?.[index])){
    const delta=World.wrap(shared[index]-vehicle.distance+length/2,length)-length/2;
    d=World.wrap(vehicle.distance+delta*(Math.abs(delta)>3?1:1-Math.exp(-19*dt)),length);
   }
   const p=shared?CampusTraffic.sample(slot,d):slot.p;
   if(!p){
    vehicle.ready=false;vehicle.root.scale.setScalar(.00001);vehicle.shadow.visible=false;
   }else{
    this.place(vehicle,p.x,p.z,p.angle);
    vehicle.ready=true;vehicle.root.scale.setScalar(1);vehicle.shadow.visible=true;
    for(const {joint} of vehicle.wheels)joint.rotation.x=p.travel/.345;
   }
   vehicle.distance=d;
  }
 }
}


const simitRing=new THREE.TorusGeometry(.109,.026,7,21);
class CampusBreak {
 constructor(crowd,campus,x,z,angle,coffee,seated=false){
  this.model=person(false,null,crowd,campus);
  const m=this.model;
  m.root.position.set(x,Umuttepe.alt(x,z)+(seated?-.63:.025),z);
  m.root.rotation.y=angle;
  this.seated=seated;this.coffee=coffee;
  if(seated){
   for(const {leg,side} of m.limbs){
    leg.rotation.x=-pi/2;leg.rotation.z=side*.17;
   }
   m.shadow.visible=false;
  }
  this.arm=m.limbs[1].arm;
  this.food=group(m.body);
  if(coffee){
   rod(this.food,0xd79e67,0,0,0,.074,.178);
   rod(this.food,0xf8efd9,0,.093,0,.082,.029);
   rod(this.food,0x225747,0,-.012,0,.076,.068);
  }else{
   shape(this.food,simitRing,0xb75b23,0,0,0,1,1,1);
   for(let i=0;i<16;i++)box(this.food,0xffdb95,Math.sin(i*pi/8)*.109,Math.cos(i*pi/8)*.109,.025,.013,.006,.006);
  }
 }
 update(dt,t){
  const m=this.model;
  const bite=Math.pow(Math.max(0,Math.sin(t*.94+m.basePhase)),2);
  if(!this.seated)pose(m,0,dt,t);
  else m.body.rotation.x=.075+.04*Math.sin(t+m.phase);
  this.arm.rotation.x=-1.04-bite*1.05;
  this.arm.rotation.z=-.12-.35*bite;
  this.food.position.set(.238-.18*bite,1.12+.4*bite,.53-.19*bite);
  this.food.rotation.x=this.coffee?-.09-.52*bite:.17+.25*bite;
 }
}

class KiteFlyer {
 constructor(crowd,campus,x,z,index){
  this.model=person(false,null,crowd,campus);
  this.model.root.position.set(x,Umuttepe.alt(x,z),z);
  this.kite=group(crowd);
  this.string=box(crowd,0xebe2cb,0,0,0,.017,1,.017);
  const sail=[0xd85439,0x0287ac,0xffbc38,0x87468b];
  for(let i=0;i<4;i++){
   const g=new T.BufferGeometry();
   const corner=[[0,1,0],[.83,0,0],[0,-1.36,0],[-.83,0,0]];
   g.setAttribute('position',new T.Float32BufferAttribute([0,0,.11,...corner[i],...corner[(i+1)%4]],3));
   g.setIndex([0,1,2,0,2,1]);g.computeVertexNormals();
   shape(this.kite,g,sail[(index+i)%4],0,0,0,1,1,1);
  }
  this.tail=[];
  for(let i=0;i<13;i++){
   const ribbon=box(this.kite,sail[(i+index)%4],0,-1.35-i*.19,0,.085,.26,.055);
   this.tail.push(ribbon);
  }
 }
 update(dt,t){
  const m=this.model,p=m.root.position;
  pose(m,0,dt,t);
  m.limbs[1].arm.rotation.x=-1.85-.13*Math.sin(t*2);
  const phase=t*.86+m.basePhase;
  this.kite.position.set(p.x+4*Math.sin(phase*.68),p.y+10.3+1.26*Math.sin(phase),p.z+6.4+Math.cos(phase));
  this.kite.rotation.set(-.39,.27*Math.cos(phase),.36*Math.cos(phase*.82));
  const hand=vec(p.x+.31,p.y+1.52,p.z+.55),line=this.kite.position.clone().sub(hand);
  this.string.position.copy(hand).addScaledVector(line,.5);
  this.string.scale.y=line.length();this.string.quaternion.setFromUnitVectors(vec(0,1,0),line.normalize());
  this.tail.forEach((r,i)=>{r.position.x=Math.sin(phase*4-i*.5)*i*.024;r.rotation.z=.36*Math.cos(phase*4-i*.5);});
 }
}

class CampusAnimal {
 constructor(crowd,campus,x,z,type){
  this.root=group(crowd);this.type=type;this.home=vec(x,0,z);
  this.phase=rand(0,tau);this.angle=this.phase;this.legs=[];this.wings=[];
  const bird=type==='bird',cat=type==='cat',small=type==='squirrel';
  const color=bird?0x8194a4:small?0xb05f31:cat?pick([0xe19444,0x63574f,0xe6dcd0]):pick([0xb08153,0xd2a263,0x594536]);
  this.root.position.set(x,Umuttepe.alt(x,z),z);
  const m=this.body=group(this.root);
  const scale=bird?.59:small?.55:cat?.93:1.43;
  m.scale.setScalar(scale);
  oval(m,color,0,.299,0,.291,.328,.576);
  oval(m,bird?0x345464:color,0,.481,.243,.279,.284,.269);
  oval(m,bird?0xe6a442:0xf2dab2,0,.452,.383,.151,.107,.147);
  if(!bird)oval(m,0x342e2b,0,.476,.455,.061,.044,.038);
  for(const s of [-1,1]){
   oval(m,0x17191d,s*.086,.52,.344,.037,.042,.036);
   if(bird){
    const wing=group(m,s*.11,.373,0);
    oval(wing,0x394d66,s*.14,0,-.074,.39,.071,.293);
    this.wings.push(wing);
   }else if(!cat&&!small){
    oval(m,0x573626,s*.134,.48,.198,.105,.283,.163);
    rod(m,0xc04c3a,0,.386,.208,.137,.04);
   }else shape(m,cone,color,s*.083,.622,.222,.122,.174,.127);
   for(const k of bird?[0]:[-1,1]){
    const leg=group(m,s*.08,.243,.168*k);
    rod(leg,bird?0xe4953c:color,0,-.095,0,bird?.016:.049,.23);
    oval(leg,bird?0xca7a29:0xeee1ce,0,-.207,.026,.094,.074,.139);
    this.legs.push(leg);
   }
  }
  this.tail=group(m,0,.329,-.236);
  if(small){
   oval(this.tail,0x90471e,0,.2,-.141,.19,.49,.231).rotation.x=-.54;
   oval(this.tail,color,0,.386,-.188,.218,.26,.28);
  }else oval(this.tail,color,0,.105,-.145,.063,.068,.461).rotation.x=.59;
  this.shadow=shade(campus,x,z,scale*.77,scale*.97);
 }
 update(dt,t){
  const {root,type,phase,home}=this,p=root.position;
  const online=Online.active();
  if(online){
   const a=t*.56+phase;
   const x=home.x+1.65*Math.cos(a),z=home.z+1.15*Math.sin(a*1.4);
   if(Umuttepe.allowed(x,z))p.set(x,0,z);else p.copy(home);
   this.angle=Math.atan2(-1.65*Math.sin(a),1.61*Math.cos(a*1.4));
   this.flight=type==='bird'&&Math.sin(.41*t+phase)>.88?1:0;
  }
  const close=!online&&Math.hypot(pos.x-p.x,pos.z-p.z)<2.65;
  if(!online){
  if(close)this.angle=Math.atan2(p.x-pos.x,p.z-pos.z);
  else if(Math.hypot(p.x-home.x,p.z-home.z)>5.3)this.angle=Math.atan2(home.x-p.x,home.z-p.z);
  else this.angle+=dt*.72*Math.sin(t+phase);
  }
  const walking=online||close||Math.sin(.79*t+phase)>-.21;
  const v=close?2.4:walking?(type==='dog'?1.14:.55):0;
  const x=p.x+Math.sin(this.angle)*v*dt,z=p.z+Math.cos(this.angle)*v*dt;
  if(!online){if(Umuttepe.allowed(x,z)){p.x=x;p.z=z;}else this.angle+=pi*.63;}
  root.rotation.y=this.angle;
  this.flight=Math.max(0,(this.flight||0)-dt);
  if(type==='bird'&&(close||Flight.wash(p.x,p.z)))this.flight=1.28;
  p.y=Umuttepe.alt(p.x,p.z)+.042;
  this.shadow.position.set(p.x,p.y+.009,p.z);
  this.body.position.y=T.MathUtils.damp(this.body.position.y,this.flight>0?1.4:0,5,dt);
  this.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(t*10+phase)*(i===0||i===3?.56:-.56):0);
  this.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(this.flight>0?Math.sin(t*22)*1.1:-1.16));
  this.tail.rotation.y=.49*Math.sin(t*4+phase);
 }
}

// Choose scattered starts along walkable routes, not a crowd per named building.
// One seeded pass keeps actor IDs and accessories identical for late joiners.
function campusWalkers(campus,crowd){
 const starts=[],walkers=[];
 const gate=Umuttepe.stop.go;
 const used=new Map();
 const routes=campus.userData.walkingRoutes;
 const candidates=[];
 for(const route of routes){
  for(let i=0;i<route.length;i+=9){
   const point=Math.min(route.length-1,i+Math.floor(rand(0,8)));
   const [x,z]=route[point],near=Math.hypot(x-gate[0],z-gate[1])<62;
   candidates.push({route,point,x,z,near,order:rand()});
  }
 }
 candidates.sort((a,b)=>a.order-b.order);
 for(const spacing of [24,15,9]){
  for(const c of candidates){
   const {route,point,x,z,near}=c;
   const n=used.get(route)||0;
   if(n>=Math.ceil(route.length/35)||near&&n)continue;
   const gap=near?23:spacing;
   if(starts.some(p=>(p.x-x)**2+(p.z-z)**2<gap*gap))continue;
   const model=person(false,null,crowd,campus);
   model.root.scale.setScalar(rand(.86,1.03));
   model.root.position.set(x,Umuttepe.alt(x,z),z);
   const jog=route.length>24&&walkers.length%5===0;
   walkers.push(new CampusPedestrian(model,route,point,rand()<.5?1:-1,jog?rand(3.6,4.3):rand(1.08,1.72)));
   starts.push(c);used.set(route,n+1);
   if(walkers.length>=218)return walkers;
  }
 }
 return walkers;
}

class CampusActivity {
 constructor(crowd,campus,x,z,a){
  const m=this.model=person(false,null,crowd,campus);
  m.root.position.set(x,Umuttepe.alt(x,z)+.035,z);
  m.root.rotation.y=a;
  this.prop=group(m.body);
 }
 update(dt,t){
  const m=this.model;
  pose(m,0,dt,t);
  this.act(t+m.basePhase,m.limbs[0].arm,m.limbs[1].arm);
 }
}
class Reader extends CampusActivity {
 constructor(...args){
  super(...args);
  const book=this.prop;
  book.position.set(0,1.17,.445);
  book.rotation.x=-.48;
  for(const s of [-1,1]){
   const half=group(book,0,0,0,s*.32);
   box(half,0x9f3340,s*.123,0,.022,.25,.32,.038);
   box(half,0xfff0ce,s*.12,0,-.001,.23,.304,.022);
   for(let k=0;k<6;k++)box(half,0x645852,s*.123,k*.037-.09,-.014,.17,.006,.003);
  }
  this.page=group(book);
  box(this.page,0xfff9e7,.11,0,0,.22,.292,.008);
 }
 act(t,left,right){
  this.page.rotation.y=.33+2.47*clamp((t%5-4)*1.5,0,1);
  left.rotation.x=right.rotation.x=-1.19;
  left.rotation.z=.22;right.rotation.z=-.22;
  this.model.body.rotation.x=.075;
 }
}
class BasketballPlayer extends CampusActivity {
 constructor(...args){
  super(...args);
  oval(this.prop,0xe67126,0,0,0,.286,.286,.286);
  for(const a of [0,pi/2])shape(this.prop,basketSeam,0x462d22,0,0,0,1,1,1).rotation.y=a;
 }
 act(t,left,right){
  const bounce=Math.abs(Math.sin(t*4.1));
  this.prop.position.set(.435,.115+.78*bounce,.4);
  this.prop.rotation.x=t*3;
  right.rotation.x=-.33-.56*bounce;
  right.rotation.z=.24;left.rotation.x=-.47;
 }
}
const basketSeam=new THREE.TorusGeometry(.144,.007,5,18);
class Photographer extends CampusActivity {
 constructor(...args){
  super(...args);
  soft(this.prop,0x22333c,0,0,0,.35,.19,.135);
  box(this.prop,0xc9d3d9,0,.088,0,.34,.037,.137);
  rod(this.prop,0x14232b,0,0,.115,.085,.135).rotation.x=pi/2;
  rod(this.prop,0x448caf,0,0,.185,.064,.011).rotation.x=pi/2;
  this.flash=box(this.prop,0xfff5c2,.107,.136,.06,.094,.058,.025);
 }
 act(t,left,right){
  const up=clamp(Math.sin(t)*2+.45,0,1);
  this.model.body.rotation.y=.55*Math.sin(t*.62);
  this.prop.position.set(0,1.04+.59*up,.533-.17*up);
  left.rotation.x=right.rotation.x=-1.05-1.1*up;
  left.rotation.z=.27;right.rotation.z=-.27;
  this.flash.scale.x=t%tau<.12?.15:.064;
 }
}
class Guitarist extends CampusActivity {
 constructor(...args){
  super(...args);
  const g=this.prop;
  g.position.set(.04,1.04,.317);g.rotation.z=-.29;
  for(const [x,r] of [[.14,.48],[-.096,.38]])oval(g,0xd59248,x,0,0,r,r,.199);
  rod(g,0x512d23,.004,0,.095,.078,.026).rotation.x=pi/2;
  box(g,0x683d2c,-.51,0,.03,.64,.092,.082);
  box(g,0xa56031,-.865,0,.03,.18,.128,.072);
  for(let k=0;k<4;k++)box(g,0xf7deae,-.33,.012*k-.019,.112,1.104,.005,.004);
  for(let k=0;k<8;k++)box(g,0xcca885,-.32-.055*k,0,.073,.009,.09,.006);
 }
 act(t,left,right){
  left.rotation.set(-1.27,0,-.39+.08*Math.sin(t*2));
  right.rotation.set(-.78+.23*Math.sin(t*10),0,-.35);
  this.model.body.rotation.y=.09*Math.sin(t*2.5);
 }
}
class Exerciser extends CampusActivity {
 act(t){
  const jump=(1-Math.cos(t*5.5))*.5;
  this.model.body.position.y=.25*jump;
  for(const {leg,arm,side} of this.model.limbs){
   arm.rotation.set(0,0,side*(.14+jump*2.56));
   leg.rotation.z=side*.54*jump;
  }
 }
}

function campusLife(campus,crowd){
 const actors=[],occupied=[];
 const clear=campusRoadClear(Umuttepe.roads);
 const homeSpots=[[545,-116],[-401,94],[-748,846],[-188,780],[6,1004],[707,207],[-175,-53],[-58,281],[76,297],[585,343],[94,211],[-43,192],[26,184],[155,380],[378,412],[-216,53],[373,98],[198,111],[325,245]].map(Umuttepe.point);
 function site(x,z,radius,lawn){
  for(let i=0;i<160;i++){
   const a=i*2.39996,d=radius+2+Math.sqrt(i)*2.6,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
   if(lawn&&(!clear(px,pz,radius+1.2)||!campus.userData.onGrass(px,pz,radius)))continue;
   if(!lawn&&radius>.6&&!clear(px,pz,radius))continue;
   if(occupied.some(([u,v,r])=>Math.hypot(px-u,pz-v)<radius+r))continue;
   if(!Umuttepe.allowed(px,pz))continue;
   let fits=true;
   for(let j=0;j<12;j++){
    const a=tau*j/12;
    if(!Umuttepe.allowed(px+Math.cos(a)*radius,pz+Math.sin(a)*radius)){fits=false;break;}
   }
   if(!fits)continue;
   occupied.push([px,pz,radius]);return [px,pz];
  }
 }
 for(const [x,z,a,Job] of [[22,-23,1.73,Photographer],[69,48,-2.1,Reader],[46,-22,.08,CampusBreak]]){
  const p=site(x*Umuttepe.scale,z*Umuttepe.scale,1.1,false);
  if(p)actors.push(new Job(crowd,campus,...p,a,true));
 }
 for(const [i,[x,z]] of homeSpots.entries()){
  const open=i%2===0&&site(x,z,2.7,true);
  if(open){
   const [u,v]=open,y=Umuttepe.alt(u,v);
   const rug=group(crowd,u,y+.077,v);
   rug.rotation.x=-Math.atan2(Umuttepe.alt(u,v+1)-Umuttepe.alt(u,v-1),2);
   rug.rotation.z=Math.atan2(Umuttepe.alt(u+1,v)-Umuttepe.alt(u-1,v),2);
   box(rug,0xc55946,0,0,0,3.46,.044,2.84);
   for(let j=-4;j<=4;j++)box(rug,0xffe5b1,j*.379,.024,0,.064,.006,2.84);
   for(let j=-3;j<=3;j++)box(rug,0xffe5b1,0,.028,j*.4,3.46,.005,.064);
   for(const s of [-1,1]){
    actors.push(new CampusBreak(crowd,campus,u+1.16*s,v,-s*pi/2,s>0,true));
    rod(rug,cream,s*.29,.066,.28,.195,.041);
    shape(rug,simitRing,0xb86a2f,s*.29,.114,.28,1,1,1).rotation.x=pi/2;
   }
   box(rug,0xb58146,0,.216,-.42,.57,.37,.38);
   box(rug,0xe4bd81,0,.427,-.42,.63,.066,.421);
  }
  const kite=i%3===0&&site(x,z,1.5,true);
  if(kite)actors.push(new KiteFlyer(crowd,campus,...kite,i));
  const actions=[Reader,BasketballPlayer,Photographer,Guitarist,Exerciser];
  for(let k=0;k<4;k++){
   const a=k*2.4+i,d=6+3*k;
   const Activity=actions[(i*3+k)%actions.length];
   const p=site(x+d*Math.cos(a),z+d*Math.sin(a),1.1,k!==3&&Activity===Exerciser);
   if(!p)continue;
   actors.push(k===3?new CampusBreak(crowd,campus,...p,a,i%2===0):new Activity(crowd,campus,...p,a+pi));
  }
  for(const type of ['bird','bird','bird','cat','dog','squirrel']){
   const p=site(x,z,.36,type==='squirrel');
   if(p)actors.push(new CampusAnimal(crowd,campus,...p,type));
  }
 }
 const arena=Umuttepe.destinations.find(b=>b.id==='amfi');
 for(const [i,[x,z,angle]] of arena.audience.entries()){
  actors.push(new CampusBreak(crowd,campus,x,z,angle,i%2===0,true));
 }
 return actors;
}

