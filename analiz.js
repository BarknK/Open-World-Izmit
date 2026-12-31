'use strict';

const schoolS=550, streetEnd=690, roomZ=400, storey=4.4;
const entrance={x:15.7,z:-schoolS+5.1};
let floorIndex=-1,previousView=false;
const schoolPeople=[];
const staff=[
  {name:'Neco',subject:'Fizik',topic:'Kuvvet ve hareket',formula:'F = m · a',color:0x167978,
   height:.84,bald:true,belly:true,
   greeting:'Hoş geldin! Tramvay fren yapınca neden öne doğru eğildiğini hiç düşündün mü?',
   explanation:'Buna eylemsizlik diyoruz. Tramvay yavaşlar, ama vücudun aynı hızla ilerlemeye devam etmek ister. Tutununca sana da yavaşlatıcı bir kuvvet etki eder.',
   problem:'Kütlesi 2 kg olan bir cisme 10 N net kuvvet etki ediyor. İvme kaç m/s² olur?',answers:['5','10','20'],correct:0,solution:'İvmeyi bulmak için net kuvveti kütleye bölüyoruz. 10 ÷ 2 = 5 m/s².',
   advice:'Önce cismi tek başına çiz. Sonra ona etki eden kuvvetleri oklarla göster. Denklemi en son kur.'},
  {name:'Abdurrahman',subject:'Fizik',topic:'Işık ve yansıma',formula:'θᵢ = θᵣ',color:0x406091,
   height:.96,hair:0xe6e6df,glasses:true,
   greeting:'Merhaba, hoş geldin. Bugün körfezdeki yansımalar üzerinden optik çalışıyoruz.',
   explanation:'Işığın yüzeye geldiği açı ile yansıdığı açı eşittir. İkisini de yüzeye dik çizilen doğruya, yani normale göre ölçeriz.',
   problem:'Bir ışın aynanın yüzeyiyle 30° yapıyor. Yansıyan ışın normalle kaç derece yapar?',answers:['30°','60°','90°'],correct:1,solution:'Normal yüzeye diktir. Gelme açısı 90° − 30° = 60° olur. Yansıma açısı da 60°.',
   advice:'Işın sorularında önce normali çiz. Verilen açının yüzeyle mi yoksa normalle mi ölçüldüğünü kontrol et.'},
  {name:'İlker',subject:'Matematik',topic:'Denklemler',formula:'3x + 4 = 19',color:0x9f553c,
   height:1,belly:true,bald:true,beard:true,
   greeting:'Selam! Serkan’la ikiziz. Bugün bir denklemi birlikte çözelim mi?',
   explanation:'Denklemi bir terazi gibi düşün. Eşitliği korumak için bir tarafa yaptığın işlemi diğer tarafa da yap. Önce sabit terimi kaldır, sonra katsayıya böl.',
   problem:'Tahtadaki 3x + 4 = 19 denkleminde x kaçtır?',answers:['3','4','5'],correct:2,solution:'İki taraftan 4 çıkarınca 3x = 15 kalır. Üçe bölünce x = 5.',
   advice:'Bulduğun sayıyı ilk denklemde yerine koy. İki taraf eşitse çözümünü doğrulamış olursun.'},
  {name:'Serkan',subject:'Matematik',topic:'Dik üçgenler',formula:'a² + b² = c²',color:0x624b88,
   height:1,belly:true,beard:true,hair:0x3b2a25,
   greeting:'Hoş geldin! İlker’le beni karıştırdıysan saçlarıma bak. Geometriyle aran nasıl?',
   explanation:'Dik üçgende dik kenarların kareleri toplamı hipotenüsün karesine eşittir. Hipotenüs, dik açının karşısındaki en uzun kenardır.',
   problem:'Dik kenarları 6 ve 8 metre olan üçgenin hipotenüsü kaç metredir?',answers:['10','12','14'],correct:0,solution:'6² + 8² = 36 + 64 = 100. Pozitif karekökü 10 metredir.',
   advice:'Şekli yeniden çiz ve verilen uzunlukları üzerine yaz. Dik açı işaretini görmeden Pisagor uygulama.'}
];
function emblem(parent,x,y,z,size){
  const logo=texture(256,256,c=>{
    c.fillStyle='#171920';c.fillRect(0,0,256,256);
    c.strokeStyle='#f5f2ea';c.lineWidth=6;c.beginPath();c.arc(128,128,118,0,tau);c.stroke();
    c.lineWidth=10;c.beginPath();c.moveTo(57,181);c.lineTo(124,57);c.quadraticCurveTo(143,215,208,144);c.stroke();
    c.strokeStyle='#d83e47';c.lineWidth=8;c.beginPath();c.ellipse(124,130,77,22,-.28,pi*.77,tau*1.09);c.stroke();
  });
  panel(parent,logo,x,y,z,size,size);
}
function academyFront(){
  const p=group(town,16.6,0,-schoolS,-pi/2);
  const cladding=0x566372,stone=0xe0ded5,black=0x1a1b24;
  box(p,cladding,0,8.8,-7.6,14,17.6,15);
  block(24,-schoolS,15.6,14,18);
  shops.push({x:16.6,z:-schoolS,w:14,name:'Analiz'});
  box(p,cladding,-.9,10.88,.45,9.43,12.35,1.12);
  for(let i=0;i<17;i++) box(p,0x36444f,-.9,5+i*.707,1.024,9.44,.039,.05);
  for(const x of [-6.76,-5.12,3.32,6.76]){
    const z=Math.abs(x)>6?.105:1.18;
    box(p,stone,x,10.89,z,.69,12.11,.59);
    for(let i=-2;i<=2;i++) box(p,0xbcbdbb,x+i*.109,10.88,z+.298,.029,11.37,.035);
    for(const y of [5.13,16.63]) for(let i=0;i<3;i++)
      box(p,stone,x,y+i*.12,z,.82+i*.112,.135,.76+i*.09);
  }
  for(const x of [-2.66,.86]) box(p,stone,x,10.87,1.17,.28,11.42,.35);
  for(let i=0;i<6;i++){
    const y=6.13+i*1.866;
    const pane=shape(p,paneGeometry,i%2?0x2675a3:0x215886,-.9,y,1.17,3.24,1.84,.12);
    if(i===0){pane.position.z+=.212;pane.rotation.x=-.23;}
  }
  for(let i=0;i<3;i++){
    const y=6.6+3.95*i;
    windowBand(p,5.1,y,-.07,1.66,2.27,1,stone,0x174265,false);
    box(p,stone,5.1,y+1.14,.057,.41,.39,.21);
    for(const side of [-1,1]) box(p,stone,5.1+side*.75,y-1.21,.07,.17,.54,.21);
  }
  for(const [x,w,z] of [[-.9,10.1,1.26],[-6.3,1.67,.09],[5.48,3.13,.09]]){
    box(p,cladding,x,17.33,z,w,1.06,.81);
    for(const y of [16.86,17.73,17.96]) box(p,stone,x,y,z,w+.32,.16,1.19);
    const n=Math.round(w/1.4);
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5);
      box(p,stone,u,17.33,z+.43,.42,.58,.14);
      box(p,0xacb1b3,u,17.33,z+.521,.18,.29,.065);
    }
    windowBand(p,x,18.87,z-.54,w-.28,1.72,Math.max(1,n-1),stone,0x506882,false);
  }
  box(p,black,-.9,10.68,1.32,3.18,4.13,.12);
  emblem(p,-.9,11.88,1.391,1.39);
  lettering(p,'ANALİZ','#171920','white',-.9,10.86,1.404,2.85,.72);
  lettering(p,'ÖZEL ÖĞRETİM KURSU','#af2933','white',-.9,10.31,1.408,2.8,.31);
  lettering(p,'EĞİTİMDE  1’İZ','#171920','white',-.9,9.39,1.406,2.94,.51);
  box(p,black,0,4.21,.68,14,1.6,1.61);
  lettering(p,'A N A L İ Z','#191a21','white',-.56,4.43,1.51,8.64,1.18);
  lettering(p,'ÖZEL ÖĞRETİM KURSU','#191a21','white',-.56,3.72,1.515,7.26,.45);
  for(const side of [-1,1]) emblem(p,side*5.78,4.2,1.51,1.36);
  box(p,black,0,1.75,.045,14,3.5,.32);
  windowBand(p,-1.71,1.61,.21,9.87,3.11,4,stone,0x213346,false);
  lettering(p,'C L E İ M','#21222a','#e5aa5a',-1.71,2.76,.414,9.61,.74);
  for(const u of [-5.41,-3.52,-1.62,.26,2.08]) displayWindow(group(p,0,0,.39),u,'Mavi Jeans',black);
  for(const u of [3.78,6.47]) box(p,0xb43141,u,1.53,.37,.117,3.06,.16);
  windowBand(p,5.12,1.35,.265,2.43,2.66,2,iron,0x234056,false);
  lettering(p,'Özel Öğretim Kursu','#20232b','white',5.1,3.09,.439,2.99,.49);
  lettering(p,'44/1','#245686','white',3.48,1.89,.42,.48,.35);
  for(const u of [4.98,5.26]) rod(p,cream,u,1.24,.56,.033,.65);
  box(p,0xad3331,5.12,.037,1.1,2.55,.071,1.21);
  for(let i=-5;i<=5;i++) box(p,0xffedbc,i*1.15,3.39,1,.38,.049,.34);
  for(const side of [-1,1]){
    const neighbour=group(p,side*12.48,0,0);
    block(22,-schoolS+side*12.48,13.4,10.93,20);
    shops.push({x:16.6,z:-schoolS+side*12.48,w:10.93});
    box(neighbour,side<0?0xf1e4c5:0xd69b87,0,9.77,-6,10.93,19.54,12);
    for(let i=0;i<5;i++){
      const y=5.13+i*3.12;
      if(side<0) {
        for(const x of [-3.49,-1.81,1.81,3.49]){
          oval(neighbour,0x965353,x,y+.46,.024,1.61,1.61,.3);
          windowBand(neighbour,x,y,.12,1.59,1.54,1,0x955051,0x486474,false);
        }
      } else {
        windowBand(neighbour,0,y,.02,9.68,2.29,7,stone,0x67838e);
        balcony(neighbour,0,y-1.32,9.65,0xb6533e,true);
      }
    }
    windowBand(neighbour,0,1.45,.05,10.63,2.81,6,iron,0x3c5159);
    lettering(neighbour,side<0?'FIBONACCI     •     BeeShop':'vodafone',side<0?'#f4e6d8':'#cc2629',side<0?'#49382b':'white',0,3.22,.29,10.85,1.03);
    if(side<0) box(neighbour,0xc74336,-2.24,2.68,.87,6.2,.12,1.75).rotation.x=.17;
  }
}

