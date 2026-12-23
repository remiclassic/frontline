import { progressStore } from '../core/CaptainStorage';
import { button,grid } from './Guide';
import { site } from './Places';
import { COMPANY, courierKey as errandKey, courierSteps as steps } from '../core/Hearth';
import { notifyStitchFeat } from '../core/StitchFeats';

export type Person={name:string,role:string,line:string,question:string,reply:string,place:string};
const shops:Record<string,[string,string,string]>={
  gate:['Welcoming officer','What’s above the gate?','That fox is the Crown’s oldest seal. Follow its gaze up the red stair to the war table. The smaller shields mark the way back.'],
  command:['Campaign marshal','Why build so high?','You can see every valley from the gallery. On a clear day even the wardens by the falls can read our signal flags.'],
  armory:['Smith','Who made all these kits?','The patrols did. Every time one comes home with a good idea, I make a new pattern. Try yours out in the training yard.'],
  barracks:['Roster keeper','Where do the patrols sleep?','Upstairs. Stags by the windows, owls in the rafters. You can change your companion here and keep two outfits ready for the next march.'],
  tailor:['Tailor','Who stitched the royal standard?','My grandmother and her seven sisters. The gold thread comes from rushes growing by the ford. Hold it up to the light sometime.'],
  training:['Drill captain','Any challenges today?','There’s a slalom through the barrels and a thirty-second target trial. I keep your best runs right here.'],
  gym:['Towel steward','Does Anaflow always dress like that?','This is her quiet outfit. Yesterday her shoulder pads had their own orchestra. Match her lifts when the diamond crosses the gold band.'],
  motor:['Mechanic','What’s the course record?','I only keep your own best time. Follow the gold marks round seven gates and come to a full stop in the last bay.'],
  mechs:['Mechwright','Why the brass bells?','A loose joint rings twice on the turning plates. You can hear it from the yard. My first walker jingled all the way to the bridge.'],
  tavern:['Innkeeper','What are the house rules?','The chips are free. The piano takes requests. And if you find blue soup south of my steps, leave it corked. Nobody here serves soup in bottles.'],
  hall:['Royal archivist','What’s your favourite exhibit?','The oldest medal was pressed from a copper kettle. A cook carried an entire field hospital across the ford, one cart at a time.'],
  market:['Quartermaster','What’s in the wagons?','Waxed capes, winter blankets and a month of dried apples. Three books went missing with a crate of Moonmuck. Try south of my stall, then the north side of the barracks.'],
  board:['Dispatch clerk','Where do the orders come from?','Up those stairs, down the red carpet, straight from the marshal. I put the newest challenges on this board.'],
  infirmary:['Camp medic','Can I help?','There’s always room on the care team. Try the field lesson, then visit the barracks to travel with Clover.'],
  workshop:['Workshop foreman','Who built the bridge?','The beavers got the deck in place before the first snow. We added lanterns last spring so the night watch can find the crossing.'],
  lodge:['Huntsmaster','Where do I start?','Look for Thornback’s tracks. When the hunt is over, gather what you can before heading home. Burr at the Armory can work even the toughest thornhide.'],
};
import {traversalEnabled} from '../living/TraversalFlags';
export function vendor(id:string):Person {
  const p=site(id),[role,question,reply]=shops[id];
  if(id==='training'&&traversalEnabled())return {place:id,name:p.host,role,question:'How do the signal runners train?',line:p.line,
    reply:'Jump at the red stripes to pull up. Try the high stones beyond Crown Gate next. Rest on each ledge. When you start falling, jump again to spread the Ironwing. Steer for open ground. At the river, swim in short bursts and follow the shallows out.'};
  return {place:id,name:p.host,role,question,reply,line:p.line};
}
const visitor=(i:number)=>{
  const c=COMPANY[i];
  return [c.name,c.role,c.greeting,c.question,c.story,c.place] as const;
};
export const neighbours={
  clover:visitor(0),bramble:visitor(1),rivet:visitor(2),oakStag:visitor(3),
  wisp:visitor(4),acorn:visitor(5),timber:visitor(6),
  flint:['Flint','West watch','The marshal is at the table. Mind the fresh polish.','Why the red carpet?','To hide all the red clay the scouts bring in. Works every spring.','command'],
  june:['Juniper','East watch','Welcome to the high court.','Where can I see the medals?','Down the steps on the eastern side. Look for the hall with the blue roof.','hall'],
  moss:['Moss','Stair guard','I’m on the early watch. The first patrol has just gone out.','Where do I sign up?','Speak with Hazel in the barracks. She keeps every name in the roll.','barracks'],
  oak:['Cedar','Stair guard','Evening watch at your service.','What’s on the board?','Daily assignments and progress from the field. The clerk can tell you more.','board'],
  nut:['Filbert','Trail scout','I saved you a spot by the fire.','Any good stories?','I raced the post otter all the way from the bridge. Turns out a river counts as a shortcut.','fire'],
  fennel:['Fennel','Field nurse','Have a rest. The fire is warm enough for two.','Long day?','Three splinters and a bruised paw. Same squirrel, all three times.','infirmary'],
  ash:['Alder','Camp cook','Soup’s almost ready. Smells like thyme, doesn’t it?','What’s for supper?','Chestnuts, wild onions and the last of the orchard cider. Pip has a bowl waiting.','tavern'],
  iris:['Iris','Millwright','We’ve got the west mill turning again.','Who helped?','The crew from the yard. Ask Ash about the other things they build.','workshop'],
  berry:['Berry','Patrol drummer','One more march before supper.','Where’s the band?','At the Copper Acorn. If you hurry you might beat Pip at dice.','tavern'],
  reed:['Rusk','Garage hand','The supply truck is nearly ready.','Can I take a turn?','Pick a vehicle by the arch. The practice track is all yours.','motor'],
  copper:['Penny','Hoist operator','Mind the chains. I’m lowering the shoulders.','What hangs in your cockpit?','A pair of lucky dice. Copper swears they throw off the balance.','mechs'],
  yew:['Yew','Trial judge','There goes another personal best!','How can I enter?','Speak to Briar at the entrance. You can try the gates as often as you like.','training'],
  fern:['Sorrel','Herbalist','I’m looking for mint beside the road.','What’s it for?','Tea for the night patrol. Sage keeps a pot warm in the infirmary.','infirmary'],
  sun:['Sunny','Scout','That board is full of new orders.','What are you taking?','Something out in the valley. You can pick a challenge of your own.','board'],
  porter:['Tuck','Supply porter','Make way for the apple delivery!','Where are you headed?','Back to Fern. She’s the only one who knows how to stack a cart properly.','market'],
  stone:['Bryn','Royal courier','Sealed orders for the marshal.','Is the pass open?','It is. The war table has the latest reports from every region.','command'],
  otter:['Lin','Apprentice smith','Off to collect a fresh set of buckles.','Where’s the forge?','West of the fire. You’ll find Burr behind the counter.','armory'],
  owl:['Mallow','Map reader','You’re just in time for the new dispatch.','Who writes the maps?','Elm keeps the originals. The old borders are fascinating.','hall'],
} as const;
export function neighbour(id:keyof typeof neighbours):Person {
  const [name,role,line,question,reply,place]=neighbours[id];
  return {name,role,line,question,reply,place};
}

