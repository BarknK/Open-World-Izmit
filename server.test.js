'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer,playerLimit}=require('./server');
const {transitAt,vehicleAtTime,stepBus}=require('./world');

test('Sparse traffic serves each scheduled leg without deadlocking',()=>{
 const Traffic=require('./traffic-server');
 const sim=new Traffic(),seen=new Set(),away=[{zone:'campus',x:-1000,z:-1000}];
 for(let i=0;i<6000;i++){
  sim.step(.05,away);
  for(const slot of sim.ring)if(slot.p)seen.add(slot.p.trip);
 }
 for(const slot of sim.ring)for(const trip of slot.trips)assert(seen.has(trip),'missed trip '+trip.id);
});

test('Passenger motion samples interpolate speed and take the short turn across north',()=>{
 const first={at:5,x:10,z:20,angle:Math.PI-.1,speed:5};
 const last={at:5.2,x:11,z:21,angle:-Math.PI+.1,speed:9};
 const mid=vehicleAtTime([first,last],5.1);
 assert(Math.abs(mid.x-10.5)<1e-8);
 assert(Math.abs(mid.z-20.5)<1e-8);
 assert(Math.abs(mid.speed-7)<1e-8);
 assert(Math.abs(mid.angle-Math.PI)<1e-8);
 assert.equal(vehicleAtTime([first,last],5.4),last);
 const teleported={...last,x:85};
 assert.equal(vehicleAtTime([first,teleported],5.1),teleported);
});

test('Selected names and chat are shared once between connected players',async t=>{
 const server=createServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const pose={zone:'city',x:0,y:0,z:0,angle:0,floor:-1,car:false};
 const sync=async data=>await (await fetch(url,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pose,...data})
 })).json();
 const alice=await sync({name:'  Çağla  '});
 const bob=await sync({name:'Deniz'});
 const chat={seq:1,text:'  Merhaba!  '};
 const sent=await sync({token:alice.token,name:'Deniz',chat});
 assert.equal(sent.chatAck,1);
 assert.deepEqual(sent.chat,[{id:1,name:'Çağla',text:'Merhaba!',zone:'city',uid:alice.uid,sender:alice.id,at:sent.clock}]);
 assert.deepEqual((await sync({token:bob.token})).chat,sent.chat);
 assert.deepEqual((await sync({token:alice.token,chat})).chat,sent.chat);
 assert.deepEqual((await sync({token:bob.token,chatSince:1})).chat,[]);
 assert.equal(bob.players.find(p=>p.id===alice.id).name,'Çağla');
});

test('Transit interpolates between packets and handles the tram clock wrapping',()=>{
 const older={at:3,trams:[49.96,15],bus:{z:-8,phase:'approach'}};
 const newer={at:3.1,trams:[.06,15.1],bus:{z:-8.4,phase:'approach'}};
 const midway=transitAt([older,newer],3.05);
 assert(Math.abs(midway.trams[0]-.01)<1e-8);
 assert(Math.abs(midway.trams[1]-15.05)<1e-8);
 assert(Math.abs(midway.bus.z+8.2)<1e-8);
 const hidden={at:3.2,trams:newer.trams,bus:{z:-115,phase:'reset'}};
 assert.equal(transitAt([newer,hidden],3.16).bus.z,-8.4);
 const bus={z:-40,phase:'approach',wait:0,speed:4};
 for(let i=0;i<180&&bus.phase==='approach';i++)stepBus(bus,1/60,100,true);
 assert.equal(bus.z,-45);
 assert.equal(bus.phase,'stop');
 assert.equal(bus.speed,0);
});