function eastBoulevard(){
  // Preserve the earlier route's compressed distances. The boulevard continues east.
  const extension=groundExtension(pavement,14,92,0);
  extension.material.map.repeat.set(11.5,62.5);
  groundExtension(road,9,5.4,.009);
  for(const [x,w,c] of [[3.7,2.1,0xd77b67],[2.68,.065,white],[4.72,.065,white],[6.22,.18,cream],[11.78,.18,cream],[-3.1,.16,0x888e88]]){
    box(town,c,x,x===3.7?-.01:-.001,-490,w,.044,500);
  }
  for(let s=208;s<710;s+=3){
    box(town,white,9,.024,-s,.1,.012,1.6);
    box(town,white,3.7,.024,-s,.067,.012,1.1);
  }
  for(let s=212;s<710;s+=12){
    if(Math.abs(s-schoolS)<15 || Math.abs(s-678)<8) continue;
    for(const x of [-4.5,5.59]){
      const z=-s+(x<0?0:2);
      const h=rand(4.5,6.8);
      branch(town,0x79614d,vec(x,0,z),vec(x+.26,h,z),.38);
      for(let j=0;j<6;j++){
        const a=j*pi/3;
        const u=x+Math.cos(a)*2.29,v=z+Math.sin(a)*2.29;
        branch(town,0x766151,vec(x,h*.59,z),vec(u,h+.45,v),.13);
        lump(town,pick(greens),u,h+1.24,v,4.86,rand(3.5,5.9),4.82);
      }
      lump(town,pick(greens),x,h+2.8,z,5.73,4.8,5.68);
      block(x,z,.82,.82,6);
    }
    if(s%24===20){bench(-4.1,-s-5,1);lamp(5.6,-s-4);}
  }
  for(const s of [203,306,410,491,545,608,678]){
    for(let j=0;j<9;j++)box(town,cream,6.65+j*.59,.026,-s,.31,.02,3.7);
  }
  for(const side of [-1,1]){
    const ranges=side<0?[[193,301],[311,403],[415,519],[523,604],[612,668],[689,729]]:
      [[193,301],[311,403],[415,486],[496,532],[568,604],[612,668]];
    for(const [a,b] of ranges){
      const count=Math.round((b-a)/14);
      for(let i=0;i<count;i++){
        const w=(b-a)/count;
        const s=a+(i+.5)*w;
        const x=side<0?-10.7:16.6;
        const p=group(town,x,0,-s,-side*pi/2);
        const h=pick([10.3,13.7,16.62,19.34,22.5]);
        const color=pick(facades);
        box(p,color,0,h/2,-6,w,h,12);
        distantFront(p,w-.06,h,i+count);
        block(x+side*6,-s,12,w,h);
        shops.push({x,z:-s,w});
        const glass=pick([0x35485a,0x476768,0x394e54]);
        windowBand(p,0,1.42,.17,w-.38,2.77,6,iron,glass,false);
        box(p,pick([0x30504e,0x973733,0x223a48,0x5f4d3d]),0,3.24,.32,w,.76,.62);
        if(i%3===0) for(let y=3.87;y<h-2;y+=3.12) balcony(p,1.24,y,5.65,color,true);
        if(i%4===2) flag(p,-3.35,5.1,.67);
      }
    }
  }
  streetSign(-4.1,-276,0,'Yeni Cuma','Cumhuriyet Caddesi');
  streetSign(-4.1,-405,0,'Leyla Atakan Cd.','Cengiz Topel Cd.');
  streetSign(-4.1,-528,0,'Analiz Özel Öğretim →','Cengiz Topel Cd. 44/1');
  streetSign(-4.1,-659,0,'Gazanfer Bilge Blv.','Milli İrade Meydanı →');
  streetSign(14,-677,-pi/2,'Milli İrade Meydanı','Şehit Rafet Karacan Blv.');
  box(town,0x677075,0,.012,-678,56,.025,8);
  for(const z of [-672,-704]){
    box(town,0x7ba859,34,.05,z,33,.097,5.2);
    for(let x=21;x<50;x+=6) palm(x,z);
  }
  rod(town,0x939b99,31,.04,-688,11,.08);
  rod(town,0xe1d8bf,31,.09,-688,9.9,.04);
  rod(town,iron,31,8,-688,.117,16);
  panel(town,flagMap,31,14.6,-690.97,6,4).rotation.y=-pi/2;
  block(31,-688,.39,.39,16);
  const square=group(town,43,0,-688,-pi/2);
  lettering(square,'MİLLİ İRADE MEYDANI','#0f5857','white',0,1.42,0,15,1.74);
  box(square,0x34534d,0,1.14,-.17,15,2.28,.31);
  block(43,-688,.45,15,2.3);
  // Low pavilion and shaded seating at the far edge of the square.
  for(const z of [-699,-688,-677]){
    const bay=group(town,55,0,z,-pi/2);
    box(bay,0xbfad91,0,2.13,-4.9,11,4.26,9.8);
    windowBand(bay,0,1.8,.061,10.8,3.52,8,iron,0x638594);
    for(let j=-5;j<=5;j++)box(bay,wood,j,2.11,.52,.118,4.22,1.21);
    box(bay,cream,0,4.29,.12,11.02,.43,3.4);
    box(bay,iron,0,4.58,.12,11.02,.16,3.4);
  }
  for(const z of [-700,-676]){
    for(const x of [20,30,40]){bench(x,z,-1);lamp(x+2,z);}
  }
  for(let j=0;j<16;j++){
    const z=-733+j*6.4;
    lump(town,0x719376,92,1,z,61,19+9*Math.sin(j*.6),35);
    tree(62,z,1.2);
  }
  for(let j=0;j<9;j++) tree(18+j*4.75,-710,.91);
  academyFront();
}
function groundExtension(source,x,width,y){
  const map=source.clone();
  map.repeat.set(width/8,500/8);
  const mesh=new T.Mesh(plane,new T.MeshLambertMaterial({map}));
  mesh.rotation.x=-pi/2;
  mesh.position.set(x,y,-490);
  mesh.scale.set(width,500,1);
  mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
}

