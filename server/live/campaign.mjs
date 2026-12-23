import campaigns from './generated/campaigns.json' with {type:'json'};

// Only the campaign id crosses from the client. The host owns the chapter and carry-over.
export function mission(id,index=0,reserves=0,supplies=0){
  const route=campaigns.find(c=>c.id===id),step=route?.missions[index];
  if(!step)return;
  const {map,mode,title,brief}=step;
  return {map,mode,seed:1+Math.floor(Math.random()*99999),
    chapter:{id,index,reserves,supplies},side:step.side,title,brief};
}
export function conclude(room,frame){
  room.winner=frame.winner;room.reason=frame.reason;
  const op=room.op;
  if(!op?.chapter)return;
  const {id,index,supplies}=op.chapter;
  const win=frame.winner===op.side;
  const step=campaigns.find(c=>c.id===id).missions[index];
  room.winner=frame.winner<0?-1:win?0:1;
  room.next=mission(id,win?step.win:step.loss,
    Math.min(100,Math.round(Math.max(0,frame.reserve)*.25)),win?Math.min(300,supplies+100):0);
  if(room.next&&op.chapter.choices)room.next.chapter.choices=op.chapter.choices;
}