export class Conversations {
  step=0;
  private answer='';
  private seen=new Set<string>();
  person?:Person;
  constructor(){
    try {
      const n=JSON.parse(progressStore().getItem(errandKey)??'0');
      if(Number.isInteger(n)&&n>=0&&n<=steps.length)this.step=n;
    }catch{ /* Optional local memento. */ }
  }
  begin(p:Person) {
    this.person=p;
    this.answer=this.seen.has(p.name)?'Good to see you again. '+p.line:p.line;
    this.seen.add(p.name);
  }
  get target(){return this.step>0&&this.step<steps.length?steps[this.step][0]:''}
  get complete(){return this.step===steps.length}
  get dispatch(){
    const next=steps[this.step];
    return next?{place:site(next[0]),objective:next[1],number:this.step+1,total:steps.length}:undefined;
  }
  private offer(p:Person){
    const next=steps[this.step];
    return next&&p.place===next[0]&&p.name===site(next[0]).host?next:undefined;
  }
  respond(action:string){
    const p=this.person;
    if(!p)return;
    if(action==='ask')this.answer=p.reply;
    const next=this.offer(p);
    if(action==='post'&&next){
      this.answer=next[2];
      this.step++;
      try{
        const raw=JSON.stringify(this.step);
        progressStore().setItem(errandKey,raw);
        if(progressStore().getItem(errandKey)!==raw)throw Error('Save interrupted');
        if(this.complete)notifyStitchFeat(progressStore());
      }catch{this.answer+=' Progress lasts for this visit.'}
    }
  }
  panel(){
    const p=this.person;
    if(!p)return '';
    const next=this.offer(p),place=site(p.place);
    return `<div class="wc-kicker">${p.role}</div><blockquote>“${this.answer}”</blockquote>`+
      (next?button('reply:post',next[1],'Crown courier · '+(this.step+1)+' / '+steps.length,'scenario',true):'')+
      (p.name!==place.host?'':place.id==='armory'?button('bench:smith','Work the forge','Craft armor, tools and fittings'):
        place.id==='tailor'?button('bench:tailor','Use the sewing table','Stitch clothing for your squad'):'')+
      grid(button('reply:ask',p.question),button('greet','Wave goodbye'),
        button(place.id,place.name,'Open now','play',!next),
        button('track:'+place.id,'Show me the way','Follow the marker','scenario'))+
      (this.target&&!next?button('track:'+this.target,'Continue delivery',site(this.target).host+' · '+site(this.target).name,'record',true):'')+
      (this.complete?'<p>◆ Crown Courier · Dispatch delivered</p>':'');
  }
}
