import type { Match } from '../../sim/Match';

import {recordClue} from '../../core/AtlasNotebook';
export function compareRegisters(source:'arrival'|'departure'){
  return (recordClue(source)&3)===3?'The same three marks. The third passenger left with the others. Only two names reached the harbour.':'';
}
interface Visit {heard:Set<number>; bell:number; at:number}
const visits=new WeakMap<Match,Visit>();
const testimony:Record<string,[number,number,string][]>={
  oathstone:[
    [-89,-15,'Village elder · “They sounded the horn. We counted every sled across the river.”'],
    [0,9,'Clan keeper · “My sisters went on foot. Nobody counted them.”'],
    [177,0,'Captain · “Keep both accounts. Leave room for the names.”'],
  ],
  lanternfleet:[
    [-86,1,'A passenger list ends halfway down the page. The binding still holds the torn edge.'],
    [0,70,'A lantern bears the names of a family missing from the harbour register.'],
  ],
  vermilion:[[183,12,'The grooves beneath the shrine line up with the channels between the islands.']],
  meridian:[[-87,-64,'The bronze chart puts the evening star one ring beyond its place in the sky.'],
    [157,-50,'The First Kingdom chart predicts a fourth light beside the sun. Compare it with the brass mark at the dial.'],
    [0,0,'Three lights are engraved around the sun. A fourth socket stands empty.']],
  silt:[[208,-26,'The seed jars carry the names of the gardeners who saved them.']],
  longnight:[[38,0,'The clock still runs. The last migration chart shows every herd turning south together.']],
};

export function hearPlace(m:Match){
  const id=m.battle.map,lines=testimony[id];
  if((!lines&&id!=='hollow')||m.player.state!=='alive'||m.player.vehicle)return;
  let v=visits.get(m);
  if(!v){v={heard:new Set(),bell:0,at:-1};visits.set(m,v);}
  const {x,z}=m.player.pos;
  if(lines){
    for(let i=0;i<lines.length;i++){
      const [u,w,text]=lines[i];
      if(v.heard.has(i)||Math.hypot(x-u,z-w)>11)continue;
      if(id==='oathstone'&&i===2&&v.heard.size<2)continue;
      const paired=id==='lanternfleet' && i===1?compareRegisters('arrival'):'';
      const aligned=id==='meridian'&&i>0&&(recordClue(i===1?'chart':'sky')&12)===12;
      m.notice(paired||(aligned?'The archive predicts four lights. Three match the sky above the dial. The fourth mark has no star.':text),true);
      v.heard.add(i);
    }
    return;
  }
  if(v.bell===3)return;
  if(Math.hypot(x,z)<10&&!v.heard.has(0)){
    v.heard.add(0);
    m.notice('Nave inscription · “Walk from the low bell in the west to the high bell in the east.”',true);
  }
  const index=Math.round(x/12)+1;
  if(index<0||index>2||Math.hypot(x-(index-1)*12,z+13)>3.2){v.at=-1;return;}
  if(v.at===index)return;
  v.at=index;
  m.ev.emit('archiveBell',index);
  v.bell=index===v.bell?v.bell+1:index===0?1:0;
  m.notice(['The echo fades. Begin at the west bell.','Low bell · “Did you write it down?”',
    'Middle bell · “The ink washed off.”','High bell · “My name is Linn. Please write it again.”'][v.bell],true);
}
