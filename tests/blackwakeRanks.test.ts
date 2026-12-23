import { describe, expect, it } from 'vitest';
import type { Expedition } from '../src/core/BlackwakeSave';
import { DEFAULT_LOOK } from '../src/core/Career';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { BlackwakeRun, validWakeSave } from '../src/sim/Blackwake';
import { deliverWakeLoot, trainWake, wakeBuild, wakeTrack } from '../src/loot/BlackwakeLoot';
import { expeditionRank, newTrack } from '../src/loot/ExpeditionRanks';
import { buildStats } from '../src/loot/Build';
import { recipes, seedFor } from '../src/loot/Economy';
import { decodeProfile, LOCKER_KEY, newProfile, readProfile } from '../src/loot/Store';
import { wakeKit, wakeKitAction } from '../src/ui/BlackwakeKit';

class Memory {
  data=new Map<string,string>();
  blocked='';
  get length(){return this.data.size}
  getItem(k:string){return this.data.get(k)??null}
  setItem(k:string,v:string){if(this.blocked===k)throw Error('full');this.data.set(k,v)}
  removeItem(k:string){this.data.delete(k)}
  key(i:number){return [...this.data.keys()][i]??null}
  constructor(owner='wake-captain'){this.setItem(LOCKER_KEY,JSON.stringify(newProfile(owner)))}
}
const run=(difficulty:Expedition['difficulty']='normal',cycle?:number):Expedition=>({
  version:1,cls:'leader',look:{...DEFAULT_LOOK},difficulty,stage:cycle?'claim':'order',cycle,
  checkpoint:{room:4,secret:false,clues:1,shortcut:false,depths:{
    zone:'done',entry:'south',key:true,drain:true,lift:true,trial:true,boss:true,prize:true}},
});
function act(s:Memory,action:string,id:string){
  return wakeKitAction('kit:'+action+':'+readProfile(s).revision+':'+id,s).note;
}
function equip(s:Memory,name:string){
  const item=readProfile(s).items.find(i=>name==='gloves'?i.set==='hunter'&&i.slot==='gloves':i.named===name)!;
  return act(s,'equip',item.id);
}

