// Offline recovery drill only. Constructing a vault always creates a fresh
// in-memory PostgreSQL instance. There is no network transport or database URL.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {reconcile} from './economy.mjs';

const tables=[
  ['public.captain_saves','revision'],
  ['frontline_private.official_ledger','revision'],
  ['public.coop_journal','route,chapter'],
  ['public.bell_runs','captain'],
  ['public.party_studies','chapter']
];
const migrations=['20261216183000_captain_saves','20261217012000_coop_journal',
  '20261217021000_party_studies','20261217030000_bell_runs','20261217125519_official_economy'];
const header=Buffer.from('FAREC1');
function binding(owner,captain){
  return Buffer.from(JSON.stringify(['official-captain-v1',owner,captain]));
}
async function rows(tx,owner,captain){
  const records={};
  for(const [table,order] of tables){
    const {rows}=await tx.query(`select to_jsonb(t) as record from ${table} t
      where owner=$1 and captain=$2 order by ${order}`,[owner,captain]);
    records[table]=rows.map(r=>r.record);
  }
  return records;
}
function validate(records,owner,captain){
  for(const [table] of tables){
    for(const row of records[table])if(row.owner!==owner||row.captain!==captain)throw Error('Mixed ownership');
  }
  const saves=records['public.captain_saves'];
  if(!saves.length||saves[0].revision!==1)throw Error('Missing original Captain');
  for(const [i,row] of saves.entries()){
    const doc=JSON.parse(row.snapshot);
    if(doc.id!==captain||doc.version!==1||!doc.data||typeof doc.data!=='object'||Array.isArray(doc.data))
      throw Error('Invalid Captain snapshot');
    // Retention keeps revision 1 and a rolling window, possibly with a gap.
    if(i>1&&row.revision!==saves[i-1].revision+1)throw Error('Missing retained save');
  }
  const ledger=records['frontline_private.official_ledger'];
  const seen=new Set();
  for(const [i,row] of ledger.entries()){
    const state=reconcile(row.state);
    if(row.revision!==i+1||state.revision!==row.revision)throw Error('Missing ledger entry');
    if(row.minted){
      if(seen.has(row.minted)||!state.items.some(q=>q.id===row.minted))throw Error('Invalid mint');
      seen.add(row.minted);
    }
    for(const item of state.items)if(!seen.has(item.id))throw Error('Unknown item origin');
  }
}
export async function localVault(){
  const {PGlite}=createRequire(resolve(process.env.PGLITE_DIR??'.','package.json'))('@electric-sql/pglite');
  const db=new PGlite();
  try{
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated;`);
    for(const path of migrations)await db.exec(readFileSync(new URL('../../supabase/migrations/'+path+'.sql',import.meta.url),'utf8'));
  }catch(e){await db.close();throw e;}
  return {
    db,
    async backup(owner,captain,key){
      const records=await db.transaction(async tx=>{
        await tx.exec('set transaction isolation level repeatable read, read only');
        return rows(tx,owner,captain);
      });
      validate(records,owner,captain);
      const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
      cipher.setAAD(binding(owner,captain));
      const payload=Buffer.concat([cipher.update(JSON.stringify(records),'utf8'),cipher.final()]);
      return Buffer.concat([header,iv,cipher.getAuthTag(),payload]);
    },
    async restore(owner,captain,key,bytes){
      if(!bytes.subarray(0,6).equals(header))throw Error('Bad archive version');
      const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(6,18));
      decipher.setAAD(binding(owner,captain));
      decipher.setAuthTag(bytes.subarray(18,34));
      const records=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(34)),decipher.final()]).toString('utf8'));
      validate(records,owner,captain);
      return db.transaction(async tx=>{
        const current=await rows(tx,owner,captain);
        if(isDeepStrictEqual(current,records))return 'already restored';
        if(Object.values(current).some(list=>list.length))throw Error('Refusing to overwrite an existing Captain');
        // Only the empty local staging database bypasses normal new-save
        // revision checks. Any error rolls back both the rows and trigger DDL.
        await tx.exec('alter table public.captain_saves disable trigger validate_checkpoint');
        for(const [table] of tables)await tx.query(
          `insert into ${table} select * from jsonb_populate_recordset(null::${table},$1::jsonb)`,
          [JSON.stringify(records[table])]);
        await tx.exec('alter table public.captain_saves enable trigger validate_checkpoint');
        // Journal inserts run the real award trigger. Existing ledger receipts
        // must suppress every duplicate or the comparison rejects the import.
        if(!isDeepStrictEqual(records,await rows(tx,owner,captain)))throw Error('Recovery verification failed');
        return 'restored';
      });
    }
  };
}
