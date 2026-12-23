/** Local puzzle boards. Values are positions in the board, never world entity IDs. */
export type PuzzleBoard =
  | {kind:'pick'|'basin', labels:string[], cols?:number}
  | {kind:'path', labels:string[], cols:number, repeat?:boolean}
  | {kind:'swap', labels:string[], slots?:string[]}
  | {kind:'counter', labels:string[], max:number}
  | {kind:'water', caps:number[], taps?:boolean}
  | {kind:'lamps'|'pipes'|'overlay'|'bridge'|'cargo'|'road'};

export interface StoryStep {
  title:string;
  clue:string;
  board:PuzzleBoard;
  start:number[];
  /** One valid state for guided play. A basin choice is always personal. */
  goal:number[];
  hints:[string,string,string];
  miss?:string | ((s:number[])=>string);
}
const pick=(labels:string[],cols=1):PuzzleBoard=>({kind:'pick',labels,cols});
const swap=(labels:string[],slots?:string[]):PuzzleBoard=>({kind:'swap',labels,slots});
const path=(labels:string[],cols:number,repeat=false):PuzzleBoard=>({kind:'path',labels,cols,repeat});
const counter=(labels:string[],max:number):PuzzleBoard=>({kind:'counter',labels,max});
const bells=path(['Low','Rest','High'],3,true);
const chart=Array.from({length:25},(_,i)=>'ABCDE'[i%5]+(1+Math.floor(i/5)));
export const sackWeights=[8,7,6,5,3,1];
export const northPath=[1,2,3];
export const spillwayPath=[1,4,7,8];
export const spillwayOld=[1,1,0,0,1,0,0,1,1];
export const spillwayNew=[1,1,1,0,1,1,0,1,0];

