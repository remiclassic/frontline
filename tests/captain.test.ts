import { expect, test } from 'vitest';
import { appearanceOf, available, defaults, features, earringPool, ornamentPool, proportions, speciesFeatures, traits, validAppearance, type Style } from '../src/core/Captain';
import { CampRig } from '../src/warcamp/CampActor';
import { Soldier } from '../src/sim/Soldier';
import { captainKey, captainName, loadIdentity, register, saveIdentity, species, validIdentity, type Captain } from '../src/core/Captain';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { characterKit, characterMid } from '../src/render/creatures/Species';
import { expressiveHead } from '../src/render/creatures/Faces';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { cleanup, match, world } from './harness';

const c:Captain={name:'Ember',species:'otter',coat:'frost',silk:'pine'};
function memory(){
  const map=new Map([['frontline.career.v1','{"xp":42}']]);
  return {get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,
    getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)}};
}

test('old saves get visual defaults and presets survive export without leaking private data into appearance',()=>{
  const store=memory(),copy=memory();
  const profile=register(c);
  const first=appearanceOf({...c,pattern:'mask',earring:'hoop',height:'106',profileId:profile.profileId});
  expect(appearanceOf(c)).toEqual({...defaults,species:c.species,coat:c.coat,silk:c.silk});
  expect(first).not.toHaveProperty('name');
  expect(first).not.toHaveProperty('profileId');
  profile.presets=[null,first,null];
  expect(saveIdentity(profile,store)).toBe(true);
  expect(importSaves(exportSaves(store),copy).ok).toBe(true);
  expect(loadIdentity(copy)).toEqual(profile);
  for(const key of Object.keys(features)){
    expect(validAppearance({...first,[key]:'__proto__'})).toBe(false);
    expect(validAppearance({...first,[key]:{}})).toBe(false);
  }
  expect(validIdentity({...profile,presets:[{...first,height:150}]})).toBe(false);
  expect(validIdentity({...profile,presets:Array(4).fill(first)})).toBe(false);
  expect(available('pip',74,false)).toBe(false);
  expect(available('pip',75,false)).toBe(true);
  expect(available('clover',100,false)).toBe(false);
  expect(available('clover',0,true)).toBe(true);
});

test('gender survives a save and transfer while explicit cosmetic choices override automatic traits',()=>{
  const store=memory(),copy=memory();
  const old=register(c);
  expect(appearanceOf(c).gender).toBe('unset');
  expect(traits(c)).toEqual({face:'classic',build:'regular',antlers:'full'});
  for(const gender of ['male','female'] as const){
    const updated=register({...c,gender},old);
    expect(saveIdentity(updated,store)).toBe(true);
    expect(importSaves(exportSaves(store),copy).ok).toBe(true);
    const restored=loadIdentity(copy)!;
    expect(restored.profileId).toBe(old.profileId);
    const style=appearanceOf(restored.captain);
    expect(style.gender).toBe(gender);
    expect(proportions(style).height).toBe(1);
    expect(traits({...style,face:'classic',build:'regular',antlers:'full'})).toEqual(traits(c));
  }
});

test('deer antlers and face presets switch without contaminating shared head geometry',()=>{
  const head=(change:Partial<Style>)=>characterKit('stag',0,'nwc',false,null,{...defaults,species:'stag',...change}).head;
  const full=head({gender:'male'}),bare=head({gender:'female'});
  expect(full.attributes.position.count).toBeGreaterThan(bare.attributes.position.count);
  expect(head({gender:'female',antlers:'full',face:'defined'})).toBe(full);
  expect(head({gender:'male',antlers:'none',face:'soft'})).toBe(bare);
  expect(head({gender:'female',antlers:'full'}).attributes.position.array).not.toEqual(full.attributes.position.array);
  expect(head({gender:'male'})).toBe(full);
});

const details:Partial<Style>={antlers:'lyre',antlerTone:'ivory',ruff:'winter',blaze:'split',
  earTips:'folded',whiskers:'curled',plumes:'fanned',tassels:'frosted',teeth:'chipped',paddle:'diamond'};

