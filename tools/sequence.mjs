import { writeFileSync } from 'node:fs';

// Wrap real browser WebP frames in a lossless animation container without re-encoding them.
export function sequence(file,frames,w,h,millis){
  const n=(i,k=3)=>{const b=Buffer.alloc(k);b.writeUIntLE(i,0,k);return b;};
  const chunk=(tag,...parts)=>{
    const bytes=Buffer.concat(parts);
    return Buffer.concat([Buffer.from(tag),n(bytes.length,4),bytes,Buffer.alloc(bytes.length%2)]);
  };
  // Chrome sometimes prefixes still frames with VP8X and an ICC profile.
  // Only image data and an optional alpha plane belong in each animation frame.
  const chunks=frames.map(url=>{
    const b=Buffer.from(url.split(',')[1],'base64'), payload=[];
    for(let i=12;i<b.length;){
      const type=b.toString('ascii',i,i+4), len=b.readUInt32LE(i+4);
      const end=i+8+len+len%2;
      if(type==='VP8 '||type==='VP8L'||type==='ALPH') payload.push(b.subarray(i,end));
      i=end;
    }
    if(!payload.length)throw Error('No WebP data');
    return chunk('ANMF',Buffer.alloc(6),n(w-1),n(h-1),n(millis),n(2,1),...payload);
  });
  writeFileSync(file,chunk('RIFF',Buffer.from('WEBP'),chunk('VP8X',n(2,4),n(w-1),n(h-1)),chunk('ANIM',Buffer.alloc(6)),...chunks));
}
