'use strict';
const WebSocketServer=require('./ws-server');

// One room for all regions. No history, audio files or proximity filtering.
function attachVoice(server,slots){
 const hub=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:512});
 const members=new Map();
 server.on('upgrade',(req,socket,head)=>{
  let valid=false;
  try{valid=req.url==='/api/voice'&&new URL(req.headers.origin).host===req.headers.host;}catch{}
  if(!valid)return socket.destroy();
  hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws));
 });
 function notify(event){
  const text=JSON.stringify(event);
  for(const client of members.values())if(client.readyState===1)client.send(text);
 }
 function remove(slot){
  const ws=members.get(slot);
  if(!ws)return;
  members.delete(slot);
  if(ws.mic)notify({off:slot.uid});
  ws.terminate();
 }
 const heartbeat=setInterval(()=>{
  for(const ws of hub.clients){
   if(ws.alive===false){ws.terminate();continue;}
   ws.alive=false;ws.ping();
  }
 },15000);
 heartbeat.unref();
 server.on('close',()=>{clearInterval(heartbeat);for(const ws of hub.clients)ws.terminate();hub.close();});
 hub.on('connection',ws=>{
  let slot,windowStart=Date.now(),count=0,audioCount=0;
  const timeout=setTimeout(()=>ws.terminate(),5000);
  ws.on('pong',()=>ws.alive=true);
  ws.on('error',()=>ws.terminate());
  ws.on('close',()=>{
   clearTimeout(timeout);
   if(slot&&members.get(slot)===ws)remove(slot);
  });
  ws.on('message',(bytes,binary)=>{
   if(Date.now()-windowStart>=1000){windowStart=Date.now();count=audioCount=0;}
   if(++count>55)return ws.terminate();
   if(!slot){
    if(binary||!(slot=slots.get(bytes.toString())))return ws.terminate();
    clearTimeout(timeout);
    remove(slot);members.set(slot,ws);
    ws.listening=false;ws.mic=false;
    const speakers=[];
    for(const [peer,link] of members)if(link.mic)speakers.push([peer.uid,peer.name]);
    ws.send(JSON.stringify({ready:slot.uid,speakers}));
    return;
   }
   if(members.get(slot)!==ws)return;
   if(!binary){
    const msg=bytes.toString();
    if(msg==='listen'||msg==='deaf')ws.listening=msg==='listen';
    else if(msg==='start'||msg==='stop'){
     const on=msg==='start';
     if(ws.mic===on)return;
     ws.mic=on;
     notify(on?{on:[slot.uid,slot.name]}:{off:slot.uid});
    }
    return;
   }
   // 40 ms IMA frames. The server assigns the speaker identity.
   if(!ws.mic||bytes.length!==324||bytes[2]>88||++audioCount>32)return;
   const packet=Buffer.allocUnsafe(328);
   packet.writeUInt32LE(slot.uid,0);bytes.copy(packet,4);
   for(const other of members.values()){
    if(other!==ws&&other.listening&&other.readyState===1&&other.bufferedAmount<8192)other.send(packet);
   }
  });
 });
 return remove;
}
module.exports=attachVoice;