test('each species detail changes its own mesh at both articulated levels and survives a profile transfer',()=>{
  const store=memory(),copy=memory();
  const profile=register({...c,...details});
  profile.presets=[appearanceOf({...profile.captain,species:'stag'})];
  expect(saveIdentity(profile,store)).toBe(true);
  expect(importSaves(exportSaves(store),copy).ok).toBe(true);
  expect(loadIdentity(copy)).toEqual(profile);
  for(const id of species){
    for(const key of speciesFeatures[id]){
      for(const level of [0,1] as const){
        const mesh=(value:string)=>{
          const kit=characterKit(id,level,'nwc',false,null,{...defaults,species:id,gender:'male',[key]:value});
          return key==='paddle'?kit.tail[1]:key==='earTips'||key==='tassels'?kit.ears[0]:kit.head;
        };
        const choices=features[key].filter(v=>v!=='auto');
        const variants=choices.map(mesh);
        for(const [i,geo] of variants.entries()){
          expect(mesh(choices[i])).toBe(geo);
          for(const name of ['position','color','normal']){
            expect(geo.attributes[name].array.every(Number.isFinite)).toBe(true);
          }
          for(const other of variants.slice(0,i)){
            const changed=['position','color'].some(name=>{
              const a=geo.attributes[name].array,b=other.attributes[name].array;
              return a.length!==b.length||a.some((value,index)=>value!==b[index]);
            });
            expect(changed,id+' '+key+' '+choices[i]+' LOD '+level).toBe(true);
          }
        }
      }
    }
  }
});

test('inactive species details never change a Captain or a shared roster mesh',()=>{
  for(const id of species){
    const kit=(style:Partial<Style>)=>characterKit(id,0,'nwc',false,null,{...defaults,...style,species:id});
    const original=kit({});
    const inactive={...details};
    for(const key of speciesFeatures[id])delete inactive[key];
    const other=kit(inactive);
    expect(other.head).toBe(original.head);
    expect(other.ears[0]).toBe(original.ears[0]);
    expect(other.tail.at(-1)).toBe(original.tail.at(-1));
    const roster=characterKit(id,0);
    kit(details);
    expect(characterKit(id,0).head).toBe(roster.head);
    expect(characterKit(id,0).ears[0]).toBe(roster.ears[0]);
  }
});

const ornate:Style={...defaults,...details,gender:'female',coat:'midnight',secondary:'cream',pattern:'spotted',marking:'blaze',
  left:'ice',right:'jade',eyewear:'round',earring:'hoop',tuft:'swept',ornament:'rose',keepsake:'moon',
  height:'106',build:'slim',ears:'tilted',tail:'full',tip:'rings',cheeks:'fluffy'};
test('every species carries the same personalised mesh in camp and in battle at both articulated detail levels',()=>{
  for(const speciesId of species){
    const body=new Soldier(1,'Ember',0,'medic');
    body.captain={...ornate,species:speciesId,name:'Ember'};
    const camp=new CampRig(body,null,true,true);
    const field=new CharacterRig(body,null);
    for(const lod of [0,1,0] as const){
      camp.setLod(lod);field.setLod(lod);
      expect(field.character).toBe(speciesId);
      expect(field.root.scale.toArray()).toEqual([.94,1.06,1]);
      expect(camp.root.scale.toArray()).toEqual(field.root.scale.toArray());
      expect(camp.joints.head.scale.toArray()).toEqual(field.joints.head.scale.toArray());
      expect(field.joints.head.scale.x/field.joints.head.scale.y).toBeCloseTo(.945);
      const head=field.joints.head.geometry;
      expect(camp.joints.head.geometry.attributes.color).toBe(head.attributes.color);
      expect(head.attributes.color.count).toBe(head.attributes.position.count);
      expect(head.attributes.color.array.every(Number.isFinite)).toBe(true);
      expect(head.attributes.position.array.every(Number.isFinite)).toBe(true);
    }
    camp.dispose();field.disposeCape();
  }
});
test('hood is optional on every Captain and never changes the roster or eye animation ranges',()=>{
  for(const id of species){
    const old={...c,species:id};
    const covered={...old,hood:'hood' as const};
    const base=characterKit(id,0).head;
    expect(appearanceOf(old).hood).toBe('none');
    for(const level of [0,1] as const){
      const kit=(style:Captain)=>characterKit(id,level,'nwc',false,null,style);
      const plain=kit(old),hooded=kit(covered);
      // The owl replaces its layered cheek feathers with the hood lining.
      expect(hooded.head.attributes.position.array).not.toEqual(plain.head.attributes.position.array);
      if(level===0){
        const eyes=expressiveHead(id,plain.head).expression;
        expect(expressiveHead(id,hooded.head).expression.attributes.position.array).toEqual(eyes.attributes.position.array);
      }
      expect(kit({...old,hood:'none'}).head).toBe(plain.head);
      expect(kit({...covered,silk:'ocean'}).head).not.toBe(hooded.head);
      expect(hooded.head.attributes.position.array.every(Number.isFinite)).toBe(true);
    }
    const soldier=new Soldier(9,'Ember',0,'medic');
    soldier.captain=old;
    const field=new CharacterRig(soldier,null);
    soldier.captain=covered;
    const camp=new CampRig(soldier,null,true,true);
    const gaze=(rig:CharacterRig)=>rig.joints.head.children.find(child=>child.name==='Gaze');
    expect(gaze(camp)).toBeDefined();
    expect(gaze(field)).toBeDefined();
    field.disposeCape();camp.dispose();
    expect(characterKit(id,0).head).toBe(base);
  }
});

