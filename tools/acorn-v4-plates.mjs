import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {names} from './acorn-v4-props.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const label=process.argv[2]||'Draft';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 await page.route('http://kit/**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1);
  if(file==='')return route.fulfill({contentType:'text/html',body:'<body></body>'});
  if(!['three.module.js','three.core.js','ironwild-artisan.webp','ironwild-trim-v7.png','ironwild-v6.png'].includes(file))return route.abort();
  return route.fulfill({path:(file.endsWith('js')?'node_modules/three/build/':'src/warcamp/')+file});
 });
 await page.goto('http://kit/');
 const results=await page.evaluate(async({sets,names})=>{
  const T=await import('/three.module.js');
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(430,350);
  const tex=await Promise.all(['ironwild-trim-v7.png','ironwild-artisan.webp','ironwild-v6.png'].map(f=>new T.TextureLoader().loadAsync(f)));
  for(const t of tex.slice(0,2))t.colorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
  const key=new T.DirectionalLight(0xffffff,2.25),fill=new T.HemisphereLight(0xffffff,0x999999,1.59);
  key.position.set(-3,6,4);scene.add(key,fill);scene.background=new T.Color(0x454452);
  const results=[];
  for(let i=0;i<names.length;i++){
   const canvas=document.createElement('canvas');canvas.width=1290;canvas.height=840;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#151623';ctx.fillRect(0,0,1290,840);
   ctx.fillStyle='#ffe0ac';ctx.font='600 22px Segoe UI';
   ctx.fillText(names[i].toUpperCase()+'    /    V3',18,34);ctx.fillText('V4',18,430);
   ['Neutral','Clay','Painted'].forEach((v,j)=>ctx.fillText(v,430*j+260,34));
   const pair=sets.map(s=>s[i]).map(d=>{
    const g=new T.BufferGeometry();
    for(const [name,field,size] of [['position','p',3],['normal','n',3],['color','c',3],['uv','uv',2],['cut','trim',2]])g.setAttribute(name,new T.Float32BufferAttribute(d[field],size));
    g.center();g.computeBoundingBox();return g;
   });
   camera.position.set(i===0?6:3,i===0?10:2.8,10);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   let radius=0;
   for(const g of pair){
    const attr=g.attributes.position,v=new T.Vector3();
    for(let k=0;k<attr.count;k++){
     v.fromBufferAttribute(attr,k).applyMatrix4(camera.matrixWorldInverse);
     radius=Math.max(radius,Math.abs(v.x)*350/430,Math.abs(v.y));
    }
   }
   camera.top=radius*1.09;camera.bottom=-camera.top;camera.right=camera.top*430/350;camera.left=-camera.right;camera.updateProjectionMatrix();
   for(let j=0;j<2;j++)for(let mode=0;mode<3;mode++){
    const painted=mode===2;
    const mat=new T.MeshStandardMaterial({vertexColors:mode!==1,color:mode===1?0xb7b7b7:0xffffff,side:T.DoubleSide,roughness:.79});
    if(painted){
     mat.onBeforeCompile=s=>{
      s.uniforms.sheet={value:tex[j]};s.uniforms.wash={value:tex[2]};
      s.vertexShader='attribute vec2 cut;varying vec2 panel,baseUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=cut;baseUV=uv;');
      s.fragmentShader='uniform sampler2D sheet,wash;varying vec2 panel,baseUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 p=texture2D(wash,baseUV).rgb;
       float right=step(.5,baseUV.x),top=step(.5,baseUV.y);
       float center=mix(mix(.291,.625,right),mix(.635,.487,right),top);
       float tone=mix(p.g,p.r,abs(top-right));
       if(baseUV.x>.006)diffuseColor.rgb*=clamp((tone-center)*2.26+1.064,.53,1.69);
       vec3 brush=texture2D(sheet,panel).rgb;
       if(panel.y>.014)diffuseColor.rgb=`+(j?'mix(diffuseColor.rgb,panel.x<.25&&panel.y<.333?diffuseColor.rgb*(dot(brush,vec3(.31,.56,.13))*.7+.66):brush*.61+diffuseColor.rgb*.48,.65);':'mix(diffuseColor.rgb,mix(brush,vec3(dot(brush,vec3(.31,.56,.13))),.28)*vec3(.87,1.02,.87)*.83+diffuseColor.rgb*.36,.62);'));
     };
    }
    const mesh=new T.Mesh(pair[j],mat);scene.add(mesh);r.render(scene,camera);
    ctx.drawImage(r.domElement,430*mode,52+396*j,428,350);scene.remove(mesh);mat.dispose();
   }
   pair.forEach(g=>g.dispose());
   results.push(canvas.toDataURL('image/jpeg',.96).split(',')[1]);
  }
  r.dispose();return results;
 },{sets:['Before',label].map(k=>JSON.parse(readFileSync('tmp/'+k+'-assets.json','utf8'))),names});
 results.forEach((data,i)=>writeFileSync('docs/warcamp/acorn/v4/'+label+'-'+names[i]+'.jpg',Buffer.from(data,'base64')));
}finally{await browser.close()}
