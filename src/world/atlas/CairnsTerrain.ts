function rise(a:number,b:number,n:number){
  const t=Math.max(0,Math.min(1,(n-a)/(b-a)));
  return t*t*(3-2*t);
}

// The migration follows a flat oval bench around a stepped nunatak.
// A lower saddle at its eastern end leads down to the stranded calf.
export function cairnsHeight(x:number,z:number,h:number){
  if(Math.abs(x)>680||Math.abs(z+110)>517)return h;
  const ring=Math.hypot(x/350,(z+110)/110);
  const edge=1-rise(1.49,1.95,ring);
  const basin=10+(h-10)*.19;
  const tooth=6*Math.sin(.098*x)+4*Math.cos(.052*z-.037*x)+2.8*Math.sin(.17*x+.061*z);
  const d=(1-ring)*110+tooth;
  const ridge=14*rise(30,48,d)+25*rise(53,71,d)+36*rise(72,105,d);
  const pass=rise(12,44,Math.abs(x-17));
  const inner=ridge*pass;
  const flank=27*rise(1.36,1.9,ring)+45*rise(1.98,2.43,ring)+39*rise(2.45,3.27,ring);
  const apron=8*rise(12,46,z)+3*rise(22,55,z)*Math.sin(.043*x);
  const saddle=1-.83*rise(86,173,Math.abs(x))*(1-rise(20,75,Math.abs(z-81)));
  const fade=1-rise(3.5,4.66,ring);
  const bounds=1-rise(454,673,Math.abs(x));
  const composite=(basin-h)*edge+inner+saddle*(flank+apron)+tooth*rise(1.44,2.7,ring);
  const bench=rise(9,20,Math.hypot(x+44,z-31));
  return 14+(h+composite*fade*bounds-14)*bench;
}
