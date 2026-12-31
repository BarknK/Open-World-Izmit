'use strict';
// One process, one shared world. No package installation is required.
const World=require('./world');
const Social=require('./social');
const Traffic=require('./traffic-server');
const {performance}=require('node:perf_hooks');
const os=require('node:os');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const html=fs.readFileSync(path.join(__dirname,'izmit.html'),'utf8');
const publicFiles=new Set(['izmit.html','hud.css','izmit.mp3','three.LICENSE.txt','License-COPDEM-30.pdf',
 'WP09.txt','WP06-KAYNAKLAR.txt','WP07-KAYNAKLAR.txt',...Array.from(html.matchAll(/<script (?:data-)?src="([\w.-]+\.js)"/g),m=>m[1])]);
const mime={css:'text/css; charset=utf-8',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mp3:'audio/mpeg',pdf:'application/pdf',txt:'text/plain; charset=utf-8'};

function state(p){
 if(!p||!World.zones.includes(p.zone)||typeof p.car!=='boolean'||
    !Number.isInteger(p.floor)||p.floor< -1||p.floor>3||
    ![p.x,p.y,p.z,p.angle].every(Number.isFinite)||
    Math.max(Math.abs(p.x),Math.abs(p.z))>1000000||Math.abs(p.y)>800||Math.abs(p.angle)>7)return null;
 if(p.air===true){
  if(p.car||p.floor!==-1||p.zone==='bus'||![p.bank,p.tilt,p.rpm,p.speed].every(Number.isFinite))return null;
  const limit=(n,v)=>Math.max(-n,Math.min(n,v));
  return {zone:p.zone,x:p.x,y:p.y,z:p.z,angle:p.angle,car:false,floor:-1,air:true,
   bank:limit(.55,p.bank),tilt:limit(.55,p.tilt),speed:limit(50,p.speed),
   rpm:Math.max(0,Math.min(1,p.rpm)),landed:p.landed===true&&Math.abs(p.speed)<1};
 }
 return {zone:p.zone,...(Number.isInteger(p.dance)&&p.dance>=1&&p.dance<=Social.dances.length?{dance:p.dance}:{}),...(p.zone==='campus'&&!p.car&&p.sitting===true&&World.nearCinema(p)?{sitting:true}:{}),...(p.zone==='seka'&&!p.car&&p.bike===true?{bike:true}:{}),car:!!World.driveArea(p)&&p.car,floor:p.floor,x:p.x,y:p.y,z:p.z,angle:p.angle,steer:p.car&&Number.isFinite(p.steer)?Math.max(-.7,Math.min(.7,p.steer)):0,brake:!!p.car&&!!p.brake,speed:p.car&&Number.isFinite(p.speed)?Math.max(-8,Math.min(34,p.speed)):0};
}
// No provider-specific player count is assumed. If known, leave ten percent free.
function playerLimit(raw){
 if(raw==null||raw==='')return null;
 const n=Number(raw);
 if(!Number.isSafeInteger(n)||n<2)throw Error('HOST_CAPACITY must be an integer >= 2');
 return Math.floor(n*.9);
}
function cleanText(value,max){
 if(typeof value!=='string')return '';
 return Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim())
  .slice(0,max).join('').trim();
}
function createServer(now=Date.now,capacity=process.env.HOST_CAPACITY){
 const server=http.createServer();
 const slots=new Map(),traffic=new Traffic(),hits=new Map(),limit=playerLimit(capacity);
 const removeVoice=require('./voice-server')(server,slots);
 const crew=require('./air-crew')(slots);
 let shotNumber=0;
 const chat=[],presence=[];
 let presenceSequence=0;
 function announce(slot,joined){
  presence.push({id:++presenceSequence,sender:slot.id,name:slot.name,text:slot.name+(joined?' oyuna katıldı.':' oyundan ayrıldı.')});
  if(presence.length>200)presence.shift();
 }
 // Share the playback timeline, never the media stream.
 let show=null,showVersion=0,changedAt=-Infinity;
 function cinemaSync(slot,data,time){
  if(slot.pose.zone!=='campus'){
   if(data.cinemaFollow!==true||data.cinemaVersion===showVersion)return {};
   return {cinemaVersion:showVersion,show};
  }
  const action=data.cinema;
  let cinemaAck;
  if(action&&Number.isSafeInteger(action.seq)&&action.seq>0){
   if(action.seq===slot.cinemaAck?.seq)cinemaAck=slot.cinemaAck;
   else{
    const {video,seq,live}=action;
    const now=(time-epoch)/1000;
    let error='';
    if(!World.nearCinema(slot.pose))error='Yayını değiştirmek için Açık Hava Amfisi’ne yaklaş.';
    else if(action.op==='control'){
     if(!show||show.live||action.version!==showVersion)error='Yayın değişti. Tekrar dene.';
     else if(show.owner!==slot.uid)error='Oynatmayı yayını başlatan kişi yönetiyor.';
     else if(!Number.isFinite(action.offset)||action.offset<0||action.offset>604800||typeof action.paused!=='boolean')error='Geçersiz oynatma konumu.';
     else{
      show={...show,offset:action.offset,at:now,paused:action.paused};
      showVersion++;
     }
    }else if(typeof video!=='string'||video!==''&&!/^[a-zA-Z0-9_-]{11}$/.test(video))error='Geçersiz video.';
    else if(time-changedAt<3000&&!(video===''&&show?.owner===slot.uid))error='Yayını değiştirmek için birkaç saniye bekle.';
    else{
     changedAt=time;showVersion++;
     show=video?{video,live:live===true,at:now,offset:0,paused:false,id:showVersion,name:slot.name,owner:slot.uid}:null;
    }
    slot.cinemaAck=cinemaAck={seq,error};
   }
  }
  if(data.cinemaVersion===showVersion)return {cinemaAck};
  return {cinemaAck,cinemaVersion:showVersion,show};
 }
 let chatSequence=0,memberSequence=0,rosterVersion=0;
 const rooms=new Map(World.zones.map(zone=>[zone,new Map()]));
 const socialSync=Social.service(rooms);
 const snapshots=new Map();
 function drop(token){
  const slot=slots.get(token);
  if(!slot)return;
  removeVoice(slot);
  rooms.get(slot.pose.zone).delete(slot.id);
  slots.delete(token);rosterVersion++;
  announce(slot,false);
  for(const other of slots.values()){
   if(other.ride===slot.id)other.ride=null;
  }
 }
 const epoch=now();
 let reapAt=epoch;
 let last=epoch,checkAt=performance.now(),baseline=performance.eventLoopUtilization(),hot=false;
 function advance(time){
  if(time>=reapAt){
   reapAt=time+200;
   for(const [token,s] of slots)if(time-s.time>15000)drop(token);
   for(const events of hits.values())for(const [id,h] of events.items){
    if((time-epoch)/1000-h.at>(id>=World.firstPole&&id<World.firstExtra?World.poleLifetime:5)){
     events.items.delete(id);events.version++;
    }
   }
  }
  if(performance.now()-checkAt>=3000){
   const load=performance.eventLoopUtilization(baseline).utilization;
   baseline=performance.eventLoopUtilization();checkAt=performance.now();
   const remaining=process.availableMemory?.()??os.freemem(),rss=process.memoryUsage().rss;
   hot=load>=.90||rss/(rss+remaining)>=.90;
  }
  if(time-last<40)return;
  if(!rooms.get('city').size&&!rooms.get('campus').size){last=time;return;}
  snapshots.clear();
  const active=[];
  for(const s of slots.values())if(!s.pose.air&&!s.pose.pilot&&World.hasTraffic(s.pose.zone))active.push(s.pose);
  // Bound catch-up after the server has been idle.
  let elapsed=Math.min(.8,(time-last)/1000);
  while(elapsed>0){const dt=Math.min(.05,elapsed);traffic.step(dt,active);elapsed-=dt;}
  last=time;
 }
 function driver(id,zone){
  if(!Number.isSafeInteger(id))return null;
  const s=rooms.get(zone).get(id);
  return s?.pose?.car&&!s.ride?s:null;
 }
 // Acknowledged deltas. Lost responses force a complete room refresh.
 function viewFor(slot,data,time){
  const zone=slot.pose.zone,room=rooms.get(zone);
  const full=!data.delta||!slot.seq||data.ack!==slot.seq||zone!==slot.lastZone;
  if(full)slot.sent=new Map();
  const players=[],removed=[];
  if(zone!=='bus')for(const s of room.values()){
   if(data.delta&&s===slot)continue;
   const d=s.ride&&driver(s.ride,zone);
   const src=d||s;
   const p=src.pose,old=slot.sent.get(s.id);
   if(old&&old.uid===s.uid&&old.revision===src.revision&&old.source===src.uid&&old.seat===(d?s.seat:0))continue;
   if(old&&old.uid===s.uid&&old.source===src.uid&&time-old.time<330&&
      (slot.pose.x-p.x)**2+(slot.pose.z-p.z)**2>125**2)continue;
   players.push({...p,car:!d&&p.car,id:s.id,uid:s.uid,name:s.name,riding:d?.id??null,seat:d?s.seat:0,at:(src.time-epoch)/1000});
   slot.sent.set(s.id,{uid:s.uid,revision:src.revision,source:src.uid,seat:d?s.seat:0,time});
  }
  for(const id of slot.sent.keys())if(!room.has(id)){removed.push(id);slot.sent.delete(id);}
  const out={players,removed,full,seq:slot.seq=(slot.seq||0)+1};
  if(full||slot.rosterVersion!==rosterVersion){
   out.roster=Array.from(slots.values(),s=>({id:s.id,name:s.name}));
   slot.rosterVersion=rosterVersion;
  }
  if(World.hasTraffic(zone)&&(full||slot.trafficAt!==last)){
   if(!snapshots.has(zone))snapshots.set(zone,traffic.snapshot(zone));
   out.traffic=snapshots.get(zone);slot.trafficAt=last;
  }
  // Impact IDs and versions are local to the current driving region.
  if(zone!=='bus'){
   if(!room.focus||time>=room.focus.next){
    const centers=[],keys=new Set();
    for(const {pose:p} of room.values()){
     if(p.floor!==-1)continue;
     const x=Math.round(p.x/24)*24,z=Math.round(p.z/24)*24,k=x+','+z;
     if(keys.has(k))continue;
     keys.add(k);centers.push([x,z]);
     if(centers.length===16)break;
    }
    room.focus={centers,key:JSON.stringify(centers),next:time+1200};
   }
   if(full||slot.focus!==room.focus.key){out.centers=room.focus.centers;slot.focus=room.focus.key;}
  }
  const area=zone==='city'&&slot.pose.floor===-1?'city':World.driveArea(slot.pose),events=hits.get(area);
  const version=events?.version??0;
  if(area&&(zone!=='city'||events)&&(full||slot.hits!==version)){
   out.hits=events?[...events.items.values()]:[];
   slot.hits=version;
  }
  if(room.bursts?.length){
   const since=(time-epoch)/1000-1.85;
   while(room.bursts.length&&room.bursts[0].at<since)room.bursts.shift();
   if(room.bursts.length&&room.bursts.at(-1).id>(slot.burst||0)){
    out.bursts=room.bursts.filter(b=>b.id>(slot.burst||0)&&b.uid!==slot.uid);
    slot.burst=room.bursts.at(-1).id;
   }
  }
  slot.lastZone=zone;
  return out;
 }
 // Visual bursts are short-lived room events. No player damage or pole hits.
 function fire(slot,data,time,room){
  const shot=data.shot,p=slot.pose;
  if(!shot||!Number.isSafeInteger(shot.seq)||shot.seq<1||shot.seq<=(slot.lastShot||0))return;
  slot.lastShot=shot.seq;
  const seat=p.air?p.station||0:p.pilot?p.airSeat:-1;
  if(p.rescue||![0,2,3].includes(seat)||shot.seat!==seat||time<(slot.nextShot||0))return;
  const {x,y,z}=shot;
  if(![x,y,z].every(Number.isFinite))return;
  const range=Math.hypot(x-p.x,y-p.y,z-p.z);
  if(range>340||range<.1)return;
  const axis=p.angle+(seat===2?Math.PI/2:seat===3?-Math.PI/2:0);
  if((x-p.x)*Math.sin(axis)+(z-p.z)*Math.cos(axis)<-6)return;
  slot.nextShot=time+(seat?105:1100);
  const now=(time-epoch)/1000;
  const at=Number.isFinite(shot.at)?Math.max(now-.25,Math.min(now,shot.at)):now;
  const kind=['wall','ground','water','miss','npc'].includes(shot.kind)?shot.kind:'ground';
  const port=shot.port===-1?-1:1;
  const id=++shotNumber;
  const event={id,uid:slot.uid,at,seat,x,y,z,kind,port,sx:p.x,sy:p.y,sz:p.z,angle:p.angle,tilt:p.tilt,bank:p.bank};
  room.bursts??=[];
  room.bursts.push(event);
  if(room.bursts.length>56)room.bursts.shift();
  if(kind==='miss'||!Array.isArray(shot.hits))return;
  if(!hits.has(p.zone))hits.set(p.zone,{items:new Map(),version:0});
  const events=hits.get(p.zone);
  for(const h of shot.hits.slice(0,seat?1:8)){
   if(!h||!Number.isInteger(h.id)||h.id<0||h.id>=World.firstExtra+World.firstPole||
      h.id>=World.firstPole&&h.id<World.firstExtra||events.items.has(h.id)||
      ![h.x,h.z,h.dx,h.dz].every(Number.isFinite))continue;
   if(Math.hypot(x-h.x,z-h.z)>(seat?1.2:5.1)||Math.hypot(h.dx,h.dz)>3.01)continue;
   events.items.set(h.id,{id:h.id,x:h.x,z:h.z,dx:h.dx,dz:h.dz,at:at+World.airTime(seat,range)});
   events.version++;
  }
 }
 function postHits(data,slot,time){
  if(!slot.pose.car||slot.ride||!Array.isArray(data.hits))return;
  const area=World.driveArea(slot.pose);
  if(!area)return;
  if(!hits.has(area))hits.set(area,{items:new Map(),version:0});
  const events=hits.get(area),t=(time-epoch)/1000;
  for(const h of data.hits.slice(0,8)){
   if(!h||!Number.isInteger(h.id)||h.id<0||(h.id>=World.firstPole+1024&&h.id<World.firstExtra||h.id>=World.firstExtra+World.firstPole)||events.items.has(h.id)||
      ![h.x,h.z,h.dx,h.dz].every(Number.isFinite))continue;
   const r=Math.hypot(h.dx,h.dz);
   const pole=h.id>=World.firstPole&&h.id<World.firstExtra;
   if(pole?(slot.pose.zone!=='campus'||Math.abs(r-1)>.001):(r<1.98||r>3.01))continue;
   if(Math.hypot(h.x-slot.pose.x,h.z-slot.pose.z)>12)continue;
   events.version++;events.items.set(h.id,{id:h.id,x:h.x,z:h.z,dx:h.dx,dz:h.dz,at:t});
  }
 }
 return server.on('request',async(req,res)=>{
  const url=req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-cache');
  function reply(code,data={}){
   res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
   res.end(JSON.stringify(data));
  }
  if(url==='/api/sync'||url==='/api/leave'){
   if(req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(415);
   if(req.headers['sec-fetch-site']==='cross-site')return reply(403);
   let data;
   try{
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(403);
    let body='';
    for await(const chunk of req){
     body+=chunk;
     if(body.length>2048)return reply(413);
    }
    data=JSON.parse(body);
    if(!data||typeof data!=='object')return reply(400);
   }catch{return reply(400);}
   const time=now();advance(time);
   let token=data.token;
   if(url==='/api/leave'){
    drop(token);return reply(200);
   }
   let slot=slots.get(token);
   if(token&&!slot)return reply(401);
   let pose=data.delta&&data.pose===undefined&&slot?slot.pose:state(data.pose);
   if(!pose)return reply(400);
   if(!slot){
    if((limit!==null&&slots.size>=limit)||hot)return reply(409,{limit,busy:hot});
    token=randomUUID();
    const used=new Set(Array.from(slots.values(),s=>s.id));
    let id=1;while(used.has(id))id++;
    const name=cleanText(data.name,20);
    if(data.name!==undefined&&!name)return reply(400);
    slot={id,uid:++memberSequence,name:name||'Oyuncu '+id,ride:null,revision:0};rosterVersion++;
    slots.set(token,slot);
    announce(slot,true);
   }
   // Stable session UIDs prevent new owners of recycled player IDs inheriting passengers.
   if(crew.pin(slot,data))pose=slot.pose;
   if(pose.air&&slot.pose?.air&&slot.pose.station)pose.station=slot.pose.station;
   const previous=slot.pose?.pilot;
   const wanted=previous||data.airRide;
   let host=null,airSeat=slot.pose?.airSeat;
   if(Number.isInteger(wanted)){
    for(const s of slots.values())if(s.uid===wanted&&s!==slot&&s.pose?.air){host=s;break;}
    if(previous){
     if(host?.pose.landed&&data.airRide!==previous)host=null;
    }else if(host){
     const p=host.pose;
     if(!p.landed||p.rescue||pose.air||slot.ride||!Social.onFoot(pose)||pose.floor!==-1||pose.zone!==p.zone||
        Math.hypot(pose.x-p.x,pose.z-p.z,pose.y-p.y)>6)host=null;
     else{
      const taken=new Set([p.station||0]);
      for(const other of slots.values())if(other.pose?.pilot===wanted)taken.add(other.pose.airSeat);
      airSeat=[1,2,3].find(i=>!taken.has(i));
      if(!airSeat)host=null;
     }
    }
   }
   // Elect a single recovery aircraft if a pilot disconnects in flight.
   // Its first responding passenger runs the same automatic descent as in solo play.
   if(previous&&!host&&!slot.pose.landed&&data.airRide===previous){
    pose={...slot.pose,air:true,rescue:airSeat,pilot:undefined,airSeat:undefined};
    for(const other of slots.values())if(other!==slot&&other.pose?.pilot===previous){
     other.pose.pilot=slot.uid;other.revision++;
    }
   }else if(pose.air&&slot.pose?.rescue)pose.rescue=slot.pose.rescue;
   if(host)pose={...host.pose,air:false,pilot:host.uid,airSeat};
   else if(previous&&pose.pilot)pose={...pose,pilot:undefined,airSeat:undefined};
   if(slot.pose?.zone!==pose.zone){
    if(slot.pose)rooms.get(slot.pose.zone).delete(slot.id);
    rooms.get(pose.zone).set(slot.id,slot);
    slot.ride=null;
   }
   let denied=false;
   const d=driver(data.ride,pose.zone);
   if(!pose.air&&!pose.pilot&&!pose.car&&d&&d!==slot&&World.driveArea(pose)===World.driveArea(d.pose)){
    if(slot.ride!==d.id){
     const taken=new Set();
     for(const p of rooms.get(pose.zone).values())if(p.ride===d.id)taken.add(p.seat);
     const free=[1,2,3].find(i=>!taken.has(i));
     if(!slot.ride&&free&&Math.abs(d.pose.speed)<1.5&&Math.hypot(pose.x-d.pose.x,pose.z-d.pose.z)<5){
      slot.ride=d.id;slot.seat=free;
     }else denied=true;
    }
   }else{
    denied=!!data.ride;
    slot.ride=null;
   }
   const old=slot.pose;
   if(pose.dance){
    if(slot.ride||!Social.onFoot(pose))delete pose.dance;
    else pose.danceAt=old?.dance===pose.dance&&old.zone===pose.zone?old.danceAt:(time-epoch)/1000;
   }
   if(!old||old.air!==pose.air||old.rescue!==pose.rescue||old.pilot!==pose.pilot||old.airSeat!==pose.airSeat||old.rpm!==pose.rpm||old.bank!==pose.bank||old.tilt!==pose.tilt||old.landed!==pose.landed||old.dance!==pose.dance||old.riding!==slot.ride||old.zone!==pose.zone||old.floor!==pose.floor||
      old.sitting!==pose.sitting||old.bike!==pose.bike||old.car!==pose.car||old.x!==pose.x||old.z!==pose.z||old.y!==pose.y||
      old.angle!==pose.angle||old.steer!==pose.steer||old.brake!==pose.brake||old.speed!==pose.speed)slot.revision++;
   pose.riding=slot.ride;slot.pose=pose;slot.time=time;
   // Publish touchdown before a pilot can dismount, even between two passenger polls.
   if(pose.air&&pose.landed&&!old?.landed){
    for(const other of slots.values())if(other.pose?.pilot===slot.uid&&other.pose.zone===pose.zone){
     other.pose={...pose,air:false,pilot:slot.uid,airSeat:other.pose.airSeat};
     other.revision++;
    }
   }
   if(old?.car&&(!pose.car||old.zone!==pose.zone)){
    for(const other of rooms.get(old.zone).values())if(other.ride===slot.id)other.ride=null;
   }
   postHits(data,slot,time);
   const assignment=crew.update(slot,host,data,time);
   if(!data.seatChange)fire(slot,data,time,rooms.get(slot.pose.zone));
   let chatAck=null;
   if(data.chat&&Number.isSafeInteger(data.chat.seq)&&data.chat.seq>0){
    const {seq}=data.chat;
    const message=cleanText(data.chat.text,200);
    if(seq<=(slot.chatSeq||0)||!message)chatAck=seq;
    else if(time-(slot.chatTime??-Infinity)>=650){
     chat.push({id:++chatSequence,name:slot.name,text:message,uid:slot.uid,sender:slot.id,zone:pose.zone,at:(time-epoch)/1000});
     if(chat.length>50)chat.shift();
     slot.chatTime=time;
     slot.chatSeq=chatAck=seq;
    }
   }
   const since=Number.isSafeInteger(data.chatSince)?data.chatSince:0;
   return reply(200,{token:data.delta&&data.token?undefined:token,id:slot.id,uid:slot.uid,limit,
    ...assignment,shotAck:data.shot?slot.lastShot:undefined,flight:slot.pose.pilot?{pilot:slot.pose.pilot,seat:slot.pose.airSeat,zone:slot.pose.zone}:undefined,airAck:Number.isInteger(data.airRide)?data.airRide:undefined,...socialSync(slot,data,(time-epoch)/1000),...viewFor(slot,data,time),...cinemaSync(slot,data,time),denied,ride:slot.ride,seat:slot.ride?slot.seat:0,clock:(time-epoch)/1000,chatAck,
    presence:presence.filter(entry=>entry.id>(Number.isSafeInteger(data.presenceSince)?data.presenceSince:0)),
    chat:since>=chatSequence?[]:chat.filter(entry=>entry.id>since)});
  }
  if(!['GET','HEAD'].includes(req.method))return reply(405);
  if(url==='/health'){advance(now());return reply(200,{ok:true,players:slots.size,limit,busy:hot});}
  const file=url==='/'?'izmit.html':url.slice(1);
  if(!publicFiles.has(file))return reply(404);
  const p=path.join(__dirname,file);
  fs.stat(p,(err,stat)=>{
   if(err)return reply(404);
   const etag='W/"'+stat.size+'-'+stat.mtimeMs+'"';
   res.setHeader('ETag',etag);
   if(req.headers['if-none-match']===etag){res.writeHead(304);return res.end();}
   res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Content-Length':stat.size});
   if(req.method==='HEAD')return res.end();
   fs.createReadStream(p).on('error',()=>res.destroy()).pipe(res);
  });
 });
}
if(require.main===module){
 const port=Number(process.env.PORT||8080);
 createServer().listen(port,process.env.HOST||'0.0.0.0',()=>console.log('İzmit • http://localhost:'+port));
}
module.exports={createServer,playerLimit};