test('Capacity reserve, state sharing, rides, timeout and static allowlist',async t=>{
 let time=10000;
 assert.equal(playerLimit('20'),18);
 assert.equal(playerLimit(undefined),null);
 const server=createServer(()=>time,20);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const pose={zone:'campus',x:1,y:389,z:-8,angle:.8,floor:-1,car:false};
 const send=(token,body=pose,path='/api/sync',extra={})=>fetch(base+path,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,pose:body,...extra})
 });
 assert.equal((await fetch(base+'/')).status,200);
 assert.equal((await fetch(base+'/online.js')).status,200);
 assert.equal((await fetch(base+'/server.js')).status,404);
 assert.equal((await send(null,{...pose,x:'wrong'})).status,400);
 const joins=await Promise.all(Array.from({length:18},()=>send(null).then(r=>r.json())));
 assert.equal(new Set(joins.map(p=>p.id)).size,18);
 assert.equal((await send(null)).status,409);
 assert.equal((await send('unknown')).status,401);
 const [a,b]=joins;
 await send(a.token,{...pose,x:15,car:true});
 const snapshot=await (await send(b.token)).json();
 assert.equal(snapshot.players.length,18);
 const other=snapshot.players.find(p=>p.id===a.id);
 assert.equal(other.x,15);assert.equal(other.car,true);
 assert.equal(other.token,undefined);
 assert.equal(snapshot.traffic.ring.length,16);
 const passenger=(id,body=pose)=>send(id,body,'/api/sync',{ride:a.id}).then(r=>r.json());
 assert((await passenger(b.token)).denied);
 const next={...pose,x:16};
 for(const [i,peer] of joins.slice(1,4).entries()){
  const response=await passenger(peer.token,next);
  assert.equal(response.ride,a.id);assert.equal(response.seat,i+1);
 }
 assert((await passenger(joins[4].token,next)).denied);
 await send(joins[2].token,next);
 assert.equal((await passenger(joins[4].token,next)).seat,2);
 const seats=(await (await send(joins[5].token)).json()).players.filter(p=>p.riding===a.id);
 assert.deepEqual(seats.map(p=>p.seat),[1,3,2]);
 time+=100;
 const hit={id:5,x:21,z:-8,dx:2.5,dz:0};
 await send(a.token,{...pose,car:true,x:21,speed:8},'/api/sync',{hits:[hit,{id:402,x:22,z:-8,dx:1,dz:0},{id:403,x:221,z:-8,dx:1,dz:0}]});
 const view=await passenger(b.token,next);
 assert.equal(view.players.find(p=>p.id===b.id).x,21);
 assert.equal(view.hits[0].dx,2.5);
 assert.deepEqual(view.hits.map(h=>h.id),[5,402]);
 assert.notDeepEqual(view.traffic.ring,snapshot.traffic.ring);
 const observer=await (await send(joins[5].token)).json();
 assert.deepEqual(view.hits,observer.hits);
 assert.deepEqual(view.traffic,observer.traffic);
 await send(a.token,pose,'/api/leave');
 assert.equal((await passenger(b.token,next)).ride,null);
 assert.equal((await send(a.token)).status,401);
 assert.equal((await (await send(null)).json()).id,a.id);
 time+=16000;
 const late=await (await send(null)).json();
 assert.equal(late.players.length,1);
 assert.deepEqual(late.hits.map(h=>h.id),[402]);
 time+=5000;
 assert.deepEqual((await (await send(late.token)).json()).hits,[]);
});
test('Region changes isolate motion and traffic, preserve chat and send removals',async t=>{
 let time=100;
 const server=createServer(()=>time,100);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const city={zone:'city',x:0,y:0,z:0,angle:0,floor:-1,car:false};
 const campus={...city,zone:'campus'};
 async function send(data,path='/api/sync'){
  const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({delta:true,...data})});
  assert.equal(response.status,200);
  return response.json();
 }
 const a=await send({pose:city,name:'Ada'});
 const b=await send({pose:campus,name:'Bora',chat:{text:'Selam',seq:1}});
 assert.equal(b.players.length,0);assert.equal(b.roster.length,2);
 assert(b.traffic.ring&&!b.traffic.city);
 time+=100;
 const fromCity=await send({token:a.token,ack:a.seq});
 assert.equal(fromCity.players.length,0);assert.equal(fromCity.chat[0].zone,'campus');
 assert.equal(fromCity.chat[0].text,'Selam');
 assert(!fromCity.traffic.ring&&fromCity.traffic.city);
 const joined=await send({token:a.token,ack:fromCity.seq,pose:campus});
 assert(joined.full);assert.equal(joined.players[0].id,b.id);
 const seen=await send({token:b.token,ack:b.seq});
 assert.equal(seen.players[0].id,a.id);
 const unchanged=await send({token:b.token,ack:seen.seq});
 assert(!unchanged.players.length&&!unchanged.roster&&!unchanged.traffic);
 const lost=await send({token:b.token,ack:seen.seq});
 assert(lost.full&&lost.players.length===1);
 await send({token:a.token,pose:{...city,zone:'bus'}});
 const gone=await send({token:b.token,ack:lost.seq});
 assert.deepEqual(gone.removed,[a.id]);
 const back=await send({token:a.token,pose:{...campus,x:300}});
 const far=await send({token:b.token,ack:gone.seq});
 assert.equal(far.players[0].x,300);
 time+=80;
 await send({token:a.token,pose:{...campus,x:310},ack:back.seq});
 const throttled=await send({token:b.token,ack:far.seq});
 assert.equal(throttled.players.length,0);
 time+=400;
 const updated=await send({token:b.token,ack:throttled.seq});
 assert.equal(updated.players[0].x,310);
 await send({token:a.token},'/api/leave');
 const removed=await send({token:b.token,ack:updated.seq});
 assert.deepEqual(removed.removed,[a.id]);assert.equal(removed.roster.length,1);
 for(const file of ['hud.css','hud.js','regions.js','city.js','umuttepe-dem.js','campus-life.js']){
  const res=await fetch(base+'/'+file,{method:'HEAD'});
  assert.equal(res.status,200,file);
  const cached=await fetch(base+'/'+file,{method:'HEAD',headers:{'If-None-Match':res.headers.get('etag')}});
  assert.equal(cached.status,304,file);
 }
});

