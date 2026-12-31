'use strict';
const test=require('node:test');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const {createServer}=require('./server');

test('Tomato timing, dodging, duplicate suppression and region isolation',async t=>{
 let time=1500;
 const server=createServer(()=>time);
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const pose={zone:'city',floor:-1,x:0,y:0,z:0,angle:0,car:false};
 async function sync(token,p,extra={}){
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,pose:{...pose,...p},...extra})});
  assert(response.ok);return response.json();
 }
 const a=await sync(null,{dance:4}),b=await sync(null,{z:6}),c=await sync(null,{zone:'campus',z:6});
 assert.equal(b.players.find(p=>p.uid===a.uid).dance,4);
 const tomato={seq:1,angle:0,distance:6,height:1.2};
 const launch=await sync(a.token,{},{tomato});
 assert.equal(launch.tomatoes.length,1);assert.equal(launch.tomatoAck,1);
 assert.equal((await sync(a.token,{},{tomato})).tomatoes.length,1);
 assert.equal((await sync(c.token,{zone:'campus',z:6})).tomatoes,undefined);
 assert.equal((await sync(b.token,{floor:1,z:6})).tomatoes,undefined);
 await sync(b.token,{z:6});
 time+=620;
 const result=await sync(b.token,{z:6});
 assert.equal(result.tomatoes[0].hit,b.uid);
 assert.equal(result.players.find(p=>p.uid===a.uid).dance,undefined);
 assert.equal((await sync(a.token,{},{tomato:{...tomato,seq:2}})).tomatoes.length,1);
 time+=1100;
 assert.equal((await sync(a.token,{},{tomato})).tomatoes,undefined);
 await sync(a.token,{},{tomato:{...tomato,seq:3}});
 time+=200;await sync(b.token,{x:2,z:6});
 time+=450;assert.equal((await sync(a.token,{})).tomatoes[0].hit,0);
 time+=1400;
 for(const [seq,options] of [[4,{distance:900}],[5,{angle:'bad'}],[6,{distance:-3}]]){
  assert.equal((await sync(a.token,{},{tomato:{...tomato,...options,seq}})).tomatoes,undefined);
 }
 const blocked=await sync(a.token,{zone:'seka',car:true,dance:2},{tomato:{...tomato,seq:7}});
 assert.equal(blocked.tomatoes,undefined);
 assert(!blocked.players.some(p=>p.dance));
});
