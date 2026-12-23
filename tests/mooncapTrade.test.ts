import {afterEach,expect,test,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import {Moonmuck} from '../src/warcamp/Moonmuck';
import {emptyFreight,freightStep,validFreight,crossing,quote} from '../src/core/MooncapTrade';
import {discoveriesKey,freightState,tradeFreight,validDiscoveries} from '../src/core/CampDiscoveries';
import type {Lantern} from '../src/core/HollowLantern';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';

const lantern:Lantern={stage:'idle',reports:['route','route','route']};
afterEach(()=>vi.unstubAllGlobals());
test('crossings rotate market quotes and respect past choices',()=>{
  const f=emptyFreight();
  expect(freightStep(f,lantern,'west','watch')).toBe(false);
  expect(freightStep(f,lantern,'bed','pick')).toBe(true);
  expect(freightStep(f,lantern,'market','1')).toBe(true);
  expect(crossing(f,lantern,'beacon').help).toBe(true);
  expect(crossing(f,{stage:'idle',reports:['evidence','evidence','evidence']},'inlet').help).toBe(true);
  const before=quote(f,1);
  expect(freightStep(f,lantern,'dock','land')).toBe(false);
  expect(freightStep(f,lantern,'dock','inlet')).toBe(true);
  expect(freightStep(f,lantern,'dock','beacon')).toBe(false);
  expect(freightStep(f,lantern,'dock','land')).toBe(false);
  f.arrived=true;
  expect(freightStep(f,lantern,'dock','land')).toBe(true);
  expect(quote(f,1)).not.toBe(before);
  expect(freightStep(f,lantern,'dock','land')).toBe(false);
  expect(freightStep(f,lantern,'east','watch')).toBe(false);
  expect(validFreight({...f,home:true})).toBe(false);
  expect(validFreight({...f,route:'inlet'})).toBe(false);
});
test('walk every stop, restore a voyage, recover the fourth house and leave',()=>{
  const journal={quartermaster:{stage:'hidden',companion:false,cosmetic:false},moonmuck:['soup','wick','tally'],cellar:{stage:'quiet',goods:[]},lantern};
  const db=new Map([[discoveriesKey,JSON.stringify(journal)]]);
  vi.stubGlobal('localStorage',{getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v)});
  expect(validDiscoveries({...journal,lantern:undefined,freight:emptyFreight()})).toBe(false);
  const scene=new Scene();
  const game={terrain:{heightAt:()=>0},gr:{scene},audio:{award:vi.fn(),door:vi.fn()}} as unknown as Game;
  const w={actor:{root:new Scene()},teleport(x:number,z:number,yaw:number,y=0){Object.assign(this,{x,z,yaw,y});}} as unknown as Walker;
  let m=new Moonmuck(game,w);
  function enter(){
    m.cellar.enter();
    Object.assign(w,{x:0,z:-2});
    expect(m.journal()).toContain('muck:cave');
    expect(m.act('cave')).toBe(true);
    expect(w.actor.root.parent).toBe(m.cellar.scene);
  }
  function walk(x:number,z:number){
    for(let i=0;i<200;i++)w.keep!.move(w,Math.max(-.1,Math.min(.1,x-w.x)),Math.max(-.1,Math.min(.1,z-w.z)));
    expect(w.x).toBeCloseTo(x);
    expect(w.z).toBeCloseTo(z);
  }
  function press(id:string){
    expect(m.journal()).toContain('data-camp="muck:sea-'+id+'"');
    m.act('sea-'+id);
  }
  function play(){
    press('play');
    const sim=m.encounter!.sim;
    if(sim.sea){
      for(const [x,z] of [[4,-4],[-4,-19],[-4,-26],[3,-34]]){
        for(let i=0;i<360&&!sim.result;i++){
          const dx=x-sim.player.x,dz=sim.player.z-z;
          if(Math.hypot(dx,dz)<.6)break;
          sim.tick(1/60,dx,dz,false);
        }
      }
    }else{
      for(let i=0;i<1500&&!sim.result;i++){
        sim.tick(1/60,Math.cos(i/55),i<68?1:0,true);
      }
    }
    expect(sim.result,JSON.stringify([sim.site,sim.hp,sim.player,sim.gate,sim.guards.map(g=>g.hp)])).toBe('won');
    m.finishPassage();
  }
  enter();
  for(let i=0;i<3;i++){
    walk(-2.5,4);press('pick');
    walk(2.5,4);press(String(i));
    walk(0,0);
    if(i===0){
      walk(0,-3.2);press('stamp');
      expect(tradeFreight('watch','stamp')).toBe(false);
      expect(freightState()?.stamped).toBe(true);
      m.cellar.tick(2);
      expect(m.cellar.cavernStation).toBeUndefined();
    }
    walk(0,-6.5);press('beacon');
    if(i===0){
      press('play');
      expect(m.encounter!.sim.hp).toBe(7);
      m.finishPassage();
      expect(freightState()?.arrived).toBeUndefined();
      m.dispose();
      m=new Moonmuck(game,w);
      enter();walk(0,-6.5);
    }
    expect(tradeFreight('dock','land')).toBe(false);
    play();
    press('land');
    expect(freightState()?.stamped).toBeUndefined();
    walk(0,0);
    if(i===0){walk(-10,0);expect(tradeFreight('west','watch')).toBe(false);play();press('watch');walk(0,0);}
  }
  walk(10,0);play();press('lantern');
  walk(0,0);walk(2.5,4);press('home');
  expect(freightState()).toMatchObject({west:'watch',east:'lantern',home:true,loads:[1,1,1]});
  expect(tradeFreight('market','home')).toBe(false);
  walk(0,7.6);expect(m.cellar.cavernStation).toBe('stairs');
  expect(m.act('back')).toBe(true);
  expect(m.cellar.station()).toBe('nell');
  expect(m.journal()).toContain('Reeds’ front door');
  m.dispose();
  expect(w.actor.root.parent).toBe(scene);
});
