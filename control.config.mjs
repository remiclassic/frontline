import config from './vite.config.ts'
export default {...config,envDir:false,plugins:[...config.plugins,{name:'qa-procedural-only',enforce:'pre',transform(s,id){
 if(id.endsWith('/creatures/CharacterRig.ts')){
 if(!s.includes('if(allowRivet &&'))throw Error('guard missing')
 return s.replace('if(allowRivet &&','if(false && allowRivet &&')
 }
}}]}
