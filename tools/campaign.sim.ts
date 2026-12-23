import {it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {world,match,seed,cleanup,sane} from '../tests/harness';
import {AIBrain} from '../src/sim/AI';
import {companions} from '../src/core/Companions';
import {FACTION_IDS} from '../src/sim/Factions';
import {targets,found,readRealm,saveRealm,plan,battlefield,applyReinforcements,resolveTurn,fate,recruit,keeps} from '../src/core/Realm';

it('plays and reloads consecutive ten-minute Grand Campaign battles without setting winners or modifying objectives',()=>{
  const rounds=[],original=Math.random;
  try{
    for(const [index,id] of [93,124,203,411,512,631,704,855].entries()){
      if(index>=2&&rounds.some(q=>q.fate==='Victory')&&rounds.some(q=>q.fate==='Defeat'))break;
      const data=new Map<string,string>();
      const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
      const faction=id===93?'nwc':id===124?'aurora':FACTION_IDS[index-2];
      expect(saveRealm(0,found(faction,id),null,store)).toBe(true);
      for(let i=0;i<(id===93?10:id===124?24:14);i++){
        let r=readRealm(0,store)!;
        if(fate(r))break;
        const extra=r.army<55?recruit(r):null;
        if(extra){expect(saveRealm(0,extra,r,store)).toBe(true);r=readRealm(0,store)!;}
        const open=targets(r);
        const frontier=open.find(n=>keeps.includes(n));
        const route=id===93||id===124?open.find(n=>n===1||n===7):
          !r.held.includes(2)&&open.includes(1)?1:!r.held.includes(8)&&open.includes(7)?7:undefined;
        const target=frontier??route??open[0];
        const e=plan(0,r,target,index<2?'light':index%2?'combined':'mechanized'),b=battlefield(e);
        seed(b.seed!);
        const w=world(b.map,undefined,true);
        const m=match(w,b,{team:e.team});
        applyReinforcements(m,e);
        const lineage='realm-'+r.id;
        companions(m,lineage,r.turn,false,store);
        const friend=m.teams[e.team].find(q=>q.companion?.slot===0)!;
        expect(friend.companion!.missions).toBe(i);
        m.player.ai=new AIBrain();m.player.isPlayer=false;m.player.respawnT=0.5;m.setCommanding(true);
        for(const s of m.soldiers)s.ai!.aimMul=s.ai!.reactMul=1;
        const tickets=[...m.tickets];
        for(let step=0;step<=b.minutes*1200+40&&!m.over;step++)m.update(0.05);
        expect(sane(m)).toBe('');expect(m.over).toBe(true);
        const result=m.winner===e.team?1:m.winner<0?0:-1;
        const after=resolveTurn(e,result);
        expect(saveRealm(0,after,r,store)).toBe(true);
        expect(readRealm(0,store)).toEqual(after);
        companions(m,lineage,r.turn,true,store);
        expect(friend.companion!.missions).toBe(i+1);
        rounds.push({id,faction,turn:r.turn,team:e.team,map:b.map,seed:b.seed,group:e.group,tickets,seconds:Math.round(m.time),
          result,reason:m.endReason,held:after.held,threat:after.threat,army:after.army,stores:after.stores,
          friend:friend.name,bond:friend.companion!.bond,rivalArmy:after.rivalArmy,rivalStores:after.rivalStores,fate:fate(after)});
        cleanup(w,m);
      }
    }
    expect(rounds.some(r=>r.result===-1)).toBe(true);
  }finally{Math.random=original;}
  mkdirSync('docs/phase9c',{recursive:true});
  writeFileSync('docs/phase9c/campaign.json',JSON.stringify(rounds,null,2)+'\n');
},600000);
