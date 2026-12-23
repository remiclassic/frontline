import {writeFileSync} from 'node:fs';
export const names=['Shingles','Post','Ashlar','Acorn','Ferrule','Lamp','Canopy','Cask','Planter','Hearth','Supper'];
export function instrument(code){
 const markers=[
 ['acornRoof(kit','const cross='],
 ['b(s*u,2.364','for(let j=0;j<2;j++)stone(s*u'],
 ['for(let j=0;j<2;j++)stone(s*u','for(const h of [1.087'],
 ['const seal=','const board='],
 ['for(const h of [1.087','b(s*u,3.999'],
 ['const lamp=a.vertexCount','tier(lamp'],
 ['const awning=','tier(awning'],
 ['const keg=','tier(keg'],
 ['const bloom=','tier(bloom'],
 ['const fireStart=','const notices='],
 ['const seat=supper','const meal=']];
 for(const [i,[start,end]] of markers.entries()){
   const p=code.indexOf(start),q=code.indexOf(end,p);
   if(p<0||q<0)throw Error(start);
   code=code.slice(0,p)+'const take'+i+'=a.vertexCount;'+code.slice(p,q)+'ranges['+i+']??=[take'+i+',a.vertexCount];'+code.slice(q);
 }
 return code.replace('const kit=','const ranges:number[][]=[];const kit=').replace('place(start,p.x',`
 if(!w.miniature)(globalThis as any).__studies=ranges.map(([first,end],index)=>{
 const data:any={p:[],n:[],c:[],uv:[],trim:[]};
 for(let i=first;i<end;i+=3){
   const x=Math.abs(a.pos[i*3]),y=a.pos[i*3+1],z=a.pos[i*3+2];
   if(index===0&&!(a as any).selected?.has(i)||index===9&&!(a as any).lower?.has(i)||index===4&&y<2)continue;
   for(const [key,src,stride] of [['p',a.pos,3],['n',a.nor,3],['c',a.col,3],['uv',(a as any).tex,2],['trim',(a as any).trim,2]] as const)
     data[key].push(...src.slice(i*stride,(i+3)*stride).map(v=>+v.toFixed(5)));
 }
 return data;
 });
 place(start,p.x`);
}
export async function propSheet(page,out,pass){
 const data=await page.evaluate(()=>JSON.stringify(window.__studies));
 writeFileSync('tmp/'+pass+'-assets.json',data);
}
