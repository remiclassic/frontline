import {test,expect} from 'vitest';
import {rankHosts,type Listing} from '../src/warcamp/Community';
test('open seats before ping, unknown hosts by population, recents by visit',()=>{
 const servers=['busy','far','near','empty','half'].map((id,i)=>({id,name:id,endpoint:id,players:[8,6,1,0,4][i],capacity:8,phase:'queue'} as Listing));
 const latency=new Map([['busy',4],['near',20],['far',100]]);
 expect(rankHosts(servers,latency).map(s=>s.id)).toEqual(['near','far','half','empty','busy']);
 expect(rankHosts(servers.slice(0,2),latency,['far','busy'])[0].id).toBe('far');
 expect(servers[0].id).toBe('busy');
});
