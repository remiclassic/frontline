// Original brush masks. Swatches are authored in 256-unit squares, top to bottom.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(scale=>{
  const c=document.createElement('canvas');c.width=1024*scale;c.height=768*scale;
  const g=c.getContext('2d');g.scale(scale,scale);
  const paint=(color,path)=>{g.fillStyle=color;g.fill(new Path2D(path))};
  const stroke=(color,path,w)=>{g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(path))};
  const colors=[
   ['361923','85422b','b76132'],['532524','ae6135','e49a51'],['2d112e','91213e','ea5550'],['483753','998695','ecd0b7'],
   ['733321','df8a29','ffeb87'],['662327','d86327','ffcb68'],['2c1f37','59526a','afa1aa'],['a56750','e5af78','ffe8b8'],
   ['563147','dbc5ac','fff6cc'],['3c1721','87382c','e28b41'],['183540','36847a','b5e6b2'],['163330','55802e','e6c441']];
  colors.map(row=>row.map(hex=>'#'+hex)).forEach(([d,m,h],i)=>{
   g.save();g.translate(i%4*256,Math.floor(i/4)*256);g.beginPath();g.rect(0,0,256,256);g.clip();
   const grad=g.createLinearGradient(0,0,0,256);
   for(const [p,col] of [[0,d],[.13,m],[.24,h],[.29,m],[.65,m],[.95,d]])grad.addColorStop(p,col);
   g.fillStyle=grad;g.fillRect(0,0,256,256);
   if(i<2||i===9){
    paint(d+'aa','M0 41 L91 57 53 59 186 69 27 63Z M0 180 Q105 193 142 178 L229 170 147 186 54 193Z M230 108L161 112 204 106 130 104Z');
    paint(h+'b3','M0 64 L163 73 48 74Z M14 137 Q114 170 203 129 Q140 159 50 147Z M127 94L177 91 233 96Z');
    stroke(d,'M-2 92 Q84 95 93 120 C107 146 161 112 207 121L259 122 M-3 106 Q68 101 106 136 T256 129',3);
    paint(d,'M102 116Q111 96 140 115Q111 133 102 116 M0 204 L82 211 31 218Z');
    stroke(h,'M111 119Q121 124 133 116M12 160L85 165',2);
   }else if([2,3,7].includes(i)){
    paint(d+'77','M0 0H256V56L164 69 136 52 82 67 0 58Z M0 163L35 132 79 149 102 204 189 175 256 188V256H0Z');
    paint(h+'4f','M62 86 L134 64 165 78 191 122 119 107 96 131 44 112Z M152 168L212 125 233 171Z');
    paint(h,'M6 230L46 215 73 220 138 216 154 224 224 213 256 227 256 234 96 226Z');
    stroke(d,i===2?'M76 234L81 206 89 194 80 150 M212 209L216 188':'M62 227L72 198 61 169 96 140 102 111 M64 169L44 155',3);
    stroke(h,'M65 215L73 199 M160 131L179 123M186 118L190 117',3);
   }else if(i===8){
    for(let j=0;j<8;j++)paint((j%2?d:h)+'48', 'M'+j*35+' 0 l-22 244 28 -68Z');
    g.setLineDash([6,4]);stroke(d,'M0 215H256 M31 0V256',2);g.setLineDash([]);
   }else if(i===11){
    paint(d,'M0 0L125 130 0 218Z');stroke(h,'M128 230L134 35M130 161L201 95M130 177L61 117',5);
   }else{
    paint(h+'8c','M120 0L180 0 84 256 17 256Z M201 0L219 0 122 256 111 256Z');
    paint(d+'66','M0 171L256 131 256 190 187 183 45 209Z');
    stroke(h,'M113 92L130 74 M120 93L143 64 M71 163L89 133 M26 31L133 29 185 36 223 32',4);
   }
   stroke(d,'M24 23H232V233H24Z',6);stroke(h,'M28 164L29 31 92 30 M112 30H203',3);g.restore();
  });
  return c.toDataURL('image/webp',.95).split(',')[1];
 },process.argv.includes('--mobile')?.5:1.5);
 writeFileSync(process.argv.includes('--mobile')?'src/warcamp/ironwild-travel.webp':'src/warcamp/ironwild-artisan.webp',Buffer.from(data,'base64'));
}finally{await browser.close()}
