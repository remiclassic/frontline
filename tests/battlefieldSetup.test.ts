import { describe, expect, it } from 'vitest';
import { DEFAULT_BATTLE, MODE_IDS, TEAM_SIZES, MINUTE_OPTS, TICKET_OPTS } from '../src/config';
import { fieldBattle, fieldModes, fitsMode, signatureFields, selectField, checkLayout } from '../src/core/Battlefields';
import { legalRound, rotate, tourIndex, skyfallFields, skyfallIndex, validBook } from '../src/core/Rotation';
import { BATTLE_MAP_IDS, MAPS, MAP_IDS, SKYFALL_MAP_IDS } from '../src/world/maps';
import { normalizeMap } from '../src/world/MapStore';
import { pickLayer, layerFits, previewLayout } from '../src/world/Layers';
import { cleanup, match, run, sane, seed, world } from './harness';

describe('battlefield recommendations', () => {
  it('offers every mode, and each setup is possible in Custom Battle', () => {
    expect(new Set(BATTLE_MAP_IDS.flatMap(id=>fieldModes(MAPS[id])))).toEqual(new Set(MODE_IDS));
    for (const id of BATTLE_MAP_IDS) {
      const map=MAPS[id];
      expect(new Set(map.modes).size,id).toBe(map.modes.length);
      for (const mode of fieldModes(map)) {
        const b=fieldBattle(id,mode);
        expect(b.mode).toBe(mode);
        expect(fitsMode(map,mode),id+' '+mode).toBe(true);
        expect(TEAM_SIZES).toContain(b.teamSize);
        expect(MINUTE_OPTS).toContain(b.minutes);
        expect(TICKET_OPTS).toContain(b.tickets);
        expect(map.weather.allowed).toContain(b.weather);
        expect(layerFits(pickLayer(map,b.layer,mode),mode)).toBe(true);
        if(id==='titans-reach') expect(fieldBattle(id,mode,true).teamSize).toBe(12);
        else expect(fieldBattle(id,mode,true).teamSize).toBeLessThanOrEqual(8);
      }
    }
  });

  it('retains the authored layout, mode list and frozen ground in editor copies', () => {
    for (const id of signatureFields) {
      const m=MAPS[id], copy=normalizeMap(JSON.parse(JSON.stringify(m)))!;
      expect(copy.modes,id).toEqual(m.modes);
      expect(copy.layers,id).toEqual(m.layers);
      expect(copy.season,id).toBe(m.season);
    }
  });

  it('keeps compatible mode choices, resets incompatible layouts and removes stray rail transport',()=>{
    const b=fieldBattle('frostbite');
    expect(b.transport).toBe('train');
    b.mode='invasion';
    selectField(b,'kingsfall',MAPS.kingsfall);
    expect(b).toMatchObject({mode:'invasion',transport:'standard',layer:''});
    b.mode='siege';
    selectField(b,'ashwick',MAPS.ashwick);
    expect(b.mode).toBe('tdm');
    b.layer='signature'; b.mode='territory';
    checkLayout(b,MAPS.ashwick);
    expect(b.layer).toBe('');
    expect(pickLayer(MAPS.ashwick,'signature','territory').id).toBe('standard');
  });

  it('rotates all ten signature battles, keeps vehicles in vehicle rounds and respects custom rules',()=>{
    const custom={...DEFAULT_BATTLE, teamSize:32, minutes:60, weather:'fog' as const};
    const round=(list:number,n:number,low=false)=>rotate(custom,{list,round:n,start:0,ramp:false,signature:true},low);
    expect(signatureFields.length).toBe(14);
    expect(round(tourIndex,0).map).toBe('ironwood');
    for(let i=0;i<MAP_IDS.length;i++) {
      const tour=round(tourIndex,i);
      expect(tour.map).toBe(signatureFields[i%signatureFields.length]);
      expect(tour.layer).toBe('signature');
      expect(legalRound(tour)).toBe(true);
      expect(round(tourIndex,i,true).teamSize).toBeLessThanOrEqual(8);
      expect(round(1,i).vehicles).toBe(false);
      expect(round(2,i).vehicles).toBe(true);
      expect(round(3,i).mode).toBe('siege');
      expect(round(5,i)).toMatchObject({teamSize:32,minutes:60,weather:'fog'});
    }
  });

  it.each(signatureFields)('%s can launch each recommended mode on its own layer',id=>{
    const w=world(id);
    for(const mode of fieldModes(w.def)){
      seed(77);
      const b=fieldBattle(id,mode), m=match(w,b);
      try {
        expect(m.layer?.id).toBe(mode==='skyfall'?'standard':id==='ravenspike'&&mode==='invasion'?'breakthrough':'signature');
        if (mode==='skyfall') {
          expect(m.drop?.phase).toBe('waiting');
          expect(m.deployPlayer('hq')).toBe(true);
        }
        expect(m.teams.map(t=>t.length)).toEqual([b.teamSize,b.teamSize]);
        if (!b.vehicles) expect(m.vehicles).toHaveLength(0);
        if (mode==='convoy') expect(m.convoy?.truck).toBeTruthy();
        if (mode==='caches') expect(m.objectives).toHaveLength(3);
        if (['survival','koth','skirmish','skyfall'].includes(mode)) expect(m.objectives.map(o=>o.defIdx)).toEqual([w.def.koth]);
        if (mode==='tdm') expect(m.objectives).toHaveLength(0);
        if (mode==='conquest') expect(m.objectives.length).toBeGreaterThanOrEqual(3);
        const picture=previewLayout(w.def,m.layer!,mode,m.opts.playerTeam);
        const flags=(picture.objectives??w.def.objectives.map((_,i)=>i)).map((index,k)=>[index,picture.owners?.[k]??-1]);
        const visible=['caches','raas'].includes(mode) ? [] : m.objectives.map(o=>[o.defIdx,o.owner]);
        expect(flags.sort(),mode).toEqual(visible.sort());
        run(m,15);
        if(mode==='skyfall') expect(m.drop?.phase).toBe('landed');
        expect(sane(m)).toBe('');
        expect(m.over,mode).toBe(false);
      } finally {cleanup(w,m);}
    }
  });

  it('rotates every Skyfall drop with short matches and one squad per side',()=>{
    expect(skyfallFields).toEqual(['ravenspike','sunspire','bellgarden','rimeworks','blackhammer','mourning','ashwick','briarwood','emberfall']);
    for(let round=0;round<=skyfallFields.length;round++){
      const b=rotate(DEFAULT_BATTLE,{list:skyfallIndex,round,start:0,signature:false,ramp:false});
      expect(b).toMatchObject({map:skyfallFields[round%skyfallFields.length],mode:'skyfall',teamSize:4,squadSize:4,minutes:5,vehicles:false,events:false,respawn:true});
      expect(legalRound(b)).toBe(true);
    }
  });

  it.each(SKYFALL_MAP_IDS)('%s selects the drop preset and supports saved Skyfall queues',map=>{
    const def=MAPS[map];
    expect(fieldModes(def)).toEqual(['skyfall']);
    const preset={map,mode:'skyfall',teamSize:4,squadSize:4,minutes:5,vehicles:false,events:false,
      weather:def.weather.default,time:def.weather.time};
    expect(fieldBattle(map)).toMatchObject(preset);
    const custom={...DEFAULT_BATTLE,difficulty:'veteran' as const};
    selectField(custom,map,def);
    expect(custom).toMatchObject({...preset,difficulty:'veteran'});
    const queue=[{map,mode:'skyfall' as const}];
    const next={list:5,round:0,start:0,signature:false,ramp:false,queue};
    expect(validBook({maps:[map],modes:['skyfall'],queue,signature:false,ramp:false,next})).toBe(true);
    expect(rotate(DEFAULT_BATTLE,next)).toMatchObject(preset);
    expect(legalRound({map,mode:'conquest'})).toBe(false);
  });

  it('keeps a visible objective when the convoy escort brings no trucks',()=>{
    const w=world('frostbite');
    for(const vehicles of [true,false]) {
      const m=match(w,{...fieldBattle('frostbite'),vehicles,battlegroups:['airmobile','combined']});
      try {
        expect(m.convoy?.truck?.convoy).toBe(true);
        expect(m.points().some(p=>p.kind==='convoy')).toBe(true);
        expect(m.convoy!.path[0]).toBeCloseTo(w.def.hq[0].x+45,-1);
      } finally {cleanup(w,m);}
    }
  });
});
