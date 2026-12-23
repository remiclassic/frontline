// Isolated browser sessions. Vite builds the real panel and simulation worker
// in memory. Only the account fixtures and camp admission are synthetic.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocketServer} from 'ws';
import {build} from 'vite';
import assert from 'node:assert/strict';
import {createPeers} from './peers.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const bundle=await build({configFile:false,publicDir:false,logLevel:'error',build:{write:false,
  minify:false,rollupOptions:{input:'src/warcamp/PeerPanel.ts',preserveEntrySignatures:'strict'}}});
const output=(bundle[0]??bundle).output;
const files=new Map(output.map(asset=>['/'+asset.fileName,asset.code??asset.source]));
const entry='/'+output.find(asset=>asset.isEntry).fileName;
const http=createServer((req,res)=>{
  if(req.url==='/')return res.end('<!DOCTYPE html><details></details>');
  if(!files.has(req.url)){res.statusCode=404;return res.end();}
  res.setHeader('Content-Type','text/javascript');res.end(files.get(req.url));
});
const wss=new WebSocketServer({server:http});
const sessions=new Map(),camp={phase:'camp',players:new Set()};
const service=createPeers({sessions,noStun:true,social:{communicate:()=>true,friends:()=>false},
  send:(p,m)=>{if(p.ws.readyState===1)p.ws.send(JSON.stringify(m));},
  turn:async()=>{throw Error('No relay permitted in this fixture')}});
wss.on('connection',(ws,req)=>{
  const id=req.url.slice(1),owner='fixture-'+id;
  const p={id,owner,source:id,peerClient:true,peerDirectory:true,room:camp,ws,
    captain:{name:'Tester '+id,species:'fox',coat:'natural',silk:'pine'}};
  sessions.set(owner,p);camp.players.add(p);
  ws.on('message',buf=>void service.command(p,JSON.parse(buf)));
  ws.on('close',()=>{service.leave(p);camp.players.delete(p);if(sessions.get(owner)===p)sessions.delete(owner);});
});
await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+http.address().port;
let browser;
const pages=[],errors=[];
async function client(id,invite=''){
  const page=await browser.newPage({viewport:{width:780,height:640}});
  pages.push(page);page.setDefaultTimeout(35000);
  page.on('pageerror',e=>{errors.push(e.message);console.log('client error',id,e.message.slice(0,120));});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/'+invite);
  await page.evaluate(async({entry,id})=>{
    const {PeerPanel}=await import(entry);
    window.tick=0;window.reason='';
    const socket=new WebSocket('ws://'+location.host+'/'+id);
    const root=document.querySelector('details');
    window.panel=new PeerPanel(root,m=>socket.send(JSON.stringify(m)),()=>{},
      m=>{window.tick=m.tick;window.mine=m.players.find(p=>p[0]===panel.room.me)?.[10];window.seats=m.players;},
      message=>window.reason=message,()=>{});
    socket.onmessage=e=>panel.receive(JSON.parse(e.data));
    await new Promise(resolve=>socket.onopen=resolve);
    panel.enabled=true;panel.directory(true);root.open=true;
    setInterval(()=>{if(panel.room?.playing)panel.input([1,0,1,-Math.PI/2,0,0,0,0]);},65);
  },{entry,id});
  return page;
}
async function enter(page){
  await page.getByLabel('Room password').fill('fixture-secret');
  await page.locator('[data-peer=direct]').check();
  await page.locator('[data-peer=join]').click();
  await page.waitForFunction(()=>panel.room);
}
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  const [a,b,c]=await Promise.all(['A','B','C'].map(id=>client(id)));
  await a.getByLabel('Room visibility').selectOption('public');
  await a.getByLabel('Room password').fill('fixture-secret');
  await a.locator('[data-peer=direct]').check();
  await a.locator('[data-peer=late]').check();
  if(process.env.PEER_ACTIVITY)await a.getByLabel('Practice activity').selectOption(process.env.PEER_ACTIVITY);
  else await a.getByLabel('Score limit').selectOption('40');
  if(process.env.PEER_MAP)await a.getByLabel('Practice map').selectOption(process.env.PEER_MAP);
  await a.locator('[data-peer=host]').click();
  await a.waitForFunction(()=>panel.room);
  const hosted=await a.evaluate(()=>({map:panel.room.map,activity:panel.room.activity,goal:panel.room.goal}));
  assert.equal(hosted.activity,process.env.PEER_ACTIVITY?.replace(/^campaign:(.+)$/,'route:$1:0')??'duel');
  if(process.env.PEER_MAP)assert.equal(hosted.map,process.env.PEER_MAP);
  if(!process.env.PEER_ACTIVITY)assert.equal(hosted.goal,40);
  const code=await a.evaluate(()=>panel.room.code);
  await b.locator('[data-peer=list]').click();
  await b.locator('[data-peer=results] button').click();
  assert.ok(await b.evaluate(()=>panel.listings.length===1&&panel.listings[0].locked&&!('code' in panel.listings[0])));
  await enter(b);
  await a.locator('[data-peer=start]').click();
  await b.waitForFunction(()=>tick>=70);
  if(hosted.activity.startsWith('versus:')){
    const groups=await b.evaluate(()=>panel.room.players.map(q=>{
      const row=seats.find(p=>p[0]===q.id);
      return [row?.[4],row?.[10],q.connected];
    }));
    assert.deepEqual(groups.map(g=>g[0]),[0,0,1,1]);
    assert.ok(groups.filter(g=>!g[2]).every(g=>g[1]==='dead'));
  }
  const started=await a.evaluate(()=>tick);
  await c.locator('[data-peer=list]').click();
  await c.locator('[data-peer=results] button').filter({hasText:'In progress'}).click();
  await enter(c);
  await c.waitForFunction(start=>tick>=start+24&&mine==='alive',started);
  const seat=await c.evaluate(()=>panel.room.me);
  const last=await a.evaluate(()=>tick);
  await a.close();
  await b.waitForFunction(t=>tick>t+35&&panel.room.me===panel.room.host,last);
  await c.waitForFunction(t=>tick>t+35,last);
  await c.close();
  const d=await client('C','#practice='+code);
  assert.equal(await d.getByLabel('Practice code').inputValue(),code);
  await enter(d);
  await d.waitForFunction(t=>tick>t+70,last);
  assert.equal(await d.evaluate(()=>panel.room.me),seat);
  assert.deepEqual(errors,[]);
  console.log('PASS public browser discovery, password, late seat, migration, invite reconnection.',hosted,'Ticks',started,last,await d.evaluate(()=>tick));
}catch(e){
  for(const p of pages)if(!p.isClosed())console.log(await p.evaluate(()=>({status:document.querySelector('output')?.textContent,
    tick:window.tick,reason:window.reason,mine:window.mine})).catch(()=>null));
  throw e;
}finally{
  await browser?.close();service.dispose();wss.close();http.close();
}
