'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('./server');
const {Client}=require('./ws-server');
const codec=require('./voice-codec');

test('Independent 40 ms voice packets retain a speech-band test signal',()=>{
 const input=Float32Array.from({length:640},(_,i)=>.4*Math.sin(i*.2));
 const {bytes}=codec.encode(input);
 assert.equal(bytes.length,324);
 const out=new Float32Array(640);
 codec.decode(bytes,out);
 const mse=out.reduce((sum,x,i)=>sum+(x-input[i])**2,0)/out.length;
 assert(mse<.001);
});

test('Voice is global, authenticated, never echoed and stops on mute or game departure',{timeout:12000},async t=>{
 const server=createServer();
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port,addr=base.replace('http:','ws:')+'/api/voice';
 const sockets=[];
 t.after(()=>{for(const socket of sockets)socket.terminate();server.close();});
 async function api(data,path='sync'){
  const r=await fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal(r.status,200);return r.json();
 }
 function connect(token){
  const socket=new Client(addr,{origin:base});
  sockets.push(socket);
  socket.on('open',()=>socket.send(token));
  return socket;
 }
 async function join(zone){
  const s=await api({name:zone,pose:{zone,x:0,y:0,z:0,angle:0,car:false,floor:-1}});
  const socket=connect(s.token);
  const [msg]=await once(socket,'message');
  assert.equal(JSON.parse(msg).ready,s.uid);
  const packets=[];
  socket.on('message',(data,binary)=>{if(binary)packets.push(data);});
  return {...s,socket,packets};
 }
 await once(connect('invalid'),'close');
 const a=await join('city'),b=await join('campus'),c=await join('seka');
 // A status broadcast provides an ordered barrier after preceding control messages.
 async function signal(from,who,msg){
  const result=new Promise(resolve=>{
   function capture(data,binary){
    if(binary)return;
    const event=JSON.parse(data);
    if((msg==='start'?event.on?.[0]:event.off)!==from.uid)return;
    who.socket.off('message',capture);resolve([data,binary]);
   }
   who.socket.on('message',capture);
  });
  from.socket.send(msg);
  const [data,binary]=await result;assert.equal(binary,false);return JSON.parse(data);
 }
 for(const s of [a,b,c]){
  s.socket.send('listen');await signal(s,s,'start');await signal(s,s,'stop');
 }
 const frame=codec.encode(new Float32Array(640)).bytes;
 a.socket.send(frame);
 assert.deepEqual((await signal(a,b,'start')).on,[a.uid,'city']);
 const received=Promise.all([b,c].map(s=>new Promise(resolve=>s.socket.on('message',(_,binary)=>{if(binary)resolve();}))));
 a.socket.send(frame);await received;
 for(const s of [b,c]){
  assert.equal(s.packets.length,1);
  assert.equal(s.packets[0].readUInt32LE(0),a.uid);
  assert.deepEqual(s.packets[0].subarray(4),Buffer.from(frame));
 }
 assert.equal(a.packets.length,0);
 b.socket.send('deaf');await signal(b,b,'start');
 const next=new Promise(resolve=>c.socket.on('message',(_,binary)=>{if(binary)resolve();}));a.socket.send(frame);await next;
 assert.equal((await signal(a,b,'stop')).off,a.uid);
 assert.equal(b.packets.length,1);
 const left=once(a.socket,'close');
 await api({token:a.token},'leave');await left;
});

test('Join permission probe never publishes mic audio and releases tracks immediately',async()=>{
 const vm=require('node:vm');
 const nodes=new Map();
 const $=id=>{
  if(!nodes.has(id))nodes.set(id,{classList:{toggle(){}},setAttribute(k,v){this[k]=v;}});
  return nodes.get(id);
 };
 let captures=0,stopped=0,resolve,deny=false;
 const navigator={mediaDevices:{getUserMedia(options){
  assert(options.audio&&options.video===false);
  captures++;
  if(deny)return Promise.reject({name:'NotAllowedError'});
  return new Promise(done=>{resolve=done;});
 }}};
 const context=vm.createContext({$,navigator,document:{addEventListener(){}},window:{AudioContext:class {}},WebSocket:class {},location:{protocol:'https:'}});
 const voice=vm.runInContext(require('node:fs').readFileSync('voice.js','utf8')+'\nVoice',context);
 voice.init();
 assert.equal(captures,0);
 const first=voice.requestPermission();
 assert.equal(captures,1);
 await voice.requestPermission();
 assert.equal(captures,1);
 resolve({getTracks:()=>[{stop(){stopped++;}}]});
 await first;
 assert.equal(stopped,1);
 assert.equal($('voiceMic')['aria-pressed'],'false');
 deny=true;
 await voice.requestPermission();
 assert.match($('voiceStatus').textContent,/izin/);
 assert.equal($('voiceMic')['aria-pressed'],'false');
});
