'use strict';
// One process, one shared world. No package installation is required.
const Traffic=require('./traffic-server');
const {performance}=require('node:perf_hooks');
const os=require('node:os');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const html=fs.readFileSync(path.join(__dirname,'izmit.html'),'utf8');
const publicFiles=new Set(['izmit.html','izmit.mp3','three.LICENSE.txt','License-COPDEM-30.pdf',
 'WP09.txt','WP06-KAYNAKLAR.txt','WP07-KAYNAKLAR.txt',...Array.from(html.matchAll(/<script src="([\w.-]+\.js)"/g),m=>m[1])]);
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mp3:'audio/mpeg',pdf:'application/pdf',txt:'text/plain; charset=utf-8'};

function state(p){
 if(!p||!['city','campus','bus'].includes(p.zone)||typeof p.car!=='boolean'||
    !Number.isInteger(p.floor)||p.floor< -1||p.floor>3||
    ![p.x,p.y,p.z,p.angle].every(Number.isFinite)||
    Math.max(Math.abs(p.x),Math.abs(p.z))>2400||Math.abs(p.y)>800||Math.abs(p.angle)>7)return null;
 return {zone:p.zone,car:p.zone==='campus'&&p.car,floor:p.floor,x:p.x,y:p.y,z:p.z,angle:p.angle,speed:p.car&&Number.isFinite(p.speed)?Math.max(-8,Math.min(34,p.speed)):0};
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
 const slots=new Map(),traffic=new Traffic(),hits=new Map(),limit=playerLimit(capacity);
 const chat=[];
 let chatSequence=0;
 const epoch=now();
 let last=epoch,checkAt=performance.now(),baseline=performance.eventLoopUtilization(),hot=false;
 function advance(time){
  for(const [token,s] of slots)if(time-s.time>15000)slots.delete(token);
  for(const [id,h] of hits)if((time-epoch)/1000-h.at>5)hits.delete(id);
  if(performance.now()-checkAt>=3000){
   const load=performance.eventLoopUtilization(baseline).utilization;
   baseline=performance.eventLoopUtilization();checkAt=performance.now();
   const remaining=process.availableMemory?.()??os.freemem(),rss=process.memoryUsage().rss;
   hot=load>=.90||rss/(rss+remaining)>=.90;
  }
  if(time-last<40)return;
  const active=Array.from(slots.values(),s=>s.pose);
  // Bound catch-up after the server has been idle.
  let elapsed=Math.min(.8,(time-last)/1000);
  while(elapsed>0){const dt=Math.min(.05,elapsed);traffic.step(dt,active);elapsed-=dt;}
  last=time;
 }
 function driver(id){
  if(!Number.isSafeInteger(id))return null;
  for(const s of slots.values())if(s.id===id&&s.pose?.car&&!s.ride)return s;
  return null;
 }
 function broadcast(){
  return Array.from(slots.values(),s=>{
   const d=driver(s.ride);
   if(!d){s.ride=null;delete s.pose.riding;}
   else s.pose={...d.pose,car:false,riding:d.id};
   return {...s.pose,id:s.id,name:s.name,riding:s.ride,at:((d||s).time-epoch)/1000};
  });
 }
 function postHits(data,slot,time){
  if(!slot.pose.car||slot.ride||!Array.isArray(data.hits))return;
  const t=(time-epoch)/1000;
  for(const h of data.hits.slice(0,8)){
   if(!h||!Number.isInteger(h.id)||h.id<0||h.id>399||hits.has(h.id)||
      ![h.x,h.z,h.dx,h.dz].every(Number.isFinite))continue;
   const r=Math.hypot(h.dx,h.dz);
   if(r<1.98||r>3.01||Math.hypot(h.x-slot.pose.x,h.z-slot.pose.z)>12)continue;
   hits.set(h.id,{id:h.id,x:h.x,z:h.z,dx:h.dx,dz:h.dz,at:t});
  }
 }
 return http.createServer(async(req,res)=>{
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
   for(const user of slots.values())if(user.ride&&!driver(user.ride))user.ride=null;
   let token=data.token;
   if(url==='/api/leave'){
    slots.delete(token);broadcast();return reply(200);
   }
   const pose=state(data.pose);
   if(!pose)return reply(400);
   let slot=slots.get(token);
   if(!slot){
    if(token)return reply(401);
    if((limit!==null&&slots.size>=limit)||hot)return reply(409,{limit,busy:hot});
    token=randomUUID();
    const used=new Set(Array.from(slots.values(),s=>s.id));
    let id=1;while(used.has(id))id++;
    const name=cleanText(data.name,20);
    if(data.name!==undefined&&!name)return reply(400);
    slot={id,name:name||'Oyuncu '+id,ride:null};
    slots.set(token,slot);
   }
   let denied=false;
   const d=driver(data.ride);
   if(!pose.car&&pose.zone==='campus'&&d&&d!==slot){
    const seats=Array.from(slots.values()).filter(p=>p.ride===d.id).length;
    if(slot.ride===d.id||(!slot.ride&&seats<3&&Math.abs(d.pose.speed)<1.5&&
        Math.hypot(pose.x-d.pose.x,pose.z-d.pose.z)<5))slot.ride=d.id;
    else denied=true;
   }else{
    denied=!!data.ride;
    slot.ride=null;
   }
   slot.pose=pose;slot.time=time;
   postHits(data,slot,time);
   let chatAck=null;
   if(data.chat&&Number.isSafeInteger(data.chat.seq)&&data.chat.seq>0){
    const {seq}=data.chat;
    const message=cleanText(data.chat.text,200);
    if(seq<=(slot.chatSeq||0)||!message)chatAck=seq;
    else if(time-(slot.chatTime??-Infinity)>=650){
     chat.push({id:++chatSequence,name:slot.name,text:message});
     if(chat.length>50)chat.shift();
     slot.chatTime=time;
     slot.chatSeq=chatAck=seq;
    }
   }
   const players=broadcast();
   return reply(200,{token,id:slot.id,limit,players,denied,ride:slot.ride,
    clock:(time-epoch)/1000,traffic:traffic.snapshot(pose.zone),chatAck,
    chat:chat.filter(entry=>entry.id>(Number.isSafeInteger(data.chatSince)?data.chatSince:0)),
    hits:pose.zone==='campus'?[...hits.values()]:[]});
  }
  if(!['GET','HEAD'].includes(req.method))return reply(405);
  if(url==='/health'){advance(now());return reply(200,{ok:true,players:slots.size,limit,busy:hot});}
  const file=url==='/'?'izmit.html':url.slice(1);
  if(!publicFiles.has(file))return reply(404);
  const p=path.join(__dirname,file);
  fs.stat(p,(err,stat)=>{
   if(err)return reply(404);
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
