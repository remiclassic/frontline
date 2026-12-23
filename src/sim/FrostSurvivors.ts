import { smoothstep } from '../core/math';
import { frostBuildings } from '../world/Frostfall';
import type { FrostContact,Occupation } from './FrostCrowd';
import type { Breach } from './FrostBreach';
import type { Match } from './Match';

type Position={x:number;y:number;z:number};
export type ShelterPose='watch'|'crouch'|'shiver'|'listen'|'embrace';
export type FrostSurvivor=FrostContact&{
  lot:string;floor:number;quest:boolean;job:Occupation;stance:ShelterPose;frightened:string;yaw:number;
};

/** The aisle edges keep residents behind the door jambs and away from the
 * staircase, switches and central supply case. Floors are zero-based. */
const places=[[-1.4,3.6],[1.4,3.6],[-1.4,-3.6],[1.4,-3.6],[-1.4,6.5],[-1.4,-6.5]];
function person(lot:string,floor:number,place:number,name:string,role:string,job:Occupation,
  stance:ShelterPose,detail:string,frightened:string,quest=false):FrostSurvivor{
  const b=frostBuildings.find(q=>q.id===lot)!;
  const [dx,dz]=places[place];
  return {lot,floor,name,role,job,stance,detail,frightened,quest,yaw:Math.sign(dx)*Math.PI/2,
    id:name.split(' ')[0].toLowerCase(),x:b.x+dx,y:8+floor*4,z:b.z+dz,
    district:b.x< -184?'mile':b.z< -100?'hollow':'outer'};
}

