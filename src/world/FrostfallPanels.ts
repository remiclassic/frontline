/** 256-unit paintings shared by the exteriors and rooms. The lower
 * half of the sheet includes cut-outs. Keep their centres transparent
 * so the original sights, vaults and walkways remain open. */
export const enum Tile {
  Brick,Limestone,Patina,Concrete,Cold,Soot,Fracture,Hearth,
  Parquet,Checker,Subway,Flagstone,Flute,Sunburst,Shutter,Lantern,
  Sash,Fanlight,Spall,Joinery,Eaves,Plinth,Beacon,Reed,
  Grocer,Salon,Infirmary,Coffer,Wallpaper,Snow,Vine,Granite,
}

type Context=CanvasRenderingContext2D;
type Paint=string|CanvasGradient;
const both=[-1,1],brass='#be925d',coal='#1a202b',shade='#13111f94',shine='#fff3dca6';

function brush(c:Context){
  const box=(ink:Paint,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=ink;c.fillRect(x,y,w,h);
  };
  const gradient=(vertical:boolean,...inks:string[])=>{
    const g=c.createLinearGradient(0,0,vertical?0:256,vertical?256:0);
    inks.forEach((v,i)=>g.addColorStop(i/(inks.length-1),v));
    return g;
  };
  const shape=(ink:Paint,width:number,...p:number[])=>{
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    if(width){c.lineWidth=width;c.strokeStyle=ink;c.stroke();}
    else{c.closePath();c.fillStyle=ink;c.fill();}
  };
  const disc=(ink:Paint,x:number,y:number,r:number)=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=ink;c.fill();
  };
  const frame=(ink:string,x:number,y:number,w:number,h:number,d:number)=>{
    box(ink,x,y,w,d);box(ink,x,y+h-d,w,d);
    box(ink,x,y,d,h);box(ink,x+w-d,y,d,h);
    shape(shine,1.1,x,y+h,x,y,x+w,y);
    shape(shade,1.4,x,y+h,x+w,y+h,x+w,y);
  };
  return {box,gradient,shape,disc,frame};
}

function aperture(c:Context,deco:boolean,r:()=>number){
  const {box,shape,disc,frame,gradient}=brush(c);
  const steel=deco?'#65412e':'#35404a',glint=deco?'#dab979':'#adbfca';
  const glass=gradient(true,'#859eae','#35485d','#657489','#28333b');
  // Fine strips of remaining glass near the head and two jambs. The
  // middle of each half is a clear opening, beside the breakable glass.
  for(let i=0;i<8;i++){
    const x=3+i*31.25;
    if(r()<.16)continue;
    const h=25+r()*34;
    shape(glass,0,x,2,x,47,x+11,h,x+19,h-17,x+31,46,x+31,2);
    shape('#bdd9f4',1.1,x,47,x+11,h,x+19,h-17,x+31,46);
    if(i%2)shape('#deeaff82',3,x,39,x+21,9);
  }
  for(const s of both){
    const u=128+121*s;
    shape(glass,0,u,44,u-s*17,44,u-s*8,110,u-s*13,124,u-s*1,167);
    shape('#d2e4ed',1,u-s*17,44,u-s*8,110,u-s*13,124,u-s*1,167);
    for(let i=0;i<11;i++){
      const x=128+s*(9+r()*111),h=240-r()**3*41;
      shape('#a7c3d3',0,x-5,248,x,h,x+6,247);
      shape('#e1e8f1',.84,x-5,248,x,h);
    }
    if(deco){
      for(let k=0;k<3;k++){
        shape(coal,6,u-s*(17+k*4),41,u-s*(17+k*4),56+k*8,u,101+k*8);
        shape(glint,1.5,u-s*(17+k*4),41,u-s*(17+k*4),56+k*8,u,101+k*8);
      }
    }
  }
  frame(coal,1,0,254,256,8);
  frame(steel,2,3,252,250,5);
  for(let i=0;i<9;i++){
    const x=3+i*31.25;
    box(coal,x-1.8,0,3.6,49);
    box(glint,x-1.4,0,.9,48);
    if(deco&&i<8){
      shape(brass,1.6,x,39,x+15,14,x+31,39);
      disc('#e1b178',x+15,24,2.9);
    }
  }
  box(steel,124,0,8,256);box(glint,124,0,1.7,256);
  box(coal,0,42,256,11);box(steel,0,43,256,5);
  for(let j=0;j<50;j++){
    const x=r()*256,h=r()**2*6;
    box('#cbdce8',x,43-h,4+r()*14,h+1);
    box('#edf7fc',x,244-r()*6,r()*21,8);
    if(r()>.85)shape('#9cb6c3',0,x,49,x+1,51+24*r(),x+2.5,49);
  }
}

