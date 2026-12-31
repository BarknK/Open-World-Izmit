'use strict';
// Created per visit. Geometry is batched with the rest of the park. Decorative
// variation must never consume the seed used for the networked pedestrians.
function sekaDetail({p,buildings,furnishing,solid,text,pane,rim,walnut,amber}){
 const hash=(i,j=0)=>{const v=Math.sin(i*73.31+j*51.77)*13851.75;return v-Math.floor(v);};
 const brass=0xc49353,slate=0x243a3c,bone=0xe9ddc4,red=0xb93827;
 const shadowSpots=[];
 function shadeAt(x,z,rx,rz,alpha=.32){shadowSpots.push([x,z,rx,rz,alpha]);}
 function contactShadows(c){
  c.save();
  for(const [x,z,w,d,a] of shadowSpots){
   c.save();c.translate(x,z);c.scale(w,d);
   const g=c.createRadialGradient(0,0,.06,0,0,1);
   g.addColorStop(0,'rgba(35,38,32,'+a+')');g.addColorStop(1,'rgba(35,38,32,0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  c.restore();
 }
 // A continuous view across each glazed frontage. Individual bites of the
 // panorama can be shared by several windows without repeating a full interior.
 function panorama(kind){
  const industrial=kind==='lobby';
  return texture(lowPower?768:1536,lowPower?192:384,(c,w,h)=>{
   c.scale(w/1536,h/384);
   const rect=(x,y,a,b,t)=>{c.fillStyle=t;c.fillRect(x,y,a,b);};
   const path=(points,t)=>{c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=t;c.fill();};
   const grad=c.createLinearGradient(0,0,0,384);
   grad.addColorStop(0,industrial?'#556e75':'#392e28');grad.addColorStop(.43,industrial?'#273d45':'#795137');
   grad.addColorStop(.82,'#222728');grad.addColorStop(1,'#59534b');
   rect(0,0,1536,384,grad);
   for(let i=0;i<12;i++){
    const x=128*i;
    path([[x,0],[x+13,0],[x+34,78],[x+25,78]],'#172527b5');
    if(industrial){
     rect(x+7,75,110,160,'#86a3ab');
     for(let k=0;k<3;k++)rect(x+10+k*36,83,32,137,'#4c6c76');
     rect(x+2,169,116,6,'#273d43');
     rect(x,234,128,16,'#263939');
     if(i%2===0)rect(x+20,250,78,60,'#41585e');
     continue;
    }
    if(i===3||i===4||i===8){
     rect(x,92,123,117,'#1c2929');
     rect(x+6,98,111,2,'#c39769');
     rect(x+6,200,111,2,'#c39769');
     for(let k=0;k<8;k++){
      rect(x+10,111+10*k,42+hash(i,k)*35,3,'#f0dec6');
      rect(x+92,111+10*k,16,3,'#d5bf87');
     }
    }else if((i+kind.length)%3===0){
     for(let k=0;k<14;k++)rect(x+9*k,76,5,165,'#342b25');
     for(let k=0;k<28;k++)rect(x+hash(k,i)*106,142+hash(i,k)*97,12,31,k%2?'#354e31':'#688451');
    }else{
     for(let j=0;j<3;j++){
      rect(x+3,93+46*j,120,39,'#36291f');
      rect(x+3,130+46*j,120,3,'#f6b964');
      for(let k=0;k<8;k++){
       const y=13+hash(k+i*8,j)*17;
       rect(x+9+k*14,129+46*j-y,10,y,['#c09d69','#556962','#b67453','#e9d7bb'][(i+j+k)%4]);
      }
     }
    }
    rect(x,230,128,9,'#dbab74');rect(x,239,128,40,'#43362c');
    for(let j=0;j<2;j++){
     const a=x+9+j*76;
     rect(a+4,318,4,65,'#161f20');rect(a+39,318,4,65,'#161f20');
     rect(a,292,46,45,j?'#443128':'#754c35');
    }
    rect(x+17,304,98,8,'#cba16f');rect(x+59,312,8,72,'#121b1c');
    rect(x+50,291,14,13,'#f9ece0');rect(x+71,286,7,18,'#d9dbce');
   }
   for(let i=0;i<9;i++){
    const x=78+i*171,y=57+hash(i,kind.length)*52;
    rect(x,0,2,y,'#111e21');
    const g=c.createRadialGradient(x,y,1,x,y,65);
    g.addColorStop(0,'#fbb659b0');g.addColorStop(1,'#fcb55200');rect(x-65,y-65,130,130,g);
    path([[x-7,y-12],[x+7,y-12],[x+19,y+9],[x-19,y+9]],'#40352c');
    rect(x-17,y+9,34,4,'#ffdf94');rect(x-6,y+13,12,4,'#fff3bc');
   }
   const sky=c.createLinearGradient(0,0,0,384);
   sky.addColorStop(0,'#bde9f1bb');sky.addColorStop(.45,'#8bb6c846');
   sky.addColorStop(.53,'#63aec459');sky.addColorStop(.73,'#71c1cb28');sky.addColorStop(1,'#243f4614');
   rect(0,0,1536,384,sky);
   for(let i=0;i<6;i++){
    const x=121+hash(i,4)*1310;
    path([[x,0],[x+39,0],[x-103,384],[x-142,384]],'#ffffff10');
    rect(x+48,0,3,384,'#bcf6ff1f');
   }
   for(let i=0;i<4;i++){
    const x=i*422+81,y=61+hash(i,1)*73;
    path([[x,y],[x+8,y],[x+18,275],[x+8,275]],'#12373852');
    for(let j=0;j<9;j++){
     const a=j*2.4,r=70+36*hash(i,j),dx=r*Math.cos(a),dy=.65*r*Math.sin(a);
     path([[x,y],[x+dx*.48,y+dy*.62-24],[x+dx,y+dy+18],[x+dx*.48,y+dy*.62-6]],'#1143444d');
    }
   }
  });
 }
 const glazing=new Map();
 function glassWall(q,kind,x,y,z,w,h){
  if(!glazing.has(kind))glazing.set(kind,panorama(kind));
  return panel(q,glazing.get(kind),x,y,z,w,h);
 }
 function blooms(q,x,y,z,w,col=0xe65b48){
  const n=Math.ceil(w*3);
  for(let i=0;i<n;i++){
   const u=x+w*((i+.5)/n-.5);
   lump(q,i%2?0x437142:0x719e49,u,y,z,.46,.27+.18*hash(i,x),.46);
   lump(q,i%3?col:0xffe9c0,u+.04,y+.16,z+.12,.18,.17,.19);
   if(!lowPower)lump(q,col,u-.07,y+.09,z+.21,.11,.115,.12);
  }
 }
 function cafe(q,x,z,w,d,type,n,l,door,trim){
  const a=w/2;
  shadeAt(x,z+d/2,w*.68,3.4,.52);
  glassWall(q,type==='monte'?'roast':type==='mir'||type==='secafe'?'marine':'bistro',0,1.62,.165,w-.24,2.86);
  for(let j=0;j<n;j++){
   const u=(j+.5)*l-a;
   box(q,trim,u-l*.5,1.61,.212,.119,3.12,.185);
   if(Math.abs(u-door)<l*.51){
    box(q,slate,u,1.6,.19,.095,3,.107);
    box(q,brass,u,2.48,.246,l-.18,.035,.042);
   }
   if(type==='mahal'||type==='monte'){
    const accent=type==='monte'?0xbc4445:0xab3951;
    for(const t of [-.42,-.21,0,.21,.42]){
     box(q,accent,u+l*t,3.046,.51,.024,.018,1.11).rotation.x=.26;
    }
    box(q,bone,u,2.687,1.082,l-.045,.024,.02);
    for(const s of [-1,1])branch(q,slate,vec(u+s*l*.42,2.44,.28),vec(u+s*l*.42,2.78,1.03),.028,pole);
   }
  }
  box(q,brass,0,3.17,.412,w,.04,.047);
  box(q,trim,0,4.16,.28,w+.53,.095,.3);
  for(const s of [-1,1]){
   const side=group(q,s*a,0,-d*.5,s*pi/2);
   for(const t of [-.5,-.167,.167,.5])box(side,trim,t*d,1.81,.16,.12,3.52,.19);
   box(side,trim,0,.32,.2,d,.29,.18);
   box(side,brass,0,3.32,.14,d,.06,.08);
  }
  if(type==='monte'){
   // Recess the upper lounge, leaving the front and corner railings in silhouette.
   box(q,slate,0,4.95,-2.99,w*.83,1.8,1.4);
   glassWall(q,'lobby',0,5,-2.27,w*.817,1.48);
   for(let j=-7;j<=7;j++)box(q,walnut,j*1.27,5,-2.21,.077,1.66,.09);
   for(let j=-3;j<=3;j++){
    const u=j*2.46;
    box(q,walnut,u,4.27,-.66,2.12,.29,.51);
    blooms(q,u,4.5,-.68,1.98,0xe7ac67);
    rod(q,slate,u,5.6,-1.12,.017,.56);
    shape(q,tapered,brass,u,5.31,-1.12,.39,.26,.39);
    oval(q,amber,u,5.2,-1.12,.27,.18,.27);
   }
   for(const s of [-1,1]){
    for(let j=0;j<8;j++)box(q,walnut,s*(a-1.3)-s*j*.17,4.98,-.49,.087,1.72,.21);
    for(let j=0;j<4;j++)box(q,iron,s*(a-.96),4.96,-1.58-j*2.06,.15,1.73,.15);
    box(q,trim,s*(a-.85),5.83,-4.2,.22,.23,8.5);
   }
   box(q,brass,0,5.81,-.076,w*.94,.052,.09);
  }else if(type==='garden'||type==='mir'||type==='secafe'){
   const reach=type==='garden'?1.1:3.18;
   for(let j=0;j<2*n;j++)box(q,walnut,(j+.5)*l*.5-a,3.082,reach*.5,.095,.135,reach);
   box(q,trim,0,3.08,reach,w,.15,.11);
   for(const s of [-1,1])for(let j=0;j<5;j++){
    const u=s*(a-.26-j*.52);
    lump(q,j%2?0x54813e:0x709342,u,3.01,reach+.09,.76,.39,.47);
    for(let k=0;k<2+j%3;k++)lump(q,k%2?0x499055:0x417049,u+.12*Math.sin(k),2.89-k*.145,reach+.18,.21,.25,.19);
   }
  }else if(type==='maide'){
   for(const s of [-1,1])for(let j=0;j<13;j++){
    const u=s*(11.78+j*.598);
    box(q,j%2?0x78432e:0x945438,u,4.51,.44,.34,2.33,.19);
   }
   box(q,brass,0,6,.36,13.46,.11,.5);
  }
 }
 function hotel(q){
  shadeAt(550,-51,21,4,.45);
  box(q,bone,0,3.28,.08,31.3,.17,.32);
  for(const y of [6.64,10.18,10.41])box(q,bone,0,y,.13,31.52,.12,.37);
  for(let j=-5;j<=5;j++){
   const x=j*2.74;
   for(const y of [4.94,8.33]){
    box(q,slate,x,y,.11,.069,2.12,.13);
    box(q,bone,x,y+.6,.16,1.95,.07,.12);
    for(const s of [-1,1]){
     box(q,bone,x+s*.824,y-.25,.099,.22,1.51,.038);
     box(q,0xe7ae89,x+s*1.06,y,.17,.101,2.4,.17);
    }
    if(j<0){
     for(let k=0;k<5;k++)box(q,0x854b34,x,y+1.11+k*.042,.18,2.3,.035,.21);
     continue;
    }
    box(q,cream,x,y-1.52,.75,2.72,.15,1.35);
    box(q,iron,x,y-.38,1.255,2.7,.057,.07);
    for(let k=-4;k<=4;k++)box(q,iron,x+.294*k,y-.57,1.248,.032,.37,.04);
    if((j+(y>6?1:0))%2===0){
     box(q,0x98402c,x,y-.5,1.31,1.37,.25,.3);
     blooms(q,x,y-.32,1.38,1.35);
    }
   }
   if(j>0){
    box(q,0x7f3428,x,2.72,.84,2.73,.13,1.68).rotation.x=.19;
    for(let k=-3;k<=3;k++)box(q,0xe6c6a0,x+k*.4,2.791,.84,.166,.02,1.65).rotation.x=.19;
    box(q,0x893428,x,2.48,1.66,2.73,.22,.06);
   }
  }
  for(const s of [-1,1]){
   const end=group(q,15.5*s,0,-4,s*pi/2);
   for(const y of [1.71,5,8.3])for(const u of [-2.36,0,2.36]){
    box(end,bone,u,y,.066,1.86,2.46,.14);pane(end,u,y,.17,1.65,2.21);
    box(end,cream,u,y,.239,.077,2.28,.086);
    box(end,bone,u,y-1.16,.25,1.96,.14,.35);
   }
   for(let i=-5;i<=5;i++)pane(q,2.72*i,s<0?4.94:8.33,-8.065,1.74,2.27);
  }
  for(let j=-6;j<=6;j++)box(q,0x803e31,j*2.35,10.82,-4,.143,.72,7.4);
  box(q,0x9b5139,0,10.88,-4,30.8,.6,7.6);
  box(q,0x5b3629,0,11.23,-4,31.35,.155,8.2);
  for(const x of [-8.41,-7.01,-5.61]){
   box(q,iron,x,1.42,.26,1.28,2.76,.16);
   pane(q,x,1.51,.39,1.18,2.44,0x34535a);
   box(q,brass,x+.49,1.32,.55,.065,.71,.08);
  }
  glassWall(q,'bistro',0,1.56,.12,29.94,2.62);
 }
 // Steel window divisions are separate from the brick skin and glass.
 function hall(q,x,z,w,d,h,n,l,brick){
  const trim=brick?slate:0x57767a;
  shadeAt(x,z+d/2,w*.63,4.1,.43);
  box(q,trim,0,h+.2,.18,w+.66,.155,.86);
  box(q,trim,0,h+1.65,-d/2,w+.71,.19,.45);
  box(q,0x677575,0,.64,.04,w,.83,.23);
  for(const s of [-1,1]){
   box(q,trim,s*(w/2-.19),h*.51,.49,.146,h*1.01,.135);
   box(q,trim,s*w/2,h+.8,-d*.5+s*d*.25,.24,.28,Math.hypot(1.6,d/2)).rotation.x=s*Math.atan(3.2/d);
  }
  if(!brick){
   for(let k=0;k<3;k++){
    const u=w*(k-1)*.29;
    box(q,trim,u,h+1.69,-d*.42,w*.22,1.26,d*.21);
    pane(q,u,h+1.75,-d*.31,w*.219,.88);
    for(let i=-4;i<=4;i++)box(q,bone,u+i*w*.025,h+1.72,-d*.31+.09,.07,1.11,.149);
    box(q,0x7a8d85,u,h+2.39,-d*.42,w*.23,.18,d*.26);
   }
  }
  for(let i=0;i<n;i++){
   const u=(i+.5)*l-w/2;
   if((brick&&w>50&&Math.abs(u)<11)||(x===612&&Math.abs(u)<18))continue;
   box(q,trim,u,h*.817,.22,l-.65,.14,.39);
   for(const s of [-1,1]){
    box(q,trim,u+s*(l-.85)/2,h*.49,.24,.089,h*.65,.14);
    box(q,bone,u+s*(l-.55)/2,h*.49,.24,.081,h*.7,.18);
   }
   if(i%2===0)box(q,0x849fa2,u,h*.754,.23,l-.97,.105*h,.023);
   if(brick){
    for(let j=0;j<10;j++)box(q,j%2?0x7c3c2b:0xb86843,u,h*.86+.12*j,.458,l-.08,.045,.062);
   }
  }
 }
 function museum(q,port){
  glassWall(port,'lobby',0,2.02,.15,37.4,3.85);
  // Use the actual glazed bays. The portico columns stand well in front of them.
  solid(612,-116.64,37.4,.72,4);
  const entries=new Map([[-5,'BİLİM MERKEZİ  •  GİRİŞ'],[-3,'KÜTÜPHANE  ↑'],[3,'KÂĞIT MÜZESİ  •  GİRİŞ']]);
  for(let j=-5;j<=5;j++){
   const u=j*3.75;
   box(port,0xbbbcb2,u,.3,2.71,.56,.58,.57);
   box(port,bone,u,3.91,2.71,.6,.3,.62);
   if(j<5){
    if(entries.has(j)){
     const center=u+1.875;
     box(port,slate,center,3.38,.233,3.58,.65,.16);
     text(port,entries.get(j),center,3.38,.324,3.48,.56,j===3?'#893d2c':'#13555c');
     box(port,brass,center,.042,.43,3.53,.07,.59);
     for(const t of [-1,1])box(port,slate,center+t*1.74,1.47,.256,.09,2.94,.15);
    }
    box(port,slate,u+1.87,1.52,.28,.096,2.93,.14);
    box(port,slate,u+1.87,2.95,.27,3.76,.12,.11);
    box(port,slate,u,1.99,.24,.142,3.99,.17);
    for(const s of [-1,1])box(port,brass,u+1.87+s*.18,1.35,.36,.055,.82,.067);
    box(port,amber,u+1.87,3.947,1.54,1.95,.056,.42);
   }
  }
  for(const y of [4.43,6.36])box(port,0x66746e,0,y,2.91,39.6,.125,.96);
  for(let i=-13;i<=13;i++)box(port,0x66817c,1.45*i,6.49,1.59,.067,.17,3.08);
  for(const s of [-1,1]){
   const x=s*26;
   box(q,bone,x,4.48,.78,3.17,7.31,.28);
   const banner=texture(176,420,(c,w,h)=>{
    const base=s<0?'#116477':'#993d2d';
    c.fillStyle=base;c.fillRect(0,0,w,h);
    c.fillStyle='#fff0ce';c.textAlign='center';c.font='bold 40px Arial';c.fillText('SEKA',w/2,63);
    c.strokeStyle='#fac571';c.lineWidth=4;
    for(let j=0;j<6;j++){
     c.beginPath();
     if(s<0)c.ellipse(88,211,62,25,j*pi/6,0,tau);
     else {c.moveTo(23,157+j*16);c.lineTo(95,134+j*16);c.lineTo(152,181+j*16);c.lineTo(85,217+j*16);c.closePath();}
     c.stroke();
    }
    c.font='bold 26px Arial';c.fillText(s<0?'BİLİM':'KÂĞIT',88,351);
    c.fillText(s<0?'MERKEZİ':'MÜZESİ',88,383);
   });
   panel(q,banner,x,4.48,.94,3,7.15);
  }
  // Keep the broad central path open to the museum doors.
  for(const s of [-1,1])for(let j=0;j<6;j++){
   const u=612+s*(6+j*2.16),v=-110;
   rod(p,slate,u,.42,v,.11,.82);
   rod(p,bone,u,.69,v,.115,.057);
   rod(p,iron,u,.08,v,.174,.15);
   solid(u,v,.22,.22,.85);
  }
  // Tilted telescope on a trunnion, with an eyepiece and a finder scope.
  const x=594,z=-105,t=group(buildings,x,0,z,-.26);
  rod(t,0x879598,0,.17,0,1.91,.29);
  rod(t,bone,0,.31,0,1.81,.115);
  rod(t,slate,0,1.07,0,.44,1.48);
  for(const s of [-1,1])branch(t,slate,vec(0,1,0),vec(0,2,s*.56),.12,pole);
  const tube=group(t,0,2,0);tube.rotation.z=.94;
  rod(tube,0xfdf9e9,0,.24,0,.48,3.28);
  rod(tube,slate,0,1.89,0,.536,.19);
  rod(tube,0x2a8890,0,1.992,0,.392,.04);
  rod(tube,iron,0,-1.61,0,.192,.56);
  for(const h of [-1.39,-.47,.3,1.52])rod(tube,slate,0,h,0,.5,.087);
  rod(tube,iron,.57,-.3,0,.09,1.2);
  solid(x,z,3.8,3.8,2.7);shadeAt(x,z,2.86,2.9);
  const roller=group(buildings,627,0,z);
  box(roller,0x747e7b,0,.26,0,4.9,.46,2.78);
  for(const s of [-1,1])box(roller,slate,2.04*s,1.1,0,.27,1.68,1.21);
  for(const [y,r,col] of [[1.91,.72,bone],[.93,.29,brass]]){
   rod(roller,col,0,y,0,r,3.53).rotation.z=pi/2;
   rod(roller,iron,0,y,0,.137,4.8).rotation.z=pi/2;
  }
  box(roller,0xf2eddd,0,1.42,.506,3.49,1.18,.04).rotation.x=.39;
  solid(627,z,4.9,2.78,2.75);shadeAt(627,z,3.55,2.37);
 }
 function congress(q){
  glassWall(q,'lobby',0,4.49,.775,24.3,8.6);
  solid(206,-81.41,24.3,1.18,9);
  text(q,'KONGRE MERKEZİ   •   GİRİŞ',0,3.72,1.14,5.7,.73,'#153d47');
  for(let i=-6;i<=6;i++){
   const x=i*2.035;
   box(q,slate,x,4.5,.89,.116,8.81,.19);
   if(Math.abs(i)<5)box(q,slate,x,1.54,1.08,.125,3,.42);
  }
  for(const h of [.23,3.09,4.36,6.17,7.82,8.96])box(q,slate,0,h,.9,24.65,.12,.23);
  for(let i=-4;i<=3;i++){
   const x=(i+.5)*2.035;
   box(q,iron,x,1.56,1.1,.065,3,.17);
   for(const s of [-1,1])box(q,bone,x+.13*s,1.33,1.24,.045,.63,.08);
  }
  for(const s of [-1,1]){
   box(q,red,s*12.52,4.41,2.16,.91,8.82,3.95);
   box(q,0x922d1e,s*12.05,4.41,2.12,.06,8.78,3.91);
   solid(206+s*12.52,-79.85,.94,4,9);
   for(let i=0;i<7;i++){
    const x=s*(13.72+i*2.6);
    box(q,slate,x,4.31,.45,.094,8.63,.19);
    box(q,brass,x,7.19,.52,.031,2.61,.16);
   }
  }
  box(q,red,0,8.83,2.19,25.95,.78,4.05);
  box(q,0xdf6747,0,9.26,2.19,26.21,.13,4.12);
  box(q,slate,0,5.4,3.75,25,1.41,.25);
  for(let j=-5;j<=5;j++){
   box(q,iron,j*2.15,4.49,2.4,.071,.144,3.3);
   box(q,amber,j*2.15,4.406,2.93,1.33,.043,.26);
   branch(q,slate,vec(j*2.15,6.19,1),vec(j*2.15,8.53,3.87),.047,pole);
  }
  for(const s of [-1,1]){
   const u=206+s*16;
   box(p,0x343c41,u,2.64,-73,1.69,5.25,.44);
   box(p,red,u,5.4,-73,1.7,.29,.45);
   text(p,s<0?'A':'C',u,4.18,-72.76,1.63,1.52,'#343c41','#f0dfc7');
   text(p,'BLOK',u,3.25,-72.76,1.47,.46,'#343c41');
   solid(u,-73,1.7,.45,5.45);
  }
 }

 function house(q,x,z){
  const siding=[0x2b615f,0x754535,0x58633f,0x434957][Math.floor(hash(x)*4)];
  shadeAt(x,z+3,7,2.15);
  box(q,walnut,0,4.02,0,11.81,.22,6.97);
  box(q,0xc67648,0,5.14,0,11.76,.17,.28);
  for(const s of [-1,1]){
   box(q,siding,s*5.47,2,0,.19,4.01,6.24);
   box(q,siding,0,.32,3.02,11,.54,.18);
   const side=group(q,s*5.5,0,0,s*pi/2);
   for(const u of [-1.38,1.38]){
    box(side,siding,u,2,.07,1.52,2.14,.16);
    pane(side,u,2,.17,1.22,1.88);
    box(side,bone,u,2,.24,.066,1.9,.083);
    box(side,bone,u,2.29,.24,1.27,.068,.083);
   }
   for(let j=0;j<7;j++)box(side,bone,0,4.1+j*.14,-.05,6.1-j*.85,.15,.084);
   for(let i=-2;i<=2;i++)box(side,siding,i*.98,4.44,0,.09,.86-.25*Math.abs(i),.14);
   for(const u of [2,4]){
    box(q,bone,s*u,2.17,3.23,1.1,.065,.06);
    box(q,siding,s*u,2.95,3.13,1.5,.14,.26);
    box(q,walnut,s*u,.92,3.19,1.52,.17,.38);
    if(x%3===1)blooms(q,s*u,1,3.25,1.14,0xb64c62);
    for(const t of [-1,1])box(q,siding,s*u+t*.743,1.91,3.1,.23,1.92,.14);
   }
   for(let i=0;i<4;i++)box(q,0x573324,s*(.16+i*.174),1.36,3.19,.154,2.56,.043);
   box(q,brass,s*.14,1.35,3.26,.055,.39,.098);
   box(q,siding,s*.89,1.44,3.16,.133,2.92,.32);
   box(q,slate,s*1.11,2.32,3.29,.23,.43,.27);
   box(q,amber,s*1.11,2.32,3.33,.24,.32,.31);
  }
  box(q,siding,0,2.91,3.34,2.25,.14,.97).rotation.x=.12;
  // Preserve the tree-lined, low tiled roofline; vary bays, wings and porches.
  const id=[526,510,540,490,585,562,338].indexOf(x);
  const roof=[0x984833,0xbc6542,0xa45139,0x91402e,0xb96848,0x9b4634,0x7c4739][id];
  const wall=[0xf0debd,0xe6c59e,0xe2d6b8,0xd1b298,0xe4b878,0xf0e2c9,0xb9a888][id];
  const chimney=id%2?3.84:-3.85;
  box(q,0x995238,chimney,4.97,-1,.68,1.82,.78);
  box(q,slate,chimney,5.91,-1,.81,.13,.91);
  if(id===0||id===4||id===6){
   const width=id===0?3.85:id===4?2.6:3.18;
   const front=group(q,0,0,3.74);
   for(const s of [-1,1]){
    for(const dz of [-.53,.63])box(front,siding,s*(width-.08),1.54,dz,.17,3.04,.17);
    box(front,walnut,s*width,1.07,0,.11,.12,1.44);
    box(front,roof,s*width*.52,4.39,-.46,width*1.1,.15,2.97).rotation.z=-s*.32;
    solid(x+s*(width-.08),z+4.37,.2,.2,3);
   }
   box(front,wall,0,3.69,-.1,width*2,1.17,1.69);
   for(let j=0;j<8;j++)box(front,wall,0,4.22+j*.13,-.1,2*width*(1-j/8),.14,1.64);
   box(front,siding,0,3.02,.75,width*2+.33,.14,.21);
   if(id===0){
    shape(front,rim,brass,0,4.5,.76,.9,.9,1);
    for(let j=-5;j<=5;j++)box(front,walnut,j*.58,2.83,.75,.14,.37,.24);
   }
  }else{
   const side=id===1||id===3?-1:1;
   const count=id===5?2:1;
   for(let j=0;j<count;j++){
    const u=(j?-1:1)*side*3.16;
    box(q,wall,u,2.28,3.67,3.93,4.53,1.48);solid(x+u,z+3.66,3.94,1.49,4.5);
    for(const s of [-1,1]){
     box(q,roof,u+s*1.08,4.75,2.48,2.41,.19,4.73).rotation.z=-s*.405;
     box(q,siding,u+s*1.81,2.23,4.46,.16,4.43,.14);
    }
    for(let l=0;l<6;l++)box(q,wall,u,4.48+l*.13,4.28,3.89-l*.62,.14,.25);
    for(let l=-1;l<=1;l++){
     box(q,siding,u+l,2.22,4.47,.93,2.33,.15);
     pane(q,u+l,2.22,4.58,.8,2.1);
     box(q,bone,u+l,2.44,4.68,.91,.087,.07);
    }
    box(q,siding,u,1,4.59,3.78,.18,.39);
   }
  }
  if(id===2||id===6){
   for(const s of [-1,1]){
    box(q,roof,s*3.16,4.87,1.92,1.95,.16,1.95).rotation.x=.16;
    box(q,siding,s*3.16,4.46,2.7,1.56,.68,.1);
    pane(q,s*3.16,4.46,2.79,1.29,.51);
   }
  }
  return {wall,roof};
 }
 function jetty(x,z,w,d){
  const end=z+d;
  for(const s of [-1,1]){
   const u=x+s*(w/2-.12);
   for(let j=1;j<=d;j+=5){
    rod(p,walnut,u,-.29,z+j,.146,1.38);
    rod(p,bone,u,.34,z+j,.154,.07);
   }
   rod(p,slate,u,.73,end-.2,.095,1.46);
   rod(p,amber,u,1.57,end-.2,.15,.27);
   rod(p,slate,u,1.73,end-.2,.195,.09);
  }
  const q=furnishing(x-w/2+.19,z+3,.82,pi/2);
  shape(q,rim,0xff4f19,0,0,0,.86,.86,1.8);
  for(let i=0;i<4;i++){
   const a=pi/4+i*pi/2;
   box(q,bone,Math.cos(a)*.405,Math.sin(a)*.405,0,.114,.13,.184).rotation.z=a;
  }
 }
 // One cutout mesh for the markings along the sea, clear of terraces and hills.
 function cycleMarks(lane){
  const mark=texture(256,128,c=>{
   c.lineCap=c.lineJoin='round';c.strokeStyle='#fff4d9';c.lineWidth=7;
   function line(...pts){c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke();}
   for(const x of [45,146]){
    c.beginPath();c.arc(x,81,26,0,tau);c.stroke();
   }
   line([45,81],[90,81],[129,43],[75,43],[45,81]);
   line([90,81],[70,27]);line([59,27],[81,27]);
   line([146,81],[123,25],[140,25]);
   line([192,64],[244,64]);line([224,44],[244,64],[224,84]);
  });
  const spots=[-14,73,107,158,217,250,312,390,422,487,528,562,602,638,692,751,790,823];
  const mat=new T.MeshBasicMaterial({map:mark,alphaTest:.45});
  const marks=new T.InstancedMesh(plane,mat,spots.length),pose=new T.Object3D();
  spots.forEach((x,i)=>{
   const j=lane.findIndex(([u])=>u>=x);
   const [a,b]=lane[j-1],[u,v]=lane[j];
   pose.position.set(x,.044,b+(x-a)*(v-b)/(u-a));
   pose.rotation.set(-pi/2,-Math.atan2(v-b,u-a),0,'YXZ');
   pose.scale.set(2.38,1.19,1);pose.updateMatrix();marks.setMatrixAt(i,pose.matrix);
  });
  p.add(marks);
 }
 return {cycleMarks,shadeAt,contactShadows,blooms,cafe,hotel,hall,museum,congress,house,jetty};
}
