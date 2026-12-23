import {createPractice} from './PeerSimulation';
import {type PracticeStep,validStep} from './PeerProtocol';
let seats=0;
let game:ReturnType<typeof createPractice>,timer=0,previous:PracticeStep|undefined;
self.onmessage=({data})=>{
  if(data.room&&!game){game=createPractice(data.room);seats=data.room.players.length;}
  if(data.roster)game.roster(data.roster);
  if(data.controls)game.input(data.id,data.controls);
  if(data.replay){
    const packet:PracticeStep=data.replay;
    if(timer||!validStep(packet,seats,previous))
      throw Error('Incorrect practice sequence');
    game.step(packet.turns[0]);
    const result=game.step(packet.turns[1])!;
    if(result.packet.check!==packet.check)throw Error('Inconsistent practice state at '+packet.tick);
    previous=result.packet;
    if(!data.skip||game.finished)postMessage({frame:result.frame});
  }
  if(data.host&&!timer){
    timer=setInterval(()=>{
      if(game.finished){clearInterval(timer);return;}
      const result=game.step();
      if(result)postMessage(result);
    },1000/30);
  }
};
