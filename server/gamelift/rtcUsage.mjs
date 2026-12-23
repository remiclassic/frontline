// Private worker API for the shared Cloudflare account. The meter, immutable
// reservation receipt and optional per-account TURN cooldown commit together.
import {createHash,timingSafeEqual} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

const GB=1e9,TURN=75000000,TRACK=360000,METER='rtc:meter:v1';
const month=t=>new Date(t).toISOString().slice(0,7);
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const hash=s=>createHash('sha256').update(s).digest();
const S=value=>({S:value}),N=value=>({N:String(value)});
const key=id=>({id:S(id)});
function check(b){if(!b)throw Error('Invalid RTC request or state');}
const response=(statusCode,data={})=>({statusCode,headers:{'content-type':'application/json','cache-control':'no-store'},body:JSON.stringify(data)});

function parse(m){
  if(m?.op==='status')return null;
  check(m?.op==='reserve');
  const {id,kind,player,session,region,tracks,heavy}=m;
  check([id,player,session].every(x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x))&&
    typeof region==='string'&&/^[a-z0-9-]{1,32}$/.test(region)&&typeof heavy==='boolean'&&
    (kind==='turn'?tracks===0:kind==='sfu'&&Number.isInteger(tracks)&&tracks>=1&&tracks<=4));
  return JSON.stringify({id,kind,player,session,region,tracks,heavy});
}
function read(row,now){
  const current=month(now);
  const d=row?JSON.parse(row.ledger.S):{month:current,start:now,media:0,relay:0,level:0,buckets:{},
    floor:10*GB,floorMonth:current};
  const revision=row?Number(row.revision.N):0;
  check(valid(revision)&&/^\d{4}-\d{2}$/.test(d.month)&&d.month<=current&&
    [d.start,d.media,d.relay,d.level].every(valid)&&d.buckets&&typeof d.buckets==='object');
  const mode=row?.mode?row.mode.S:'normal';
  check(['normal','off','stopSFU','stopTURN'].includes(mode));
  const report=row?.reportedMonth?.S===current?Number(row.reportedBytes.N):0;
  check(valid(report));
  const boundary=Date.parse(current+'-01T00:00:00Z');
  let carryMedia=0,carryRelay=0,active=0;
  for(const [end,[n,media]] of Object.entries(d.buckets)){
    check(valid(+end)&&valid(n)&&valid(media));
    if(+end>boundary){carryRelay+=n*TURN;carryMedia+=media;}
    if(+end>now)active+=n;
    else delete d.buckets[end];
  }
  if(d.month!==current)Object.assign(d,{month:current,start:now,media:carryMedia,relay:carryRelay,level:0});
  // The external pre-existing usage floor is additive. Never subtract an
  // operator-provided value on the basis of a delayed provider report.
  d.floor=Math.max(report,d.floorMonth===current?d.floor:0);d.floorMonth=current;
  check(valid(d.floor));
  function state(){
    const bytes=d.floor+d.media+d.relay+active*TURN;
    check(valid(bytes));
    for(const level of [500,700,800,900,950])if(bytes>=level*GB)d.level=Math.max(d.level,level);
    const off=mode==='off'||d.level>=950,stopTURN=mode==='stopTURN';
    return {month:current,revision,at:now,start:d.start,gb:bytes/GB,media:d.media/GB,relay:d.relay/GB,
      active,reported:d.floor/GB,level:d.level,off,stopTURN,turn:!off&&!stopTURN&&d.level<900,
      sfu:!off&&mode!=='stopSFU',granted:false,expiresIn:0};
  }
  function add(turn,amount,end){
    // Round UP to five-second buckets so the shared row stays bounded,
    // including when reservations overlap UTC rollover.
    const bucket=d.buckets[Math.ceil(end/5000)*5000]??=[0,0];
    if(turn){d.relay+=amount;bucket[0]++;active++;}
    else{d.media+=amount;bucket[1]+=amount;}
  }
  return {d,state,add,revision};
}

