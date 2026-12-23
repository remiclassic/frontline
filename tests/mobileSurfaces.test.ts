import {it,expect} from 'vitest';
import type {Game} from '../src/Game';
import {NoticeQueue,surface} from '../src/ui/MobileSurface';
import {placement} from '../src/ui/TouchLayout';

it('gives nested panels priority over touch gameplay',()=>{
  const game={state:'menu',camp:{browsing:true},ui:{modalOpen:true},fieldwork:{menuOpen:true}} as Game;
  expect(surface(game,'foot',true)).toBe('dialog');
  expect(surface(game,'foot',false)).toBe('modal');
  Object.assign(game.ui,{modalOpen:false});
  expect(surface(game,'foot',false)).toBe('fieldwork');
  Object.assign(game.fieldwork,{menuOpen:false});
  expect(surface(game,'',false)).toBe('camp-menu');
  expect(surface(game,'air',false)).toBe('vehicle');
  expect(surface(game,'foot',false)).toBe('combat');
});

it('bounds and deduplicates notifications while preserving urgent events',()=>{
  const q=new NoticeQueue();
  q.push('Rank','',0,3,0);
  q.push('Rank','',0,3,0);
  expect(q.size).toBe(1);
  for(let i=0;i<15;i++)q.push(String(i),'',0,3,0);
  q.push('Invite','',1,3,0);
  expect(q.size).toBe(8);
  expect(q.take(15000)?.title).toBe('Invite');
  expect(q.take(15000)).toBeUndefined();
});

it('keeps all six actions usable with malformed or legacy preferences',()=>{
  const initial=placement(undefined);
  const reversed=initial.slice().reverse();
  expect(placement(reversed)).toEqual(reversed);
  expect(placement(reversed)).not.toBe(reversed);
  expect(placement(Array(6).fill('jump'))).toEqual(initial);
  expect(placement(['fire'])).toEqual(initial);
});

it('identifies non-interactive death and command transitions',()=>{
  const g={state:'playing',ui:{},fieldwork:{},match:{player:{state:'dead'}}} as Game;
  expect(surface(g,'',false)).toBe('dead');
  Object.assign(g,{state:'deploy',spectate:true});
  expect(surface(g,'',false)).toBe('spectate');
  Object.assign(g,{state:'command',spectate:false});
  expect(surface(g,'',false)).toBe('command');
});

it('drops obsolete offline notices without dropping invitations',()=>{
  const q=new NoticeQueue();
  q.push('Connection','Offline',1);
  q.push('Party invitation','Open Live',1);
  q.remove('Connection');
  expect(q.take()?.title).toBe('Party invitation');
  expect(q.size).toBe(0);
});
