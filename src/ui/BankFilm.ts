import type { Game } from '../Game';
import { BankStage, type BankOptions, type BankShot, type Voice } from '../render/BankStage';
import { QuayScreen } from './QuayFilm';

export type { BankOptions };
type Beat=[BankShot,number,Voice,string];

/** Two readings of the same crossing. The order at the quay decides who
 * speaks first, and who makes room on the notice for the other worker. */
export function bankScript({scene,route,first,cls}:BankOptions):Beat[] {
  const pilot=route==='alongside',mara=first!=='porter',rivet=cls==='engineer';
  switch(scene){
    case 'summons':return [
      ['clock',3.2,'','East Bridge, seven minutes past seven.'],
      ['bridge',4.5,'Captain','A day in the rain and still no names.'],
      ['fog',4.8,'Iona','They’re all on the other bank. The fog took the channel lights.'],
      ['trust',5.1,'Iona',pilot?
        'You held steady alongside that ferry. I want you at the wheel tonight.':
        'I saw your beacon through a wall of rain. Can you do it again?'],
      ['vow',4.6,'Captain',pilot?
        'Keep a light above both inlets. I’ll bring them through.':
        'Take the wheel. I’ll lead the lantern crew up Signal Bluff.'],
      ['cast',3.6,'Iona',rivet?'Come back safe, Rivet. I still want my answer.':'One last thing. Count the lights on the way home.'],
    ];
    case 'passage':return [
      ['sail',3.7,'',pilot?'The launch clears the second inlet.':'The launch slips beneath the lights of Signal Bluff.'],
      ['guiding',4.1,pilot?'Iona':'Captain',pilot?'I see you, Captain! Bring her in.':'There, Iona. Straight down the line.'],
      ['wake',4.9,pilot?'Captain':'Iona','Those lights on the bank. I thought they were windows.'],
      ['land',4.7,pilot?'Iona':'Captain','People. They walked all the way out here with lamps.'],
      ['crew',4.4,'Iona','The baker and the infirmary porter stayed behind to talk to you.'],
      ['listen',3.9,'Captain','Then the boat can wait for us this time.'],
    ];
    case 'letters':return [
      ...(mara?[
        ['bread',4.8,'Mara','Kit gets the heel of the loaf and a story. If I miss the seven, she gets neither.'],
        ['tag',5.4,'Penn','Some nights I’m still sitting with someone at eight. I can’t just stand up and go.'],
      ]:[
        ['tag',4.9,'Penn','They gave me a clock for twenty years on the ward. I’ve never left on time.'],
        ['bread',4.8,'Mara','By the time I get home, my little girl’s asleep with her book open.'],
      ]) as Beat[],
      ['late',4.2,mara?'Mara':'Penn',mara?
        'Put him on the list first. He won’t ask.':
        'She brings the bread to the ward. Put her down first.'],
      ['remember',5.2,'Iona',rivet?
        'I used to count Mum’s steps on the bridge after you pulled me out.':
        'When I was little, Mum left a lamp burning in the window.'],
      ['light',5.4,'Iona','You could see that flame all the way across the water. I knew someone was waiting.'],
      ['pass',4.5,'Iona','She said to give you the lamp when you brought the first boat in.'],
      ['both',4.7,'Captain','I’ll take the crew book. There’s room for both names at East Bridge.'],
    ];
    case 'home':return [
      ['names',3.7,'',mara?'Penn and Mara. Two names beneath the Captain’s.':'Mara and Penn. Two names beneath the Captain’s.'],
      ['cape',4.9,'Iona',pilot?
        'The crew made you a cape. Tidekeeper. That’s your boat under the stars.':
        'The crew made you a cape. Dawnfire. They stitched your light into the cloth.'],
      ['ink',4.3,'Iona',rivet?'One more letter, Rivet. Will you read the last line?':'Mum added a line to my letter.'],
      ['question',4.6,'Captain','“If the boat has a timetable, who waits for Penn?”'],
      ['turn',4.9,'Iona','And if it waits for Penn, who reads Kit her bedtime story?'],
      ['answers',5.3,'Captain','One boat. Two banks. Leave the lamp here a little longer.'],
    ];
  }
}

export class BankFilm extends QuayScreen<BankShot,Voice>{
  constructor(g:Game,host:HTMLElement,options:BankOptions,finish:(complete:boolean)=>void){
    const a=g.audio, pilot=options.route==='alongside';
    super(g,host,{
      title:{summons:'The Unlit Bank',passage:pilot?'Through the inlets':'The lights of Signal Bluff',
        letters:'Someone waiting',home:'Two names'}[options.scene],
      scene:options.scene,book:'bank',cls:options.cls,beats:bankScript(options),stage:()=>new BankStage(g,options),
      voiceIndex:{Captain:0,Iona:1,Mara:3,Penn:2},
      score:shot=>shot==='wake'||shot==='land'||shot==='cape'||shot==='answers'?'atlas':'quiet',
      cut:shot=>{
        if(shot==='fog'||shot==='sail')a.play('carHorn','sfx',.24,.39);
        if(shot==='sail'||shot==='cast'||shot==='land')a.play('whiz','amb',.18,.16);
        if(shot==='names'||shot==='ink'||shot==='cape'||shot==='both')a.play('cloth','sfx',.26,.81);
        if(shot==='light'||shot==='answers')a.storyNote('chord');
        if(shot==='clock'||shot==='pass')a.storyNote('knock');
      },
      sound:(shot,age,n)=>{
        const melody=shot==='wake'?[1,2,4,5,7,4,7]:shot==='pass'?[7,5,4,1]:shot==='answers'?[1,2,4,5,7]:undefined;
        if(melody&&n<melody.length&&age>.22+n*(shot==='wake'?.53:.74))a.piano(melody[n++],true);
        if(shot==='clock'&&n<3&&age>.31+n)a.play('hatch','sfx',.12,1.82-.32*(n++%2));
        return n;
      }
    },finish);
  }
}
