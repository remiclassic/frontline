import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {defaults,captainKey} from '../src/core/Captain';
import {Career} from '../src/core/Career';
import {linkKey} from '../src/core/CaptainRoster';

afterEach(()=>vi.unstubAllGlobals());
it('parses a persisted branch through the game journal and Supabase client',async()=>{
  const owner='11111111-1111-4111-8111-111111111111',source='a'.repeat(32);
  const checkpoint={id:'bell-fields',index:1,supplies:100,reserves:40,
    choices:{basin:'rail',train:'printers',seal:'public',repair:'span'}};
  const rows=process.env.LOCAL_JOURNAL_FIXTURE?JSON.parse(readFileSync(process.env.LOCAL_JOURNAL_FIXTURE,'utf8')):[
    {route:'ninth-bell',chapter:16,won:true,checkpoint:null},
    {route:'bell-fields',chapter:0,won:true,checkpoint}
  ];
  const local=new Map([
    [captainKey,JSON.stringify({version:1,profileId:source,captainId:source,main:'captain',captain:{...defaults,name:'Branch Tester'}})],
    [linkKey(''),JSON.stringify({owner,source,local:source})]
  ]);
  vi.stubGlobal('localStorage',{getItem:(k:string)=>local.get(k)??null,setItem:(k:string,v:string)=>local.set(k,v)});
  const calls:URL[]=[];
  vi.stubGlobal('fetch',async(url:string)=>{
    calls.push(new URL(url));
    return Response.json(rows);
  });
  const {journal}=await import('../src/core/Cloud');
  const result=await journal(new Career());
  expect(calls).toHaveLength(1);
  expect(calls[0].pathname).toBe('/rest/v1/coop_journal');
  expect(calls[0].searchParams.get('owner')).toBe('eq.'+owner);
  expect(calls[0].searchParams.get('captain')).toBe('eq.'+source);
  expect(calls[0].searchParams.get('order')).toBe('played_at.desc');
  expect(result.find(e=>e.route==='bell-fields')?.checkpoint).toEqual(checkpoint);
  expect(result.find(e=>e.route==='ninth-bell')?.checkpoint).toBeNull();
});
