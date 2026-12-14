// Coordinates are the interaction point on the ground, with yaw looking
// INTO the shop (-Z at zero, -X at +pi/2). Paths and signs share this list.
const west = Math.PI / 2, east = -west;
// The palisade openings span z = -3 … 4. Each lodge extends nearly five
// metres along the street on either side of its door, including the rear wall.
const northRow = -8, southRow = 9;

// Distance from a walk-up point to the centre of its building, along -Z
// in the local frame. The survey uses the same offsets as the scenery.
export const BUILDING_OFFSET = {lodge:5.29, stalls:3.962, board:2.53, tent:6.9};
// The attendant stands inside the courtyard, well away from the gate itself.
export const CROWN_GATE = {x:0,z:35.45,yaw:Math.PI};

function place(id:string, name:string, x:number, z:number, yaw:number, host:string, line:string) {
  return {id,name,x,z,yaw,host,line};
}
export const PLACES = [
  place('command','Grand War Table',0,-26,0,'Marshal Rowan','The valley is quiet. Choose where we march next.'),
  place('armory','Armory',-17,northRow,west,'Burr the smith','Choose a kit, browse the arsenal or try your primary at the range.'),
  place('training','Training Grounds',-42,-7,0,'Captain Briar','Every round here is practice. Your supplies are safe.'),
  place('barracks','Barracks',-17,southRow,west,'Sergeant Hazel','Eight companions. Who will lead you into the field?'),
  place('tailor','Tailor',-13,19,west,'Needle','I have colours for every season.'),
  place('motor','Motor Pool',43,-7,east,'Cog','The course is yours. Bring it back in one piece.'),
  place('tavern','The Copper Acorn',17,southRow,east,'Pip','Cards on the felt, paws off the chandelier. That goes double for the pianist.'),
  place('hall','Hall of Champions',17,northRow,east,'Archivist Elm','Every medal in this hall has a story.'),
  place('market','Quartermaster',13,19,east,'Fern','Check your stores before you set out.'),
  place('board','Mission Board',6,6,0,'Duty officer','Choose a task to carry with you.'),
  place('infirmary','Infirmary',-14,-19,0,'Sage','Meet your fellow medics and learn field care.'),
  place('workshop','Engineers’ Yard',14,-21,0,'Ash','We keep the roads open. Try a workshop lesson.'),
  place('fire','Hearth Plaza',-8,2,0,'Campfire','Gather round the embers.'),
  place('gate','Crown Gate',4,24,Math.PI,'Lieutenant Reed','Welcome to the Golden Crown. Let me show you around.'),
  place('lodge','Huntsmaster’s Lodge',19,-18,east,'Warden Lark','Bring back a specimen from each hunt. I’ll put the first of each kind on display.'),
  place('mechs','Mech Foundry',39,-15,0,'Master Copper','We fit the joints on the hoist, then run each frame across the brass plates.'),
  place('gym','Gilded Gains Gym',-43,11,west,'Terry','Anaflow runs the class. I count the reps and catch the occasional sequin.'),
];
export type Place = typeof PLACES[number];
export const site = (id:string) => PLACES.find(p => p.id === id)!;
