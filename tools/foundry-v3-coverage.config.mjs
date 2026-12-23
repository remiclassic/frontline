import {readFileSync} from 'node:fs';
const v2=process.env.FOUNDRY_PASS==='v2';
export default {cacheDir:'node_modules/.v3-coverage-'+process.env.FOUNDRY_PASS,test:{fsModuleCache:false,include:['tools/foundry-v3-coverage.ts']},plugins:[{
 name:'original-foundry',enforce:'pre',load(id){
  if(/\/warcamp\/(Foundry|FoundryForge)\.ts$/.test(id))
    return readFileSync(v2?'docs/warcamp/foundry/v3/v2/'+id.split('/').pop()+'.txt':id,'utf8');
 }
}]}