function boardArt(teacher,i){
  return texture(1024,440,(c,w,h)=>{
    c.fillStyle='#143f3e';c.fillRect(0,0,w,h);
    c.fillStyle='#f4e4b5';c.font='bold 48px Segoe UI';c.fillText(teacher.topic,51,76);
    c.fillStyle='#f3f3e3';c.font='italic 64px Georgia';c.fillText(teacher.formula,54,220);
    c.font='32px Segoe UI';c.fillStyle='#addbd2';c.fillText(teacher.name+' Hoca   /   '+teacher.subject,56,379);
    c.strokeStyle='#f7cc70';c.lineWidth=6;
    c.beginPath();
    if(i===0){
      c.strokeRect(620,182,156,115);c.moveTo(563,300);c.lineTo(965,300);
      c.moveTo(776,233);c.lineTo(944,233);c.lineTo(919,207);c.moveTo(944,233);c.lineTo(919,259);
      c.fillText('F',857,201);
    } else if(i===1){
      c.moveTo(555,326);c.lineTo(974,326);c.moveTo(573,106);c.lineTo(763,326);c.lineTo(953,106);
      c.moveTo(763,326);c.lineTo(763,53);
    } else if(i===2){
      c.fillText('3x = 19 − 4',617,134);c.fillText('3x = 15',617,222);c.fillText('x = ?',617,310);
    } else {
      c.moveTo(629,90);c.lineTo(629,331);c.lineTo(934,331);c.closePath();
      c.strokeRect(629,301,30,30);c.fillText('6',590,217);c.fillText('8',759,374);c.fillText('?',803,193);
    }
    c.stroke();
  });
}
function teachingKit(room,i){
  const p=group(room,3.94,0,-6.49);
  box(p,0x70462f,0,.46,0,2.93,.91,1.02);
  box(p,0xe1b478,0,.96,0,3.04,.12,1.16);
  for(const side of [-1,1]){
    box(p,0xb48054,side*.72,.47,.519,1.41,.79,.032);
    box(p,cream,side*.16,.62,.557,.052,.21,.043);
  }
  const brass=0xf0b451,blue=0x3f9cba,red=0xc7463c;
  if(i===0){
    // Newton's cradle.
    box(p,iron,0,1.07,0,2,.095,.84);
    for(const s of [-1,1]){
      for(const x of [-.88,.88])rod(p,brass,x,1.58,s*.32,.023,.98);
      box(p,brass,0,2.07,s*.32,1.81,.051,.047);
      for(let n=-2;n<=2;n++)branch(p,iron,vec(n*.279,2.06,s*.32),vec(n*.279,1.37,0),.012,pole);
    }
    for(let n=-2;n<=2;n++)oval(p,0x9faebd,n*.279,1.37,0,.278,.278,.278);
  }else if(i===1){
    // An optical bench with a lamp, convex lens and projection screen.
    box(p,iron,0,1.105,0,2.67,.157,.369);
    for(const x of [-1,0,1])rod(p,iron,x,1.43,0,.041,.61);
    rod(p,red,-1,1.72,0,.178,.43).rotation.z=pi/2;
    oval(p,blue,0,1.72,0,.119,.785,.785);
    box(p,white,1,1.72,0,.066,.92,.86);
    box(p,brass,.09,1.72,0,1.77,.025,.025);
  }else if(i===2){
    rod(p,iron,0,1.08,0,.42,.12);rod(p,brass,0,1.6,0,.054,1.1);
    box(p,brass,0,2.11,0,2.16,.076,.071);
    for(const s of [-1,1]){
      rod(p,brass,s*.93,1.39,0,.4,.052);
      for(const a of [-1,1])branch(p,iron,vec(s*.93,2.12,0),vec(s*.93+a*.38,1.39,0),.012,pole);
      if(s===1)box(p,blue,.93,1.59,0,.35,.35,.35);
      else for(const x of [-1.08,-.78])box(p,red,x,1.52,0,.203,.203,.203);
    }
  }else{
    shape(p,cone,brass,-.88,1.49,0,.76,.94,.76);
    oval(p,red,0,1.36,0,.685,.685,.685);
    box(p,blue,.93,1.32,0,.6,.6,.6).rotation.y=.43;
  }
}
function makeClassrooms(){
  staff.forEach((teacher,i)=>{
    const p=group(town,0,i*storey,roomZ);
    teachingKit(p,i);
    const color=teacher.color;
    const wall=0xf2eadc;
    box(p,0xd5b791,0,-.095,0,14,.19,18);
    for(let j=-8;j<=8;j++) box(p,0xb99a76,0,.002,j,14,.004,.019);
    box(p,0xfaf5e9,0,4.19,0,14,.16,18);
    for(const side of [-1,1]){
      box(p,wall,side*7,2.08,0,.19,4.2,18);
      box(p,wall,0,2.08,side*9,14,4.2,.19);
      box(p,color,side*6.87,.55,0,.12,1.1,18);
      box(p,color,0,.55,side*8.87,13.8,1.1,.12);
      for(const z of [-5,-.5,4]){
        box(p,0xe1e2d8,side*3,4.06,z,2.9,.14,.9);
        box(p,0xfffdee,side*3,3.96,z,2.65,.06,.68);
      }
      for(let j=0;j<3;j++){
        const window=group(p,side*6.87,0,-5.6+j*4,-side*pi/2);
        windowBand(window,0,2.35,.02,3.37,2.55,3,white,0x98c7d6);
        for(let l=0;l<6;l++) box(window,0xdce2da,0,3.5-l*.092,.193,3.42,.048,.125);
        box(window,wood,0,.98,.15,3.58,.107,.47);
      }
    }
    box(p,color,0,2.06,-8.81,13.7,4.1,.095);
    box(p,wood,0,2.12,-8.63,6.7,2.91,.2);
    panel(p,boardArt(teacher,i),0,2.13,-8.51,6.49,2.74);
    box(p,cream,0,.78,-8.38,6.66,.093,.41);
    for(let j=0;j<5;j++) box(p,pick([white,0xffbb54,0x68dbdd]),1.7+j*.2,.86,-8.36,.136,.033,.04);
    panel(p,flagMap,-5,2.58,-8.683,2.03,1.35);
    const clock=texture(256,256,c=>{
      c.fillStyle='#faf9f0';c.fillRect(0,0,256,256);c.strokeStyle='#213647';c.lineWidth=6;
      c.beginPath();c.arc(128,128,120,0,tau);c.stroke();
      for(let n=0;n<12;n++){const a=n*pi/6;c.beginPath();c.moveTo(128+Math.cos(a)*95,128+Math.sin(a)*95);c.lineTo(128+Math.cos(a)*109,128+Math.sin(a)*109);c.stroke();}
      c.beginPath();c.moveTo(85,86);c.lineTo(128,128);c.lineTo(209,99);c.stroke();
    });
    panel(p,clock,4.98,2.8,-8.68,.87,.87);
    for(const x of [-4.25,4.25]){
      box(p,wall,x,2.06,4.65,5.49,4.12,.16);
      box(p,color,x,.55,4.65,5.49,1.1,.23);
      box(p,wood,Math.sign(x)*1.52,1.65,4.65,.15,3.3,.27);
      windowBand(p,x,2.12,4.76,3.62,1.47,3,cream,0x86a9b4);
    }
    box(p,wall,0,3.65,4.65,3.12,.92,.21);
    lettering(p,teacher.name+' Hoca  ·  '+teacher.subject,'#173c46','#f3eacf',0,3.53,4.79,4.45,.53);
    const lift=group(p,6.78,0,6.89,-pi/2);
    box(lift,iron,0,1.64,0,3.35,3.28,.16);
    for(const side of [-1,1])box(lift,0xa1adb2,side*.67,1.42,.109,1.31,2.8,.1);
    lettering(lift,'ASANSÖR    '+(i+1),'#142936','#ffd680',0,3.02,.152,2.52,.35);
    box(lift,0xffc669,1.52,1.24,.15,.139,.27,.071);
    const exit=group(p,0,0,8.82,pi);
    windowBand(exit,0,1.51,.03,3.12,2.98,2,iron,0x476071,false);
    lettering(exit,'ÇIKIŞ  •  CENGİZ TOPEL CD.','#126348','white',0,3.23,.13,3.5,.39);
    for(const x of [-5,-3.38,3.38,5]){
      box(p,color,x,1.22,8.49,1.57,2.43,.71);
      for(let j=0;j<3;j++) box(p,cream,x,2.08-j*.114,8.12,.83,.043,.04);
      box(p,iron,x+.49,1.26,8.08,.093,.44,.09);
    }
    for(const x of [-3.65,-1.72,1.72,3.65]) for(const z of [-2.26,.02,2.3]){
      box(p,0xd7a96f,x,.792,z,1.52,.109,.81);
      box(p,0x99734b,x,.567,z-.31,1.49,.37,.07);
      for(const side of [-1,1]){
        box(p,iron,x+side*.63,.386,z,.072,.78,.64);
        box(p,iron,x+side*.24,.246,z+.79,.055,.49,.45);
      }
      soft(p,color,x,.49,z+.8,.65,.088,.62);
      soft(p,color,x,.834,z+1.07,.63,.61,.099);
      box(p,white,x,.865,z,.51,.032,.32).rotation.y=.13;
      box(p,pick(clothes),x+.42,.87,z+.08,.18,.048,.33);
    }
    box(p,wood,-3.94,.84,-6.49,3.03,.13,1.19);
    box(p,0x79513b,-3.94,.41,-6.49,2.86,.82,1.01);
    for(let j=0;j<6;j++) box(p,pick(clothes),-4.83,.94+j*.064,-6.56,.72,.056,.49);
    box(p,iron,-3.46,.956,-6.59,.85,.065,.63);
    box(p,0x324554,-3.46,1.21,-6.28,.87,.54,.051).rotation.x=.12;
    for(const x of [-6.18,6.18]){
      rod(p,0xae623e,x,.31,-7.42,.375,.62);
      for(let j=-2;j<=2;j++) lump(p,0x528456,x+j*.119,1.04,-7.42,.36,1.29,.43).rotation.z=-j*.24;
    }
  });
}
function classCast(){
  staff.forEach((teacher,i)=>{
    const y=i*storey;
    const model=person(false,teacher);
    model.root.scale.setScalar(teacher.height);
    model.root.position.set(0,y,roomZ-5.62);
    schoolPeople.push({model,i,teacher});
    for(const x of [-3.65,-1.72,1.72,3.65]) for(const z of [-2.26,.02,2.3]){
      if(rand()<.29) continue;
      const student=person();
      student.root.scale.setScalar(.875);
      student.root.position.set(x,y-.217,roomZ+z+.75);
      student.root.rotation.y=pi;
      student.shadow.visible=false;
      for(const {leg,arm,side} of student.limbs){
        leg.rotation.x=-pi/2;
        leg.scale.y=.64;
        box(student.body,0x354253,.117*side,.53,.47,.18,.56,.22);
        soft(student.body,cream,.117*side,.299,.53,.21,.14,.34);
        arm.rotation.x=-1.03;
      }
      schoolPeople.push({model:student,i});
    }
  });
}
function updateClass(t,dt){
  for(const actor of schoolPeople){
    if(actor.i!==floorIndex) continue;
    const m=actor.model;
    if(actor.teacher){
      pose(m,0,dt,t);
      m.root.rotation.y=Online.active()?.4*Math.sin(t*.64+actor.i):Math.atan2(pos.x,pos.z-m.root.position.z);
      m.limbs[1].arm.rotation.x=-.67-.39*Math.sin(t*2);
    }else{
      m.body.rotation.x=.11+.066*Math.sin(t*1.77+m.phase);
      m.body.rotation.y=.14*Math.cos(t+m.phase);
      m.limbs[1].arm.rotation.x=-1.06+.105*Math.sin(t*4+m.phase);
    }
  }
}
function classroomWalkable(x,z){
  const local=z-roomZ;
  if(Math.abs(x)>6.32 || Math.abs(local)>8.28) return false;
  if(Math.abs(local-4.65)<.39 && Math.abs(x)>1.18) return false;
  if(local>7.64 && Math.abs(x)>2.28) return false;
  if(Math.abs(x)>.71 && Math.abs(x)<4.71 && local> -2.98 && local<3.75) return false;
  if(Math.abs(Math.abs(x)-3.94)<1.82 && Math.abs(local+6.49)<.91) return false;
  if(Math.abs(x)>5.58 && local< -6.74) return false;
  return Math.hypot(x,local+5.62)>.79;
}