test('Text limit, session reuse, duplicate and spam protection',async t=>{
 let time=100;
 const server=createServer(()=>time,20);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const send=async(token,seq)=>await(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({token,pose:{zone:'city',x:0,y:0,z:0,angle:0,car:false,floor:-1},chat:{text:'a\n'+'ş'.repeat(250),seq}})})).json();
 const a=await send(null,1);
 assert.equal(a.chat[0].text.length,200);assert(!a.chat[0].text.includes('\n'));
 assert.equal((await send(a.token,2)).chat.length,1);
 time+=700;
 assert.equal((await send(a.token,2)).chat.length,2);
 assert.equal((await send(a.token,2)).chat.length,2);
 time+=16000;
 const next=await send(null,1);
 assert.equal(next.id,a.id);assert.notEqual(next.uid,a.uid);
});

test('SEKA and campus isolate NPC IDs, rides and hit deltas in the same server process',async t=>{
 let time=10000;
 const server=createServer(()=>time);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const sync=async data=>(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json();
 const seka={zone:'seka',x:224,y:0,z:436,angle:0,floor:-1,car:true};
 const campus={...seka,zone:'campus',y:380};
 const hit={id:4,x:224,z:436,dx:2.5,dz:0};
 const a=await sync({pose:seka,hits:[hit,{...hit,id:401,dx:1}]});
 const b=await sync({pose:campus,hits:[{...hit,dx:-2.5}]});
 assert.deepEqual(a.hits.map(h=>h.dx),[2.5]);
 assert.deepEqual(b.hits.map(h=>h.dx),[-2.5]);
 assert(!a.traffic&&a.players[0].car);
 const rider={...seka,car:false};
 const guest=await sync({pose:rider,ride:b.id});
 assert(guest.denied&&!guest.ride);
 const token=guest.token;
 const boarded=await sync({token,pose:rider,ride:a.id});
 assert.equal(boarded.seat,1);
 assert.deepEqual(boarded.hits,a.hits);
 const delta=await sync({delta:true,ack:boarded.seq,token,ride:a.id});
 assert(!delta.hits);
 const town=await sync({token,pose:{...seka,zone:'city'},delta:true,ack:delta.seq,ride:a.id});
 assert(town.full&&town.denied&&!town.ride&&!town.hits&&town.traffic.city);
 assert(!town.players.length);
 assert.equal((await sync({token:a.token,pose:seka})).players.length,1);
 const back=await sync({token,pose:rider,delta:true,ack:town.seq});
 assert.deepEqual(back.hits,a.hits);
 assert(back.full&&!back.traffic&&back.players.length===1&&back.players[0].id===a.id);
 await sync({token,pose:rider,ride:a.id});
 await sync({token:a.token,pose:campus});
 const gone=await sync({token,pose:rider,ride:a.id});
 assert(!gone.ride&&gone.denied);
 time+=5100;
 assert.deepEqual((await sync({token,pose:rider})).hits,[]);
});

test('SEKA bike status is visible to peers and clears on dismount or car entry',async t=>{
 const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const sync=async data=>(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json();
 const pose={zone:'seka',x:224,y:.03,z:436,angle:0,floor:-1,car:false};
 const a=await sync({pose:{...pose,bike:true}});
 const b=await sync({pose});
 assert(b.players.some(p=>p.bike===true));
 await sync({token:a.token,pose});
 const walking=await sync({token:b.token,pose});
 assert(!walking.players.some(p=>p.bike));
 await sync({token:a.token,pose:{...pose,car:true,bike:true}});
 const driving=await sync({token:b.token,pose});
 assert(driving.players.some(p=>p.car&&!p.bike));
});

test('Helicopter seats are exclusive, validated and follow the pilot across regions',async t=>{
 const server=createServer();
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const pose={zone:'city',x:0,y:0,z:0,angle:0,floor:-1,car:false};
 const sync=async data=>{
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pose,...data})});
  assert.equal(res.status,200);return res.json();
 };
 const air={...pose,air:true,landed:true,tilt:0,bank:0,rpm:1,speed:0};
 const pilot=await sync({pose:air}),airRide=pilot.uid;
 assert(!(await sync({airRide,pose:{...pose,x:9}})).flight);
 const guests=[];
 for(let seat=1;seat<=3;seat++){
  const g=await sync({airRide});
  assert.deepEqual(g.flight,{pilot:airRide,seat,zone:'city'});guests.push(g.token);
 }
 assert(!(await sync({airRide})).flight);
 const sky={...air,landed:false,zone:'seka',y:48,x:342,z:823,angle:.4,bank:.18,speed:33};
 await sync({token:pilot.token,pose:sky});
 for(const token of guests){
  const g=await sync({token});
  assert.equal(g.flight.zone,'seka');
  assert(g.players.some(p=>p.uid===airRide&&p.air&&p.bank===.18));
 }
 const all=await sync({token:pilot.token,pose:sky});
 assert.equal(all.players.filter(p=>p.pilot===airRide).length,3);
 await sync({token:pilot.token,pose:{...sky,landed:true,speed:0,y:0}});
 assert(!(await sync({token:guests[1],pose:{...pose,zone:'seka'}})).flight);
 await sync({token:pilot.token,pose:{...pose,zone:'seka'}});
 assert(!(await sync({token:guests[0],airRide})).flight);
 const second=await sync({pose:air});
 const a=await sync({airRide:second.uid}),b=await sync({airRide:second.uid});
 await sync({token:second.token,pose:{...air,y:22,landed:false}});
 for(const token of [a.token,b.token])await sync({token,airRide:second.uid});
 const bye=await fetch(url.replace('sync','leave'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:second.token})});
 assert(bye.ok);
 const rescue=await sync({token:a.token,airRide:second.uid});
 assert(!rescue.flight&&rescue.players.some(p=>p.uid===a.uid&&p.air&&p.rescue===1));
 const followed=await sync({token:b.token,airRide:second.uid});
 assert.equal(followed.flight.pilot,a.uid);
});
test('Four helicopter seats, role checks, in-flight swaps, pilot handover and shared NPC hits',async t=>{
 let time=1000;
 const server=createServer(()=>time);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const pose={zone:'city',x:0,y:0,z:0,angle:0,floor:-1,car:false};
 const sync=async data=>{
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pose,...data})});
  assert.equal(res.status,200);return res.json();
 };
 const aircraft={...pose,air:true,landed:true,tilt:0,bank:0,rpm:1,speed:0};
 const pilot=await sync({pose:aircraft}),owner=pilot.uid;
 const front=await sync({airRide:owner}),left=await sync({airRide:owner}),right=await sync({airRide:owner});
 const flyer={...aircraft,y:20,landed:false};
 const hit={id:4,x:0,z:14,dx:2.5,dz:0};
 const rocket={seq:1,seat:0,x:0,y:1,z:14,hits:[hit]};
 const check=await sync({token:front.token,airRide:owner,shot:rocket});
 assert(!check.hits?.length);
 const fired=await sync({token:pilot.token,pose:flyer,shot:rocket});
 assert.equal(fired.hits[0].id,4);
 assert.equal(fired.hits[0].at,fired.clock+require('./world').airTime(0,Math.hypot(19,14)));
 const observer=await sync({token:left.token,airRide:owner,shot:{...rocket,seat:2,x:10,z:0,hits:[{...hit,id:2048,x:10,z:0}]}});
 assert.equal(observer.bursts[0].seat,0);assert.deepEqual(observer.hits.map(h=>h.id),[4,2048]);
 const limited=await sync({token:pilot.token,pose:flyer,shot:{...rocket,seq:2,hits:[{...hit,id:6}]}});
 assert.equal(limited.hits.length,2);
 const propose=await sync({token:front.token,airRide:owner,seatChange:{seq:1,owner,index:0}});
 assert.equal(propose.seatAck.result,'sent');
 const permission=await sync({token:pilot.token,pose:flyer});
 assert.equal(permission.invite.from,1);
 const swap=await sync({token:pilot.token,pose:flyer,seatChange:{seq:1,owner,index:1}});
 assert.equal(swap.flight.pilot,front.uid);assert.equal(swap.flight.seat,1);
 const handover=await sync({token:front.token,airRide:owner});
 assert.equal(handover.control.y,20);assert.equal(handover.control.station,0);
 const follower=await sync({token:right.token,airRide:owner});
 assert.equal(follower.flight.pilot,front.uid);assert.equal(follower.flight.seat,3);
 time+=1500;
 const free=await sync({token:right.token,crewVersion:follower.crewVersion,airRide:front.uid,pose:{...pose,x:20}});
 assert.equal(free.flight.seat,3);
 const pilotView=await sync({token:front.token,pose:flyer,crewVersion:handover.crewVersion,shot:{...rocket,seq:2,hits:[{...hit,id:10}]}});
 assert(pilotView.hits.some(h=>h.id===10));
 const solo=await sync({pose:aircraft});
 const hover=await sync({token:solo.token,pose:flyer,seatChange:{seq:1,owner:solo.uid,index:3}});
 assert.equal(hover.control.station,3);
 const denied=await sync({token:solo.token,pose:flyer,crewVersion:hover.crewVersion,shot:{...rocket,hits:[{...hit,id:11}]}});
 assert(!denied.hits.some(h=>h.id===11));
});
