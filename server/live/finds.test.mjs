import test from 'node:test';
import assert from 'node:assert/strict';
import {appearance,publicFinds} from './communityProtocol.mjs';

test('peer profiles and community tickets carry only public worn gear',()=>{
  const captain={name:'Cross',species:'fox',coat:'natural',silk:'pine'};
  assert.deepEqual(appearance({...captain,owned:['mask']}),captain);
  for(const finds of [
    ['key','mouse','fang','anchor','mask','tags','cape','raven','pauldron','sabre'],
    ['moth','kettle','casing']
  ])assert.deepEqual(appearance({...captain,finds,private:true}),{...captain,finds});
});

test('invalid, oversized or conflicting gear is omitted',()=>{
  for(const ids of [[],undefined,'mask',{},['moth','raven'],['kettle','pauldron'],['sabre','casing'],
    ['raven','raven'],['key',{}],Array(11).fill('key'),['unknown']])
    assert.equal(publicFinds(ids),undefined);
});
