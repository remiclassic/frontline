// One private coordinator per Cloudflare billing account. Multiple coordinator
// processes may share one local SQLite file. Never replicate it per region.
import {createRequire} from 'node:module';
import {createHash,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {closeSync,existsSync,openSync,writeFileSync} from 'node:fs';
import {turnReport} from './rtcAnalytics.mjs';

const GB=1e9,TURN=75000000,TRACK=360000,month=t=>new Date(t).toISOString().slice(0,7);
const hash=s=>createHash('sha256').update(s).digest();
const valid=(condition)=>{if(!condition)throw Error('Invalid usage request')};
const levels=[500,700,800,900,950];
export function ledger(file,{clock=Date.now,notify=n=>console.warn('Shared RTC threshold (GB)',n),init=false}={}){
  valid(typeof file==='string'&&file.length&&file!==':memory:');
  const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite');
  if(init)closeSync(openSync(file,'wx',0o600));
  else valid(existsSync(file));
  const db=new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL;');
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  if(!init&&(!['rtc_control','rtc_month','rtc_reservation'].every(name=>tables.some(t=>t.name===name))||
      !db.prepare('SELECT revision FROM rtc_control WHERE id=1').get())){db.close();throw Error('Wrong database')}
  if(init)db.exec(`BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS rtc_control (
    id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, mode TEXT NOT NULL);
    INSERT OR IGNORE INTO rtc_control VALUES (1,0,'normal');
    CREATE TABLE IF NOT EXISTS rtc_month (
      month TEXT PRIMARY KEY, start INTEGER, media INTEGER, relay INTEGER, reported INTEGER DEFAULT 0,
      baseline INTEGER DEFAULT 0, previous INTEGER DEFAULT 0, provider INTEGER DEFAULT 0, providerAt INTEGER,
      providerBase INTEGER DEFAULT 0, providerLast INTEGER DEFAULT 0, level INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS rtc_reservation (
      id TEXT PRIMARY KEY, month TEXT, at INTEGER, expiry INTEGER, kind TEXT, amount INTEGER,
      player TEXT, session TEXT, region TEXT, tracks INTEGER, heavy INTEGER);
    CREATE INDEX IF NOT EXISTS rtc_expiry ON rtc_reservation(expiry);
    CREATE INDEX IF NOT EXISTS rtc_actor ON rtc_reservation(player,kind,at);
    CREATE INDEX IF NOT EXISTS rtc_period ON rtc_reservation(month); COMMIT;`);
  const one=(sql,...args)=>db.prepare(sql).get(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const rows=(sql,...args)=>db.prepare(sql).all(...args);
  function transact(m){
    db.exec('BEGIN IMMEDIATE');
    let result,alerts=[];
    try{
      const now=clock(),key=month(now);
      const control=one('SELECT * FROM rtc_control WHERE id=1');
      valid(['normal','off','stopTURN','stopSFU'].includes(control.mode));
      let row=one('SELECT * FROM rtc_month WHERE month=?',key);
      if(!row){
        // Retain full exposure for reservations overlapping UTC midnight.
        const carry=one(`SELECT sum(CASE WHEN kind='turn' THEN amount ELSE 0 END) relay,
          sum(CASE WHEN kind='sfu' THEN amount ELSE 0 END) media FROM rtc_reservation WHERE expiry>?`,Date.parse(key+'-01T00:00:00Z'));
        run('INSERT INTO rtc_month(month,start,media,relay) VALUES (?,?,?,?)',key,now,carry.media??0,carry.relay??0);
        row=one('SELECT * FROM rtc_month WHERE month=?',key);
      }
      valid([row.media,row.relay,row.provider,row.reported,row.level].every(n=>Number.isSafeInteger(n)&&n>=0));
      const active=one("SELECT COUNT(*) n FROM rtc_reservation WHERE kind='turn' AND expiry>?",now);
      if(m.op==='control'){
        valid(['normal','off','stopTURN','stopSFU'].includes(m.mode));
        control.mode=m.mode;
      }else if(m.op==='report'||m.op==='provider'){
        valid(m.month===key&&Number.isFinite(m.gb)&&m.gb>=0&&Number.isSafeInteger(Math.ceil(m.gb*GB)));
        const bytes=Math.ceil(m.gb*GB);
        // Reports can lag. Advance the covered watermark only to the previous
        // observation, so an older total never cancels recent reservations.
        if(m.op==='report'&&bytes>row.reported){
          row.reported=bytes;row.baseline=row.previous;row.previous=row.media+row.relay;
        }
        if(m.op==='provider'&&bytes>=row.provider){
          row.providerAt=now;
          if(bytes>row.provider){
            row.provider=bytes;row.providerBase=row.providerLast;row.providerLast=row.relay;
          }
        }
      }else valid(m.op==='status'||m.op==='reserve');
      function state(){
        const estimated=row.media+row.relay;
        const bytes=Math.max(estimated,row.reported+estimated-row.baseline,row.provider+estimated-row.providerBase)+active.n*TURN;
        for(const n of levels)if(bytes>=n*GB&&row.level<n){row.level=n;alerts.push(n)}
        const off=control.mode==='off'||row.level>=950,stopTURN=control.mode==='stopTURN';
        return {month:key,at:now,start:row.start,revision:control.revision,level:row.level,gb:bytes/GB,
          off,stopTURN,turn:!off&&!stopTURN&&row.level<900,sfu:!off&&control.mode!=='stopSFU',
          media:row.media/GB,relay:row.relay/GB,reported:row.reported/GB,active:active.n,
          provider:row.providerAt==null?null:row.provider/GB,providerAt:row.providerAt};
      }
      let s=state(),granted=false,expiry=0,changed=m.op!=='status';
      if(m.op==='reserve'){
        const {id,kind,player,session,region,tracks,heavy}=m;
        valid([id,player,session].every(x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x))&&
          typeof region==='string'&&/^[a-z0-9-]{1,32}$/.test(region)&&typeof heavy==='boolean'&&
          (kind==='turn'?tracks===0:kind==='sfu'&&Number.isInteger(tracks)&&tracks>=1&&tracks<=4));
        const prior=one('SELECT * FROM rtc_reservation WHERE id=?',id);
        const isTurn=kind==='turn',amount=isTurn?TURN:TRACK*tracks;
        const allowed=isTurn?s.turn&&(!heavy||s.level<800):s.sfu&&(s.level<700||tracks===1);
        if(prior){
          valid(prior.kind===kind&&prior.player===player&&prior.session===session&&prior.region===region&&
            prior.tracks===tracks&&prior.heavy===+heavy);
          granted=allowed&&prior.expiry>now;expiry=prior.expiry;changed=false;
        }else if(allowed&&(isTurn?s.gb*GB+2*amount<900*GB:s.gb*GB+amount<950*GB)&&
          (!isTurn||!one("SELECT 1 FROM rtc_reservation WHERE player=? AND kind='turn' AND at>? LIMIT 1",player,now-240000))){
          // TURN includes a brief provider-request margin. Charge before send,
          // never refund ambiguous timeouts or partially established sessions.
          expiry=now+(isTurn?310000:30000);
          run('INSERT INTO rtc_reservation VALUES (?,?,?,?,?,?,?,?,?,?,?)',id,key,now,expiry,kind,amount,player,session,region,tracks,+heavy);
          if(isTurn){row.relay+=amount;active.n++}else row.media+=amount;
          granted=true;s=state();
        }else changed=false;
      }
      if(changed||alerts.length){
        run(`UPDATE rtc_month SET media=?,relay=?,reported=?,baseline=?,previous=?,provider=?,providerAt=?,
          providerBase=?,providerLast=?,level=? WHERE month=?`,row.media,row.relay,row.reported,row.baseline,row.previous,
          row.provider,row.providerAt,row.providerBase,row.providerLast,row.level,key);
        run('UPDATE rtc_control SET mode=?, revision=revision+1 WHERE id=1',control.mode);
        s.revision++;
      }
      result={...s,granted,expiresIn:Math.max(0,expiry-now)};
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e}
    for(const level of alerts)notify(level);
    return result;
  }
  function history(){
    const state=transact({op:'status'});
    const grouped=column=>rows(`SELECT ${column} label, SUM(CASE WHEN kind='turn' THEN amount ELSE 0 END)/1e9 turnGB,
      SUM(CASE WHEN kind='sfu' THEN amount ELSE 0 END)/1e9 sfuGB, COUNT(*) reservations
      FROM rtc_reservation WHERE month=? GROUP BY 1 ORDER BY SUM(amount) DESC LIMIT 100`,state.month);
    return {state,months:rows('SELECT month,media/1e9 sfuGB,relay/1e9 turnGB,reported/1e9 reportedGB,provider/1e9 providerTurnGB,level FROM rtc_month ORDER BY month DESC LIMIT 24'),
      days:grouped("strftime('%Y-%m-%d', at/1000,'unixepoch')").sort((a,b)=>a.label.localeCompare(b.label)),
      regions:grouped('region'),players:grouped('player'),sessions:grouped('session')};
  }
  return {transact,history,close:()=>db.close()};
}

// Mount only behind a private HTTPS ingress. No remote control, reporting
// overrides, player identifiers or history are exposed on the worker API.
export function usageService(store,key){
  valid(typeof key==='string'&&key.length>=32);
  const auth=hash('Bearer '+key);
  return createServer({requestTimeout:5000,maxHeaderSize:4096},async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='POST'||req.url!=='/v1/rtc'||req.headers.origin||
       !timingSafeEqual(auth,hash(req.headers.authorization??''))){res.writeHead(403);return res.end()}
    try{
      let text='';
      for await(const chunk of req){text+=chunk;if(text.length>1024)throw Error()}
      const fields=JSON.parse(text);
      valid(['status','reserve'].includes(fields?.op));
      const reply=store.transact(fields);
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify(reply));
    }catch{res.writeHead(503);res.end()}
  });
}

