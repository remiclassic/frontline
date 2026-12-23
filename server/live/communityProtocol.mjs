// Shared by the trusted directory and the public-key-only dedicated host.
import {verify,createPublicKey} from 'node:crypto';

import choices from './generated/choices.json' with {type:'json'};
export const maps=Object.keys(choices).filter(k=>choices[k].tdm);
export function rotationFor({rotation,map}){
  const list=rotation??[map];
  check(Array.isArray(list)&&list.length<=maps.length&&list.includes(map)&&new Set(list).size===list.length&&
    list.every(id=>maps.includes(id)),'Invalid map rotation');
  return [...list];
}
export const protocol=1, ticketMs=25_000, heartbeatMs=8_000;
export const validId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{1,47}$/.test(s);
export function check(ok,reason='Invalid configuration'){
  if(!ok)throw Error(reason);
}
export function endpoint(url,local=false){
  const u=new URL(url);
  check((u.protocol==='wss:'||local&&u.protocol==='ws:'&&u.hostname==='127.0.0.1')&&
    u.pathname==='/community'&&!u.username&&!u.password&&!u.hash&&!u.search&&u.href===url);
  return url;
}
const fields='species coat silk gender face antlers antlerTone ruff blaze earTips whiskers plumes tassels teeth paddle secondary pattern pigment strength marking left right ears tail tip cheeks build height hood notch notchSide scar scarSide earring earringSide eyewear tuft ornament keepsake'.split(' ');
// Public visual slots only. Never use a client's equipment to grant inventory or stats.
const slots=[['key'],['mouse'],['fang'],['anchor'],['mask'],['tags'],['cape'],
  ['raven','moth'],['pauldron','kettle'],['sabre','casing']];
export function publicFinds(ids){
  if(!Array.isArray(ids)||ids.length>slots.length)return undefined;
  const result=slots.flatMap(slot=>slot.filter(id=>ids.includes(id)).slice(0,1));
  return result.length&&result.length===ids.length?result:undefined;
}
export function appearance(captain){
  check(typeof captain?.name==='string'&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'-]{0,19}$/u.test(captain.name),'Invalid Captain');
  const safe={name:captain.name};
  for(const key of fields){
    const value=captain[key];
    if(typeof value==='string'&&/^[a-z0-9_-]{1,32}$/i.test(value))safe[key]=value;
  }
  check(['fox','rabbit','otter','badger','stag','beaver','squirrel','owl'].includes(safe.species)&&safe.coat&&safe.silk,'Invalid appearance');
  const finds=publicFinds(captain.finds);
  if(finds)safe.finds=finds;
  return safe;
}
export function settings(config){
  const {id,map,capacity,reserved=0,instance}=config;
  check(validId(id)&&config.protocol===protocol&&config.mode==='duel'&&maps.includes(map));
  check(Number.isInteger(capacity)&&capacity>=2&&capacity<=8&&Number.isInteger(reserved)&&reserved>=0&&reserved<capacity);
  check(typeof instance==='string'&&/^[a-f0-9]{32}$/.test(instance));
  const {minPlayers=2,ai='fill',roundBreakSeconds=10,version='1.1'}=config;
  check(version==='1.1','Incompatible community version');
  check(Number.isInteger(minPlayers)&&minPlayers>=2&&minPlayers<=capacity,'Invalid minimum');
  check(ai==='fill'||ai==='off'&&capacity%2===0&&minPlayers%2===0,'AI off requires even capacity and minimum');
  check(Number.isInteger(roundBreakSeconds)&&roundBreakSeconds>=5&&roundBreakSeconds<=120,'Invalid intermission');
  return {id,map,mode:'duel',capacity,reserved,protocol,instance,minPlayers,ai,roundBreakSeconds,version};
}
export function ticketReader(config,publicKey,now=Date.now){
  const key=createPublicKey(publicKey);
  check(key.asymmetricKeyType==='ed25519');
  const used=new Map(),expected=settings(config);
  return ticket=>{
    const at=now();
    check(typeof ticket==='string'&&ticket.length<=4096&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{86}$/.test(ticket),'Malformed ticket');
    const [body,sig]=ticket.split('.');
    check(verify(null,Buffer.from(body),key,Buffer.from(sig,'base64url')),'Invalid ticket');
    const claim=JSON.parse(Buffer.from(body,'base64url').toString());
    check(claim.type==='community-entry'&&claim.endpoint===config.endpoint&&
      Object.keys(expected).every(k=>claim[k]===expected[k]),'Wrong server or round');
    check(Number.isSafeInteger(claim.iat)&&claim.exp===claim.iat+ticketMs&&claim.iat<=at+2000&&claim.exp>at,'Expired ticket');
    for(const [nonce,expiry] of used)if(expiry<=at)used.delete(nonce);
    check(!used.has(claim.nonce)&&used.size<2048,'Ticket already used');
    used.set(claim.nonce,claim.exp);
    return {id:claim.subject,captain:appearance(claim.captain),reserved:claim.priority===true,party:claim.party};
  };
}
