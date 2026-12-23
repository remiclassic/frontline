import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
for(const size of [2048,1024]){
 const v8=process.argv.includes("--v8")
 const v5=v8||process.argv.includes('--v5')
 const v4=process.argv.includes('--v4')||v5
 const result=await page.evaluate(({size,v4,v5,v8})=>{
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d')
 c.scale(size/1024,size/1024)
 let seed=552
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function ink(path,color,w=0){
 const d=new Path2D(path)
 if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke(d)}
 else{c.fillStyle=color;c.fill(d)}
 }
 // Width, tip bend, sinus depth, lobe count, asymmetry.
 const forms=v5?[[95,-15,.66,3,9],[69,11,.87,2,-5],[91,23,.72,3,-6],[99,-8,.81,4,7],[72,-18,.74,3,4],[81,8,.63,4,-4],[90,27,.84,2,8],[96,-24,.69,3,-11],[78,9,.86,4,5],[85,1,.73,3,-9]]:[[91,-9,.78,3,5],[75,19,.83,4,-8],[97,7,.67,3,-3],[89,26,.9,2,13],[99,-17,.8,3,-11],[68,-21,.76,4,8],[87,9,.62,4,6],[98,2,.89,3,14],[81,-14,.84,2,-14],[94,17,.72,3,7]]
 function leaf(x,y,rotation,s,id,tone=1){
 const [w,b,d,n,asym]=forms[id%10]
 c.save();c.translate(x,y);c.rotate(rotation);c.scale(s,s)
 const tip=b*(v5?1.14:.74)
 const axis='M0 0 Q'+(-b*.63)+' 92 '+tip+' 224'
 for(const sign of [-1,1]){
 let path='M0 0'
 for(let i=0;i<n;i++){
 const t=i/n,v=154/n,Y=9+i*v+asym*sign,X=sign*w*(.81+.19*Math.sin(3.1*t+.36))+b*(t-.4)
 if(v5){
 const end=X*(.94-.23*t)
 path+=' Q'+(end*.58)+' '+(Y-7)+' '+(end*.9)+' '+(Y+v*.24)+' Q'+(end*1.11)+' '+(Y+v*.58)+' '+end+' '+(Y+v*.94)+' L'+(end*d)+' '+(Y+v*.76)
 }else path+=' Q'+(X*.92)+' '+(Y-4)+' '+X+' '+(Y+.66*v)+' L'+(X*d)+' '+(Y+.57*v)+' L'+(X*.86)+' '+(Y+v)
 }
 path+=' Q'+(sign*w*.52)+' 184 '+tip+' 224 Q'+(-b*.63)+' 92 0 0'
 const g=c.createLinearGradient(0,0,sign*45,216)
 g.addColorStop(0,'#324b43');g.addColorStop(.36,sign<0?'#bac78b':'#8ca779')
 g.addColorStop(.72,sign<0?'#dae79d':'#b2c987');g.addColorStop(1,'#ffedab')
 ink(path,'#263c31aa',6);ink(path,g)
 c.save();c.clip(new Path2D(path))
 if(tone<1)ink(path,'rgba(10,39,37,'+(1-tone)+')')
 for(let i=0;i<n;i++){
 const y=12+i*141/n
 ink('M0 '+y+' q'+sign*w*.36+' 32 '+sign*w*.93+' 44','#f4f8bf69',2.4)
 ink('M0 '+y+' l'+sign*w+' 44 -22 0 Z','#193e3928')
 }
 ink(path,sign<0?'#fff7b2b8':'#f3f9c951',5)
 c.restore()
 }
 ink(axis,'#fbf6b6aa',3.5)
 c.restore()
 }
 for(let k=0;k<16;k++){
 c.save();c.translate(k%4*256,Math.floor(k/4)*256)
 c.beginPath();c.rect(0,0,256,256);c.clip()
 if(v8&&k<5){
 // Solid UV islands for the modelled lobes. Edge paint tracks the mesh
 // boundary, including the narrow notches and taper at the midrib.
 const g=c.createLinearGradient(0,0,0,256)
 for(const [t,color] of [[0,'#597264'],[.34,'#98b592'],[.72,'#c8daab'],[1,'#ffef9d']])g.addColorStop(t,color)
 c.fillStyle=g;c.fillRect(0,0,256,256)
 c.fillStyle='#2e604331';c.fillRect(128,0,128,256)
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   const y=j*40+5
   ink('M128 '+y+' q'+s*33+' 32 '+s*124+' 56 l0 18 Z','#30523924')
   ink('M128 '+y+' q'+s*25+' 23 '+s*122+' 56','#ffffbd77',2.4)
  }
  for(let j=0;j<38;j++){
   const x=128+s*(6+118*rand()),y=256*rand()
   ink('M'+x+' '+y+' l'+s*(14+rand()*35)+' 24 -'+(1+rand()*5)+' -4 Z',j%3?'#fff1aa28':'#24584c22')
  }
  ink('M'+(128+s*121)+' 0 v256',s<0?'#fff4a4a0':'#f7eb9f70',6)
 }
 ink('M128 0 Q122 102 128 256','#ffffc485',3)
 }else if(v5&&k>=10&&k<14){
 const axis=[-.09,.13,-.025,.052][k-10]
 ink('M126 5 Q142 96 121 206','#49634b',6)
 // Each fan has a terminal blade, a pair of lateral branches and a shorter flush.
 const spray=[
 [[126,119,.06,.565],[92,97,.51,.54],[158,89,-.48,.57],[106,65,.87,.48],[142,58,-.89,.47],[122,48,.16,.55],[130,17,-.29,.43]],
 [[131,109,-.18,.606],[108,94,.69,.62],[148,71,-.68,.56],[117,73,.19,.5],[120,49,.94,.5],[139,33,-.42,.44],[125,20,.35,.4]],
 [[128,118,.1,.56],[102,102,.51,.56],[152,95,-.56,.56],[110,60,.61,.5],[151,54,-.59,.47],[126,23,-.04,.57]],
 [[136,106,-.17,.56],[126,98,.34,.62],[91,83,.71,.48],[166,78,-.58,.46],[126,68,.03,.52],[112,35,.57,.46],[137,26,-.6,.47],[123,17,.09,.4]]
 ][k-10]
 spray.forEach(([x,y,a,s],i)=>leaf(x,y,a+axis,s,(i*3+k)%10,.68+.3*i/spray.length))
 }else if(v4&&k>=10&&k<14){
 // Four continuous mantle panels. The opaque shoulder and the lower
 // staggered blades use one UV island without an extra backing card.
 c.fillStyle='#6f8969';c.fillRect(0,0,256,153)
 const slope=(k-11.5)*.077
 for(const [row,y] of [116,71,28,-13,-58].entries()){
  for(let j=-1;j<5;j++){
   const x=j*68+26+(row%2)*31
   leaf(x,y+rand()*16,slope+(rand()-.5)*.58,.39+.17*rand(),Math.floor(rand()*10),.75+.24*rand())
  }
 }
 }else if(k<10)leaf(128,14,0,1,k)
 else if(k<14){
 const tilt=(k-11.5)*.07
 for(const [x,y,a,s,t] of [[119,93,.96,.54,.64],[149,88,-.86,.53,.56],[100,115,.5,.56,.85],[153,105,-.43,.59,.84],[123,111,.02,.59,1],[114,66,.78,.52,.81],[132,62,-.76,.51,.83],[128,43,.13,.53,.95],[130,16,-.37,.39,1]]){
 leaf(x,y,a+tilt,s,Math.floor(rand()*10),t)
 }
 }else{
 c.fillStyle='#855039';c.fillRect(0,0,256,256)
 for(let i=-1;i<11;i++){
 const x=i*27+rand()*10,y=rand()*100-54
 c.save();c.translate(x,y)
 const wave=rand()*(v5?82:48)-(v5?41:24)
 const d='M0 -80 Q'+wave+' 12 0 79 T-2 194 T8 330'
 ink(d,'#43263699',22);ink(d,'#291c26',5)
 c.translate(9,0);ink(d,'#da89557f',11)
 c.translate(-5,0);ink(d,'#ffbf6ab0',2)
 for(let j=0;j<14;j++){
 const a=rand()*24-10,h=rand()*330-36
 ink('M'+a+' '+h+' q'+(rand()*16-8)+' 15 -5 39 l8 -20 Z',['#e492533d','#2b1b285f','#d7c2a444','#803c2b9a'][j%4])
 }
 c.restore()
 }
 for(const [x,y,r] of [[72,66,1],[174,172,.72]]){
 c.save();c.translate(x,y);c.scale(r,r);c.rotate(.23)
 for(const [col,w] of [['#e79b5b',22],['#4b2930',17],['#b45e36',11],['#341d2b',6]]){
 ink('M0 -50 Q-2 -23 -13 -8 Q-22 19 0 27 Q19 21 14 -6 Q1 -26 0 -50',col,w*.31)
 }
 c.restore()
 }
 if(v4)for(let n=0;n<72;n++){
 const x=rand()*256,y=rand()*300-20
 const w=.6+rand()*1.4
 ink('M'+x+' '+y+' q-8 -15 2 -35 t3 -27',n%3?'#351f3273':'#f5c08788',w)
 if(n%4===0)ink('M'+x+' '+y+' l-4 -9 5 -12 -2 11 Z','#e2a97670')
 }
 if(v5){
 for(const [x,y] of [[13,115],[115,241],[228,56]]){
 c.save();c.translate(x,y);c.rotate(-.15)
 ink('M-15 -65 Q10 -36 -5 -12 T11 42 L9 15 Q-6 7 0 -15 T-15 -65','#4a2733b8')
 ink('M-15 -65 Q10 -36 -5 -12 T11 42','#e3ab69ad',2)
 c.restore()
 }
 }
 if(k===15)for(let i=0;i<780;i++){
 const x=rand()*256,y=rand()*250
 if(y<104+43*sinus(x)+39*rand()){
 c.fillStyle=['#314337','#536729','#88a031','#bdbe4a'][i%4];c.fillRect(x,y,3+7*rand(),rand()*6)
 }
 }
 }
 c.restore()
 }
 function sinus(x){return Math.sin(x*.079)}
 return canvas.toDataURL('image/webp',.96).split(',')[1]
 },{size,v4,v5,v8})
 writeFileSync('src/world/'+(v8?'oak8-':v5?'oak5-':v4?'oak4-':'ironwood-')+size+'.webp',Buffer.from(result,'base64'))
}
}finally{await browser.close()}
