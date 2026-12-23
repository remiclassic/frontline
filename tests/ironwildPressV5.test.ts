import {it,expect} from 'vitest';
import {Fighter,type MeleeInput,type MeleeEvent} from '../src/sim/Melee';
import {writeFileSync} from 'node:fs';

const actions:Record<string,MeleeInput>={
  guard:{guard:true},slash:{attack:'slash',side:-1},overhead:{attack:'overhead'},
  thrust:{attack:'thrust'},dodge:{dodge:true,right:1},feint:{feint:true},bash:{guard:true,bash:true}
};
it('keeps the mandatory release and recovery windows across early, middle and late presses',()=>{
 const output:Record<string,string[]>={};
 for(const weapon of ['sabre','axe','maul','longsword'] as const){
  for(const shield of ['none','buckler','kite'] as const){
   for(const source of ['idle','guard','windup','release','recover','feint','dodge'] as const){
    for(const [name,action] of Object.entries(actions)){
     const key=[weapon,shield,source,name].join('/');
     output[key]=[];
     for(const trigger of [.08,.48,.92]){
      const f=new Fighter(0,0,weapon,shield),events:MeleeEvent[]=[];
      f.reset(0,0,0);
      const dt=1/120;
      let fired=-1,trace='';
      for(let tick=0;tick<300;tick++){
       const previous=f.phase;
       let input:MeleeInput={};
       if(fired<0){
        if(previous===source&&(source==='idle'||f.progress>=trigger)){
         fired=tick; input=action; trace=previous;
        }else if(!tick){
         input=source==='guard'?actions.guard:source==='dodge'?actions.dodge:actions.slash;
        }else if(source==='guard')input=actions.guard;
        else if(source==='feint'&&previous==='windup')input=actions.feint;
       }else if(name==='guard')input=actions.guard;
       f.advance(dt,input,events);
       if(fired>=0&&previous!==f.phase){
        trace+='>'+f.phase+'@'+(tick-fired);
        if(previous==='release'&&f.phase!=='recover')throw Error(key+' '+trace);
       }
       if(fired>=0&&tick-fired>=132)break;
      }
      expect(fired).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(f.x+f.z+f.yaw+f.stamina+f.progress)).toBe(true);
      output[key].push(trace);
     }
    }
   }
  }
 }
 if(process.env.IW_AUDIT)writeFileSync('docs/ironwild/v5/validation/presses.json',JSON.stringify(output,null,1)+'\n');
});
