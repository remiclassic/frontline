import { progressStore, newId, validId, selectedSlot, ownerId, slotRoot, slotStore } from './CaptainStorage';
import { CLASS_CHARACTER, type CharacterId } from '../sim/CreatureMovement';

export const captainKey='frontline.captain.v1';
export const species=Object.values(CLASS_CHARACTER);
export const coats={
  natural:null,
  cream:{fur:0xf3d7af,furD:0xba976c,furL:0xfff1d6},
  midnight:{fur:0x262536,furD:0x171624,furL:0x464259},
  silver:{fur:0x8b92a0,furD:0x595b69,furL:0xbec0ca},
  sable:{fur:0x482d27,furD:0x271916,furL:0x775044},
  russet:{fur:0x9c392d,furD:0x69221d,furL:0xc65c40},
  biscuit:{fur:0xb68c68,furD:0x825f47,furL:0xd5b590},
  copper:{fur:0xc45b31,furD:0x883820,furL:0xea8950},
  honey:{fur:0xda9a46,furD:0xa16429,furL:0xf4c371},
  frost:{fur:0xbfcdd8,furD:0x8395ae,furL:0xe5eef2},
  smoke:{fur:0x495263,furD:0x30323e,furL:0x78849a},
  chestnut:{fur:0x7d4534,furD:0x552e29,furL:0x9a614b},
};
export const silks={
  garnet:[0xa62e35,0x561925,0xf3c572],
  ocean:[0x21719a,0x143958,0xace1f2],
  pine:[0x30765b,0x163d34,0xc2d995],
  plum:[0x80428b,0x422753,0xe1acd9],
  saffron:[0xe1a333,0x99531f,0xffedac],
  ivory:[0xf1dfb6,0x9b7952,0xfff2da],
};
export const accents={natural:null,snow:0xfff4df,cream:0xeec990,ginger:0xc56136,slate:0x647384,ink:0x302332};
export const eyes={natural:null,amber:0xffad27,ice:0x54cfff,jade:0x4ee28e,lilac:0xc49bff,hazel:0xae6032};
const keys=<T extends object>(t:T)=>Object.keys(t) as (keyof T)[];
export const ruggedEarrings=['steel','bronze','rivets','onyx'] as const;
export const ruggedOrnaments=['claw','skull','fangs','chevrons'] as const;
const sides=['left','right','both'] as const;
export const features={
  gender:['unset','male','female'],
  face:['auto','classic','soft','defined'],
  species,
  antlers:['auto','spike','forked','lyre','palm','full','none'],
  antlerTone:['natural','velvet','ebony','ivory'],
  ruff:['classic','windswept','winter','flame'],
  blaze:['classic','narrow','broad','split'],
  earTips:['classic','dipped','tufted','folded'],
  whiskers:['classic','fan','swept','curled'],
  plumes:['classic','horned','fanned','swept'],
  tassels:['classic','brush','frosted','swept'],
  teeth:['classic','short','long','chipped'],
  paddle:['classic','broad','diamond','tapered'],
  coat:keys(coats),silk:keys(silks),secondary:keys(accents),
  pattern:['plain','spotted','striped','brindle','piebald','mask'],
  pigment:['ink','snow','cream','ginger','slate','chocolate'],
  strength:['bold','soft','medium'],
  marking:['none','blaze','patch','freckles','brows','diamond'],
  left:keys(eyes),right:['match',...keys(eyes)],
  ears:['classic','short','long','tilted','flared'],
  tail:['classic','sleek','full','short','long'],
  tip:['natural','snow','dark','rings'],
  cheeks:['classic','fine','fluffy'],
  build:['auto','regular','slim','sturdy'],
  height:['100','94','97','103','106'],
  hood:['none','hood'],
  notch:['none','single','double','both'],notchSide:sides,
  scar:['none','brow','cheek','twin'],scarSide:sides,
  earring:['none',...ruggedEarrings,'hoop','studs','silver','feather'],earringSide:sides,
  eyewear:['none','round','monocle','patch'],
  tuft:['none','swept','ruff','crest'],
  ornament:['none',...ruggedOrnaments,'star','leaf','rose'],
  keepsake:['none','sun','moon','pip','clover'],
} as const;
export type Feature=keyof typeof features;
export type Style={ [K in Feature]:typeof features[K][number] };
// Keep each species' last selection while trying another one in the creator.
export const speciesFeatures={
  stag:['antlers','antlerTone'],fox:['ruff'],badger:['blaze'],rabbit:['earTips'],
  otter:['whiskers'],owl:['plumes'],squirrel:['tassels'],beaver:['teeth','paddle'],
} as const satisfies Record<CharacterId,readonly Feature[]>;
export function earringPool(gender:Style['gender']){
  return gender==='male'?ruggedEarrings:features.earring;
}
export function ornamentPool(gender:Style['gender']){
  return gender==='male'?ruggedOrnaments:features.ornament;
}
export const featureKeys=keys(features);
// Keep placement from Captains created before sides were selectable.
export const defaults:Style={
  ...Object.fromEntries(featureKeys.map(k=>[k,features[k][0]])) as Style,
  earringSide:'right',scarSide:'right'
};
export type Appearance=Pick<Style,'species'|'coat'|'silk'>&Partial<Style>;
export type Presets=(Appearance|null)[];
// Use only selected catalogue values on a future peer. Private save data,
// local IDs, unlocks and names stay out of the visual payload.
export function validAppearance(value:unknown):value is Appearance{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const a=value as Style;
  return featureKeys.every(k=>!Object.hasOwn(a,k)&&k!=='species'&&k!=='coat'&&k!=='silk'||
    (features[k] as readonly string[]).includes(a[k]));
}
export function appearanceOf(value:unknown):Style{
  if(!validAppearance(value))throw Error('Invalid appearance');
  const style=Object.fromEntries(featureKeys.map(k=>[k,value[k]??defaults[k]])) as Style;
  if(style.notch==='both'){
    style.notch='single';
    style.notchSide='both';
  }
  return style;
}
// Resolve automatic choices locally from catalogue IDs. An older Captain with
// no gender keeps the original silhouette, brow and antlers.
export function traits(a:Appearance){
  const male=a.gender==='male',female=a.gender==='female';
  return {
    face:a.face&&a.face!=='auto'?a.face:male?'defined':female?'soft':'classic',
    build:a.build&&a.build!=='auto'?a.build:male?'sturdy':female?'slim':'regular',
    antlers:a.antlers&&a.antlers!=='auto'?a.antlers:female?'none':'full',
  } as const;
}
export function faceWidth(a:Appearance){
  const {face}=traits(a);
  return face==='soft'?.945:face==='defined'?1.055:1;
}
export function speciesName(id:Style['species']){
  return id==='stag'?'deer':id;
}
export function proportions(a:Appearance){
  const {build}=traits(a);
  const width=build==='sturdy'?1.065:build==='slim'?.94:1;
  return {width,height:Number(a.height??100)/100};
}
export function available(item:Style['keepsake'],bond:number,clover:boolean){
  return item==='pip'?bond>=75:item==='clover'?clover:true;
}
export type Captain=Appearance & {name:string;finds?:string[]};
// A portable local record, never an authentication credential. Account binding
// belongs to the server. Neither names nor the currently driven soldier are IDs.
export type Identity={version:1;profileId:string;captainId?:string;captain:Captain;main:'captain'|'roster';presets?:Presets};
type Store=Pick<Storage,'getItem'|'setItem'>;
export function captainName(input:string) {
  const name=input.normalize('NFC').trim().replace(/ +/g,' ');
  return [...name].length<=20 && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'\-]*$/u.test(name)
    && !/\p{Default_Ignorable_Code_Point}/u.test(name) ? name : '';
}
export function validIdentity(value:unknown):value is Identity {
  const x=value as Identity|null, c=x?.captain;
  return x?.version===1 && validId(x.profileId) && (x.captainId===undefined||validId(x.captainId))
    && (x.main==='captain'||x.main==='roster') && !!c && typeof c.name==='string'
    && !!c.name && captainName(c.name)===c.name && validAppearance(c)
    && (x.presets===undefined||Array.isArray(x.presets)&&x.presets.length<=3&&x.presets.every(p=>p===null||validAppearance(p)));
}
export function loadIdentity(store?:Store):Identity|undefined {
  try {
    const data=JSON.parse((store??progressStore()).getItem(captainKey)??'null');
    if(validIdentity(data)){
      // A pre-slot Captain keeps the same character ID through future edits.
      return data.captainId?data:{...data,captainId:data.profileId};
    }
  }catch{/* Private browsing or an unreadable save. */}
}
export function register(c:Captain,previous?:Identity):Identity {
  const profileId=previous?.profileId??ownerId??newId();
  const captainId=previous?.captainId??previous?.profileId??(selectedSlot||newId());
  const next:Identity={version:1,profileId,captainId,captain:{...c,name:captainName(c.name)},main:'captain',presets:previous?.presets};
  if(!validIdentity(next))throw Error('Invalid Captain');
  return next;
}
export type CaptainSlot={id:string;identity?:Identity};
export function captainSlots(db:Storage=localStorage){
  const slots:CaptainSlot[]=[];
  const first=loadIdentity(db);
  const legacy=['career','locker','story','hunter','warcamp.hearth','warcamp.class','blackwake','training','hollow','mech','stats'];
  if(first||db.getItem(captainKey)!==null||legacy.some(k=>db.getItem('frontline.'+k+'.v1')!==null)||db.getItem('frontline.operations')!==null||
      [0,1,2].some(n=>db.getItem('frontline.realm.1.'+n)!==null))slots.push({id:'',identity:first});
  for(let i=0;i<db.length;i++){
    const key=db.key(i);
    if(!key?.startsWith(slotRoot)||!key.endsWith('.'+captainKey))continue;
    const id=key.slice(slotRoot.length,-1-captainKey.length);
    if(!validId(id))continue;
    const identity=loadIdentity(slotStore(db,id));
    if(identity?.captainId===id)slots.push({id,identity});
  }
  return slots;
}
export function saveIdentity(identity:Identity,store?:Store) {
  if(!validIdentity(identity))return false;
  try {
    const db=store??progressStore(),raw=JSON.stringify(identity);
    db.setItem(captainKey,raw);
    return db.getItem(captainKey)===raw;
  }catch{return false;}
}
