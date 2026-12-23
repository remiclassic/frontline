import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
// Only this loopback review server transforms modules. No production imports.
const server=await createServer({configFile:'tools/crown-vite.mjs',server:{host:'127.0.0.1',port:5796,strictPort:true,watch:null},plugins:[{
 name:'warcamp-tree-review',enforce:'pre',load(id){
 if(!/\/src\/(world\/(WorldBuilder|Colliders)|warcamp\/(Walker|Settlement))\.ts$/.test(id))return
 let s=readFileSync(id,'utf8')
 function swap(a,b){if(s.split(a).length!==2)throw Error('Review hook changed: '+a);s=s.replace(a,b)}
 if(id.endsWith('/WorldBuilder.ts')){
  s="import {fitMaples} from '/tools/warcamp-trees.js';\n"+s
  swap('const specimen=maple?', 'if(maple)fitMaples(this.col,mats);const specimen=maple?')
 }else if(id.endsWith('/Colliders.ts')){
  swap('clear() { this.onChange', 'clear() { this.mapleGrid=undefined;this.mapleFit=undefined;this.mapleBlocked=undefined;this.onChange')
 }else{
  swap('let floor = this.floor(y);',`let floor = this.floor(y);
    // Check the destination height as well as the departure height on slopes.
    if(game.col.mapleFit && game.col.mapleFit(this,x,z,floor)){
      floor=this.floor(y);
      if(game.col.mapleBlocked(this,floor)){this.x=x;this.z=z;floor=this.floor(y)}
    }`)
 }
 return s
 }}]})
await server.listen()
server.printUrls()

