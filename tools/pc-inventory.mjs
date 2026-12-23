import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
const paths=[];
function scan(dir){
 for(const d of readdirSync(dir||'.',{withFileTypes:true})){
 const path=(dir?dir+'/':'')+d.name;
 if(d.isDirectory()&&(dir||['src','server','public','supabase'].includes(d.name)))scan(path);
 else if(d.isFile()&&/\.(ts|js|mjs|html|css|tsx)$/.test(path))paths.push(path);
 }}
scan('');
const ui=[],actions=new Map;
for(const file of paths){
 const text=readFileSync(file,'utf8');
 const types=Object.entries({markup:/innerHTML|createElement|<button|<dialog|<canvas/,style:/\.css$/,draw:/fillText|strokeText|drawImage|CanvasTexture/,keys:/keydown|Key[A-Z]\b|Escape/,state:/showModal|openModal|setPause|\.screen\(/,failure:/role="alert"|alert\(|confirm\(/,debug:/import.meta.env.DEV|debugOverlay/i}).filter(([k,re])=>re.test(k==='style'?file:text)).map(([k])=>k);
 if(!types.length)continue;
 ui.push('| ['+file+']('+file+') | '+types.join(', ')+' |');
 for(const m of text.matchAll(/data-(camp|act|cmd|fj|atlas|go|locker)="([\w:.-]+)"/g)){
 const k=m[1]+' / '+m[2];if(!actions.has(k))actions.set(k,new Set);actions.get(k).add(file);
 }
}
const groups=[
['Identity','Launch or Captain menu','CaptainSelect, CaptainCreator, CloudPanel','Select a Captain or restore a slot','Edit appearance, account or recovery','Protect local progress and distinguish conflicts'],
['Warcamp','Explore or Q','Guide, Warcamp, MobileCamp','Visit a station or open Play','Track, inspect or return','Remove redundant service bars and retain shortcuts'],
['Deployment','War Table or P','WarTable, UI, CommandUI','Choose a mode, class and spawn','Change team, inspect map or spectate','Separate mode selection from launch'],
['Equipment','L or Armory','Locker, LockerGear, LockerFleet, MechFitting','Inspect, compare and equip','Filter, save, inspect or salvage','Separate selected from equipped items'],
['Combat','Deploy into a match','UI, SquadHUD, Access, Reticle, AbilityHUD','Read threats and interact','Map, orders, recovery and pause','Move peripheral data off the aiming area'],
['World','Shift + M or the Play menu','Atlas, RealmUI, StoryPanel, Journal','Select a destination or mission','Zoom, inspect, track and return','Preserve geographic anchors and prioritize selected labels'],
['Multiplayer','Live or J','LiveCamp, Correspondence, ServerBrowser, PeerPanel','Connect or join a party','Filter servers, communicate or leave','Preserve connection and explain ownership'],
['Services','Q or a station','WorkshopUI, Residence, Shop, GuildPanel','Craft, improve or manage','Inspect costs and cancel','Keep costs and irreversible actions distinct'],
['System','Escape or Settings','UI, Access, Bindings, Settings','Configure or resume','Restore preferences and review help','Retain an escape route and visible focus']
];
let md='# PC screen inventory\n\nSource discovery only. A source match is not visual evidence. The validation report identifies actual captures. Generated action names and world-only prompts also require tracing their owners.\n\n| Family | Entry | Owners | Goal and primary action | Secondary actions | Design concern |\n|---|---|---|---|---|---|\n'+groups.map(g=>'| '+g.join(' | ')+' |').join('\n');
md+='\n\n## Static routes\n\n| Action | Declared in |\n|---|---|\n'+[...actions].sort().map(([k,v])=>'| '+k+' | '+[...v].join(', ')+' |').join('\n');
md+='\n\n## Candidate surfaces\n\nScanned '+paths.length+' runtime source files. Canvas and input matches include simulation dependencies.\n\n| Source | Signals |\n|---|---|\n'+ui.join('\n')+'\n';
writeFileSync('PC_SCREEN_INVENTORY.md',md);console.log(paths.length,ui.length,actions.size);