export const frostSurvivors:readonly FrostSurvivor[]=[
  person('ward',0,0,'Nell Ward','Teacher','reader','listen',
    'I put every pupil on that bus. The roll went missing before I could send word to their parents in the New Lands.',
    'Under the desks. Sorry. I still say it when I hear that sound.',true),
  person('repair',0,0,'Bo','Bus driver','guide','watch',
    'I drove the last school run to the harbour. I watched the ship for the New Lands sail without me.',
    'Keep clear of the shutters. There’s a gap they can see through.',true),
  person('hs-hotel',1,0,'Len','Night porter','porter','listen',
    'I unplugged the desk phone last winter. I still hear the missing guests asking to check out.',
    'Hear them? They’re calling from the empty rooms again.',true),
  person('hs-exchange',2,0,'Fay','Switchboard operator','reader','crouch',
    'I wired a bell to the service door. Every night it rings a little earlier.',
    'I’ve unplugged every line. That ringing means someone’s coming.',true),
  person('fm-outfit',0,0,'Ada','Seamstress','traveller','shiver',
    'I sewed passage slips into winter coats. I thought they would be safe inside the lining.',
    'Please keep your voice down. I can’t hold the needle still.',true),
  person('fm-parcel',2,0,'Esme','Freight clerk','reader','embrace',
    'Some of the tickets had the same number. I’m afraid we sold the same berth to two families.',
    'Hide the ledger. They came for the passenger list last time.',true),

  // Outer Barricades. The last of the evacuation crews stayed behind
  // with patients, undelivered post and the keys to shuttered shops.
  person('yards',0,2,'Bess','Post sorter','bundle','embrace',
    'The ferry stopped taking letters before it stopped taking people. I still sort them by island.',
    'Quick, behind the bags. Leave the light off.'),
  person('bakery',0,0,'Tom','Baker','cook','shiver',
    'I bank the oven at dusk. You can see chimney smoke for miles now.',
    'Someone is at the back door. Don’t let them smell the bread.'),
  person('bakery',0,1,'Lark','Miller','bundle','crouch',
    'My sister used to collect the stale rolls. Her last letter had a New Lands stamp.',
    'I’ve only got crumbs left. Please believe me.'),
  person('aid',0,2,'Vi','Ward nurse','medic','watch',
    'We emptied all the beds before the crossing. By midnight we had filled them again.',
    'Stay below the sill. I’ll get the patients away from the windows.'),
  person('aid',1,4,'Polly','Evacuee','bundle','embrace',
    'This was my cabin blanket. I broke my ankle on the gangway and they carried me back here.',
    'Is that the next ship? Please don’t let them leave me again.'),
  person('co-op',0,1,'Dov','Greengrocer','vendor','listen',
    'The seed tins rattle if anyone pushes the shutters. Sit here and you can hear both doors.',
    'There! The shutters again.'),
  person('co-op',1,2,'Rue','Seed keeper','bundle','crouch',
    'I keep the last beans in my coat. It’s the only warm place left.',
    'Mind the floorboards. There’s someone downstairs.'),
  person('refuge',0,0,'Hal','Caretaker','guide','watch',
    'Two taps on the pipe means a neighbour. If you hear three, get off the stairs.',
    'That wasn’t our knock.'),
  person('refuge',1,2,'Anya','Lodger','traveller','shiver',
    'I sleep in my boots now. It takes too long to lace them in the dark.',
    'My bag’s packed. Which door is clear?'),
  person('repair',0,1,'Sid','Ticket puncher','reader','embrace',
    'Bo drove us right up to the quay. The tide had already turned.',
    'Hush. You’ll give Bo away.'),
  person('works',0,2,'Ruth','Crane operator','guide','crouch',
    'I lowered the last crates into the hold. Nobody told me they were leaving that night.',
    'The chains are moving. Something brushed past them.'),
  person('cinema',0,0,'Joss','Projectionist','reader','listen',
    'I let the reel run without a lamp. The ticking helps people sleep.',
    'Kill the projector. I need to hear the stairs.'),
  person('cinema',0,1,'Bea','Usher','guide','watch',
    'Stay out of the aisle when the doors open. The marquee shines straight down it.',
    'Duck. They can see us from the street.'),
  person('orchard',1,2,'Pip','Tenant','bundle','embrace',
    'We left a paper blossom on every door that still had somebody behind it.',
    'Take the blossom down. Hurry.'),
  person('ward',0,1,'Tess','School secretary','bundle','shiver',
    'We tied each child’s scarf to the next so they couldn’t lose each other on the quay.',
    'Was that the gate? Get away from the glass.'),
  person('ward',1,2,'Hugh','School custodian','guide','watch',
    'Nell taught downstairs. She still checks every classroom before bed.',
    'They’re in the yard. Keep that lamp low.'),
  person('switch',0,2,'Clive','Line worker','radio','listen',
    'The north circuit hums when someone uses the lift. I count the stops.',
    'That’s close. I can feel it through the wall.'),
  person('dorm',0,0,'Greta','Foundry hand','bundle','shiver',
    'We used to leave these windows open in winter. The furnaces warmed the whole block.',
    'If they find the coal, we freeze.'),
  person('courts',1,0,'Olive','Tenant','visitor','listen',
    'Sound carries across the courtyard. Even a spoon on a cup makes me jump.',
    'There’s an echo from the other stair.'),
  person('clinic',0,2,'Emil','Pharmacist','medic','crouch',
    'Every label is in my pocket. The bottles with names on them always go first.',
    'Leave the medicine. Get down.'),
  person('vault',0,0,'Iris','File clerk','reader','watch',
    'The New Lands asked for proof of address. Some of these streets don’t exist anymore.',
    'Shut the files. Keep your name out of sight.'),
  person('arcade',0,1,'Cora','Window dresser','bundle','embrace',
    'We moved the mannequins away from the windows. People kept mistaking them for us.',
    'Hold still. They might think we’re part of the display.'),
  person('dispatch',1,2,'Ed','Dispatcher','radio','listen',
    'I get a three-second signal from the coast at dawn. Once I heard my own street name.',
    'Quiet on the line. Something’s in the hall.'),
  person('signal',0,2,'Min','Announcer','radio','shiver',
    'The last forecast I read said the harbour would stay open through Friday.',
    'Take me off the air. They can hear us.'),
  person('survey',1,1,'Ray','Surveyor','reader','crouch',
    'There’s a second line under the tracks on every old survey. I never found the entrance.',
    'Don’t go looking down there tonight.'),
  person('tower',2,0,'Kip','Watchkeeper','guide','watch',
    'For a week after the evacuation, someone answered my lamp from the hills.',
    'Stand back. Our shadows will show in the glass.'),
  person('aurora',0,0,'Fia','Lab assistant','medic','listen',
    'The freight lift came up from the vault with fresh snow inside it. How is that possible?',
    'The lift’s moving again. Stay with me.'),
  person('glass',2,2,'Luz','Florist','bundle','embrace',
    'I made these violets from old ferry schedules. See the departure times on the petals?',
    'Please don’t let them hear me.'),
  person('plant',0,1,'Gus','Turbine fitter','guide','crouch',
    'The machine room used to drown out the footsteps. Now I hear every one.',
    'That’s a second pair of feet.'),
  person('annex',1,0,'Eve','Lab recorder','reader','shiver',
    'I can’t read the last page. My hands haven’t stopped shaking since I got out.',
    'Close the door. I can’t go back there.'),

  // Hollow Streets. Quiet households, stranded hotel staff and watchers
  // listening for neighbours through the steam risers.
  person('hs-pantry',0,0,'Jo','Pantry keeper','cook','watch',
    'I leave a bowl by the cellar door. It’s empty every morning.',
    'Wait. Somebody’s under the floor.'),
  person('hs-tallow',1,2,'May','Chandler','bundle','crouch',
    'I trim the wicks so the flames barely show. A bright window draws a crowd.',
    'Smother the wick. No light.'),
  person('hs-willow',0,1,'Vera','Weaver','bundle','shiver',
    'We put reed screens over the cracks. You can see out without being seen.',
    'Don’t touch the screen. They watch for movement.'),
  person('hs-market',0,0,'Sal','Stallholder','vendor','listen',
    'The people outside take turns watching the alley. I’m supposed to relieve them at dusk.',
    'I can’t go out there. Not yet.'),
  person('hs-market',0,1,'Paz','Market runner','traveller','crouch',
    'I only cross when the cart wheels start to rattle. It covers the sound of my boots.',
    'Stay under the counter.'),
  person('hs-dye',0,2,'Kitty','Dyer','bundle','embrace',
    'That blue cloth marked my mother’s shop. I tore it down the night the crews came.',
    'Don’t tell them whose shop this was.'),
  person('hs-lofts',3,0,'Flora','Dressmaker','reader','watch',
    'The cutting room had enough space for six families. I’m the last one awake.',
    'They’ll wake the whole floor.'),
  person('hs-law',0,0,'Otto','Court usher','guide','shiver',
    'The judge gave us keys to the empty flats. I still feel like a trespasser.',
    'I’ve got the papers. We’re allowed to be here.'),
  person('hs-refuge',0,2,'Zoe','Intake nurse','medic','listen',
    'Sometimes they come all the way from Finch on foot. We listen for them on the boards.',
    'Leave room for the stretchers.'),
  person('hs-refuge',1,0,'Niko','Patient','bundle','embrace',
    'A white lantern hung outside the ambulance. That’s the last thing I remember.',
    'Could you sit here until it passes?'),
  person('hs-refuge',1,1,'Jin','Volunteer','guide','watch',
    'I said I’d take first watch. Nobody came to take the second.',
    'Keep your head down. I’ll watch the door.'),
  person('hs-hotel',0,0,'Cleo','Desk clerk','reader','listen',
    'Len took the guest register upstairs. He said somebody was still calling for a key.',
    'Let it ring. Don’t answer.'),
  person('hs-hotel',1,1,'Uma','Housekeeper','bundle','crouch',
    'I folded the last clean sheet for the night porter. He won’t leave his desk.',
    'I heard it too, Len.'),
  person('hs-exchange',0,2,'Oren','Line tester','radio','watch',
    'Fay’s two floors up. Please use the stairs quietly. She jumps at every sound.',
    'Stay away from the service door.'),
  person('hs-ash',1,0,'Finn','Runaway','traveller','crouch',
    'I painted over my name before I slipped out. I came back for one bag.',
    'You never saw me here. Please.'),
  person('hs-stores',0,0,'Ari','Tailor','bundle','shiver',
    'The red scarves were our way of finding one another in the ferry queue.',
    'Hide the red. They know what it means.'),
  person('hs-court',0,1,'Alba','Wick maker','guide','listen',
    'We keep a candle ready for the vigil. Last year every window had one.',
    'Don’t light it yet.'),
  person('hs-bath',0,2,'Leo','Bath attendant','visitor','shiver',
    'People brought kettles here when the mains froze. I’ve been keeping this one warm.',
    'Careful. The tiles echo.'),
  person('hs-belfry',2,0,'Bert','Bell mechanic','radio','watch',
    'We tied cloth around the clapper so nobody could ring a false alarm.',
    'Listen for the second bell.'),
  person('hs-archive',0,0,'Ana','Tape librarian','radio','embrace',
    'I kept every voice from the last night. The ones that said goodbye are the hardest to hear.',
    'Stop the tape. I need to hear what’s outside.'),
  person('hs-salt',1,2,'Ted','Warehouse hand','porter','crouch',
    'The salt sacks make a decent wall. Last night something pushed one over.',
    'I saw it move again.'),
  person('hs-scope',3,0,'Mina','Observer','reader','listen',
    'The harbour’s beyond the ridge. On clear nights I still look for a mast light.',
    'Get away from the lens. It catches the light.'),

  // Frozen Mile. The last boarded-up shops shelter people who were never
  // on the passenger manifest. Look above the sales floors as well.
  person('fm-outfit',0,1,'Solly','Apprentice','bundle','crouch',
    'Ada showed me where to hide the slips. I can still feel one through the wool.',
    'Don’t let them take the coats.'),
  person('fm-outfit',1,2,'Jules','Skate fitter','traveller','shiver',
    'I sharpened runners for people trying to cross the ice. Mine are still in this case.',
    'I’m staying off the ice. I promised.'),
  person('fm-mall',0,0,'Blythe','Shop assistant','bundle','embrace',
    'I slept in the fitting room till the mirrors started showing movement in the hall.',
    'Please tell me that was your reflection.'),
  person('fm-mall',0,1,'Neil','Floor manager','guide','watch',
    'We used to count customers at the doors. Now I count the footsteps going past.',
    'There’s more than one of them.'),
  person('fm-mall',2,2,'Gwen','Cashier','reader','crouch',
    'Every receipt on the last day was for a suitcase or a blanket.',
    'The till is empty. You can look.'),
  person('fm-exchange',0,2,'Ren','Clockmaker','radio','listen',
    'I wound one clock for the New Lands. My family will be having breakfast there now.',
    'For a second I thought someone had wound the others.'),
  person('fm-exchange',4,0,'Vin','Lift attendant','guide','watch',
    'Nobody asks for the top floor now. Somebody’s watching the roof.',
    'Stay out of the lift. It announces every stop.'),
  person('fm-suites',0,0,'June','Pianist','reader','shiver',
    'I know the last waltz by heart. One note would tell the whole street where we are.',
    'Keep your hands off the keys.'),
  person('fm-suites',2,2,'Izzy','Room attendant','bundle','embrace',
    'Someone left this little coat in a suite. I hope they had another one for the crossing.',
    'Let me hide it first.'),
  person('fm-parcel',0,1,'Rafe','Loader','porter','watch',
    'Ask Esme two floors up about the tickets. She counted them three times.',
    'Something’s coming up the garage ramp.'),
  person('fm-trust',0,0,'Adaire','Vault clerk','reader','listen',
    'The bank took passage money until the morning after the last boat sailed.',
    'Keep the ledger shut. They’ll want names.'),
  person('fm-trust',1,2,'Cyril','Messenger','traveller','crouch',
    'I have a dispatch for the quay. I can’t make myself go back down there.',
    'Please walk down with me.'),
];