export function dashboard({state,months,days,regions,sessions,players}){
  const table=(name,list)=>'<h2>'+name+'</h2>'+(!list.length?'<p>No reservations.</p>':
    '<table><tr>'+Object.keys(list[0]).map(k=>'<th>'+k+'</th>').join('')+'<th>Combined estimate</th></tr>'+
    list.map(row=>'<tr>'+Object.values(row).map(v=>'<td>'+(typeof v==='number'?+v.toFixed(6):String(v).replace(/[^a-z0-9-]/gi,''))+'</td>').join('')+
      '<td><meter min="0" max="'+Math.max(.001,...list.map(r=>r.turnGB+r.sfuGB))+'" value="'+(row.turnGB+row.sfuGB)+'"></meter></td></tr>').join('')+'</table>');
  return '<!doctype html><meta charset="utf-8"><title>Frontline bandwidth</title><style>body{background:#102331;color:#e9eee8;font:15px system-ui;padding:2em}h1,h2{color:#ffda93}td,th{padding:.45em;text-align:right;border-bottom:1px solid #496272}meter{width:16em}</style>'+
    '<h1>Frontline · '+state.month+' UTC</h1><p>Conservative exposure '+state.gb.toFixed(4)+' GB / 1,000 GB · active TURN reservations '+state.active+
    ' · TURN '+(state.turn?'enabled':'paused')+' · SFU '+(state.sfu?'enabled':'paused')+'</p><p>Estimated reservations include unused capacity. Provider totals may be delayed.</p>'+
    table('Monthly history',months)+table('Daily reservations',days)+table('Regions',regions)+table('Players · top 100',players)+table('Sessions · top 100',sessions);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [action,value,amount]=process.argv.slice(2),env=process.env;
  const store=ledger(env.CF_LEDGER_FILE,{init:action==='init'});
  if(action==='serve'){
    const http=usageService(store,env.CF_USAGE_KEY);
    http.listen(Number(env.CF_LEDGER_PORT??45880),'127.0.0.1');
    if(env.CF_ANALYTICS_ACCOUNT&&env.CF_ANALYTICS_TOKEN){
      const poll=()=>turnReport(env).then(r=>store.transact({op:'provider',...r})).catch(()=>console.warn('TURN analytics unavailable. Preserving previous estimate.'));
      void poll();setInterval(poll,300000).unref();
    }
  }else try{
    if(action==='dashboard')writeFileSync(value,dashboard(store.history()),{mode:0o600,flag:'wx'});
    else if(action==='report')console.log(store.transact({op:'report',month:value,gb:Number(amount)}));
    else if(action==='control')console.log(store.transact({op:'control',mode:value}));
    else if(action==='status'||action==='init')console.log(store.transact({op:'status'}));
    else throw Error('Choose init, serve, status, dashboard, report or control.');
  }finally{store.close()}
}