test('male defaults and shuffles use the rugged pins, while all ornaments remain wearable',()=>{
  expect(ornamentPool('male')).toEqual(['claw','skull','fangs','chevrons']);
  expect(ornamentPool('unset')[0]).toBe('none');
  for(const speciesId of species){
    const kit=(ornament:Style['ornament'])=>characterKit(speciesId,0,'nwc',false,null,
      {...defaults,species:speciesId,gender:'male',ornament});
    const base=kit('none');
    const heads=new Set();
    for(const ornament of ornamentPool('male')){
      const {head,torso}=kit(ornament);
      expect(torso).toBe(base.torso);
      expect(head.attributes.position.count).toBeGreaterThan(base.head.attributes.position.count);
      expect(head.attributes.position.array.every(Number.isFinite)).toBe(true);
      heads.add(head);
    }
    expect(heads.size).toBe(4);
  }
  for(const ornament of features.ornament){
    expect(appearanceOf({...c,gender:'male',ornament}).ornament).toBe(ornament);
  }
});

test('rugged jewellery, notches and scars are independent of fur markings and gender',()=>{
  expect(earringPool('male')).toEqual(['steel','bronze','rivets','onyx']);
  expect(earringPool('female')[0]).toBe('none');
  const saved=register({...c,earring:'steel',notch:'double',scar:'twin',marking:'blaze'});
  const db=memory();
  expect(saveIdentity(saved,db)).toBe(true);
  expect(loadIdentity(db)).toEqual(saved);
  for(const id of species)for(const lod of [0,1] as const){
    const kit=(opts:Partial<Style>)=>characterKit(id,lod,'nwc',false,null,{...defaults,species:id,...opts});
    const base=kit({marking:'blaze'});
    for(const scar of features.scar.slice(1)){
      const head=kit({scar,marking:'blaze'}).head;
      expect(head.attributes.position.count,id+' '+scar).toBeGreaterThan(base.head.attributes.position.count);
      expect(head.attributes.position.array.every(Number.isFinite)).toBe(true);
    }
    for(const earring of earringPool('male')){
      const decorated=kit({earring});
      const part=id==='owl'?decorated.head:decorated.ears[0];
      const original=id==='owl'?kit({}).head:base.ears[0];
      expect(part.attributes.position.count).toBeGreaterThan(original.attributes.position.count);
    }
    if(id==='owl')continue;
    const cut=kit({notch:'double',earring:'steel'});
    expect(cut.ears[1].attributes.position.count).toBeGreaterThan(base.ears[1].attributes.position.count);
    expect(cut.ears[0].attributes.position.count).toBe(kit({earring:'steel'}).ears[0].attributes.position.count);
    expect(kit({notch:'both'}).ears[0].attributes.position.count).toBeGreaterThan(base.ears[0].attributes.position.count);
  }
});

test('placement survives presets and old notches retain their original side',()=>{
  expect(appearanceOf({...c,notch:'both'})).toMatchObject({notch:'single',notchSide:'both'});
  expect(appearanceOf(c)).toMatchObject({notchSide:'left',earringSide:'right',scarSide:'right'});
  expect(validAppearance({...c,scarSide:'unknown'})).toBe(false);
  const look=appearanceOf({...c,earring:'steel',earringSide:'both',notch:'double',notchSide:'right',scar:'twin',scarSide:'left'});
  const profile=register({...c,...look}),db=memory();
  profile.presets=[look];
  expect(saveIdentity(profile,db)).toBe(true);
  expect(loadIdentity(db)).toEqual(profile);
});

test('changing sides updates cached ear and face geometry independently',()=>{
  for(const id of species)for(const lod of [0,1] as const){
    const kit=(opts:Partial<Style>)=>characterKit(id,lod,'nwc',false,null,{...defaults,species:id,...opts});
    const base=kit({});
    const count=(opts:Partial<Style>)=>kit(opts).head.attributes.position.count-base.head.attributes.position.count;
    for(const option of ['scar','earring'] as const){
      if(option==='earring'&&id!=='owl')continue;
      const size=(side:Style['scarSide'])=>count(option==='scar'?{scar:'cheek',scarSide:side}:{earring:'steel',earringSide:side});
      expect(size('left')).toBeGreaterThan(0);
      expect(size('both')).toBe(size('left')+size('right'));
    }
    if(id==='owl')continue;
    for(const side of features.earringSide){
      for(const opts of [{earring:'steel',earringSide:side},{notch:'double',notchSide:side}] as const){
        const ears=kit(opts).ears;
        for(const i of [0,1]){
          const changed=ears[i].attributes.position.count>base.ears[i].attributes.position.count;
          expect(changed).toBe(side==='both'||side===(i===0?'right':'left'));
        }
      }
    }
  }
});

