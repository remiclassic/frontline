import config from './vite.config.ts'
export default {...config,envDir:false,plugins:[...config.plugins,{name:'qa-reinstate-frustum',enforce:'pre',transform(s,id){
 if(id.endsWith('/render/Renderer.ts')){
 const anchor='// Compile the final cel materials even after the normal 12-object frame budget.'
 if(!s.includes(anchor))throw Error('missing anchor')
 return s.replace(anchor,`if(parallel&&this.backend==='WebGL 2')for(const [object,,culled] of changed){
   if(!object.userData.rivetPart)object.frustumCulled=culled
 }
 `+anchor)
 }
}}]}
