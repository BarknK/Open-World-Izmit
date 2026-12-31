'use strict';
// Campus map coordinates are metres before Umuttepe's horizontal scale.
// Architectural details use the door's outward normal, including the two ends of Engineering.
const Faculties=(()=>{
 const styles=new Map();
 function register(id,kind,title,wall,trim,glass,width){
  styles.set(id,{kind,title,wall,trim,glass,width,pattern:'academic'});
 }
 register(298531521,'education','EĞİTİM FAKÜLTESİ',0xe7dab9,0xb67952,0x394955,10);
 register(298531522,'law','HUKUK FAKÜLTESİ',0xc1b6a2,0x725448,0x29353a,13);
 register(298531523,'scienceB','FEN EDEBİYAT FAKÜLTESİ  •  B',0xd9c7aa,0xa9593f,0x365061,9);
 register(298531524,'science','FEN EDEBİYAT FAKÜLTESİ  •  A',0xe0d0b6,0x985842,0x374858,10);
 register(627608823,'dean','FEN EDEBİYAT  •  DEKANLIK',0xd9c4ac,0x94583f,0x384e5b,11);
 register(298540220,'politics','SİYASAL BİLGİLER FAKÜLTESİ',0xd6bba5,0x774c41,0x29404a,9);
 register(298540224,'communication','İLETİŞİM FAKÜLTESİ',0xe8d7af,0xb26848,0x476472,10.6);
 register(299033350,'technology','TEKNOLOJİ FAKÜLTESİ',0xe3d6bb,0xb77250,0x334f67,9.3);
 register(5846753,'engineering','MÜHENDİSLİK FAKÜLTESİ',0xeadfc7,0xaa705a,0x364e5f,12);
 register(505401275,'medicine','TIP FAKÜLTESİ',0xe9dfd0,0xb56546,0x374550,17);
 register(1056238452,'medicalD','TIP FAKÜLTESİ  •  D BLOK',0xeee8dc,0x915548,0x374f59,13);
 register(-101,'health','SAĞLIK BİLİMLERİ FAKÜLTESİ',0xe4d0a0,0x984736,0x314450,9.6);
 register(-102,'sports','SPOR BİLİMLERİ FAKÜLTESİ',0xdeddd2,0x356765,0x385661,11);
 register(-103,'theology','İLAHİYAT FAKÜLTESİ',0xe2d7b4,0xbe7853,0x344c57,13);
 const style=b=>styles.get(b.id);

 // Approximate southern footprints and approaches, registered to the same map origin.
 function southernSites(buildings,roads,areas,point){
  function building(id,n,x,z,w,d,h,angle){
   const nx=Math.sin(angle),nz=Math.cos(angle);
   const at=(u,v)=>point([x+u*nz+v*nx,z-u*nx+v*nz]);
   const ring=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>at(a*w/2,b*d/2));
   buildings.push({id,n,k:'university',src:'estimate',h,r:[ring],c:at(0,0),
    door:[0,...at(0,d/2),nx,nz],go:at(0,d/2+6)});
  }
  building(-101,'Sağlık Bilimleri Fakültesi',-805,821,46,28,10,1.19);
  building(-102,'Spor Bilimleri Fakültesi',-158,810,47,19,9,1.51);
  building(-103,'İlahiyat Fakültesi',-36,1025,88,22,13,.4);
  building(-104,'Gazanfer Bilge Spor Salonu',-153,881,78,57,13,1.51);
  function road(id,path,w=5.7){
   roads.push([w<4?'footway':'service',path.map(point),id,'',w]);
  }
  road('health-road',[[-357.02,381.28],[-422,420],[-525,508],[-628,566],[-731,679],[-768,748],[-773,812],[-792,856],[-815,872]]);
  road('health-path',[[-792,826],[-780,832]],3.6);
  road('sports-road',[[-189.85,763.12],[-190,802],[-195,901],[-185,936],[-136,943],[-96,918],[-91.76,801.23]]);
  road('sports-path',[[-150,810],[-92,807]],3.6);
  road('stadium-path',[[-125,882],[-94,880]],3.6);
  road('theology-road',[[6.89,827.67],[12,879],[10,955],[29,1000],[28,1031],[-18,1055],[-63,1060]]);
  road('theology-path',[[-32,1034],[-23,1053]],3.6);
  areas.push(['pitch',[[[-67,854],[-9,854],[-9,974],[-67,974]].map(point)],'south-pitch']);
 }
 function entrances(b){
  if(b.id===5846753){
   // Two consecutive edges make up each recessed lobby.
   return [[33,35,'A'],[6,8,'B']].map(([start,end,block])=>{
    const ring=b.r[0],[x,z]=ring[start+1];
    const dx=ring[end][0]-ring[start][0],dz=ring[end][1]-ring[start][1];
    const len=Math.hypot(dx,dz);
    return {door:[start,x,z,dz/len,-dx/len],block};
   });
  }
  if(b.id===298531521){
   // West lobby at the foot of the stairs, opposite Engineering B.
   const [x,z]=b.r[0][21];
   return [{door:b.door},{door:[20,x,z,-1,.005]}];
  }
  if(b.id===298531522){
   // Footway 1058541348 ends on the north portico facing Fen B.
   const [x,z]=b.r[0][5];
   return [{door:[4,x,z,-.00522,-.999986]}];
  }
  if(b.id===298531523){
   // The old automatic door pointed into the narrow recess at the west wall.
   const [x,z]=b.r[0][11];
   return [{door:[10,x,z,0,1]}];
  }
  return [{door:b.door}];
 }
 function setDoors(buildings){
  for(const b of buildings){
   if(!style(b))continue;
   if(b.id===298540220){
    b.n='Siyasal Bilgiler Fakültesi ve İşletme Fakültesi';
    b.alias='İİBF İktisadi ve İdari Bilimler Fakültesi';
   }
   b.entries=entrances(b);
   for(const entry of b.entries){
    const [,x,z,nx,nz]=entry.door;
    entry.go=[x+nx*4,z+nz*4];
   }
   if(b.id===298531523||b.id===298531522||b.id===5846753){
    b.door=b.entries[0].door;
    b.go=b.entries[0].go;
   }
  }
 }
 function approachTest(buildings){
  const doors=buildings.flatMap(b=>b.entries||([299033668,299203728].includes(b.id)?[b]:[])).map(entry=>entry.door);
  return (x,z)=>doors.some(([,a,c,nx,nz])=>{
   const distance=(x-a)*nx+(z-c)*nz;
   return distance>0&&distance<17&&Math.abs((x-a)*nz-(z-c)*nx)<3.4;
  });
 }
 function portal({scene,poles,b,entry,part,board,alt,top,obstacle,allowed,roadClear,geometry}){
  const {kind,title,width,trim,glass,wall}=style(b);
  const [,x,z,nx,nz]=entry.door,angle=Math.atan2(nx,nz),y=alt(x,z);
  const half=width/2,high=Math.max(6.2,top-y);
  const ivory=0xeee5d3,aluminium=0xc4cace,steel=0x26343c,ink='#252e38';
  const point=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
  function box(u,h,v,w,height,d,color,geo,turn=0){
   const [a,c]=point(u,v);
   part(a,y+h,c,w,height,d,color,angle+turn,geo);
  }
  function sign(label,h,v,w,bg='#ddd8ca',fg=ink,size=.88){
   const [a,c]=point(0,v);
   board(label,a,y+h,c,w,angle,bg,fg,size);
  }
  function glazing(u,v,w,lo,hi,cols,rows){
   box(u,(hi+lo)/2,v,w,hi-lo,.16,steel);
   const step=w/cols,rise=(hi-lo)/rows;
   for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const tint=[glass,0x405564,0x486677,0x597688,0x7692a0];
    const index=Math.floor(k/rows*4)+(j%3===0?1:0);
    box(u-w/2+(j+.5)*step,lo+rise*(k+.5),v+.092,step-.075,rise-.07,.058,tint[index]);
   }
  }
  function pier(u,v,h,w,color,bands=false,round=false){
   const [a,c]=point(u,v),grade=alt(a,c)-y;
   box(u,(h+grade)/2,v,w,h-grade+.22,w,color,round?geometry.column:undefined);
   if(bands)for(let t=1;t<h-.15;t+=1.52)
    box(u,t,v,w+.035,.14,w+.035,trim,round?geometry.column:undefined);
   if(v>1)obstacle(a,c,w,w,angle);
  }
  const sides=[-1,1];
  const isMed=kind==='medicine'||kind==='medicalD';
  const stone=kind==='law'?0xcbbca9:kind==='politics'?0xbc9181:ivory;
  const entablature=kind==='engineering'?high-2.5:kind==='law'?4.3:3.85;
  const label=entry.block?title+'  ('+entry.block+')':title;
  box(0,high/2-.24,.33,width,high+.5,.15,wall);
  glazing(0,.51,width-.52,0,Math.min(high-.36,entablature),Math.ceil(width/1.55),2);
  if(kind==='communication'){
   const count=10,delta=width/count;
   const depth=u=>.62+2.15*(1-(u/half)**2);
   for(let i=0;i<count;i++){
    const u=-half+delta*(i+.5),slope=(depth(u+delta/2)-depth(u-delta/2))/delta;
    const span=delta*Math.hypot(1,slope)+.02,turn=-Math.atan(slope);
    const panel=(h,d,w,t,color)=>box(u,h,depth(u)+d,span,w,t,color,undefined,turn);
    panel((high+4)/2,0,high-3.96,.19,steel);
    for(let j=0;j<4;j++)box(u,4+(j+.5)*(high-4)/4,depth(u)+.11,span-.066,(high-4)/4-.06,.064,0x354f60+j*0x080a0c,undefined,turn);
    panel(high+.06,.03,.87,.3,aluminium);
    panel(3.76,.03,.95,.3,aluminium);
    box(u,3.35,depth(u)/2,delta+.02,.16,depth(u),steel);
   }
   for(const s of sides)pier(s*3.95,1.32,3.44,.57,stone);
   sign(label,3.78,3,6.45,'#d2d6d7',ink,.79);
  }else if(kind==='engineering'||kind==='law'||kind==='politics'){
   const h=kind==='law'?high-.73:entablature;
   glazing(0,.53,width-.42,0,h,8,Math.max(3,Math.round(h/1.6)));
   for(const s of sides)for(const u of [half-.37,half*.36])
    pier(s*u,1.24,h,.65,stone,true);
   box(0,h,1.01,width+.45,.83,1.86,stone);
   if(kind==='engineering'){
    box(0,high-.92,.65,width+.4,1.94,.78,ivory);
    glazing(0,1.08,width-.45,high-1.73,high-.24,8,1);
    if(entry.block==='B'){
     // Follow the actual flank walls. Inclined blue glass rises towards the court.
     for(const edge of [5,8]){
      const [a,c]=b.r[0][edge],[e,f]=b.r[0][edge+1];
      const length=Math.hypot(e-a,f-c),dx=(e-a)/length,dz=(f-c)/length;
      const panes=7;
      for(let j=0;j<panes;j++){
       const u=(j+.5)*length/panes;
       const ax=a+dx*u+dz*.43,az=c+dz*u-dx*.43;
       const start=alt(ax,az);
       const end=y+2.5+(edge===5?panes-j:j+1)*(high-3)/panes;
       const height=Math.max(.7,end-start);
       part(ax,start+height*.5,az,length/panes+.014,height,.22,steel,-Math.atan2(dz,dx));
       for(let k=0;k<4;k++)part(ax+dz*.13,start+(k+.5)*height/4,az-dx*.13,
        length/panes-.055,height/4-.05,.07,0x2c4758+k*0x0c0d0e,-Math.atan2(dz,dx));
      }
     }
    }else{
     box(0,3.04,1.81,5.48,.16,2.78,steel);
     for(const s of sides)pier(s*2.49,3,3,.1,steel);
    }
   }
   if(kind==='politics'){
    const levels=Math.max(1,Math.round((high-4.2)/3));
    const rise=(high-4.2)/levels;
    for(let j=0;j<levels;j++){
     const row=4.18+(j+.5)*rise;
     for(let k=-1;k<=1;k++){
      box(k*2.66,row,.53,1.99,1.96,.24,ivory);
      glazing(k*2.66,.72,1.74,row-.85,row+.85,2,2);
     }
     box(0,row+rise*.42,.56,width,.18,.42,trim);
    }
    for(const s of sides){
     box(s*(half-.22),high*.5,.67,.46,high,.64,trim);
     box(s*2.74,1.54,.89,.59,.86,.04,ivory);
    }
   }
   if(kind==='law'){
    box(0,4.21,1.58,width,.96,.45,stone);
    // Folded metal hood with raised seams above the double-height portico.
    const tilt=.59,span=width+1.06;
    const roof=(u,h,w,t,c)=>{
     const [a,b]=point(u,1.28);
     part(a,y+high+.34+h,b,w,t,3.68,c,angle,undefined,tilt);
    };
    roof(0,0,span,.18,0x93998e);
    for(let i=-18;i<=18;i++)roof(i*span/36,.139,Math.abs(i)===18?.115:.032,.049,0xd2d4c9);
    box(0,high-.81,2.78,span,.74,.19,stone);
    for(const s of sides)box(s*(half+.42),high-.26,1.19,.22,1.95,2.7,stone);
   }
   sign(label,entablature,2.01,width-.4,kind==='politics'?'#b99a88':'#ded5c8');
   if(kind==='politics')sign('İŞLETME FAKÜLTESİ',2.99,1.69,6.85,'#634740','#fff4db',.68);
  }else if(kind==='education'||isMed){
   const deck=isMed?high-3.7:3.95;
   for(const s of sides){
    pier(s*(half-.68),1.94,deck,.75,stone,true,!isMed);
    if(isMed)pier(s*half*.38,1.94,deck,.57,stone,true);
   }
   box(0,deck,1.37,width+.54,.95,2.42,stone);
   box(0,deck+.51,1.37,width+.77,.12,2.49,trim);
   const count=isMed?2:Math.max(1,Math.round((high-deck)/3));
   const step=(high-deck-.5)/count;
   for(let j=0;j<count;j++){
    const row=deck+.5+step*(j+.5);
    box(0,row,.81,width+.12,step,1,wall);
    if(isMed)glazing(0,1.36,width-.8,row-.46,row+.46,13,1);
    else for(let i=-1;i<=1;i++){
     box(i*3,row,1.36,1.73,1.78,.17,ivory);
     box(i*3,row,1.48,1.46,1.51,.15,glass);
    }
    box(0,row+step*.44,1.34,width+.15,.17,.16,trim);
   }
   if(isMed){
    const levels=Math.max(1,Math.round((deck-3.8)/2.9));
    const rise=(deck-3.8)/levels;
    for(let j=0;j<levels;j++){
     const row=3.8+(j+.5)*rise;
     box(0,row-rise*.37,.52,width,.22,.31,trim);
     for(let k=-3;k<=3;k++){
      const u=k*(width-2.4)/6;
      box(u,row,.57,1.42,1.42,.19,trim);
      box(u,row,.71,1.26,1.26,.16,ivory);
      box(u,row,.83,1.13,1.13,.1,glass);
     }
    }
    box(-half+.4,high/2,1.73,2.02,high+.72,1.62,ivory);
    glazing(-half+.4,2.57,.7,1,high-.11,1,8);
    box(0,3.02,2.14,9,.17,3.55,steel);
    for(let i=-4;i<=4;i++)box(i,2.85,2.23,.09,.24,3.69,steel);
   }
   sign(label,deck,2.61,Math.min(width-.38,9.5));
  }else{
   const green=kind==='health',modern=kind==='technology'||kind==='theology';
   const border=modern?aluminium:green?ivory:trim;
   const cap=green||kind==='theology'?high+1.2:high;
   const sill=kind==='theology'?3.15:3.78;
   glazing(0,.67,width-1.4,2.68,cap-.55,6,Math.max(4,Math.ceil((cap-3)/1.44)));
   for(const s of sides){
    const u=s*(half-.53);
    pier(u,1.24,cap,1.05,border,!modern&&!green);
    if(kind==='theology')glazing(u,1.83,.55,.42,cap-.43,1,8);
    if(kind==='science'||kind==='dean'){
     box(s*(half-.95),high*.5,1.48,.21,high,.27,ivory);
     box(s*(half-.57),high*.5,1.85,.12,high,.26,trim);
    }
   }
   box(0,cap-.14,1.07,width+.34,.95,1.46,border);
   box(0,cap+.43,1,width+.64,.2,1.83,green?0x37684f:trim);
   if(kind==='science'||kind==='dean'){
    const [a,c]=point(0,1.88);
    const frame=new T.Mesh(new T.RingGeometry(.52,.68,24),new T.MeshBasicMaterial({color:ivory}));
    frame.position.set(a,y+cap-.2,c);frame.rotation.y=angle;scene.add(frame);
    const pane=new T.Mesh(new T.CircleGeometry(.52,24),new T.MeshBasicMaterial({color:glass}));
    pane.position.copy(frame.position);pane.rotation.y=angle;scene.add(pane);
   }
   box(0,sill,1.45,width-.47,.87,2.19,border);
   for(let j=-3;j<=3;j++)box(j*.87,sill-.47,1.58,.09,.13,2.09,steel);
   sign(label,green?cap-.12:sill,green?1.84:2.59,width-.6,modern?'#c7cdd0':'#e5dbca');
  }
  if(kind==='sports'){
   for(let j=-6;j<=6;j++){
    box(j*.91,3.18,2.44,.16,.16,3.25,ivory);
    if(Math.abs(j)>3)box(j*.91,6.24,1.31,.17,4.12,.39,0x759584);
   }
   box(0,3.3,3.89,width+.88,.24,.33,trim);
  }
  if(kind==='technology'||kind==='education'||kind==='health'||kind==='theology'||kind==='communication'||kind==='law'){
   for(const side of (kind==='theology'?sides:[-1])){
    for(const lateral of [half+3.6,half+5,half-1.2,half+2,half+7.5]){
     const [a,c]=point(side*lateral,lateral>half+6?2.16:5.7);
     if(!allowed(a,c,false,.35)||!roadClear(a,c,.46))continue;
     const grade=alt(a,c);
     const mast=part(a,grade+3.82,c,.094,7.64,.094,0xb8bcbe,angle,geometry.column);
     const tip=part(a,grade+7.69,c,.17,.17,.17,0xd8b76b,0,geometry.crown);
     const flag=new T.Mesh(new T.PlaneGeometry(2.04,1.36),new T.MeshBasicMaterial({map:flagMap,side:T.DoubleSide}));
     flag.position.set(a+nz*side*1.04,grade+6.76,c-nx*side*1.04);
     flag.rotation.y=angle;scene.add(flag);
     poles.register(a,grade,c,[mast,tip],flag);
     break;
    }
   }
  }
  // Low plinth and entrance mullions follow the edge of the door on slopes.
  for(let i=-4;i<=4;i++){
   const u=i*.4,[a,c]=point(u,1.11);
   const delta=Math.max(0,y-alt(a,c));
   box(u,-delta/2,1.14,.4,delta+.13,.45,0x857b6b);
  }
  obstacle(...point(0,.94),3.62,.46,angle);
  // Recessed entrance, handles and lights face the pedestrian approach.
  box(0,1.28,.91,3.62,2.78,.24,steel);
  for(const s of sides){
   box(s*.85,1.23,1.05,1.59,2.44,.075,0x365569);
   box(s*.85,2.22,1.1,1.56,.075,.05,0x9babb3);
   box(s*.14,1.15,1.14,.046,.72,.075,0xe6d4a8);
   box(s*2.29,2.43,.83,.22,.37,.21,0xffedbe);
  }
  if(entry.block!=='B'&&['science','engineering','communication','health','law','dean'].includes(kind)){
   const railColor=kind==='science'?0xc98236:0x546265;
   for(const side of sides){
    const u=side*3.04;
    let previous=null;
    for(let j=0;j<9;j++){
     const v=3.3+j*.92,[a,c]=point(u,v);
     if(!allowed(a,c,false,.1)||!roadClear(a,c,.52)){previous=null;continue;}
     const level=alt(a,c);
     if(previous){
      const dy=level-previous.y,tilt=-Math.atan2(dy,.92);
      const mx=(a+previous.x)/2,mz=(c+previous.z)/2,my=(level+previous.y)/2;
      const span=Math.hypot(.92,dy)+.023;
      part(mx,my+.93,mz,.085,.079,span,railColor,angle,undefined,tilt);
      part(mx,my+.1,mz,.21,.36,span,0xb1a392,angle,undefined,tilt);
      part(a,level+.47,c,.066,.95,.066,railColor,angle);
      if(!previous.linked)part(previous.x,previous.y+.47,previous.z,.066,.95,.066,railColor,angle);
      obstacle(mx,mz,.21,.92,angle);
     }
     previous={x:a,z:c,y:level,linked:!!previous};
    }
   }
  }
  for(const side of sides){
   const u=side*(half+1.12);
   for(const v of [3.8,7.15]){
    const [a,c]=point(u,v);
    if(!allowed(a,c,false,1.05)||!roadClear(a,c,1.1))continue;
    const level=alt(a,c)-y;
    box(u,level+.18,v,1.65,.52,1.65,0xad9982);
    box(u,level+.47,v,1.52,.13,1.52,0x534537);
    box(u,level+1.05,v,1.43,1.37,1.43,0x527242,geometry.crown);
    if(kind==='law'||kind==='education'||kind==='engineering')
     box(u,level+2.05,v,1.86,3.68,1.86,0x386043,geometry.pine);
    else for(let j=-2;j<=2;j++)box(u+j*.24,level+1.47,v+.24,.23,.22,.24,j%2?0xeee2bb:0xcd5440,geometry.crown);
    obstacle(a,c,1.65,1.65,angle);
   }
  }
 }
 return {style,southernSites,setDoors,portal,approachTest};
})();
