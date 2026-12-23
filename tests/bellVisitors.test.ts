import {it,expect,vi} from 'vitest';
import {freshBell,type BellRun} from '../src/sim/BellRun';
import {beginBell,planBell,acceptBell} from '../server/live/bellVisitors.mjs';

vi.mock('../server/live/generated/bell.mjs',()=>import('../src/sim/BellRun'));
const player=(owner:string,bell?:BellRun)=>({owner,source:owner,bell});
const advanced:BellRun={...freshBell(),id:'05',stage:'battle',book:{'01':'','02':'','03':'','04':'mast'}};

it('protects novice, advanced and alternate-choice visitors, even if the leader changes',()=>{
  const host=player('host',advanced),same=player('ally',structuredClone(advanced));
  const room={bellHost:host};
  const guests=[player('fresh'),player('earlier',freshBell()),player('later',{...advanced,id:'06'}),
    player('choice',{...advanced,book:{...advanced.book,'04':'bridge'}})];
  const prior=structuredClone(guests);
  const party=[host,...guests,same];
  beginBell(room,party,advanced);
  const run={...advanced,stage:'board',field:1};
  const pending=planBell(room,run,[...guests,same],4,true,'test');
  const [reward,story]=pending.writes;
  expect(story.rpc).toBe('store_bell');
  expect(JSON.parse(story.body).party).toEqual([{owner:'ally',captain:'ally'}]);
  expect(reward.rpc).toBe('finish_coop');
  const body=JSON.parse(reward.body);
  expect(body.party).toHaveLength(4);
  expect(body).toMatchObject({step:4,route_id:'ninth-bell',victory:true,destination:null});
  expect(body.progress).toBeUndefined();
  for(const p of pending.people)acceptBell(pending,p);
  expect(same.bell).toEqual(run);
  expect(guests).toEqual(prior);
  expect(planBell(room,run,guests,null,false,'test').writes).toEqual([]);
});
it('only the original inviter can reset a personal campaign, fresh guests can start together',()=>{
  const host=player('reset',advanced),guest=player('visitor',advanced),fresh=player('new');
  const room={bellHost:host};
  const run=freshBell(),party=[guest,host,fresh];
  beginBell(room,party,run);
  const pending=planBell(room,run,party,0,false,'test');
  expect(pending.writers).toEqual([host,fresh]);
  expect(JSON.parse(pending.writes[0].body)).toMatchObject({step:0,victory:false});
});
it('protects an absent host on reconnect and resets eligibility only at a fresh invitation',()=>{
  const host=player('offline',advanced),ally=player('new-leader',advanced),mate=player('mate',advanced);
  const party=[host,ally,mate],room={bellHost:host,players:new Set(party)};
  beginBell(room,party,advanced);
  const board={...advanced,stage:'board' as const,field:1};
  const pending=planBell(room,board,[ally,mate],4,true,'test');
  for(const p of pending.people)acceptBell(pending,p);
  const done={...board,stage:'done' as const,solved:true};
  const rejoined=planBell(room,done,party,null,false,'test');
  expect(rejoined.writers).toEqual([ally,mate]);
  for(const p of party)acceptBell(rejoined,p);
  expect(host.bell).toEqual(advanced);
  expect(ally.bell).toEqual(done);
  beginBell(room,party,advanced);
  expect(planBell(room,advanced,party,null,false,'test').writers).toEqual([host]);
});
it('demotes an accepted writer whose refreshed personal choices diverge',()=>{
  const host=player('host',advanced),guest=player('guest',structuredClone(advanced));
  const room={bellHost:host},party=[host,guest];
  beginBell(room,party,advanced);
  guest.bell!.book['04']='bridge';
  const pending=planBell(room,advanced,party,4,true,'test');
  expect(pending.writers).toEqual([host]);
  expect(JSON.parse(pending.writes[0].body).party).toEqual([{owner:'guest',captain:'guest'}]);
  expect(pending.writes[0].rpc).toBe('finish_coop');
  for(const p of party)acceptBell(pending,p);
  expect(guest.bell!.book['04']).toBe('bridge');
});
it('never grants a checkpoint write to a seat absent from the accepted invitation',()=>{
  const host=player('host',advanced),ally=player('ally',advanced),late=player('late',advanced);
  const room={bellHost:host,players:new Set([host,ally])};
  beginBell(room,[host,ally],advanced);
  room.players.add(late);
  const pending=planBell(room,advanced,[host,ally,late],4,true,'test');
  expect(pending.writers).toEqual([host,ally]);
  expect(JSON.parse(pending.writes[0].body).party).toEqual([{owner:'late',captain:'late'}]);
});
