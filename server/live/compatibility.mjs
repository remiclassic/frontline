import {writeFileSync} from 'node:fs';
import choices from './generated/choices.json' with {type:'json'};
import {versusModes,arenaMaps} from './rules.mjs';
const maps=Object.keys(choices);
const modes=[...new Set(Object.values(choices).flatMap(c=>Object.keys(c)))];
const number=(values)=>values.reduce((a,b)=>a+b,0);
const count=(predicate)=>number(maps.map(id=>Object.keys(choices[id]).filter(predicate).length));
const list=(values)=>values.join(', ')||'—';
const table=maps.map(id=>{
  const keys=Object.keys(choices[id]);
  return '| '+id+' | '+list(keys.filter(mode=>versusModes.includes(mode)))+' | '+list(keys.filter(mode=>!versusModes.includes(mode)).map(mode=>mode+' ('+choices[id][mode]+')'))+' | '+(arenaMaps.includes(id)?'Both':'—')+' |';
});
const lines=[
'# Multiplayer compatibility',
'',
'The current battlefield catalog includes '+maps.length+' maps, '+modes.length+' native modes and '+count(()=>true)+' selectable map and mode combinations. Opposing Teams accepts '+count(mode=>versusModes.includes(mode))+' combinations. The quick Team Deathmatch and Wild Hunt activities share '+arenaMaps.length+' maps. This table describes code paths. A listed mode does not imply a completed browser, mobile or production playtest.',
'',
'## Map and mode eligibility',
'',
'Every mode in the middle columns uses the offline battle simulation with its native mode logic. Online co-op can use either column. Opposing Teams is available only for entries in the second column. The server validates map, mode and party size against the generated catalog. Standard matches take two to eight human seats. Limits below two cannot launch from a multiplayer queue. Values in parentheses indicate the co-op cap. The final column indicates availability of both quick activities.',
'',
'| Map ID | Offline, online co-op and opposing teams | Offline and co-op only | Quick activities |',
'| --- | --- | --- | --- |',
...table,
'',
'## Gameplay systems',
'',
'| System | Offline | Co-op | Opposing teams | Scope and known limitations |',
'| --- | --- | --- | --- | --- |',
'| Movement, aiming, weapons, melee, healing, carrying and respawn | Native | Shared | Shared | Server runs each Captain controller and reconciles pose, ammo, damage and equipment. Animation, camera and movement prediction remain local. |',
'| Class kits, abilities, specialist actions | Native | Shared | Shared | Per-seat inputs and cooldowns. Exhaustive kit interactions still need human playtests. |',
'| Squads, orders, rallies and deployment | Native | Two squads | One human squad per side | Multiplayer sends private orders, spawn keys, marks, rally state and command panels by squad. AI fills native rosters. |',
'| Objective control, territory and assault | Native | Shared | Shared | Mode rules resolve tickets and winners. Human seats split evenly with one extra seat on the first side for odd parties. |',
'| RAAS and cache search | Native | Shared | Shared | Opposing teams receive only discovered flag definitions and an inert seed. Search guidance remains team-specific. |',
'| Vehicles, seats, mechs, construction and destruction | Native | Shared | Shared | Full operations replicate seats, tow links, secondary gun mounts, aircraft, train progress, structures, bridge decks, active fires, damage and supplies. Arena activities run infantry only. Verify each vehicle role and destruction stage in browser. |',
'| Air deployment | Native | Shared | Shared | One jump starts the insertion. Each Captain steers their own glider. |',
'| Survival and extraction | Native | Scenario dependent | Unavailable | Shared extraction does not implement competing crews. Sandbox has no competitive outcome. |',
'| Campaign, quests and narrative travel | Native | Authored routes | Unavailable | Campaign checkpoints and rewards use the cooperative progression path. Competitive outcomes do not write story choices. |',
'| Team Deathmatch and Wild Hunt quick activities | Separate native TDM | No party-versus-AI variant of Wild Hunt | Shared | Fixed five-minute or twenty-point arena. Wild Hunt adds neutral predators. |',
'| Disconnect and recovery | Local | Reserved | Reserved | A connected replacement session can claim its reserved seat. In full opposing battles, expired seats hand off to AI. No arbitrary mid-match joining or durable match recovery on process loss. |',
'| Trust and capacity | Local | Server simulation | Server simulation | Opposing poses omit exact HP, ammunition and private action messages on full and delta frames. Remote positions remain visible to clients. No claim of complete anti-cheat, 100 human seats or physical mobile verification. |',
'',
'## Local verification',
'',
'The eight-seat startup sweep passed 343 map and mode combinations and a follow-up sweep passed the remaining 54 RAAS and cache combinations. The quick arena check passed 140 map and team-size combinations after a Green Valley spawn adjustment. A separate two-replica test on Oakheart verified active fires, bridge deck state, helicopter controls, secondary weapons and towing links after a late snapshot. These are simulation tests. Browser playthrough coverage is tracked separately.',
'',
'## Reproducible checks',
'',
'From the repository root, run these commands after changing a mode or map.',
'',
'    node server/live/build.mjs',
'    node server/live/compatibility.mjs',
'    node --test server/live/versus.test.mjs server/live/duel.test.mjs server/live/parity.test.mjs server/live/delta.test.mjs server/live/machinery.test.mjs server/live/test.mjs',
'    node --expose-gc server/live/versus-catalog.mjs',
'    node server/live/arena-catalog.mjs',
'',
'The mode tests advance four simulated seats on a representative battlefield per mode. The opposing catalog check launches eight simulated seats for six ticks and checks both team views. The arena catalog exercises even team sizes for thirty ticks. These checks cover startup and frame integrity. Release verification still requires independent browser clients and full-length gameplay.',
''];
writeFileSync('docs/autonomous/MULTIPLAYER_COMPATIBILITY.md',lines.join('\n'));
console.log(lines[2]);