// Indoor coordinates are local to the four stacked classrooms.
function openPanel(id){
  HUD.pauseInput();
  $(id).showModal();
}
function leaveSchool(){
  if(floorIndex<0) return;
  floorIndex=-1;
  if(firstPerson!==previousView) toggleCamera();
  $('levels').hidden=true;
}
function selectFloor(i){
  if($('lift').open) $('lift').close();
  if(i<0){
    leaveSchool();
    pos.set(entrance.x-1.6,0,entrance.z);
    yaw=pi/2;pitch=.06;
  }else{
    if(floorIndex<0){
      previousView=firstPerson;
      if(!firstPerson)toggleCamera();
    }
    floorIndex=i;
    pos.set(0,i*storey,roomZ+4.02);
    yaw=0;pitch=.042;
    $('levels').hidden=false;
    $('levels').textContent='L  ·  '+(i+1)+'. kat  /  Asansör';
  }
  player.root.rotation.y=pi+yaw;
  updateAction();
  startMusic();
}
function openLift(){
  if(floorIndex<0)return;
  $('floorList').replaceChildren();
  for(const [i,t] of staff.entries()){
    const item=document.createElement('button');
    item.textContent=(i+1)+'. kat   ·   '+t.name+' Hoca   /   '+t.subject;
    if(i===floorIndex)item.className='current';
    item.onclick=()=>selectFloor(i);
    $('floorList').append(item);
  }
  const exit=document.createElement('button');
  exit.textContent='↗  Caddeye çık';
  exit.onclick=()=>selectFloor(-1);
  $('floorList').append(exit);
  openPanel('lift');
}
function updateAction(){
  let label='';
  if(floorIndex>=0){
    if(pos.z>roomZ+6.87&&Math.abs(pos.x)<2.24) label='Caddeye çık';
    else if(pos.z>roomZ+4.9) label='Asansörü çağır';
    else label=staff[floorIndex].name+' Hoca ile konuş';
  } else if(Math.abs(pos.z+schoolS)<8.7&&pos.x> -4.5) label='Analiz’e gir';
  const btn=$('action');
  if(btn.hidden!==!label)btn.hidden=!label;
  if(label&&btn.textContent!=='R  ·  '+label) btn.textContent='R  ·  '+label;
}
function interact(){
  if($('action').hidden) return;
  if(floorIndex<0)selectFloor(0);
  else if(pos.z>roomZ+6.87&&Math.abs(pos.x)<2.24)selectFloor(-1);
  else if(pos.z>roomZ+4.9)openLift();
  else startChat();
}
function startChat(){
  const t=staff[floorIndex];
  $('teacher').textContent=t.name+' Hoca';
  $('subject').textContent=(floorIndex+1)+'. KAT   /   '+t.subject.toLocaleUpperCase('tr-TR');
  $('messages').replaceChildren();
  $('question').value='';
  let quiz=false;
  function say(message,mine=false){
    const p=document.createElement('p');
    if(mine)p.className='mine';
    p.textContent=message;
    $('messages').append(p);
    $('messages').scrollTop=$('messages').scrollHeight;
  }
  function options(){
    $('choices').replaceChildren();
    for(const label of (quiz?[...t.answers,'Çözümü göster']:['Konuyu anlat','Soru sor','Nasıl çalışayım?','Görüşürüz'])){
      const b=document.createElement('button');
      b.textContent=label;b.onclick=()=>answer(label);
      $('choices').append(b);
    }
  }
  function answer(message){
    message=message.trim();
    if(!message)return;
    const q=message.toLocaleLowerCase('tr-TR');
    say(message,true);
    const number=q.match(/-?\d+(?:[.,]\d+)?/);
    if(/görüş|hoşça kal|bye|sonra konuş/.test(q)){$('chat').close();return;}
    if(quiz&&(number||/çöz|bilmiyorum|cevap ne/.test(q))){
      const good=number&&Number(number[0].replace(',','.'))===parseFloat(t.answers[t.correct]);
      say((good?'Doğru, eline sağlık! ':number?'Birlikte kontrol edelim. ':'')+t.solution);
      quiz=false;
    }else if(/soru|sına|test|örnek/.test(q)){
      quiz=true;say(t.problem);
    }else if(/ikiz|kardeş/.test(q)){
      say(floorIndex>=2?(floorIndex===2?'Serkan ikizim, üst katta geometri anlatıyor.':'İlker ikizim, bir alt katta denklem çözüyor.'):'İlker ve Serkan ikiz kardeş. Onları üçüncü ve dördüncü katta bulabilirsin.');
    }else if(/çalış|tavsiye|öner|sınav|tyt|ayt/.test(q))say(t.advice);
    else if(/merhaba|selam|nasılsın|günaydın/.test(q))say('Selam, iyiyim! Bugünkü konumuz '+t.topic.toLocaleLowerCase('tr-TR')+'. İstersen önce anlatayım, sonra bir soru çözelim.');
    else if(/adın|kimsin|hangi ders/.test(q))say('Ben '+t.name+'. Analiz’de '+t.subject.toLocaleLowerCase('tr-TR')+' derslerine giriyorum.');
    else if(/teşekkür|sağ ol|sağol/.test(q))say('Rica ederim. Aklına takılan bir şey olursa yine gel.');
    else if(/kat|nerede|asansör/.test(q))say('Asansöre L ile ulaşabilirsin. Neco ve Abdurrahman ilk iki katta, İlker ve Serkan üst katlarda.');
    else if(/anlat|konu|neden|evet|olur|kuvvet|hareket|ışık|yansıma|denklem|üçgen|pisagor|fizik|matematik|formül|bilmiyorum/.test(q)){
      quiz=false;say(t.explanation+'  '+t.formula);
    }else say('Bugün “'+t.topic+'” üzerine çalışıyoruz. Konuyu anlatmamı ister misin, yoksa bir soru mu çözsek?');
    options();
  }
  $('chatForm').onsubmit=e=>{e.preventDefault();answer($('question').value);$('question').value='';};
  say(t.greeting);options();openPanel('chat');
}
function setupSchool(){
  for(const id of ['places','chat','lift']){
    const d=$(id);
    d.querySelector('.close').onclick=()=>d.close();
    d.onclose=()=>{if(id==='places')$('travel').setAttribute('aria-expanded',String($('campusPlan').open));};
  }
  $('levels').onclick=openLift;
  $('action').onclick=interact;
  $('map').onclick=()=>showPlaces(true);
  $('atlas').onclick=e=>{
    const b=$('atlas').getBoundingClientRect();
    const x=(e.clientX-b.left)*900/b.width,y=(e.clientY-b.top)*350/b.height;
    const idx=atlasPins.findIndex(([u,v,w])=>w?Math.abs(x-u)<w&&Math.abs(y-v)<16:Math.hypot(u-x,v-y)<21);
    if(idx>=0)visit(idx);
  };
}

