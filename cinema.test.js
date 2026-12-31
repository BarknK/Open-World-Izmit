'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('./server');
const {parseLink}=require('./cinema');

test('Only supported YouTube hosts and 11-character video IDs are accepted',()=>{
 const video='aBc_123-Xyz';
 for(const url of ['youtu.be/'+video+'?si=example','https://www.youtube.com/watch?v='+video+'&t=10',
  'https://m.youtube.com/shorts/'+video,'https://youtube-nocookie.com/embed/'+video]){
  assert.deepEqual(parseLink(url),{video,live:false});
 }
 assert.deepEqual(parseLink('https://youtube.com/live/'+video),{video,live:true});
 for(const url of ['javascript:alert(1)','https://youtube.com.example.org/watch?v='+video,
  'https://youtube.com@invalid.example/'+video,'https://youtu.be/bad','https://youtube.com/watch?v='+video+'%22']){
  assert.equal(parseLink(url),null);
 }
});

test('Cinema sync is regional, idempotent and temporary, with shared time for late joiners',async t=>{
 let time=1000;
 const server=createServer(()=>time,100);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/sync';
 const pose={zone:'campus',x:208,y:375,z:250,angle:0,floor:-1,car:false};
 async function sync(data){
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pose,...data})});
  assert.equal(res.status,200);return res.json();
 }
 const cinema={video:'abcde123456',seq:1};
 const city=await sync({pose:{...pose,zone:'city'},cinema});
 assert.equal(city.show,undefined);
 const far=await sync({pose:{...pose,x:18,z:-20},cinema});
 assert(far.cinemaAck.error);assert.equal(far.show,null);
 const a=await sync({name:'A',cinema});
 assert.equal(a.show.video,cinema.video);assert.equal(a.show.name,'A');
 assert.equal(a.show.at,0);
 const follow={token:city.token,pose:{...pose,zone:'city'},cinemaFollow:true};
 const remote=await sync({...follow,cinema:{video:'',seq:2}});
 assert.deepEqual(remote.show,a.show);assert.equal(remote.cinemaAck,undefined);
 assert.equal((await sync({...follow,cinemaVersion:a.cinemaVersion})).show,undefined);
 time+=1000;
 const again=await sync({token:a.token,cinema,cinemaVersion:a.cinemaVersion});
 assert.equal(again.show,undefined);assert.deepEqual(again.cinemaAck,a.cinemaAck);
 const b=await sync({cinema});
 assert(b.cinemaAck.error);
 assert.deepEqual(a.show,b.show);
 time+=3000;
 const late=await sync({});
 assert.equal(late.clock-late.show.at,4);
 assert.equal((await sync({token:city.token,pose:{...pose,zone:'city'}})).show,undefined);
 assert((await sync({token:b.token,cinema:{video:'https://bad.example',seq:2}})).cinemaAck.error);
 const pause={seq:3,op:'control',version:a.cinemaVersion,offset:3.8,paused:true};
 assert((await sync({token:b.token,cinema:pause})).cinemaAck.error);
 const paused=await sync({token:a.token,cinema:pause,pose:{...pose,sitting:true}});
 assert.equal(paused.show.paused,true);
 assert.equal(paused.show.offset,3.8);
 time+=1000;
 const viewer=await sync({});
 assert.deepEqual(viewer.show,paused.show);
 assert(viewer.players.some(p=>p.uid===a.uid&&p.sitting));
 const retry=await sync({token:a.token,cinema:pause});
 assert.deepEqual(retry.show,paused.show);
 assert((await sync({token:a.token,cinema:{...pause,seq:4}})).cinemaAck.error);
 const resumed=await sync({token:a.token,cinema:{...pause,seq:5,version:paused.cinemaVersion,offset:33,paused:false}});
 assert.equal(resumed.show.id,a.show.id);
 time+=450;
 const watching=await sync({token:b.token,cinemaVersion:paused.cinemaVersion});
 assert.equal(watching.show.paused,false);
 assert.equal(watching.show.offset+watching.clock-watching.show.at,33.45);
 const stop=await sync({token:a.token,cinema:{video:'',seq:6}});
 assert.equal(stop.show,null);
 assert.equal((await sync({...follow,cinemaVersion:a.cinemaVersion})).show,null);
 assert.equal((await sync({token:b.token,cinemaVersion:a.cinemaVersion})).show,null);
});