function display(c:Context,salon:boolean,r:()=>number){
  const {box,gradient,frame,shape,disc}=brush(c);
  box(gradient(true,'#1a151d','#a05f32','#f3c781','#634029','#29212a'),0,0,256,256);
  for(let i=0;i<13;i++)box('#441e2440',i*20,12,4+r()*15,197);
  for(let j=0;j<4;j++){
    const x=36+j*61;
    if(salon){
      const tint=['#72313a','#1e444b','#6e4437','#243345'][j];
      disc('#312631',x,95,13);
      shape(tint,0,x-20,116,x-6,104,x+6,104,x+20,116,x+12,139,x+24,190,x-24,190,x-11,139);
      shape('#b48958',2,x-8,106,x,128,x+8,106);
      shape('#30232c',5,x-19,87,x+18,83);
      box(tint,x-11,74,22,11);
      box('#c0986b',x-13,137,26,3);
      box('#31262b',x-5,190,10,16);
    }else{
      for(let k=0;k<3;k++){
        const y=66+k*48;
        box('#50312b',0,y+19,256,6);
        for(let q=-1;q<=1;q++){
          const u=x+q*17,h=12+r()*14;
          box(q===0?'#343735':'#5e3331',u-7,y+19-h,14,h);
          box('#eed8a1',u-6,y+21-h,12,7);
          box(coal,u-7,y+15-h,14,4);
        }
      }
    }
    shape('#382a25',2,x,16,x,49);
    shape('#382a25',0,x,39,x-12,53,x+12,53);
    disc('#ffe9af',x,55,4);
  }
  for(let k=0;k<3;k++)shape('#d4eafa2d',k?3:16,15+k*16,170,137+k*16,44);
  box('#2b2325',0,208,256,48);
  for(let j=0;j<4;j++)frame(brass,12+j*60,215,53,33,2);
  frame('#382b2b',1,1,254,254,13);
  frame(brass,9,7,238,242,3);
  for(const x of [66,128,190]){
    box('#251c22',x-3,12,6,197);box('#d6a16a',x-2,12,1.24,196);
  }
  box(coal,0,13,256,24);
  for(let i=0;i<17;i++)box(brass,7+i*15,18,8,14);
}

/** The same stain starts to darken at its source, then feathers out
 * into thin streaks. Large worn patches expose a different brick bond. */
function delaminate(c:Context,r:()=>number,x:number,y:number,radius:number){
  const {box}=brush(c);
  c.save();c.beginPath();
  for(let i=0;i<59;i++){
    const t=i*.1065,d=radius*(.36+r()*.32+.26*Math.sin(t*3)+.17*Math.cos(t*5));
    c.lineTo(x+Math.cos(t)*d,y+Math.sin(t)*d*1.51);
  }
  c.closePath();
  c.strokeStyle='#f2dfbe';c.lineWidth=7;c.stroke();
  c.strokeStyle='#302726';c.lineWidth=4;c.stroke();
  c.clip();box('#352e32',0,0,256,256);
  for(let j=0;j<17;j++)for(let i=-1;i<8;i++){
    const a=(i+.5*(j%2))*34,b=j*16;
    box(['#9e6652','#834e41','#5b4541','#775448'][Math.floor(r()*4)],a,b,32.4,14.3);
    box('#b49273',a,b,31,1.71);
  }
  c.restore();
}