export function meter({table,get,write,clock=Date.now,backoff=i=>sleep(Math.random()*Math.min(55,2**i))}){
  check(typeof table==='string'&&table.length>0);
  return async m=>{
    const payload=parse(m),turn=m.kind==='turn';
    const receipt='rtc:grant:'+m.id;
    for(let attempt=0;attempt<10;attempt++){
      const row=await get(METER),now=clock();
      const {d,state,add,revision}=read(row,now);
      const s=state();
      if(!payload){
        if(!row){
          try{
            await write([{Put:{TableName:table,Item:{...key(METER),revision:N(0),ledger:S(JSON.stringify(d)),mode:S('normal')},
              ConditionExpression:'attribute_not_exists(id)'}}]);
          }catch(e){
            if(e.name!=='TransactionCanceledException'&&e.name!=='TransactionConflictException')throw e;
            continue;
          }
        }
        return s;
      }
      const allowed=turn?s.turn&&(!m.heavy||s.level<800):s.sfu&&(m.tracks===1||s.level<700);
      if(!allowed)return s;
      if(attempt){
        const old=await get(receipt);
        if(old){
          check(old.payload.S===payload);
          const ttl=Number(old.until.N)-now;
          return {...s,granted:ttl>0,expiresIn:Math.max(0,ttl)};
        }
      }
      const amount=turn?TURN:m.tracks*TRACK;
      if(s.gb*GB+(turn?2:1)*amount>=(turn?900:950)*GB)return s;
      const end=now+(turn?310000:30000);
      add(turn,amount,end);
      const next=state();
      const values={':d':S(JSON.stringify(d)),':next':N(revision+1)};
      let condition='attribute_not_exists(id)';
      if(row){
        condition='revision = :prior';values[':prior']=N(revision);
        for(const name of ['mode','reportedMonth','reportedBytes']){
          if(row[name]){condition+=' AND #'+name+' = :'+name;values[':'+name]=row[name];}
          else condition+=' AND attribute_not_exists(#'+name+')';
        }
      }
      const items=[
        {Update:{TableName:table,Key:key(METER),UpdateExpression:'SET ledger = :d, revision = :next',
          ConditionExpression:condition,ExpressionAttributeValues:values,
          ...(row?{ExpressionAttributeNames:{'#mode':'mode','#reportedMonth':'reportedMonth','#reportedBytes':'reportedBytes'}}:{})}},
        {Put:{TableName:table,Item:{...key(receipt),payload:S(payload),until:N(end),at:N(now),bytes:N(amount),
          expiresAt:N(Math.ceil(end/1000)+86400*35)},ConditionExpression:'attribute_not_exists(id)'}}
      ];
      if(turn)items.push({Put:{TableName:table,Item:{...key('rtc:turn:'+m.player),retryAt:N(now+240000),
        expiresAt:N(Math.ceil(end/1000))},ConditionExpression:'attribute_not_exists(id) OR retryAt <= :now',
        ExpressionAttributeValues:{':now':N(now)}}});
      try{
        await write(items);
        return {...next,granted:true,expiresIn:end-now,revision:revision+1};
      }catch(e){
        if(e.name!=='TransactionCanceledException'&&e.name!=='TransactionConflictException')throw e;
        if(e.CancellationReasons?.[2]?.Code==='ConditionalCheckFailed'&&e.CancellationReasons?.[1]?.Code!=='ConditionalCheckFailed')return s;
        await backoff(attempt);
      }
    }
    throw Error('Meter busy');
  };
}

export function route(secret,transact){
  return async event=>{
    if(event.requestContext?.http?.method!=='POST'||!['/v1/rtc','/qa/v1/rtc'].includes(event.rawPath))return response(404);
    if(typeof secret!=='string'||secret.length<32||!timingSafeEqual(hash(event.headers?.authorization??event.headers?.Authorization??''),hash('Bearer '+secret)))return response(403);
    let m;
    try{
      check(typeof event.body==='string'&&event.body.length<=4096);
      m=JSON.parse(event.isBase64Encoded?Buffer.from(event.body,'base64').toString():event.body);parse(m);
    }catch{return response(400);}
    try{return response(200,await transact(m));}catch{return response(503);}
  };
}

let store;
async function dynamo(){
  const {DynamoDBClient,GetItemCommand,TransactWriteItemsCommand}=await import('@aws-sdk/client-dynamodb');
  const client=new DynamoDBClient({maxAttempts:2}),table=process.env.RTC_TABLE;
  return meter({table,get:async id=>(await client.send(new GetItemCommand({TableName:table,Key:key(id),ConsistentRead:true}))).Item,
    write:items=>client.send(new TransactWriteItemsCommand({TransactItems:items}))});
}
export async function handler(event){
  try{
    const {config}=await import('./config.mjs');
    const {CF_USAGE_KEY}=await config();
    return await route(CF_USAGE_KEY,await (store??=dynamo()))(event);
  }catch{return response(503);}
}
