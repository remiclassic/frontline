import {test,expect} from 'vitest';
import {historyFor,type Result} from '../src/warcamp/MatchHistory';
test('official display history isolates captains, deduplicates reconnects and drops the oldest rows',()=>{
 const db=new Map<string,string>();
 const storage={getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v)}};
 const a={owner:'a',source:'x'};
 const result=(id:number):Result=>({round:String(id),mode:'duel',map:'Valley',result:'Win',at:id});
 for(let i=1;i<=32;i++)historyFor(storage,a,result(i));
 const rows=historyFor(storage,a,result(31));
 expect(rows.length).toBe(30);expect(rows[0].at).toBe(32);expect(rows.at(-1)?.at).toBe(3);
 expect(historyFor(storage,{...a,source:'y'})).toEqual([]);
 expect(historyFor(storage,{...a,owner:'b'})).toEqual([]);
 expect(historyFor({getItem:()=>'{',setItem(){throw Error()}},a,result(1))).toEqual([result(1)]);
});
