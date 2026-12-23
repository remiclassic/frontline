// Compiled in memory only by the authorized hosted test. No provisioning or
// administrative access. Browser contexts are new and discarded after each run.
import {cloud,history} from '../src/core/Cloud';
import {heads} from '../src/core/CloudHandoff';

async function qaSeed({account}:{account:{email:string,password:string}}){
  if(!/^frontline-qa-[0-9a-f]{32}@example\.invalid$/.test(account.email))throw Error('QA accounts only');
  const {data,error}=await cloud.auth.signInWithPassword(account);
  if(error||data.user?.app_metadata.qa!=='frontline-v51')throw Error('Expected QA user');
  const rows=heads(await history(data.user.id));
  return {count:rows.length,revision:rows[0]?.revision};
}
Object.assign(window,{qaSeed});