test('each marking changes the face and heterochromia affects only one eye',()=>{
  const kit=(change:Partial<Style>)=>characterKit('fox',0,'nwc',false,null,{...defaults,...change});
  const base=kit({left:'jade'}).head.attributes;
  const eyes=kit({left:'jade',right:'amber'}).head.attributes;
  const changed=new Set<number>();
  for(let i=0;i<base.position.count;i++)if(base.color.getX(i)!==eyes.color.getX(i))changed.add(Math.sign(base.position.getX(i)));
  expect(changed.size).toBe(1);
  for(const marking of features.marking.slice(1)){
    const g=kit({marking}).head;
    expect(g.attributes.color.array).not.toEqual(kit({marking:'none'}).head.attributes.color.array);
  }
  expect(kit({keepsake:'sun'}).torso.attributes.position.count).toBeGreaterThan(kit({}).torso.attributes.position.count);
});

test('names support Unicode and reject invalid register text',()=>{
  expect(captainName('  Rémi   O’Neil  ')).toBe('Rémi O’Neil');
  expect(captainName('白雪')).toBe('白雪');
  for(const name of ['','  ','<x>','a"b','&amp;','\u3164','a\u202eb','x'.repeat(21)])expect(captainName(name)).toBe('');
});

test('duplicate names are distinct profiles and editing preserves the ID and career',()=>{
  const store=memory();
  expect(loadIdentity(store)).toBeUndefined();
  const id=register(c);
  expect(register(c).profileId).not.toBe(id.profileId);
  expect(saveIdentity(id,store)).toBe(true);
  const next=register({...c,name:'Reed',species:'owl'},loadIdentity(store));
  expect(next.profileId).toBe(id.profileId);
  expect(saveIdentity({...next,main:'roster'},store)).toBe(true);
  const other=memory();
  expect(importSaves(exportSaves(store),other).ok).toBe(true);
  expect(loadIdentity(other)).toEqual({...next,main:'roster'});
  expect(other.getItem('frontline.career.v1')).toBe('{"xp":42}');
  expect(saveIdentity(id,{...store,setItem(){throw Error('blocked')}})).toBe(false);
  for(const patch of [{species:'__proto__'},{coat:'constructor'},{silk:['pine']},{name:'<script>'}]){
    const bad={...id,captain:{...c,...patch}};
    expect(validIdentity(bad)).toBe(false);
    store.setItem(captainKey,JSON.stringify(bad));
    expect(importSaves(exportSaves(store),other).ok).toBe(false);
    expect(loadIdentity(store)).toBeUndefined();
  }
});

test('coat and trim variants do not recolour the shared roster or depend on display name',()=>{
  for(const id of species){
    const at=(captain?:Captain)=>characterKit(id,0,'nwc',false,null,captain);
    const base=at(),captain={...c,species:id};
    const custom=at(captain);
    expect(custom.head.attributes.color.array).not.toEqual(base.head.attributes.color.array);
    expect(at({...captain,name:'Sky'}).torso).toBe(custom.torso);
    expect(at({...captain,silk:'ocean'}).torso).not.toBe(custom.torso);
    expect(at().head).toBe(base.head);
    expect(at().torso).toBe(base.torso);
    expect(characterMid(id,'nwc',null,captain).torso).not.toBe(characterMid(id).torso);
  }
});

test('Captain stays on their own body when switching soldiers and changing class',()=>{
  const w=world('valley'),m=match(w,{teamSize:12,switching:'squad'});
  try{
    for(const s of m.squad)expect(m.spawn(s,'hq')).toBe(true);
    const p=m.player,ally=m.squad.find(s=>s.ai)!;
    p.name='You';
    p.captain={...c,name:p.name};
    ally.name='Clover';
    expect(m.control.take(ally)).toBe('');
    expect(m.player.name).toBe('Clover');
    expect(m.player.captain).toBeUndefined();
    expect(p.name).toBe('You');
    expect(m.control.take(p)).toBe('');
    for(const cls of ['leader','medic'] as const){
      p.cls=cls;
      const rig=new CharacterRig(p,null);
      expect(rig.character).toBe('otter');
      rig.setLod(1);
      expect(rig.joints.head.geometry).toBe(characterKit('otter',1,'nwc',false,null,c).head);
      rig.disposeCape();
    }
  }finally{cleanup(w,m);}
});