describe('Blackwake training and equipment',()=>{
  it('settles the optional boss and vault independently, then unlocks the forge by reputation',()=>{
    const s=new Memory(),d=run();
    d.stage='fight';
    d.checkpoint.room=0;
    Object.assign(d.checkpoint.depths!,{zone:'vault',lift:false,trial:false,prize:false});
    expect(validWakeSave(d.checkpoint)).toBe(true);
    expect(deliverWakeLoot(d,s).drops).toHaveLength(1);
    expect(readProfile(s).rep.tidewater).toBe(2);
    expect(readProfile(s).blueprints).not.toContain('bellkeeper');
    d.checkpoint.depths!.prize=true;
    expect(deliverWakeLoot(d,s).drops).toHaveLength(1);
    const p=readProfile(s);
    expect(p.rep.tidewater).toBe(3);
    expect(p.blueprints).toEqual(expect.arrayContaining(['bellkeeper','hunter']));
    expect(wakeKit({tab:'forge'},s)).toContain('Earn 5 Tidewater reputation');
    expect(act(s,'craft','bellkeeper')).toMatch(/Tidewater/);
    expect(deliverWakeLoot(d,s).drops).toHaveLength(0);
    expect(readProfile(s).revision).toBe(p.revision);
    expect(deliverWakeLoot(run(),s).drops).toHaveLength(4);
    const final=readProfile(s);
    expect(final.rep.tidewater).toBe(8);
    expect(final.bosses).toBe(4);
    expect(wakeTrack(final)).toMatchObject({xp:570,divers:1,vaults:1,trials:1,clears:{normal:1}});
    expect(recipes(final).find(x=>x.id==='bellkeeper')?.locked).toBeUndefined();
    expect(act(s,'craft','bellkeeper')).toMatch(/Crafted/);
    expect(readProfile(s).credits).toBe(final.credits-130);
    expect(act(s,'craft','hunter-gloves')).toMatch(/Crafted/);
    for(const name of ['blackwake','keelwalker','bellkeeper','gloves'])equip(s,name);
    expect(wakeKit({tab:'relics'},s)).toContain('Beast Hunter · 4 worn');
    expect(buildStats(readProfile(s)).beast).toBeGreaterThanOrEqual(28);
    expect(wakeBuild(s).shield).toBeGreaterThanOrEqual(7);
    expect(wakeBuild(s).health).toBeGreaterThanOrEqual(8);
    expect(wakeBuild(s).speed).toBeGreaterThanOrEqual(.05);
    expect(wakeBuild(s).power).toBeGreaterThanOrEqual(1.21);
  });

  it('guarantees the Echo pattern on the fourth secret boss kill and bounds replay receipts',()=>{
    const owner=Array.from({length:64},(_,i)=>'echo-'+i).find(name=>[0,1,2].every(n=>
      seedFor(name+'-blackwake-diver'+(n?'-run-'+n:'')+'-rare')%100>=12))!;
    const s=new Memory(owner);
    for(let i=0;i<4;i++){
      expect(readProfile(s).blueprints).not.toContain('riptide');
      const d=run('story',i||undefined);
      expect(deliverWakeLoot(d,s).drops).toHaveLength(6);
      expect(deliverWakeLoot(d,s).drops).toHaveLength(0);
    }
    const p=readProfile(s);
    expect(wakeTrack(p).divers).toBe(4);
    expect(Object.keys(p.receipts).filter(x=>x.startsWith('blackwake-'))).toHaveLength(7);
    expect(p.items.filter(i=>i.named==='riptide')).toHaveLength(1);
    expect(p.items.filter(i=>i.named==='blackwake')).toHaveLength(1);
    expect(wakeBuild(s).echo).toBe(false);
    equip(s,'riptide');
    const build=wakeBuild(s);
    expect(build.echo).toBe(true);
    // Play the same unassisted opening frame with and without the Echo
    // perk. All the earned item's other traits remain identical.
    for(const difficulty of ['normal','veteran'] as const){
      const options={difficulty,route:'alongside' as const,assist:false,medic:false,build};
      const r=new BlackwakeRun(options),control=new BlackwakeRun({...options,build:{...build,echo:false}});
      const input={x:0,z:0,attack:true,ads:true,dodge:false,use:false,skill:true,
        yaw:0,pitch:Math.atan2(2.02-r.eyeHeight,16)};
      r.step(1/60,input);
      control.step(1/60,input);
      expect(r.critical).toBe(true);
      expect(control.skillCd-r.skillCd).toBeCloseTo(.7,5);
    }
    expect(deliverWakeLoot(run('veteran',2),s).drops).toHaveLength(0);
    expect(wakeTrack(readProfile(s)).clears.veteran).toBe(0);
  });

  it('makes Veteran mastery a single-run objective and enforces the shared exotic limit',()=>{
    const s=new Memory(),d=run('veteran');
    d.checkpoint.depths!.trial=false;
    expect(deliverWakeLoot(d,s).drops).toHaveLength(5);
    expect(deliverWakeLoot(run('veteran'),s).drops).toHaveLength(0);
    expect(deliverWakeLoot(run('normal',1),s).drops).toHaveLength(6);
    expect(readProfile(s).blueprints).not.toContain('crownless');
    const result=deliverWakeLoot(run('veteran',2),s);
    expect(result.drops.join(' ')).toMatch(/Crownless/);
    expect(result.drops.join(' ')).toMatch(/Prestige/);
    const p=readProfile(s);
    expect(p.blueprints).toContain('crownless');
    expect(expeditionRank('blackwake',wakeTrack(p))).toMatchObject({rank:6,available:6,medals:2});
    equip(s,'blackwake');
    expect(equip(s,'crownless')).toMatch(/Only one Exotic/);
    act(s,'remove',readProfile(s).equipped.chest!);
    equip(s,'crownless');
    expect(wakeBuild(s).aid).toBeGreaterThanOrEqual(.12);
    expect(wakeBuild(s).pulse).toBeGreaterThanOrEqual(.09);
  });

  it('checks stale clicks, caps, free resets and actual unassisted room stats, including after a backup',()=>{
    const s=new Memory();
    expect(wakeKitAction('kit',s)).toEqual({tab:'training'});
    expect(wakeKit(wakeKitAction('kit',s),s)).toContain('kit:train:0:warden');
    expect(wakeKitAction('kit:train:0:warden',s).note).toMatch(/Warden/);
    expect(wakeKitAction('kit:train:0:warden',s).note).toMatch(/another tab/);
    expect(act(s,'train','chorus')).toMatch(/No unspent/);
    expect(wakeBuild(s).shield).toBe(6);
    act(s,'train','reset');
    expect(wakeBuild(s).shield).toBe(0);
    deliverWakeLoot(run(),s);
    for(let i=0;i<3;i++)act(s,'train','warden');
    expect(act(s,'train','warden')).toMatch(/mastered/);
    for(let i=0;i<2;i++)act(s,'train','harrier');
    const copy=new Memory();
    expect(importSaves(exportSaves(s),copy).ok).toBe(true);
    const build=wakeBuild(copy);
    expect(build).toEqual(wakeBuild(s));
    expect(build).toMatchObject({health:10,shield:6,supply:1,crit:.08,melee:.18});
    for(const difficulty of ['normal','veteran'] as const){
      const opts={difficulty,medic:false,assist:false};
      const a=new BlackwakeRun(opts),b=new BlackwakeRun({...opts,build});
      expect(b.hero.max-a.hero.max).toBe(10);
      expect(b.shieldMax-a.shieldMax).toBe(6);
      expect(b.reserveMax-a.reserveMax).toBe(b.capacity);
    }
    act(copy,'train','reset');
    for(let i=0;i<3;i++)act(copy,'train','chorus');
    expect(wakeBuild(copy)).toMatchObject({aid:.16,pulse:.12,haste:.07,melee:0,supply:0});
  });

  it('refuses invalid ranks, unknown paths and overspending in imported data',()=>{
    const p=newProfile();
    for(const changes of [{xp:-1},{trials:1.5},{training:{warden:2}},{training:{cheat:1}},
      {training:{harrier:4},xp:10000},{training:{chorus:-2}},{training:{warden:1,harrier:1}}]){
      const raw={...p,expeditions:{blackwake:{...newTrack(),...changes}}};
      expect(decodeProfile(JSON.stringify(raw))).toBeUndefined();
    }
    expect(()=>trainWake(p,'constructor')).toThrow('Unknown training path');
  });

  it('credits pre-expansion bosses once and rolls back a failed locker write before retrying',()=>{
    const s=new Memory(),p=readProfile(s);
    p.receipts={'blackwake-boss-2':1,'blackwake-boss-3':1};
    s.setItem(LOCKER_KEY,JSON.stringify(p));
    expect(wakeTrack(p).xp).toBe(190);
    const raw=s.getItem(LOCKER_KEY);
    s.blocked=LOCKER_KEY;
    expect(deliverWakeLoot(run(),s).ok).toBe(false);
    expect(s.getItem(LOCKER_KEY)).toBe(raw);
    s.blocked='';
    expect(deliverWakeLoot(run(),s).drops).toHaveLength(4);
    expect(wakeTrack(readProfile(s)).xp).toBe(570);
    const skipped=run('normal',1);
    skipped.checkpoint.depths=undefined;
    deliverWakeLoot(skipped,s);
    const current=run('veteran',2);
    current.checkpoint.depths=undefined;
    deliverWakeLoot(current,s);
    expect(deliverWakeLoot(run('veteran',1),s).drops).toHaveLength(0);
    expect(wakeTrack(readProfile(s)).divers).toBe(1);
  });
});

