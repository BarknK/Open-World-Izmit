'use strict';
const EnvironmentWP08=(()=>{
 const items={city:[{x:-3.86,z:-5,type:'bench',name:'Dinlenme bankı',body:'Yürüyüşe kısa bir ara ver.'},{x:-4.18,z:-32.7,type:'direction',name:'Yürüyüş Yolu yönleri',body:'Fevziye ve Alemdar yönleri · temsili oyun bilgisi.'},{x:5.85,z:-45,type:'schedule',name:'33 durak bilgisi',body:'33 UMUTTEPE · oyun içi bekleme süresi 18 saniye; gerçek sefer saati değildir.'},{x:-4.18,z:-72.7,type:'menu',name:'Temsili kafe menüsü',body:'Çay, kahve, simit ve tost · kurgusal menü.'}],get campus(){return Umuttepe?.furniture||[]}};
 function nearest(area,p,r=2.8){return (items[area]||[]).map(o=>({o,d:Math.hypot(p.x-o.x,p.z-o.z)})).filter(a=>a.d<=r&&!a.o.collider?.broken).sort((a,b)=>a.d-b.d)[0]?.o||null;}
 function create(T,scene,area,shops=[]){const root=new T.Group();scene.add(root);const cube=new T.BoxGeometry(), mats=new Map();const groups=new Map();
 function box(x,y,z,w,h,d,c){if(!groups.has(c))groups.set(c,[]);groups.get(c).push([x,y,z,w,h,d]);}
 function label(text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#244b49';ctx.fillRect(0,0,512,128);ctx.fillStyle='white';ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.fillText(text,256,75,490);const m=new T.Mesh(new T.PlaneGeometry(2.4,.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,y,z);root.add(m);}
 if(area==='city'){
 for(let i=0;i<shops.length;i++){const s=shops[i],side=s.x<0?1:-1;const x=s.x+side*.12;for(const z of [s.z-s.w*.38,s.z+s.w*.38]){box(x,4.55,z,.16,.7,.24,0xd9c8a6);box(x,4.9,z,.32,.12,.65,0x566b70);}box(x,4.75,s.z,.2,.12,s.w*.8,i%3===0?0x8e5948:0xb9a98e);}
 for(let z=-180;z<10;z+=10){for(const x of [-5.9,2.22])for(let j=0;j<4;j++)box(x,.025,z+j*.36,.22,.012,.22,0xd6b57c);}
 for(let z=-180;z<10;z+=20){box(-4.18,.48,z,.8,.08,.8,0xd9c6a0);for(let j=0;j<4;j++)box(-4.18+(j%2-.5)*.55,.57,z+(Math.floor(j/2)-.5)*.55,.18,.16,.18,0xd99550);}
 }
 for(const o of items[area])label(o.name,o.x,2.1,o.z);
 for(const [c,arr] of groups){const m=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color:c}),arr.length),dummy=new T.Object3D();arr.forEach(([x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.instanceMatrix.needsUpdate=true;root.add(m);}return root;
 }
 return {items,nearest,create};
})();if(typeof module!=='undefined')module.exports=EnvironmentWP08;
