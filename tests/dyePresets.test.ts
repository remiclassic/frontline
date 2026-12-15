import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/Game';
import { Career, DEFAULT_LOOK } from '../src/core/Career';
import { HUNTER_KEY, hunterLook, loadHunter, saveHunter } from '../src/core/Hunts';
import { savedKit, saveKit } from '../src/core/Kits';
import { grantStitch, stitchesOf } from '../src/core/Stitches';
import { snapshotColours, tintPiece, toggleStitch } from '../src/core/StitchWardrobe';
import { ArenaStage } from '../src/render/ArenaStage';
import { characterKit } from '../src/render/creatures/Species';
import { Lists } from '../src/sim/Lists';
import { Fitting } from '../src/warcamp/Fitting';

const stages=vi.hoisted(()=>vi.fn());
vi.mock('../src/warcamp/Turntable',()=>({
  Turntable:class {
    constructor(_game:Game,spec:{dyes?:number[]}){stages(spec.dyes);}
    yaw=0;
    tick(){}
    dispose(){}
  }
}));

const key='frontline.warcamp.preset.v1.';
function setup(){
  const game={choice:{cls:'leader'},career:new Career()} as Game;
  const fit=new Fitting(game);
  fit.panel('barracks');
  return {game,fit};
}
function equip(){
  const previous=loadHunter();
  let h=grantStitch(grantStitch(previous,'01'),'S01');
  h=toggleStitch(h,'leader','01')!;
  h=toggleStitch(h,'leader','S01')!;
  h=tintPiece(h,'leader','S01',0,['crimson',null,'linen'])!;
  h=tintPiece(h,'leader','01',2,[null,'pine',null])!;
  expect(saveHunter(h,previous)).toBe(true);
  return h;
}