export const storyPuzzles:Record<string,StoryStep[]>={
  '01':[{
    title:'The unclaimed carving',
    clue:'Three tags arrived. Match the leaves in tag order, then turn over the unclaimed leaf last. Read both the edge and the brand.\n1  Round apple     2  Square apple     3  Round wheel',
    board:path(['Square apple','Forked wheel','Round wheel','Round apple'],2),start:[],goal:[3,0,2,1],
    hints:['The same brand appears on two different edges.','Start with the round apple. Find the other apple next.','Round apple → square apple → round wheel → forked wheel.'],
    miss:'One tag has the wrong edge or brand. Compare the first three leaves with the numbered tags.'
  }],
  '02':[{
    title:'The mirror walk',
    clue:'Printer Street A is your start. On the plate the three legs read NORTH, WEST, SOUTH. A print swaps east and west. Trace the printed route, one district per leg. North is up. Skip blank spaces.',
    board:path(['B · Lock House','','D · Glassworks','A · Printer Street','C · Bell Bridge','E · Silk Exchange'],3),start:[3],goal:[3,0,2,5],
    hints:['A mirror leaves north and south alone.','Go north from A. Look across the top of the canal.','Trace B, D and E in that order.'],
    miss:'The second leg changes sides when the plate is printed. Try walking the proof again.'
  }],
  '03':[{
    title:'Reply to the chapel',
    clue:'The bell book pairs HIGH · LOW · REST with REST · LOW · HIGH. Give the reply to the new call below. Each rest takes a full space.\nLOW   /   REST   /   HIGH   /   HIGH',
    board:bells,start:[],goal:[2,2,1,0],
    hints:['Read the example from the end.','The last two notes of the call become the first two notes of the reply.','High → high → rest → low.'],
    miss:'Keep each rest in the strip as you read it back.'
  }],
  '04':[{
    title:'Where can we pitch?',
    clue:'Select the one plot that meets all three conditions. In metres, each row gives distance from HQ, distance from the other camp and the builder’s distance to the truck.\nHQ ≥ 90     •     Camp ≥ 80     •     Truck ≤ 25',
    board:pick(['Pine     84  /  92  /  13.5','Cart     107  /  69  /  13.5','Mill     144  /  98  /  31.5','Bell     125  /  92  /  12.5']),
    start:[],goal:[3],
    hints:['The first two figures have minimums. The last has a maximum.','Pine is too near HQ. Cart is too near the other camp.','Bell clears both exclusion zones. Its builder is only 12.5 m from the truck.'],
    miss:s=>['Pine is inside the 90 m HQ radius.','Cart is only 69 m from the other camp.','The mill builder is 31.5 m from the truck.'][s[0]]
  }],
  '05':[{
    title:'Orchard census',
    clue:'How many households live in Graft? Choose the evidence AND the count. Bramble planted one tree per kit born. The rows hold 12, 14 and 17 trees. One leaf represents a whole household. The bundles hold 11, 13 and 18 leaves. Bryn carried one more leaf separately.',
    board:pick(['43 · Count the birth trees','42 · Count the three bundles','43 · Count the bundles and Bryn’s leaf','44 · Count the birth trees and Bryn’s leaf']),start:[],goal:[2],
    hints:['Two siblings can have two trees and share one leaf.','The bundles alone hold 42. Who carried the missing carving?','Use all 42 bundled leaves plus Bryn’s separate leaf for 43 households.'],
    miss:s=>s[0]===1?'Bryn’s leaf travelled outside the bundles.':'Siblings have separate birth trees and one family leaf.'
  }],
  '06':[{
    title:'The equal locks',
    clue:'Balance the two larger locks with four measures in each. The small lock must drain completely. Every pour continues until the source is empty or the receiver is full.',
    board:{kind:'water',caps:[8,5,3]},start:[8,0,0],goal:[4,4,0],
    hints:['Use the small lock to leave two measures in B.','Pour A → B, B → C, C → A. Move the two left in B to C.','From reset, pour A → B, B → C, C → A, B → C, A → B, B → C, C → A.'],
    miss:'The ferry lists. Bring both A and B to four and leave C empty.'
  }],
  '07':[{
    title:'The manifest',
    clue:'A sealed pannier holds six parcels weighing 14 kg together. Lost supplies weigh 3 kg per parcel, herbs 1 kg. Rebuild the manifest.',
    board:counter(['Supplies · 3 kg','Herbs · 1 kg'],6),start:[0,0],goal:[4,2],
    hints:['Try six herbs first.','Trading one herb for supplies adds two kilos and keeps the parcel count fixed.','Four supplies and two herbs weigh 14 kg.'],
    miss:([a,b])=>a+b!==6?'The carrier counted exactly six parcels.':'The number of parcels is right. Exchange one type for the other to change the weight.'
  }],
  '08':[{
    title:'Snowbell departures',
    clue:'Order the departures from first to last. The mail leaves immediately before the clinic. The plough runs earlier than the mail. The bell wagon follows the plough but cannot be last.',
    board:swap(['Mail','Bell','Clinic','Plough']),start:[0,1,2,3],goal:[3,1,0,2],
    hints:['Keep the mail and clinic together.','The plough must precede both the mail and the bell. Put it first.','Plough → bell → mail → clinic.'],
    miss:s=>s.indexOf(2)!==s.indexOf(0)+1?'The clinic must leave immediately after the mail.':s.indexOf(3)>s.indexOf(0)?'The plough needs to clear the way for the mail.':'The bell wagon has to follow the plough and cannot be last.'
  }],
  '09':[{
    title:'Find the drowned post',
    clue:'North is up. From A5 the first sight line runs diagonally northeast. From E4 the second runs due west. Mark the single point where they cross.',
    board:pick(chart,5),start:[],goal:[16],
    hints:['Every point west of E4 is on row 4.','Travel one column right for each row up from A5.','The first step northeast from A5 enters B4. That is also west of E4.'],
    miss:s=>Math.floor(s[0]/5)!==3?'The second sight line stays on row 4.':'Count equal steps north and east from A5.'
  }],
  '10':[{
    title:'The casting bed',
    clue:'Run one unbroken groove through all nine tiles exactly once. Enter from the west at the top left and exit east at the bottom right. Turn any tile a quarter turn.',
    board:{kind:'pipes'},start:[1,0,3,1,1,2,0,1,0],goal:[0,0,2,1,0,3,0,0,0],
    hints:['Open the entrance from the left and the exit to the right.','Keep the top row straight until the last corner. Turn it down.','Travel east across the top, south, west across the middle, south, then east to the exit.']
  }],
  '11':[{
    title:'Wisp’s blind skyline',
    clue:'Face south with the North Needle behind you. Slate lies between the spire and the flat roof. The spire is on your right. The lookout is one shelter EAST of slate. Which roof should the crew visit?',
    board:pick(['Slate roof','Spire','Flat roof'],3),start:[],goal:[2],
    hints:['Put the slate roof in the middle of your sketch.','When you face south, east is on your left.','The view from left to right is flat, slate, spire. Choose the flat roof.'],
    miss:'Turn your sketch until south is at the top. Check which way east points.'
  }],
  '12':[{
    title:'Which copy came last?',
    clue:'Layer the records from oldest to newest. Wet ink from the household list transferred to the back of the survey. The stitch pierced the survey. Vacancy wax fills both needle holes.',
    board:swap(['Stitched survey','Vacancy seal','Household list']),start:[0,1,2],goal:[2,0,1],
    hints:['The ink had to be wet before the survey touched it.','Wax covers the stitch. Which must be newer?','Household list → stitched survey → vacancy seal.']
  },{
    title:'A chip in the wax',
    clue:'The seal has a broken rim. Its missing point faces the red stitch at the top of the page. Rotate the wax to line it up. Then select the matching travel pass.',
    board:{kind:'overlay'},start:[0],goal:[2],
    hints:['The arrow shows the gap in the rim.','Turn the gap toward the upper edge.','From reset, turn the wax twice until the arrow points up.']
  },{
    title:'The witness',
    clue:'The vacancy seal has the same chipped edge as the dated pass you saw stamped in Oakheart. Compare the three impressions. Whose order erased Graft?',
    board:pick(['Senn · intact crest','Rowan · chipped rim','Clerk · ink stamp, no wax']),start:[],goal:[1],
    hints:['The clerk never used wax.','The torn outline has a missing point.','Rowan’s chipped rim matches both impressions.']
  }],
  '13':[{
    title:'Account for everyone',
    clue:'One delegate per household, 43 leaves. Clover marked 42 walkers with stars. Six of those walkers also signed the ferry list. Fen’s forked leaf matches a separate stretcher slip. Complete the roll.',
    board:counter(['Arrived','Walked','Still missing'],50),start:[40,40,3],goal:[43,42,0],
    hints:['Count each delegate once.','The ferry passengers already have stars. Add the stretcher arrival to the walkers.','43 arrived. 42 walked. Nobody is missing.'],
    miss:([a,b])=>b!==42?'Only the walkers have stars.':a!==43?'The ferry list repeats six names. Fen came by stretcher.':'Compare the arrival count with 43 household leaves.'
  }],
  '14':[{
    title:'Two plans in one',
    clue:'Open holes are stamped 1 and solid squares 0. Turn the new survey until its arrow points north like the old plan. Then trace the shared openings.',
    board:{kind:'overlay'},start:[0],goal:[2],
    hints:['The compass rose on the first sheet is fixed.','The new sheet starts upside down.','Turn the second sheet twice. Both arrows must point up.']
  },{
    title:'Trace the outlet',
    clue:'Follow only squares open on BOTH plans. Begin at the north edge and finish at the southeast outlet. Touch each shared hole once.\nOld   110 / 010 / 011     •     New   010 / 110 / 111',
    board:path(['A1','B1','C1','A2','B2','C2','A3','B3','C3'],3),start:[],goal:spillwayPath,
    hints:['The first digit of each row belongs to column A.','Only the middle column is open on both plans from north to south.','Trace B1 → B2 → B3 → C3.']
  }],
  '15':[{
    title:'Keep the line joined',
    clue:'The whole middle row is ours. The centre bridge is about to fall. Claim exactly three free squares to connect West to East after the collapse. Only shared edges count.',
    board:{kind:'bridge'},start:[],goal:northPath,
    hints:['Cliffs will never connect.','The southern gap cannot be crossed. Look above the bridge.','Claim the northern row in columns 2, 3 and 4.'],
    miss:'The two banks are disconnected without the bridge. Find a row with three neighbours.'
  }],
  '16':[{
    title:'The ninth answer',
    clue:'Senn’s survey calls the basin vacant. The signed roll shows forty-three Graft households. One delegate came by stretcher. Set the status of the settlement.',
    board:pick(['Vacant','Occupied','Awaiting one delegate']),start:[],goal:[1],
    hints:['A star records a return on foot.','The stretcher slip counts as an arrival.','All forty-three households are represented. Mark Graft occupied.']
  },{
    title:'The sanctuary receiver',
    clue:'Give the old distress reply. The bell book pairs HIGH · LOW · REST with REST · LOW · HIGH. Keep every space.\nHIGH   /   REST   /   LOW   /   HIGH   /   LOW',
    board:bells,start:[],goal:[0,2,0,1,2],
    hints:['Read the entire call backwards.','Start with low, then high. The rest moves to the fourth space.','Low → high → low → rest → high.']
  },{
    title:'The brass model',
    clue:'Nine marks of water must move. A feeds the Crown Cut, rated for six. B feeds one evacuated site, rated for three. Leave C empty. Pour until the source empties or the receiver fills.',
    board:{kind:'water',caps:[9,5,4]},start:[9,0,0],goal:[6,3,0],
    hints:['Trap three measures in C before the last transfer.','Pour A → C, C → B, A → C. Top off B from C.','From reset, pour A → C, C → B, A → C, C → B, B → A, C → B.'],
    miss:'The catch tray fills. Check the limits on A and B, then empty C.'
  },{
    title:'Which ground gives way?',
    clue:'Six marks enter the Crown Cut. One cleared site must take the other three. The two selectors share a spindle. Both choices save Graft’s homes and the eight downstream towns.',
    board:{kind:'basin',labels:['Flood the orchard','Flood the rail yards']},start:[],goal:[],
    hints:['Both sites have signed evacuation papers.','Both decisions save every household.','The choice belongs to you. Select either site and confirm.']
  }],
  D01:[{
    title:'Two pulls before dawn',
    clue:'Clear the night train. Light all four signal houses with exactly two pulls. Pulling a lever flips its own lamp and each immediate neighbour. A second flip turns a lit lamp off.',
    board:{kind:'lamps'},start:[],goal:[0,3],
    hints:['Think of the lamps in pairs.','The first lever flips lamps 1 and 2.','Pull 1 and 4 in either order.'],
    miss:'The two pulls overlap. A lamp flipped twice goes dark again.'
  }],
  D02:[{
    title:'The wrong side of the cloth',
    clue:'The pennant is pinned wrong side up. The hem is at the top. From left to right you see FISH, WHEEL, STAR. Flip it, keeping the hem up. Which boat has the matching front?',
    board:pick(['Fish · wheel · star','Star · wheel · fish','Star · fish · wheel']),start:[],goal:[1],
    hints:['This is a mirror image.','The centre mark stays put. Exchange the two ends.','Star · wheel · fish.']
  }],
  D03:[{
    title:'Whose shift was it?',
    clue:'One family used each locker. Arrange shifts from first to last. The Moths finished immediately before the Hares. The Otters signed out before the Hares.',
    board:swap(['Hares','Otters','Moths']),start:[0,1,2],goal:[1,2,0],
    hints:['Keep the Moths and Hares together.','Both other families left before the Hares.','Otters → Moths → Hares.']
  }],
  D04:[{
    title:'One sled short',
    clue:'Three loaded sleds left deep grooves. Only two returned, empty, on shallow tracks. The bridge has two deep pairs and two shallow pairs. The northern shallows have one deep pair. Send the search party.',
    board:pick(['Bridge trail','Ranger Camp','Northern shallows']),start:[],goal:[2],
    hints:['Look for a loaded sled without a return journey.','The bridge has one return for every departure.','The northern shallows have no shallow return tracks.']
  }],
  D05:[{
    title:'A window in the mist',
    clue:'The surveyor is east of Summit Relay and west of Chapel Hamlet. She is north of the hamlet but south of Lift Station. Coordinates give steps east and north from the survey origin. Negative values mean west or south.',
    board:pick(['Lift Station   −210 / 96','Summit Relay   −72 / −213','Saddle Fort   −10 / 20','Chapel Hamlet   170 / −130','Hydro Works   210 / 160','Glacier Camp   40 / 250'],2),start:[],goal:[2],
    hints:['The first number must fall between −72 and 170.','The second must fall between −130 and 96. Glacier Camp is too far north.','Saddle Fort at −10 / 20 fits both bearings.']
  }],
  D06:[{
    title:'Mixed goods',
    clue:'Each crate contains resin, wax or a mix. Every printed label is wrong. One scoop from the crate marked BOTH gave resin. Swap the contents until each crate is correctly identified.',
    board:swap(['Resin','Wax','Mix'],['Marked RESIN','Marked WAX','Marked BOTH']),start:[0,1,2],goal:[1,2,0],
    hints:['The crate marked BOTH cannot be mixed.','The scoop proves the crate marked BOTH holds pure resin.','Under RESIN put wax. Under WAX put the mix. Under BOTH put resin.']
  }],
  D07:[{
    title:'The olives can wait',
    clue:'Thread the sling through the four hooks once each. Start northwest, finish northeast and never cross the cloth diagonally. North is up.',
    board:path(['NW','NE','SW','SE'],2),start:[0],goal:[0,2,3,1],
    hints:['Save the upper right hook for the end.','Go down the left edge first.','NW → SW → SE → NE.']
  }],
  D08:[{
    title:'The salt ferry',
    clue:'Load exactly three sacks on each side at equal weight. All sacks begin on starboard. Choose which three move to port. Select a sack again to move it back.',
    board:{kind:'cargo'},start:[],goal:[0,2,5],
    hints:['Add all six weights first.','Each side must total 15. Try combining the heaviest and lightest sacks.','Put 8, 6 and 1 together opposite 7, 5 and 3. Either side works.'],
    miss:'The ferry is listing. Check both the number of sacks and the weight on each side.'
  }],
  D09:[{
    title:'Fourteen seconds of quiet',
    clue:'The choir page has room for eight beats. LONG lasts two, SHORT lasts one. The first bars read LONG · SHORT · LONG. Pick the ending that fills the page exactly.',
    board:pick(['Short then short','Long then long','Long then short']),start:[],goal:[2],
    hints:['Count beats, not notes.','The first three notes take five beats.','A long and a short take the last three beats.']
  }],
  D10:[{
    title:'The fountain measure',
    clue:'Measure exactly four cups in the five-cup jug. Fill or empty either jug at the fountain. A pour runs until one jug empties or the other fills.',
    board:{kind:'water',caps:[5,3],taps:true},start:[0,0],goal:[4,3],
    hints:['The three-cup jug can take two cups and still have room for one.','Fill A, pour into B, empty B, then pour the remaining two into B.','From reset, fill A, pour A → B, empty B, pour A → B, refill A, then top off B from A.']
  }],
  D11:[{
    title:'A road that moves',
    clue:'Reach the river with one water skin left. Your cart holds five. The ridge costs six. The market costs two then four. The oasis costs three then four and has the only well.',
    board:{kind:'road'},start:[0,5],goal:[3,1],
    hints:['Check the whole trip before leaving camp.','The ridge and market each need six skins with no chance to refill.','Go to the oasis, refill to five and spend four to reach the river.']
  }],
  D12:[{
    title:'The roof with no chimney',
    clue:'Find the linen on a square roof with no chimney. Compare the survey sketches. Each length is measured in tiles.',
    board:pick(['Company Town · 6 × 6 · chimney','Pump House · 8 × 4 · bare','Fire Station · 5 × 5 · bare']),start:[],goal:[2],
    hints:['Check the shape and the chimney separately.','A square has equal sides. Exclude the bare rectangle.','Fire Station has equal sides and no chimney.']
  }]
};

