// Local non-consumable cosmetic fixture. No payment SDK, game saves or cloud connection.
import {createHash,createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {readFileSync,mkdirSync,realpathSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

const catalog={wildwood:'Wildwood Sovereign',dawn:'Dawn Regent',eclipse:'Eclipse Warden'};
const valid=(v)=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(v);
function sign(secret,time,raw){
  return createHmac('sha256',secret).update(String(time)+'.'+raw).digest();
}
export function createSandbox({now=Date.now,receiptId=randomUUID}={}){
  const secret=randomBytes(32),orders=new Map(),requests=new Map(),events=new Map();
  let revision=0;
  function status(order){return order.refunded?'refunded':order.paid?'owned':'pending';}
  function history(owner){
    const items=[...orders.values()].filter(o=>o.owner===owner);
    return {history:items.map(o=>({receipt:o.receipt,sku:o.sku,status:status(o),created:o.created})),
      owned:[...new Set(items.filter(o=>status(o)==='owned').map(o=>o.sku))]};
  }
  function checkout(owner,sku,request){
    if(!valid(owner)||!valid(request)||typeof sku!=='string'||!Object.hasOwn(catalog,sku))throw Error('Invalid checkout');
    const key=owner+':'+request,prior=requests.get(key);
    if(prior){
      if(prior.sku!==sku)throw Error('Conflicting request');
      return prior.receipt;
    }
    // A second device may start checkout while the first is still waiting.
    const current=[...orders.values()].find(o=>o.owner===owner&&o.sku===sku&&!o.refunded);
    const order=current??{owner,sku,receipt:receiptId(),created:now(),paid:false,refunded:false};
    if(!current&&(!valid(order.receipt)||orders.has(order.receipt)))throw Error('Invalid or duplicate receipt');
    orders.set(order.receipt,order);requests.set(key,order);
    revision++;
    return order.receipt;
  }
  // The mock issuer and consumer communicate via a signed raw envelope.
  // No public API exposes a signing primitive or accepts an arbitrary event.
  function issue(owner,receipt,kind,event=randomUUID()){
    const order=orders.get(receipt);
    if(!order||order.owner!==owner||!['paid','refunded'].includes(kind)||!valid(event))throw Error('Invalid order');
    const raw=JSON.stringify({provider:'local-fixture',event,owner,receipt,sku:order.sku,kind});
    const time=now();
    return {raw,time,signature:sign(secret,time,raw).toString('hex')};
  }
  function fulfill({raw,time,signature}){
    if(!Number.isSafeInteger(time)||Math.abs(now()-time)>60000||typeof raw!=='string'||raw.length>1024||
      typeof signature!=='string'||!/^[0-9a-f]{64}$/.test(signature)||
      !timingSafeEqual(sign(secret,time,raw),Buffer.from(signature,'hex')))throw Error('Invalid signature or timestamp');
    const {provider,event,owner,receipt,sku,kind}=JSON.parse(raw),order=orders.get(receipt);
    if(provider!=='local-fixture'||!order||order.owner!==owner||order.sku!==sku||
      !valid(event)||!['paid','refunded'].includes(kind))throw Error('Invalid receipt');
    if(events.has(event)){
      if(events.get(event)!==raw)throw Error('Conflicting event');
      return status(order);
    }
    events.set(event,raw);
    revision++;
    // Refunds are terminal for this specific receipt regardless of delivery order.
    order[kind]=true;
    return status(order);
  }
  function action(owner,{action,sku,request,receipt}){
    if(action==='checkout')receipt=checkout(owner,sku,request);
    else if(action==='confirm'||action==='refund'){
      const order=orders.get(receipt);
      if(!order||order.owner!==owner||order.sku!==sku)throw Error('Invalid order');
      if(action==='refund'&&!order.paid)throw Error('Order not paid');
      const kind=action==='refund'?'refunded':'paid';
      fulfill(issue(owner,receipt,kind,kind+'-'+receipt));
    }else if(action!=='restore')throw Error('Invalid action');
    return history(owner);
  }
  return {checkout,issue,fulfill,history,action,get revision(){return revision;}};
}

const digest=text=>createHash('sha256').update(text).digest('hex');
const corrupt=()=>{throw Error('Sandbox ledger failed validation. Keep the original and start a new fixture.');};

// Rebuild the tiny local fixture from accepted commands. No browser keys or
// provider secrets are stored. SQLite serializes writers across local processes.
function replay(db,key,protectedLedger,minimum=0){
  const head=db.prepare('SELECT n,hash FROM fixture_head WHERE id=1').get();
  if(!head)corrupt();
  const accounts=new Set();
  // Authenticate only the caller's history with their test key, which
  // never enters SQLite. A second account's activity cannot invalidate it.
  const owner=key&&digest(key);
  const proof=owner&&protectedLedger?createHash('sha256'):null;
  const mac=()=>createHmac('sha256',Buffer.from(key,'hex')).update('local-shop-account-v2\n').update(proof.copy().digest()).digest('hex');
  let version=0;
  function include(entry,body){
    if(proof&&entry.owner===owner){proof.update(body+'\n');version++;}
  }
  let n=0,hash='local-shop-v1',current;
  const ledger=createSandbox({now:()=>current.time,receiptId:()=>current.id});
  function apply(entry){
    current=entry;
    if(!/^[a-f0-9]{64}$/.test(entry.owner)||!Number.isSafeInteger(entry.time)||!valid(entry.id))corrupt();
    if(entry.action==='create'){
      if(accounts.has(entry.owner))corrupt();
      accounts.add(entry.owner);return;
    }
    if(!accounts.has(entry.owner))throw Error('Unknown fixture account');
    return ledger.action(entry.owner,entry);
  }
  for(const row of db.prepare('SELECT n,body FROM fixture_log ORDER BY n').iterate()){
    if(row.n!==++n)corrupt();
    hash=digest(hash+row.body);
    const entry=JSON.parse(row.body);
    apply(entry);
    include(entry,row.body);
  }
  if(head.n!==n||head.hash!==hash)corrupt();
  return entry=>{
    if(!Number.isSafeInteger(minimum)||minimum<0||version<minimum)corrupt();
    if(proof&&accounts.has(owner)){
      const prior=db.prepare('SELECT mac FROM fixture_accounts WHERE owner=?').get(owner);
      if(!prior||prior.mac!==mac())corrupt();
    }
    const previous=ledger.revision;
    const result=apply(entry);
    if(entry.action==='create'||ledger.revision!==previous){
      const body=JSON.stringify(entry);
      db.prepare('INSERT INTO fixture_log(n,body) VALUES (?,?)').run(n+1,body);
      db.prepare('UPDATE fixture_head SET n=?,hash=? WHERE id=1').run(n+1,digest(hash+body));
      if(proof){
        include(entry,body);
        db.prepare('INSERT OR REPLACE INTO fixture_accounts(owner,mac) VALUES(?,?)').run(owner,mac());
      }
    }
    return proof?{...result,version}:result;
  };
}

export function openFixture(resume){
  const {DatabaseSync}=process.getBuiltinModule('node:sqlite');
  const name=resume===undefined?'frontline-shop-test-'+randomUUID():resume;
  if(typeof name!=='string'||!/^frontline-shop-test-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(name))
    throw Error('Invalid fixture name');
  const dir=join(realpathSync(tmpdir()),name),file=join(dir,'fixture.sqlite');
  if(resume===undefined)mkdirSync(dir,{mode:0o700});
  const folder=lstatSync(dir);
  if(!folder.isDirectory()||folder.isSymbolicLink()||realpathSync(dir)!==dir)throw Error('Unsafe fixture folder');
  if(resume!==undefined){
    const stat=lstatSync(file);
    if(!stat.isFile()||stat.nlink!==1||stat.size===0||realpathSync(file)!==file)corrupt();
  }
  const db=new DatabaseSync(file,{allowExtension:false});
  let protectedLedger;
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const value=fn();db.exec('COMMIT');return value;}
    catch(error){db.exec('ROLLBACK');throw error;}
  }
  try{
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL; PRAGMA busy_timeout=2000');
    if(resume===undefined)transaction(()=>db.exec(`
      CREATE TABLE fixture_head(id INTEGER PRIMARY KEY CHECK(id=1),n INTEGER NOT NULL,hash TEXT NOT NULL);
      INSERT INTO fixture_head VALUES(1,0,'local-shop-v1');
      PRAGMA user_version=2;
      CREATE TABLE fixture_accounts(owner TEXT PRIMARY KEY,mac TEXT NOT NULL);
      CREATE TABLE fixture_log(n INTEGER PRIMARY KEY,body TEXT NOT NULL);`));
    const schema=db.prepare('PRAGMA user_version').get().user_version;
    protectedLedger=schema===2;
    if(![0,2].includes(schema)||protectedLedger!==!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='fixture_accounts'").get())corrupt();
    transaction(()=>replay(db));
  }catch(error){db.close();throw error;}
  return {name,close:()=>db.close(),execute(data){
    const {action,sku,request,receipt}=data;
    const key=action==='create'?randomBytes(16).toString('hex'):data.key;
    if(typeof key!=='string'||!/^[a-f0-9]{32}$/.test(key))throw Error('Invalid fixture key');
    // Never serialize arbitrary request bodies into the ledger.
    if(action==='checkout'&&!valid(request))throw Error('Invalid request');
    const entry={owner:digest(key),time:Date.now(),id:randomUUID(),action,
      ...(action==='checkout'?{sku,request}:action==='confirm'||action==='refund'?{sku,receipt}:{})};
    const result=transaction(()=>replay(db,key,protectedLedger,data.minimum)(entry));
    return action==='create'?{key}:result;
  }};
}

export function sandboxServer(fixture){
  const ledger=createSandbox(),sessions=new Map();
  const template=readFileSync(new URL('./shop-sandbox.html',import.meta.url),'utf8');
  const page=fixture?template.replace('The local server forgets every test order when stopped.',
    'This temporary test ledger survives restarts. Keep the test key to restore orders.'):template;
  const server=createServer(async(req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    if(req.headers.host!==host){res.writeHead(403);res.end();return;}
    const sku=req.url?.slice(1);
    if(req.method==='GET'&&Object.hasOwn(catalog,sku)){
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(page);return;
    }
    if(req.method!=='POST'||req.url!=='/sandbox'||req.headers.origin!=='http://'+host||
       req.headers['content-type']!=='application/json'){res.writeHead(403);res.end();return;}
    res.setHeader('Content-Type','application/json');
    try{
      let raw='';
      for await(const chunk of req){raw+=chunk;if(raw.length>2048)throw Error();}
      const data=JSON.parse(raw);
      if(fixture){res.end(JSON.stringify({...fixture.execute(data),catalog}));return;}
      if(data.action==='create'){
        const key=randomBytes(16).toString('hex');
        sessions.set(key,randomUUID());res.end(JSON.stringify({key}));return;
      }
      const owner=sessions.get(data.key);
      if(!owner)throw Error();
      res.end(JSON.stringify({...ledger.action(owner,data),catalog}));
    }catch{res.writeHead(400);res.end('{}');}
  });
  if(fixture)server.once('close',()=>fixture.close());
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args.length&&!(args.length===1&&args[0]==='--persist'||args.length===2&&args[0]==='--resume'))
    throw Error('Use --persist or --resume <fixture-name>');
  const fixture=args.length?openFixture(args[1]):undefined;
  if(fixture)console.log('To resume: node tools/shop-sandbox.mjs --resume '+fixture.name);
  sandboxServer(fixture).listen(4197,'127.0.0.1',()=>console.log('Local fixture only. Open http://127.0.0.1:4197/wildwood'));
}
