import {SSMClient,GetParameterCommand} from '@aws-sdk/client-ssm';
const ssm=new SSMClient({});
let cache,expires=0;
export async function config(){
 if(cache&&Date.now()<expires)return cache;
 const r=await ssm.send(new GetParameterCommand({Name:'/frontline/live/config',WithDecryption:true}));
 const {CF_USAGE_KEY}=JSON.parse(r.Parameter.Value);
 if(!CF_USAGE_KEY||CF_USAGE_KEY.length<32)throw Error('Meter unavailable');
 cache={CF_USAGE_KEY};expires=Date.now()+60000;
 return cache;
}
export {config as getConfig};
