import {it,expect} from 'vitest'
import {register,saveIdentity,loadIdentity,captainSlots,captainKey,features,type Identity} from '../src/core/Captain'
import {slotStore} from '../src/core/CaptainStorage'

it('rejects invalid Captain options without replacing a valid slot or exposing a corrupt neighbour',()=>{
 const data=new Map<string,string>()
 const db:Storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,
 getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)},clear:()=>data.clear()}
 const first=register({name:'Fern',species:'fox',coat:'natural',silk:'pine'})
 const second=register({name:'Willow',species:'otter',coat:'natural',silk:'pine',eyewear:'round'})
 const slot=slotStore(db,second.captainId!)
 expect(saveIdentity(first,db)).toBe(true)
 expect(saveIdentity(second,slot)).toBe(true)
 const raw=slot.getItem(captainKey)
 for(const key of Object.keys(features)){
  const bad={...second.captain,[key]:'invalid-picker-option'}
  for(const value of [{...second,captain:bad},{...second,presets:[bad]}]){
   expect(saveIdentity(value as Identity,slot),key).toBe(false)
   expect(slot.getItem(captainKey)).toBe(raw)
   expect(loadIdentity(slot)).toEqual(second)
  }
 }
 for(const broken of ['{',JSON.stringify({...second,presets:[{...second.captain,eyewear:'broken'}]}),JSON.stringify(first)]){
  slot.setItem(captainKey,broken)
  expect(captainSlots(db)).toEqual([{id:'',identity:first}])
  expect(slot.getItem(captainKey)).toBe(broken)
 }
 expect(loadIdentity(db)).toEqual(first)
})