describe('Warcamp outfit colours',()=>{
  let records:Map<string,string>,blocked:string;
  beforeEach(()=>{
    records=new Map();
    blocked='';
    vi.stubGlobal('localStorage',{
      getItem:(k:string)=>records.get(k)??null,
      setItem:vi.fn((k:string,v:string)=>{if(k!==blocked)records.set(k,v);}),
    });
  });
  afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});

  it('restores the main character’s mixed outfit, dyes and kit without changing a teammate or a different saved palette',()=>{
    const h=equip(),{game,fit}=setup();
    saveKit('leader','quartermaster');
    game.career.setLook('cape','brook');
    fit.act('class-medic');
    fit.act('save-1');
    expect(fit.panel('barracks')).toContain('Banner Crimson');
    const p=JSON.parse(records.get(key+1)!);
    expect(p.cls).toBe('leader');
    expect(p.look.helmet).toBe('standard');
    expect(p.colours).toEqual(snapshotColours(stitchesOf(h),'leader'));
    let later=toggleStitch(h,'leader','01')!;
    later=tintPiece(later,'leader','01',0,['cobalt',null,null])!;
    later=tintPiece(later,'leader','01',2,[null,null,null])!;
    later=toggleStitch(later,'medic','01')!;
    later=tintPiece(later,'medic','01',2,['linen','pine','slate'])!;
    expect(saveHunter(later,h)).toBe(true);
    saveKit('leader','standard');
    game.career.setLook('cape','standard');
    game.choice.cls='medic';
    const reopened=new Fitting(game);
    reopened.panel('barracks');
    reopened.act('load-1');
    const loaded=loadHunter();
    expect(game.choice.cls).toBe('leader');
    expect(new Career().data.look.cape).toBe('brook');
    expect(savedKit('leader').id).toBe('quartermaster');
    expect(hunterLook(DEFAULT_LOOK,loaded,{},'leader')).toEqual(hunterLook(DEFAULT_LOOK,h,{},'leader'));
    expect(snapshotColours(stitchesOf(loaded),'medic')).toEqual(snapshotColours(stitchesOf(later),'medic'));
    expect(loaded.stitches?.tints?.leader?.['01.0']).toEqual(['cobalt',null,null]);
  });

  it('leaves armour alone for old slots and honours an explicitly empty new outfit',()=>{
    const {fit}=setup();
    records.set(key+1,JSON.stringify({cls:'leader',kit:'standard',look:DEFAULT_LOOK}));
    fit.act('save-2');
    const h=equip();
    fit.act('load-1');
    expect(loadHunter()).toEqual(h);
    fit.act('load-2');
    expect(loadHunter().stitches?.fits.leader).toBeUndefined();
    expect(loadHunter().stitches?.tints).toEqual(h.stitches?.tints);
  });

  it('checks the live receipt even if a reset left the old paid fit in the hunter record',()=>{
    const {fit,game}=setup();
    game.career.data.totals.matches=3;
    expect(game.career.buyStitch('05')).toBe(true);
    const previous=loadHunter();
    const paid=toggleStitch(grantStitch(previous,'05'),'leader','05')!;
    expect(saveHunter(paid,previous)).toBe(true);
    fit.act('save-1');
    expect(fit.panel('barracks')).toContain('fit:load-1');
    expect(game.career.reset()).toBe(true);
    vi.mocked(localStorage.setItem).mockClear();
    fit.act('load-1');
    expect(fit.panel('barracks')).toContain('Preset unavailable');
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it('rechecks a base garment revoked in another tab before writing the saved colours',()=>{
    const {fit,game}=setup();
    game.career.data.xp=650;
    expect(game.career.setLook('uniform','woodland')).toBe(true);
    fit.act('save-1');
    equip();
    expect(new Career().reset()).toBe(true);
    vi.mocked(localStorage.setItem).mockClear();
    fit.act('load-1');
    expect(fit.panel('barracks')).toContain('Preset unavailable');
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it.each(['revoked dye','wrong piece','unknown dye','empty channel list'])('refuses a %s before any write',issue=>{
    equip();
    const {fit,game}=setup();
    fit.act('save-1');
    const p=JSON.parse(records.get(key+1)!);
    if(issue==='wrong piece')p.colours.fit[2]='S01';
    else if(issue==='empty channel list')p.colours.palette[0]=[];
    else p.colours.palette[0][0]=issue==='revoked dye'?'gold':'<b>untrusted</b>';
    p.kit='quartermaster';
    p.look.cape='brook';
    records.set(key+1,JSON.stringify(p));
    game.choice.cls='medic';
    vi.mocked(localStorage.setItem).mockClear();
    fit.act('load-1');
    expect(fit.panel('barracks')).toContain('Preset unavailable');
    expect(game.choice.cls).toBe('medic');
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it.each([HUNTER_KEY,'frontline.kit.v1.leader','frontline.career.v1'])('leaves the current outfit in place when %s cannot be written',storageKey=>{
    const {fit,game}=setup();
    saveKit('leader','quartermaster');
    game.career.setLook('cape','brook');
    fit.act('save-1');
    saveKit('leader','standard');
    game.career.setLook('cape','standard');
    const before=equip();
    game.choice.cls='medic';
    blocked=storageKey;
    fit.act('load-1');
    expect(fit.panel('barracks')).toContain('Unable to equip preset');
    expect(game.choice.cls).toBe('medic');
    expect(savedKit('leader').id).toBe('standard');
    expect(game.career.data.look.cape).toBe('standard');
    expect(loadHunter()).toEqual(before);
  });

  it('rebuilds the studio backdrop when only the selected palette changes',()=>{
    const {fit}=setup();
    vi.spyOn(fit.stitches,'enter').mockImplementation(()=>{});
    const panel=vi.spyOn(fit.stitches,'panel');
    for(const colors of [[42,30],[42,30],[42,12]]){
      panel.mockReturnValue({body:'',detail:'',title:'',look:DEFAULT_LOOK,colors});
      fit.panel('stitches');
      fit.tick(.016);
    }
    expect(stages.mock.calls).toEqual([[[42,30]],[[42,12]]]);
  });

  it('keeps the fitted arm colour on the seated spectator',()=>{
    vi.stubGlobal('innerWidth',1280);
    vi.stubGlobal('innerHeight',720);
    const h=equip();
    const game={choice:{cls:'leader'},career:new Career(),gr:{q:{shadow:0}},
      settings:{data:{fov:75,reducedMotion:false,shake:0}}} as unknown as Game;
    const arm=characterKit('fox',0,'nwc',false,hunterLook(DEFAULT_LOOK,h,{},'leader')).foreArm;
    const stage=new ArenaStage(game,new Lists('sabre',16).fighters);
    try{
      expect(stage.scene.getObjectByProperty('geometry',arm)).toBeDefined();
    }finally{stage.dispose();}
  });
});
