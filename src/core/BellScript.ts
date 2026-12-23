import type { StoryChoices } from './StoryChapters';
import type { Checkpoint } from './StorySave';
import { early } from './BellEarly';
import { late } from './BellLate';
import { detours } from './BellDetours';

export type Shot = 'wide'|'near'|'pair'|'detail'|'quiet';
export type Cue = 'call'|'roll'|'ninth'|'hush'|'knock'|'chord';
export type Line = [speaker:string,text:string,shot?:Shot,cue?:Cue];
export type Answer = [text:string,speaker:string,reply:string];
export type Beat = Line | {ask:string;replies:[Answer,Answer]};
export type Moment = 'open'|'bridge'|'crossing'|'decision'|'close';
type Sequence = Beat[] | ((c:StoryChoices)=>Beat[]);
export type BellScript = Record<string,Record<'open'|'bridge'|'close',Sequence> & Partial<Record<'crossing'|'decision',Sequence>>>;

const book:BellScript={
  '01':{
    open:[
      ['Stage','Oakheart Keep   ·   First morning of the thaw','wide','chord'],
      ['Clover','Hold still, Captain. I’m drawing you in the margin.','near'],
      ['Captain','How do I look?'],
      ['Clover','Like a person who’s about to pull the wrong rope.','pair'],
      ['Rowan','The short one calls the kitchens. Long one calls the valley.','near'],
      ['Clover','Once a year, every town answers us. A leaf for each house. A bell for each town.','detail'],
      ['Rowan','Eight towns below the dam. When we hear all eight, I sign for the spring release.'],
      {ask:'Your first Bell Day in command.',replies:[
        ['What if someone doesn’t answer?','Clover','You leave a space. And we go and find them.'],
        ['I’ll risk the kitchens.','Rowan','I did that my first year. We had soup for six hundred. Take the long one.']
      ]},
      ['Stage','You pull the long rope.','wide','call'],
      ['Stage','One. Two. Three. Four. Five. Six. Seven. Eight.','detail','roll'],
      ['Rowan','There. All present.','near'],
      ['Stage','The rope moves in your empty paw.','quiet','hush'],
      ['Stage','A ninth bell. Far up the valley.','detail','ninth'],
      ['Clover','Marshal, do I write that down?','near'],
      ['Rowan','Give me a minute.','near'],
      ['Bryn','Captain! Karst riders at the mail cart. They’re going through the Bell Day sacks.','pair'],
      ['Captain','Clover, leave a space. Bring the book.','near','knock'],
    ],
    bridge:[
      ['Bryn','I’d have come sooner. One of them kept asking which bag came from upriver.','wide'],
      ['Captain','Which one did you give him?'],
      ['Bryn','Laundry. He’s got a long ride ahead of him.','near'],
      ['Clover','Three tags and four carvings. The ink on the back is still wet.','detail'],
      ['Captain','Pair them up. Let’s see who slipped us a letter.']
    ],
    close:[
      ['Clover','“Still here.” Signed, Fen. That’s all it says.','detail','knock'],
      ['Rowan','Printer Street, across the canal. Show the clerk my seal.','near'],
      ['Captain','You know this handwriting.'],
      ['Stage','A chip in the marshal’s seal catches your sleeve.','detail'],
      ['Rowan','I know what it costs to send a letter from a place with no address.','near'],
      ['Clover','I left a space, Captain. How much room do you think we’ll need?','pair','chord'],
    ]
  },
  ...early,...late,...detours,
  '16':{
    open:c=>[
      ['Stage','Titan Sanctuary   ·   Fourth dusk','wide','knock'],
      ['Senn','My paw’s on the release. I can feel every stone the river brings down.','near'],
      ['Captain','We brought a wheel for the Cut. Let the Colossus through.'],
      ['Senn','You want eight towns to trust a wheel you cast this morning.','pair'],
      ['Nell','No. I want you to hear the names of the people in your basin. I’ll start with mine.','near'],
      [c.train==='printers'?'Clover':'Rivet',c.train==='printers'?'The printers marked the drain. We have a way through Broken City.':'The millwrights are aboard. They’ll keep the deck together.'],
      ['Senn','Then I’ll stay on the line, Nell. My guard stays at the gate.','near','hush'],
    ],
    bridge:[
      ['Stage','The iron hand settles the wheel into its seat. The gauge holds at nine.','detail','knock'],
      ['Senn','I counted your doors, Nell. Twice.'],
      ['Nell','Then give me the book. I want to see what you wrote.','near'],
      ['Captain','You’ll hold the pen. I’ll take the receiver.'],
      ['Nell','Orchard clear. Rail yards clear. Captain, make sure they know what we’re asking them to lose.','pair']
    ],
    decision:c=>[
      ['Stage',c.basin==='orchard'?'Water climbs the orchard wall. The last train pulls clear.':'Water runs silver between the rails. The orchard wall holds.','detail','call'],
      ['Senn','Six through the Cut. Three down the side. The basin…','near'],
      ['Captain','Say its name.'],
      ['Senn','Graft is dry. Guards, take the blankets down to the families.','pair'],
      ['Stage','Eight small clacks come down the line.','detail','roll'],
      ['Stage','You wait.','quiet','hush'],
      ['Clover','I’ve still got the space.','near'],
      ['Stage','One more.','detail','ninth'],
      ['Nell','Sorry. Had to find a chair. The little one wanted to do it.','near'],
      ['Stage','Oakheart Keep   ·   The next Bell Day','wide','chord'],
      ['Fen','That empty hook there. Would you hang mine?','near'],
    ],
    close:c=>[
      ['Stage','Forty-three leaves turn in the wind.','wide','ninth'],
      [c.basin==='rail'?'Timber':'Bramble',c.basin==='rail'?'Rivet built a ferry. I built the ramp. Here, take the first basket. Those apples bruise.':'Push the earth in gently. This little cutting’s older than the station we planted it by.','near'],
      ['Nell',c.repair==='mast'?'Listen. That’s the supper song, all the way from home. Your mast still works.':'That bench came over Alder Bridge this morning. We saved you the warm end.'],
      ['Rowan',c.seal==='public'?'I read the order aloud in the Assembly. Senn signed beneath my name.':'We told the council everything. Nell has our words. She’ll decide who hears them.','near'],
      ['Nell','We’ll decide, Marshal. All of us.','pair'],
      ['Clover',c.train==='printers'?'The printers have hung the new map. See that little dot?':'The millwrights hung our new bell. Look what they put on the rim.','detail'],
      ['Captain','You drew me again.'],
      ['Clover','You’re a lot easier to draw when you’re sitting down.','near'],
      {ask:'There are two ropes by the door.',replies:[
        ['I’ll call the valley.','Nell','They’ve all answered, Captain. Let the kitchens have a turn.'],
        ['Short rope this time.','Clover','Good. I’ve been waiting a year for that soup.']
      ]},
      ['Oak','Supper for six hundred!','wide','chord'],
      ['Stage','Nine bells answer. Forty-three households are home.','quiet','ninth'],
    ]
  }
};

export function sequence(id:string,moment:Moment,c:StoryChoices):Beat[]{
  const value=book[id]?.[moment];
  return typeof value==='function'?value(c):value??[];
}
export const sceneNames:Record<Moment,string>={
  open:'Opening',bridge:'Discovery',crossing:'On the road',decision:'The decision',close:'Aftermath'
};
// Replay access is derived from existing checkpoints, including saves made before scenes shipped.
export function availableScenes(id:string,p:Checkpoint):Moment[]{
  const list:Moment[]=['open'];
  if(p.solved||p.battles)list.push('bridge');
  if(book[id]?.crossing&&p.battles)list.push('crossing');
  if(book[id]?.decision&&p.solved&&p.battles&&(!book[id].crossing||p.battles===2))list.push('decision');
  if(p.done)list.push('close');
  return list;
}
export function afterStep(id:string,p:Checkpoint){
  return availableScenes(id,p).at(-1)!;
}