export function pourWater(levels:number[],caps:number[],from:number,to:number){
  const next=levels.slice(), amount=Math.min(next[from],caps[to]-next[to]);
  next[from]-=amount;
  next[to]+=amount;
  return next;
}
export const lampStates=(pulls:number[])=>[0,1,2,3].map(i=>pulls.filter(p=>Math.abs(i-p)<=1).length%2===1);
export const cargoWeight=(s:number[])=>s.reduce((sum,i)=>sum+sackWeights[i],0);
export const rotatePlan=(turns:number)=>{
  let grid=spillwayNew;
  for(let n=0;n<turns;n++)grid=[6,3,0,7,4,1,8,5,2].map(i=>grid[i]);
  return grid;
};

// Openings are indexed clockwise starting at north. Follow the whole groove to detect the first leak.
const pipeEnds=[[1,3],[0,2],[1,3],[0,2]];
const elbowEnds=[[0,1],[1,2],[2,3],[3,0]];
export const isElbow=(i:number)=>[2,3,5,6].includes(i);
export const openings=(i:number,turn:number)=>(isElbow(i)?elbowEnds:pipeEnds)[turn];
export function tracePipes(s:number[]){
  const seen:number[]=[];
  let cell=0,enter=3;
  while(cell>=0&&cell<9&&!seen.includes(cell)){
    const ends=openings(cell,s[cell]);
    if(!ends?.includes(enter))break;
    seen.push(cell);
    const exit=ends[0]===enter?ends[1]:ends[0];
    if((cell%3===2&&exit===1)||(cell%3===0&&exit===3)){
      return {seen,ok:cell===8&&exit===1&&seen.length===9};
    }
    cell+=[-3,1,3,-1][exit];
    enter=(exit+2)%4;
  }
  return {seen,ok:false};
}
export const bridgeSlots=[1,2,3,10,11,13,14];
export function linkedCells(s:number[]){
  const owned=[5,6,8,9,...s.filter(i=>bridgeSlots.includes(i))];
  const seen=new Set([5]);
  for(const i of seen){
    for(const j of owned)if(Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5))===1)seen.add(j);
  }
  return seen;
}
export function puzzleSolved(step:StoryStep,s:number[]){
  const b=step.board;
  switch(b.kind){
    case 'basin':return s.length===1&&(s[0]===0||s[0]===1);
    case 'cargo':return s.length===3&&new Set(s).size===3&&cargoWeight(s)===15;
    case 'water':if(b.taps)return s[0]===4;break;
    case 'lamps':return s.length===2&&lampStates(s).every(Boolean);
    case 'pipes':return tracePipes(s).ok;
    case 'bridge':return s.length===3&&linkedCells(s).has(9);
  }
  return s.length===step.goal.length&&s.every((v,i)=>v===step.goal[i]);
}
export function puzzleFeedback(step:StoryStep,s:number[]){
  if(!s.length)return 'Make a selection on the board first.';
  if(step.board.kind==='path'&&s.length<step.goal.length)return 'Fill every space before checking.';
  if(step.board.kind==='lamps'&&s.length<2)return 'Use both pulls.';
  if(step.board.kind==='pipes'){
    const n=tracePipes(s).seen.length;
    return n?'The wax reaches '+n+' of 9 tiles. Check the next join.':'The wax cannot enter from the left. Turn the first tile.';
  }
  return (typeof step.miss==='function'?step.miss(s):step.miss) || step.hints[0];
}
