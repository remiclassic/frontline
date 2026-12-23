/** Event-local keys, in seconds. Each channel is shared by all performers.
 * The tangents flatten at extrema and respect held keys. This keeps the
 * clap contact and held signals exact even between authored samples. */
function track(...points:number[]) {
  const end=points.length-2;
  const tangents=new Float32Array(points.length);
  for(let i=2;i<end;i+=2) {
    const up=(points[i+1]-points[i-1])/(points[i]-points[i-2]);
    const down=(points[i+3]-points[i+1])/(points[i+2]-points[i]);
    if(up*down>0)tangents[i]=2*up*down/(up+down);
  }
  return (t:number)=>{
    if(t<=points[0])return points[1];
    if(t>=points[end])return points[end+1];
    let i=0;
    while(points[i+2]<t)i+=2;
    const h=points[i+2]-points[i], u=(t-points[i])/h, v=1-u;
    return points[i+1]*v*v*(1+2*u)+points[i+3]*u*u*(1+2*v)
      +h*u*v*(v*tangents[i]-u*tangents[i+2]);
  };
}

export const beats={
  wave:track(0,-.12,.25,-.55,.48,1,.74,-.83,1.03,.93,1.29,-.75,1.57,.6,1.89,-.14,2.12,0),
  cheer:track(.08,0,.34,1,.48,1,.78,.13,1.06,.86,1.24,.92,1.46,.18,1.78,1,2.02,1,2.32,.08),
  clap:track(0,1,.11,.8,.19,0,.31,0,.425,.72,.49,1),
  dance:track(-.2,-.96,0,0,.15,.5,.27,1,.38,.93,.54,0,.68,-.62,.79,-1,.88,-.96,1.08,0,1.23,.5),
  gather:track(0,0,.16,-.13,.42,1,.54,.95,1.38,.95,1.7,1,2.04,0),
  salute:track(.03,0,.23,.37,.32,1,.48,.97,1.55,.97,1.71,1,1.99,.09),
  laugh:track(.06,0,.32,-.24,.56,1,.78,.07,.97,.87,1.18,.16,1.35,.75,1.63,.28,1.86,.56,2.21,0),
  // Draw in, reach up, catch the beat, punch the air once more.
  victory:track(0,0,.24,-.22,.53,.93,.69,1,.94,.36,1.14,1,1.96,.95,2.16,1,2.54,.04),
  beckon:track(.1,0,.44,1,.69,.09,.89,.88,1.12,.12,1.35,1,1.54,.18,1.87,.44,2.18,0),
  shrug:track(.07,0,.33,.83,.52,1,.67,.86,1.26,.82,1.48,1,1.95,0),
  stretch:track(0,0,.27,-.15,.89,1,1.26,.95,2.46,1,2.91,.75,3.43,0),
  side:track(.81,0,1.28,-.97,1.65,-1,1.99,0,2.34,.96,2.64,1,2.95,0),
  facepalm:track(.12,0,.32,.47,.52,1,.69,.99,1.62,1,1.94,.83,2.4,0),
  approve:track(.07,0,.22,.29,.35,1,.5,.9,.91,.9,1.1,1,1.62,.95,1.95,.14),
  rally:track(.03,0,.31,1,.59,.96,.86,.12,1.08,.95,1.38,.12,1.66,.86,1.94,.56,2.19,0),
  nod:track(.21,0,.4,-.15,.52,1,.69,.62,1.05,.64,1.24,1,1.51,0),
  talk:track(0,0,.13,.32,.22,.1,.35,.54,.49,0,.6,.31,.74,0,1,0,1.15,.42,1.26,.2,1.39,.57,1.5,.08,1.65,0),
};
