/** Stable numeric IDs are stored in the existing hunter record. Append only. */
export const keepsakes=[
 ['Millwright’s jay','bird','The first stand of timber'],
 ['Heartwood hare','hare','The southern stand at Mill Grove'],
 ['Spire garnet','gem','Mine the near copper seam'],
 ['Star of the Cut','medal','Mine the northern seam'],
 ['Sorrel’s pin','flower','Gather from the eastern garden bed'],
 ['Dewdrop quartz','gem','Gather from the western garden bed'],
 ['River fang','tooth','Haul the western bridge trap'],
 ['Kingfisher plume','feather','Haul the eastern bridge trap'],
 ['Ratchet No. 8','gear','Search the southern salvage pallet'],
 ['Copper’s pocket rotor','rotor','Search the northern salvage pallet'],
 ['Tavern farthing','coin','Find what rattles in the cracked pot'],
 ['Bramblefoot','hare','Win a wild hare’s trust'],
 ['Supply Corps star','medal','Uncover the marked supply box'],
 ['Amber wing','feather','Wake the bees at Mill Grove'],
 ['Briar’s echo','bell','Ring the practice bell with a thrown object'],
 ['Quartermaster’s seal','coin','Recover scattered crate supplies'],
 ['Brass bung','gear','Recover scattered barrel supplies'],
 ['Rain crystal','gem','Let rain quench burning kindling'],
 ['Rolling thunder','rotor','Roll the loose stone two metres'],
 ['Pip’s tasting spoon','spoon','Discover your first recipe'],
 ['Southwatch bell','bell','On the avenue south of Crown Gate'],
 ['Last toll','bell','Beyond the southern crossroads'],
 ['West road dirk','blade','Between the gym and the western woods'],
 ['Foxglove bloom','flower','Where Foxglove Walk turns north'],
 ['Marching finch','bird','Beyond the west gate on the long road'],
 ['Northwatch plume','feather','North of the training towers'],
 ['Stonemaw tooth','tooth','Beyond the northern bend of the motor road'],
 ['Scout’s sabre','blade','Where the eastern road turns toward the shore'],
 ['Captain’s sunburst','medal','On the road south of the river bend'],
 ['Ferryman’s penny','coin','On the return road east of the southern crossroads'],
] as const;
export const sockets=['belt','weapon','cockpit','room'] as const;
export type Socket=typeof sockets[number];
export const stagNames=['Tinstride','Bramble','Kettle','Watchspring','Mosswick','Buckler'] as const;
export const tackDyes=['River teal','Rowan red','Royal indigo','Pine green'] as const;
export type MountRecord={name:typeof stagNames[number],dye:number,charm?:number};
export type FieldBook={found:number[],display:Partial<Record<Socket,number>>,recipes:number[],sites?:number[],roll?:number,tow?:number,meal?:number,until?:number,observations?:number,mount?:MountRecord,frontierHunt?:1|2|3|4};
export const blankBook=():FieldBook=>({found:[],display:{},recipes:[]});
export const foods=['Mushrooms','Berries','Roots','Fish','Salt','Moonmuck'] as const;
export const dishes=[
 [0,2,'Stump stew','Pip counts the rings on a bowl to tell how long it has been simmering.','stride'],
 [1,2,'Harefoot jam','Sorrel keeps a second jar for a customer with very long ears.','stride'],
 [0,3,'Bridge chowder','Two fish went into the pot. The third is still giving orders.','sight'],
 [3,4,'Watchman’s cure','The night watch says a single bite can spot a loose button at twenty paces.','sight'],
 [1,5,'Violet hiccups','Nell says the purple bubbles gave away an entire table of smugglers.','glow'],
 [0,5,'Echo broth','Pip swears the empty bowl asked for seconds. Nell has taken a statement.','glow'],
 [0,1,'Trail dumplings','Pip claims a berry in each dumpling makes it a balanced ration.','sight'],
 [2,3,'Ferry pie','The lid is made of roots. The ferryman ate the handle first.','stride'],
 [2,4,'Salted crisps','The watch can hear these from the next valley.','stride'],
] as const;
export function validBook(book:FieldBook){
 const set=(a:number[],n:number)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 return !!book&&set(book.found,keepsakes.length)&&set(book.recipes,dishes.length)&&(book.roll===undefined||([1,2,3].includes(book.roll)&&book.tow===3&&
   Array.isArray(book.sites)&&[2,3].every(i=>book.sites!.includes(i))&&
   (book.roll<2||book.sites.includes(4))&&(book.roll<3||book.sites.includes(5)&&book.found.includes(28))))&&(book.sites===undefined||set(book.sites,20))&&(book.tow===undefined||[0,1,2,3].includes(book.tow))&&
   (book.observations===undefined||Number.isInteger(book.observations)&&book.observations>=0&&book.observations<=1023&&(!(book.observations&256)||book.found.includes(12))&&(!(book.observations&512)||!!(book.observations&256)&&book.found.includes(29)))&&
   (book.frontierHunt===undefined||[1,2,3,4].includes(book.frontierHunt)&&
     (book.frontierHunt!==4||book.found.includes(26)))&&
   (book.mount===undefined||!!book.mount&&stagNames.includes(book.mount.name)&&Number.isInteger(book.mount.dye)&&!!tackDyes[book.mount.dye]&&
     (book.mount.charm===undefined||book.found.includes(book.mount.charm)))&&
   !!book.display&&typeof book.display==='object'&&!Array.isArray(book.display)&&
   Object.entries(book.display).every(([k,v])=>sockets.includes(k as Socket)&&book.found.includes(v))&&
   (book.meal===undefined?book.until===undefined:book.recipes.includes(book.meal)&&Number.isSafeInteger(book.until)&&book.until!>=0);
}
