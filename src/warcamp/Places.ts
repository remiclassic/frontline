// Coordinates are the interaction point on the ground, with yaw looking
// INTO the shop (-Z at zero, -X at +pi/2). Paths and signs share this list.
const west = Math.PI / 2, east = -west;
function place(id:string, name:string, x:number, z:number, yaw:number, host:string, line:string) {
  return {id,name,x,z,yaw,host,line};
}
export const PLACES = [
  place('command','Grand War Table',0,-26,0,'Marshal Rowan','The valley is quiet. Choose where we march next.'),
  place('armory','Armory',-17,-6,west,'Burr the smith','Choose a kit, browse the arsenal or try your primary at the range.'),
  place('training','Training Grounds',-42,-7,0,'Captain Briar','Every round here is practice. Your supplies are safe.'),
  place('barracks','Barracks',-17,8,1.19,'Sergeant Hazel','Eight companions. Who will lead you into the field?'),
  place('tailor','Tailor',-13,19,1.33,'Needle','I have colours for every season.'),
  place('motor','Motor Pool',43,-7,east,'Cog','The course is yours. Bring it back in one piece.'),
  place('tavern','The Copper Acorn',17,8,-1.19,'Pip','A seat by the fire and a game of dice?'),
  place('hall','Hall of Champions',17,-6,east,'Archivist Elm','Every medal in this hall has a story.'),
  place('market','Quartermaster',13,19,-1.33,'Fern','Check your stores before you set out.'),
  place('board','Mission Board',6,4,0,'Duty officer','Choose a task to carry with you.'),
  place('infirmary','Infirmary',-14,-19,0,'Sage','Meet your fellow medics and learn field care.'),
  place('workshop','Engineers’ Yard',14,-19,0,'Ash','We keep the roads open. Try a workshop lesson.'),
  place('fire','Hearth Plaza',-8,2,0,'Campfire','Gather round the embers.'),
  place('gate','Crown Gate',4,24,Math.PI,'Lieutenant Reed','Welcome to the Golden Crown. Let me show you around.'),
  place('lodge','Huntsmaster’s Lodge',17,-15,east,'Warden Lark','Bring back a specimen from each hunt. I’ll put the first of each kind on display.'),
  place('mechs','Mech Foundry',39,-15,0,'Master Copper','We fit the joints on the hoist, then run each frame across the brass plates.'),
];
export type Place = typeof PLACES[number];
export const site = (id:string) => PLACES.find(p => p.id === id)!;
