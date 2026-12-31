'use strict';
// 16 kHz mono, independently decodable 40 ms IMA ADPCM blocks.
const VoiceCodec=(()=>{
 const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
 const change=[-1,-1,-1,-1,2,4,6,8];
 function convert(samples,bytes,encode){
  const header=new DataView(bytes.buffer,bytes.byteOffset,4);
  let x=header.getInt16(0,true),idx=bytes[2];
  for(let i=0;i<640;i++){
   const step=steps[idx],pos=4+(i>>1),shift=(i&1)*4;
   let code;
   if(encode){
    const delta=samples[i]*32767-x;
    code=(delta<0?8:0)|Math.min(7,Math.floor(Math.abs(delta)*4/step));
    bytes[pos]|=code<<shift;
   }else code=(bytes[pos]>>shift)&15;
   const mag=(step>>3)+((code&1)?step>>2:0)+((code&2)?step>>1:0)+((code&4)?step:0);
   x=Math.max(-32768,Math.min(32767,x+((code&8)?-mag:mag)));
   idx=Math.max(0,Math.min(88,idx+change[code&7]));
   if(!encode)samples[i]=x/32768;
  }
  return idx;
 }
 return {
  encode(samples,index=40){
   const bytes=new Uint8Array(324);bytes[2]=index;
   new DataView(bytes.buffer).setInt16(0,Math.max(-32768,Math.min(32767,samples[0]*32767)),true);
   return {bytes,index:convert(samples,bytes,true)};
  },
  decode(bytes,samples){convert(samples,bytes,false);}
 };
})();
if(typeof module!=='undefined')module.exports=VoiceCodec;
if(typeof AudioWorkletProcessor!=='undefined'){
 class Capture extends AudioWorkletProcessor{
  constructor(){
   super();this.samples=new Float32Array(640);
   this.phase=this.n=this.sum=this.count=this.energy=this.tail=0;
  }
  process(inputs){
   const channel=inputs[0]?.[0];
   if(!channel)return true;
   for(let i=0;i<channel.length;i++){
    this.sum+=channel[i];this.count++;this.phase+=16000;
    if(this.phase<sampleRate)continue;
    this.phase-=sampleRate;
    const x=this.sum/this.count;
    this.sum=this.count=0;
    this.samples[this.n++]=x;this.energy+=x*x;
    if(this.n!==640)continue;
    if(this.energy>640*.003*.003)this.tail=10;
    if(this.tail>0){
     this.tail--;
     const frame=VoiceCodec.encode(this.samples,this.index);
     this.index=frame.index;
     this.port.postMessage(frame.bytes.buffer,[frame.bytes.buffer]);
    }
    this.n=this.energy=0;
   }
   return true;
  }
 }
 registerProcessor('izmit-mic',Capture);
}