export function panelArt(c:Context,k:Tile,r:()=>number){
  const {box,shape,disc,frame,gradient}=brush(c);
  if(k===Tile.Sash||k===Tile.Fanlight){aperture(c,k===Tile.Fanlight,r);return;}
  if(k===Tile.Salon||k===Tile.Grocer){display(c,k===Tile.Salon,r);return;}
  if(k===Tile.Vine){
    for(let i=0;i<12;i++){
      let x=r()*247,y=-3;const n=8+Math.floor(r()*15);
      for(let j=0;j<n;j++){
        const v=x+r()*13-6,w=y+6+r()*6;
        shape('#352f2c',2.3,x,y,v,w);
        if(r()<.83){
          const l=j%2?11:-12;
          shape(j%3?'#545039':'#7c7147',0,v,w,v+l,w+3,v+l*1.3,w+12,v+l*.4,w+8);
          shape('#9c9264',1.09,v,w,v+l*.73,w+8);
        }
        x=v;y=w;
      }
    }
    return;
  }
  if(k===Tile.Spall||k===Tile.Infirmary||k===Tile.Plinth||k===Tile.Granite){
    const tiled=k===Tile.Infirmary,step=tiled?16:k===Tile.Plinth?52:32;
    box(tiled?'#cccbba':k===Tile.Spall?'#948678':k===Tile.Granite?'#706e75':'#605767',0,0,256,256);
    for(let j=0;j*step<256;j++){
      const y=j*step,w=tiled?16:step*2;
      for(let i=-1;i*w<256;i++){
        const x=w*(i+(tiled?0:j%2*.5));
        box(tiled&&j>9?'#527276':tiled&&j===9?'#385052':r()<.5?'#ebe3c817':'#271b2225',x,y,w,step);
        shape('#1618239d',1.4,x,y+step,x,y,x+w,y);
        shape('#eee4d669',1,x+1,y+step,x+1,y+1,x+w,y+1);
      }
    }
    if(k===Tile.Spall||tiled){
      delaminate(c,r,30,48,49);
      delaminate(c,r,219,tiled?75:198,tiled?23:71);
    }
  }else if(k===Tile.Joinery||k===Tile.Wallpaper){
    const paper=k===Tile.Wallpaper;
    box(gradient(false,'#241921','#694132','#805138','#5d3527','#251721'),0,0,256,256);
    for(let i=0;i<110;i++)box('#170a1626',r()*256,0,2*r(),256);
    if(paper){
      box('#52484c',0,4,256,166);
      for(let i=0;i<9;i++)for(let j=0;j<5;j++){
        const x=i*32,y=j*32;
        shape('#ba965976',1.56,x-13,y+16,x,y,x+13,y+16,x,y+31,x-13,y+16);
        disc('#dac19683',x,y+16,3.2);
      }
    }
    for(let i=0;i<4;i++){
      frame('#ab7343',5+62*i,paper?178:5,59,paper?69:240,5);
      frame('#311e20',13+62*i,paper?186:14,43,paper?53:222,3);
    }
    if(paper)box(brass,0,169,256,5);
  }else if(k===Tile.Beacon||k===Tile.Reed){
    box(gradient(false,'#392d30','#ad8e72','#e6d3aa','#a48974','#302b30'),0,0,256,256);
    for(let j=0;j<7;j++){
      const x=21+j*35.7;
      box('#43383b',x-12,0,23,256);
      box('#877567',x-9,0,17,256);
      box('#ddbd83',x-6,0,5,256);
      if(k===Tile.Beacon){
        const y=21+Math.abs(j-3)*22;
        shape('#26323b',0,x-15,256,x-15,y+24,x,y,x+15,y+24,x+15,256);
        shape('#ffd686',3,x-8,198,x-8,y+26,x,y+11,x+8,y+26,x+8,198);
        shape(brass,2,x-8,221,x,206,x+8,221);
      }
    }
  }else if(k===Tile.Eaves){
    box(gradient(true,'#a8b1b5','#302b2e','#776554','#302d31','#554747','#202330'),0,0,256,256);
    for(let i=0;i<13;i++){
      const x=i*20;
      box('#3c342e',x,53,17,118);
      box('#9a8060',x,53,13,97);
      box('#d4c090',x,53,2.7,97);
      disc('#504441',x+7,107,3);
    }
    for(const y of [17,30,174,191,239])box(brass,0,y,256,4);
    for(let j=0;j<53;j++)box('#c3d4e5',r()*256,0,r()*18,r()**3*37+9);
  }else if(k===Tile.Coffer){
    box('#9e9081',0,0,256,256);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=i*128,y=j*128;
      frame('#3c3b41',x,y,128,128,8);
      frame('#786451',x+8,y+8,112,112,4);
      frame('#baaa8e',x+14,y+14,100,100,4);
      frame('#6b5950',x+21,y+21,86,86,1.6);
      for(const s of both)for(const t of both)disc('#5a4e46',x+64+s*51,y+64+t*51,2.4);
    }
  }else if(k===Tile.Snow){
    box('#becbdb',0,0,256,256);
    for(let i=0;i<207;i++){
      const x=r()*256,y=r()*256;
      shape(i%2?'#efeffb35':'#7181992f',1+r()*4,x-23,y+1,x,y,x+23,y-4);
    }
  }
}
