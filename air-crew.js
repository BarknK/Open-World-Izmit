'use strict';

// Only the simulation owner sends aircraft poses. When a different player
// takes the controls, pin the new state until each client acknowledges it.
function createCrew(slots){
 let revision=0;
 function pin(slot,data){
  if(!slot?.handoff||slot.handoff===data.crewVersion)return false;
  data.airRide=slot.pose.pilot;
  delete data.seatChange;delete data.shot;
  return true;
 }
 function update(slot,host,data,time){
  const owner=host||slot,plane=owner.pose,request=data.seatChange;
  if(!plane.air||plane.rescue)return {};
  const out={};
  if(request&&Number.isSafeInteger(request.seq)&&request.seq>0){
   if(slot.change?.seq!==request.seq){
    const index=request.index;
    const members=[owner];
    for(const member of slots.values())if(member.pose?.pilot===owner.uid)members.push(member);
    const seats=[];
    const current=member=>member===owner?plane.station||0:member.pose.airSeat;
    for(const member of members)seats[current(member)]=member;
    const from=current(slot),other=seats[index];
    let result='ok';
    if(!Number.isInteger(index)||index<0||index>3||request.owner!==owner.uid||
       members.some(m=>m.pose.zone!==plane.zone)||time<(slot.nextSeat||0))result='busy';
    else if(other===slot)slot.invite=null;
    else if(other&&!(slot.invite?.uid===other.uid&&slot.invite.until>time&&slot.invite.from===index)){
     other.invite={uid:slot.uid,from,until:time+12000,name:slot.name,owner:owner.uid};
     result='sent';
    }else{
     seats[index]=slot;seats[from]=other;
     const pilot=seats[0]||owner;
     const craft={...plane,station:seats.indexOf(pilot)};
     const stamp=++revision;
     for(const m of members){
      const i=seats.indexOf(m);
      m.pose=m===pilot?craft:{...craft,air:false,pilot:pilot.uid,airSeat:i};
      m.revision++;m.invite=null;m.handoff=stamp;
     }
    }
    slot.nextSeat=time+350;
    slot.change={seq:request.seq,result};
   }
   out.seatAck=slot.change;
  }
  if(slot.invite?.until>time&&slot.invite.owner===owner.uid)out.invite=slot.invite;
  if(slot.handoff&&data.crewVersion!==slot.handoff){
   out.crewVersion=slot.handoff;
   if(slot.pose.air)out.control=slot.pose;
  }
  return out;
 }
 return {pin,update};
}
module.exports=createCrew;