let cityAtlas=null;
const atlasPins=[];
function drawAtlas(park=false){
  const c=$('atlas').getContext('2d');
  const X=z=>105-z*1.065,Y=x=>82+x*1.24;
  c.setTransform(2,0,0,2,0,0);
  const here=Regions.current()===(park?'seka':'city');
  $('atlasTitle').textContent=park?'Sekapark':'İzmit Çarşı';
  $('regionHint').hidden=here;
  $('regionHint').textContent=(park?'Sekapark’a':'Çarşı’ya')+' geçmek için haritadan veya listeden bir nokta seç.';
  $('destinations').hidden=park;$('parkStops').hidden=!park;
  $('atlasCity').setAttribute('aria-pressed',String(!park));
  $('atlasSeka').setAttribute('aria-pressed',String(park));
  if(park){Sekapark.atlas(c,atlasPins);return;}
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
  function label(s,x,y,size=14,color='#274d51',align='left'){
    c.textAlign=align;c.textBaseline='middle';c.font='bold '+size+'px Segoe UI';c.fillStyle=color;c.fillText(s,x,y);
  }
  rect(0,0,900,350,'#e7e4d6');
  rect(0,Y(151),900,110,'#71c1ce');
  rect(0,Y(108),307,53,'#a6ce92');
  rect(0,Y(78),307,18,'#97a5a6');
  rect(0,Y(99),307,7,'#97a5a6');
  rect(0,Y(46),307,10,'#5d8c8b');
  rect(0,Y(49),307,2,'#f6e7ba');
  for(const b of cityAtlas.blocks)rect(X(b.z+b.d/2),Y(b.x-b.w/2),b.d*1.065,b.w*1.24,'#c1b8a9');
  rect(X(bridgeZ)-4,Y(61),8,111,'#fff7d8');
  rect(X(pierZ)-5,Y(150),10,33,'#d8aa77');
  rect(33,Y(-10),836,32,'#fff9e6');
  rect(33,Y(6),836,7,'#929e9c');
  rect(33,Y(2),836,3,'#db957b');
  for(const s of cityAtlas.shops)rect(X(s.z+s.w/2),Y(s.x<0?s.x-14:s.x),s.w*1.065-1,17,s.name==='Analiz'?'#cc6c45':'#c1b8a9');
  for(let z=-659;z<13;z+=10)dot(X(z),Y(-4),2.5,'#7da978');
  rect(X(-678)-4,35,9,110,'#94a2a0');
  rect(X(-669),Y(16),40,41,'#aec892');
  dot(X(-688),Y(31),12,'#eee6c9');
  label('Yürüyüş Yolu',74,29);
  label('Yeni Cuma',X(-276),29,14,undefined,'center');
  label('Leyla Atakan Cd.',X(-406),29,14,undefined,'center');
  label('Analiz',X(-550),29,16,undefined,'center');
  label('Milli İrade Meydanı',871,19,14,undefined,'right');
  label('Fevziye  •  Akçaray',166,163);
  label('D-100',202,188,13,'#243e45');
  label('Üst geçit',102,203,12);
  label('Nazmi Oğuz Parkı',116,235);
  label('1 Mart İskelesi',96,291,14,'#114553');
  label('İ Z M İ T   K Ö R F E Z İ',502,310,18,'#216376','center');
  label('Cengiz Topel Caddesi',525,133);
  label('Gazanfer Bilge Blv.',861,165,13,undefined,'right');
  label('K ↑',15,22,16);
  rect(384,198,4,45,'#bfbaab');
  label('Numaralı noktalardan birine dokun',404,208,16);
  label('veya 1–6 tuşlarıyla oraya git.',404,232,15,'#526c6c');
  if(here){
   dot(747,220,9,'white');dot(747,220,6,'#e45b32');
   label('Buradasın',764,220,15);
  }
  atlasPins.length=0;
  destinations.forEach(([x,z],i)=>{
    const u=X(z),v=Y(x)-16;
    atlasPins.push([u,v]);
    dot(u,v,15,'#fffdf4');dot(u,v,13,'#124953');
    label(i+1,u,v,16,'white','center');
  });
  if(!here)return;
  const x=floorIndex<0?pos.x:entrance.x,z=floorIndex<0?pos.z:entrance.z;
  dot(X(z),Y(x),8,'white');dot(X(z),Y(x),5.7,'#e45b32');
}
function floorMap(){
  map.save();
  map.fillStyle='#e9e2cd';map.fillRect(0,0,320,320);
  map.translate(160,160);map.scale(14,14);
  map.fillStyle='#fff9ed';map.fillRect(-7,-9,14,18);
  map.fillStyle='#1f5a61';map.fillRect(-3.3,-8.8,6.6,.44);
  for(const s of [-1,1])map.fillRect(s<0?-7:1.5,4.5,5.5,.3);
  map.fillStyle='#c9a57b';
  for(const x of [-3.65,-1.72,1.72,3.65])for(const z of [-2.26,.02,2.3])map.fillRect(x-.81,z-.38,1.62,1.38);
  map.fillStyle='#cb6535';map.beginPath();map.arc(0,-5.62,.52,0,tau);map.fill();
  map.fillStyle='#175257';map.textAlign='center';map.font='bold 1.16px Segoe UI';
  map.fillText('Çıkış',0,8.51);map.fillText('↕',5.88,7.12);
  map.translate(pos.x,pos.z-roomZ);map.rotate(-yaw);
  map.fillStyle='#087485';map.strokeStyle='white';map.lineWidth=.33;
  map.beginPath();map.moveTo(0,-1.27);map.lineTo(.87,.8);map.lineTo(0,.56);map.lineTo(-.87,.8);map.closePath();map.stroke();map.fill();
  map.restore();
  map.save();map.translate(160+14*pos.x,160+14*(pos.z-roomZ));
  Online.dots(map,pos.x,pos.z,14,0,Infinity);map.restore();
}