/** A conversation never leaks through the floor above, or through an
 * outside wall when a resident is near a short shop's entrance. */
export function nearbySurvivor(p:Position,range=2.25):FrostSurvivor|undefined{
  let result:FrostSurvivor|undefined,best=range*range;
  for(const q of frostSurvivors){
    if(Math.abs(q.y-p.y)>.9)continue;
    const d=(q.x-p.x)**2+(q.z-p.z)**2;
    if(d>best)continue;
    const b=frostBuildings.find(b=>b.id===q.lot)!;
    if(Math.abs(p.x-b.x)>b.w/2||Math.abs(p.z-b.z)>b.d/2)continue;
    result=q;best=d;
  }
  return result;
}

/** Neighbours brace at the same noise, then settle over several seconds.
 * Use expedition time and the existing actors instead of listeners on
 * the event bus. A ceiling dampens but doesn't silence a nearby fight. */
export function survivorFright(m:Match,p:Position,breach?:Breach){
  const event=m.frostfall?.city.active;
  let alarm=event?.kind==='blackout'?.68:0;
  if(event&&(event.kind==='fire'||event.kind==='turf'||event.kind==='distress')){
    const r=Math.hypot(p.x-event.x,p.z-event.z,2*(p.y-event.y));
    alarm=1-smoothstep(12,44,r);
  }
  if(breach){
    const block=frostBuildings.find(b=>b.id===breach.lot);
    if(block&&Math.abs(p.x-block.x)<=block.w/2&&Math.abs(p.z-block.z)<=block.d/2){
      const floor=Math.abs(p.y-breach.y);
      const ceiling=(floor<2?1:floor<6?.72:.32)*smoothstep(-3.2,-.45,breach.remaining);
      alarm=Math.max(alarm,ceiling);
    }
  }
  for(const s of m.soldiers??[]){
    const dt=m.time-Math.max(s.lastShotT,s.lastHurtT);
    const threat=s.team!==m.player.team&&s.state==='alive';
    if(!threat&&dt>5)continue;
    const dx=p.x-s.pos.x,dz=p.z-s.pos.z,dy=Math.abs(p.y-s.pos.y);
    if(Math.abs(dx)>32||Math.abs(dz)>32||dy>8.5)continue;
    const r=Math.sqrt(dx*dx+dz*dz+dy*dy*6);
    if(threat&&dy<2)alarm=Math.max(alarm,1-smoothstep(4,13,r));
    if(dt>=0&&dt<5)alarm=Math.max(alarm,(1-smoothstep(.32,5,dt))*(1-smoothstep(6,32,r)));
    if(alarm>=1)return 1;
  }
  return alarm;
}
