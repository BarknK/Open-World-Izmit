'use strict';
// Geometry anchored in the same east/south grid as the paths and shoreline.
const SekaWaterfront=(()=>{
 const spur=[[676.75,-2,15.5,2.15],[688,-2,7,7]];
 const onSpur=(x,z)=>x>665&&x<692&&z> -6&&z<2&&
  ((x<685&&Math.abs(z+2)<.91)||(x>684.5&&x<691.3&&Math.abs(z+2)<3.28));
 function plan(c,mini){
  c.fillStyle='#b47f5c';
  for(const [x,z,w,d] of spur)c.fillRect(x-w/2,z-d/2,w,d);
  if(mini)return;
  for(const [u,v] of [[195,-73],[215,-73],[497,-92],[521,-90],[551,-90],[575,-92]]){
   c.fillStyle='#d9c9ae';c.fillRect(u-1,v-5,2,10);
  }
 }
 function build({p,solid,text,furnishing,rim,shadeAt}){
  const teal=0x196967,brick=0xa34931,slate=0x2a4349,amber=0xffc362;
  // The eastern pier has a side landing and square platform.
  for(const [x,z,w,d] of spur){
   box(p,0x644533,x,-.22,z,w,.4,d);
   for(let j=0;j<w*2;j++)box(p,j%2?0xb8845a:0xc69267,x-w/2+.25+j*.5,.005,z,.493,.06,d);
   for(const s of [-1,1]){
    for(let j=0;j<=w;j+=2)box(p,slate,x-w/2+j,.3,z+s*(d/2-.1),.1,1.72,.1);
    box(p,slate,x,1.04,z+s*(d/2-.1),w,.09,.09);
   }
  }
  for(const s of [-1,1]){
   box(p,slate,684.59,1.04,-2+2.24*s,.08,.08,2.45);
   box(p,slate,691.39,1.04,-2+s*2,.09,.08,3);
   box(p,wood,688,.51,-2+s*2.72,3.6,.18,.5);
   for(const t of [-1,1])box(p,iron,688+t*1.52,.26,-2+s*2.72,.17,.55,.46);
   solid(688,-2+s*2.72,3.61,.53,.68);
  }
  for(const [x,z] of [[691.5,-2],[504,28],[538,26],[666,10],[742,-17],[630,14]]){
   const q=furnishing(x,z,0,x>680&&x<700?pi/2:0);
   for(const s of [-1,1]){
    rod(q,cream,s*.45,-.57,0,.054,3.14);
    box(q,cream,s*.45,.99,-.48,.09,.1,1.02);
    rod(q,cream,s*.45,.48,-.97,.049,1.03);
   }
   for(let j=0;j<6;j++)box(q,slate,0,-.16-j*.29,0,.93,.087,.14);
  }
  for(const [x,z] of [[665,5],[740,-25],[740,-37],[505,21]]){
   const q=furnishing(x,z);
   for(let j=0;j<3;j++)box(q,wood,0,.48,(j-1)*.16,2.48,.095,.14);
   for(const s of [-1,1])box(q,slate,s*.97,.29,0,.16,.56,.52);
   box(q,wood,0,.85,-.26,2.5,.34,.1);solid(x,z,1.41,.36,1);
  }
  // A small fish counter with crates and sales trays on the landward side.
  for(const [i,x] of [827,831,846.8].entries()){
   const z=-96.65,q=furnishing(x,z);
   solid(x,z,2.64,1.59,3.24);shadeAt(x,z,2,1.4);
   for(const s of [-1,1]){
    for(const t of [-1,1])box(q,slate,s*2.22,1.51,t*1.11,.1,3,.1);
    box(q,slate,0,2.89,s*1.14,4.61,.14,.12);
   }
   for(let j=-5;j<=5;j++){
    const col=j%2?cream:[teal,brick,0x376c9a][i];
    box(q,col,j*.44,3.08,0,.44,.15,3.45).rotation.x=.13;
    box(q,col,j*.44,2.73,1.68,.44,.36,.12);
   }
   box(q,wood,0,.54,.44,4.38,1.02,1.3);
   for(let j=-1;j<=1;j++){
    box(q,0x408880,j*1.38,1.05,.44,1.3,.2,1.23);
    box(q,0xe2efea,j*1.38,1.17,.44,1.22,.12,1.18);
    for(let n=-1;n<=1;n++){
     lump(q,0x758992,j*1.38+n*.34,1.29,.41,.24,.21,.76);
     box(q,0x55727d,j*1.38+n*.34,1.29,.02,.22,.06,.21).rotation.y=pi/4;
    }
   }
   text(q,['TAZE BALIK','KÖRFEZ   •   BALIK','BALIK EKMEK'][i],0,2.29,1.32,4.13,.57,'#164658');
  }
  // Forecourt islands, low planting and coloured wayfinding poles.
  for(const x of [183,218.1]){
   for(const z of [-73,-67]){
    box(p,0xd4c4ab,x,.33,z,5,.6,2.55);
    solid(x,z,5,2.55,1.34);
    for(let i=-3;i<=3;i++)lump(p,i%2?0x729548:0x527645,x+i*.69,.91,z,1.31,1.33,2.13);
   }
   for(let j=-1;j<=1;j++){
    rod(p,slate,x+j*1.36,3.75,-77,.061,7.5);
    box(p,j===0?brick:teal,x+j*1.36+.56,5.86,-77,1.07,3.12,.069);
   }
  }
  for(const [x,z] of [[519,-95],[546,-89],[571,-93],[500,-88]]){
   for(let i=0;i<4;i++)lump(p,0x608348,x+i*1.25,.65,z,1.55,1.44,1.28);
   shadeAt(x+1.8,z,3.7,1.17);
  }
 }
 return {build,plan,onSpur};
})();
