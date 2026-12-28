// Local test only. Run node bench.cjs [directory containing server.js]
'use strict';
const {fork}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
if(process.argv[2]==='child'){
 const server=require(path.resolve(process.argv[3],'server.js')).createServer(Date.now,100);
 let cpu;
 process.on('message',m=>{
  if(m==='start'){cpu=process.cpuUsage();process.send('ready');}
  if(m==='stop'){
   const {user,system}=process.cpuUsage(cpu);
   process.send({ms:(user+system)/1000,rss:process.memoryUsage().rss});
   server.close();process.disconnect();
  }
 });
 server.listen(0,'127.0.0.1',()=>process.send(server.address().port));
}else (async()=>{
 for(const count of [1,5,10,15,20]){
  const child=fork(__filename,['child',process.argv[2]||'.']);
  const [port]=await once(child,'message');
  const clients=Array.from({length:count},(_,i)=>({i}));
  let bytes=0,n=0;
  async function step(c,k){
   const i=c.i;
   const pose={zone:i%2?'campus':'city',car:false,floor:-1,x:i%2?i*25:0,y:i%2?380:0,z:-i*24+(i%3?k*.15:0),angle:0,speed:0};
   const body=JSON.stringify({token:c.token,name:c.token?undefined:'Player'+i,pose,ride:null,hits:[],chatSince:0,delta:true,ack:c.ack});
   const res=await fetch('http://127.0.0.1:'+port+'/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body});
   if(!res.ok)throw Error(res.status);
   const str=await res.text(),data=JSON.parse(str);
   c.token=data.token||c.token;c.ack=data.seq;
   bytes+=Buffer.byteLength(body)+Buffer.byteLength(str);n++;
  }
  async function frames(start,len){
   const t=performance.now();
   for(let k=0;k<len;k++){
    await Promise.all(clients.map(c=>step(c,k+start)));
    await sleep(Math.max(0,t+(k+1)*75-performance.now()));
   }
   return performance.now()-t;
  }
  await frames(0,14);
  child.send('start');await once(child,'message');n=bytes=0;
  const dt=await frames(14,60);
  child.send('stop');const [m]=await once(child,'message');
  console.log(JSON.stringify({count,dt:Math.round(dt),cpu:+(m.ms*100/dt).toFixed(2),rssMiB:+(m.rss/1048576).toFixed(2),KiBs:+(bytes*1000/dt/1024).toFixed(2),syncs:+(n*1000/dt).toFixed(2)}));
 }
})().catch(e=>{console.error(e);process.exit(1)});

