import { arsenalItem } from '../core/Arsenal';
import { MAP, WATER_Y, roadDist, fieldAt, trenchDist } from './Layout';
import { MAT_WOOD, MAT_METAL, MAT_SAND, type Collider } from './Colliders';

// Render metadata only. Collision, penetration and damage continue to use mat.
export const surfaces = {
  asphalt:[0x605e60,'RockShard'], brickwall:[0xb96943,'CementShard_Shard_'],
  ceramic:[0xf6e7d4,'Glass_shard'], concrete:[0xb3aba0,'CementShard_Shard_'],
  crystal:[0xb997ff,'Glass_shard'], dirt:[0x926443,'dust'], drywall:[0xebe3cc,'CementShard_Shard_'],
  electric:[0x7eeaff,'spark'], fabric:[0xbaa57e,'fiber'], flesh:[0xd78064,'soft'],
  glass:[0xb2efff,'Glass_shard'], grass:[0x859447,'fiber'], gravel:[0x938880,'RockShard'],
  ice:[0x9acfff,'Glass_shard'], lava:[0xff5816,'spark'], leaf:[0x659b36,'fiber'],
  marble:[0xe4dfd6,'RockShard'], metal:[0xffbe57,'spark'], moss:[0x64773e,'fiber'],
  mud:[0x654737,'drop'], naturalwood:[0xc0884f,'WoodShard_'], oil:[0x473d53,'drop'],
  plank:[0xe2b475,'PlankShard_'], plastic:[0xc3c7bc,'CementShard_Shard_'],
  rock:[0x887e72,'RockShard'], rustymetal:[0xe87739,'spark'], sand:[0xe4c38a,'dust'],
  sandstone:[0xd79d65,'RockShard'], snow:[0xeaf6ff,'dust'], tiles:[0xd5b7a7,'Glass_shard'],
  water:[0x98dfff,'drop']
} as const;
export type Surface=keyof typeof surfaces;

export function shotSurface(type:string,mat:number,x:number,y:number,z:number,c?:Collider):Surface|undefined {
  if(type==='world'){
    if(c?.surface)return c.surface;
    if(mat===MAT_WOOD)return c?.trunk?'naturalwood':'plank';
    if(mat===MAT_METAL)return 'metal';
    if(mat===MAT_SAND)return 'sand';
    return 'concrete';
  }
  if(type==='water')return 'water';
  if(type==='chain'||type==='vehicle'||type==='propane')return 'metal';
  if(type==='soldier'||type==='beast'||type==='colossus')return 'flesh';
  if(type!=='ground')return;
  if(MAP.season==='Winter'&&!MAP.terrain.coast&&y<=.15)return 'ice';
  if(MAP.weather.precip==='snow')return 'snow';
  if((MAP.terrain.coast||MAP.terrain.ponds)&&y<WATER_Y+1.2)return 'sand';
  if(y>=(MAP.terrain.peakLine??44))return 'rock';
  if(roadDist(x,z)<3)return MAP.id==='kingsfall'?'gravel':'dirt';
  if(trenchDist(x,z)<2)return 'mud';
  if(fieldAt(x,z)>=0)return 'dirt';
  return 'grass';
}

export function gunProfile(id:string) {
  if(id==='shatterbell'||id==='emberwake'||id==='cannon'){
    const ice=id==='shatterbell';
    return {atlas:'shotgun',variant:ice?2:1,shell:'',size:ice?.62:id==='cannon'?1.35:.26,tint:ice?0x72ecff:0xff8336};
  }
  const item=arsenalItem(id);
  if(!item||item.family==='melee')return;
  const f=item.family==='hunt'?({rifle:'assault',smr:'smg',pdw:'smg',carbine:'carbine',dmr:'marksman',lmg:'light',pistol:'pistol'} as const)[item.base]:item.family;
  const [atlas,shell,size]=({
    assault:['ar','AR',.49],battle:['ar','AR',.56],carbine:['ar','AR',.41],
    smg:['smg','SMG',.37],pistol:['pistol','HandGun',.32],marksman:['sniper','Sniper',.55],
    sniper:['sniper','Sniper',.68],light:['ar','MG',.51],heavy:['ar','MG',.62],
    shotgun:['shotgun','SG',.64],launcher:['shotgun','',.58],
  } as const)[f];
  const variant=(item.variant+(atlas==='ar'?2:0))%(atlas==='shotgun'?2:3)+1;
  const tint=item.family==='hunt'||f==='launcher'?item.color:0xffad5b;
  return {atlas,variant,shell,size,tint};
}
