// Retain the approved alpha channel, cutouts and UV layout.
export async function paintAtlas(){
 const img=new Image()
 img.src='/src/world/oak8-2048.webp'
 await img.decode()
 const surface=document.createElement('canvas')
 surface.width=surface.height=2048
 const c=surface.getContext('2d')
 c.drawImage(img,0,0)
 const initial=c.getImageData(0,0,2048,2048).data
 c.globalCompositeOperation='source-atop'
 let seed=1829
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function ink(d,fill){c.fillStyle=fill;c.fill(new Path2D(d))}
 for(let k=0;k<16;k++){
  c.save();c.translate(k%4*512,Math.floor(k/4)*512);c.scale(2,2)
  c.beginPath();c.rect(0,0,256,256);c.clip()
  if(k<5){
   // Unequal warm rim strokes taper toward each leaf's central vein.
   for(const s of [-1,1]){
    c.save();c.translate(128,0);c.scale(s,1)
    for(let j=0;j<5;j++){
     const y=33+j*41+rand()*13
     ink('M1 '+y+' Q40 '+(y+27)+' 125 '+(y+48)+' L124 '+(y+56)+' Q47 '+(y+37)+' 1 '+y,s===-1?'#ffe89661':'#3054454a')
    }
    for(let j=0;j<18;j++){
     const x=12+rand()*95,y=rand()*208
     ink('M'+x+' '+y+' q22 15 48 22 l-23 2 Z',j%3?'#fce79525':'#18463825')
    }
    for(let j=0;j<8;j++){
     const y=32+j*28+rand()*9
     ink('M125 '+y+' l-3 28 -'+(7+rand()*13)+' -15 10 5 Z',s<0?'#fff297aa':'#f1cc5c65')
    }
    c.restore()
   }
   ink('M125 7 Q130 104 126 243 L132 198 Q134 115 125 7','#fdf2a990')
  }else if(k>=14){
   // Break up the regular long grooves with interrupted facets and short
   // hooked scars. The underlying warm grain remains visible.
   for(let j=0;j<46;j++){
    const x=rand()*256,y=rand()*275-30,d=rand()*14-7,h=9+rand()*52
    c.save();c.translate(x,y);c.rotate(d*.023)
    ink('M0 0 Q-7 8 -2 '+h+' L4 '+h*.71+' L2 '+h*.78+' Z',j%3?'#56273556':'#ffaf604f')
    ink('M0 0 Q-9 14 -2 '+h+' Q-4 16 0 0',j%2?'#ffbc6d8a':'#37182783')
    c.restore()
   }
   for(const [x,y] of [[36,72],[128,164],[189,38],[212,209]]){
    c.save();c.translate(x,y)
    ink('M-6 -22 C-5 -4 13 -10 6 7 L0 20 Q6 2 -1 -2 Z','#462031bd')
    ink('M-5 -16 Q10 0 6 10 L10 3 Q12 -6 -5 -16','#ef995790')
    c.restore()
   }
  }
  c.restore()
 }
 const out=c.getImageData(0,0,2048,2048)
 for(let i=3;i<out.data.length;i+=4)out.data[i]=initial[i]
 c.putImageData(out,0,0)
 return surface
}
