function terrace(a:number,b:number,n:number){
  const d=Math.max(0,Math.min(1,(n-a)/(b-a)));
  return d*d*(3-2*d);
}
// Keep the wharf and seed store on their foundations. The aqueduct
// skirts a steep gully, while south and east are open to the caravans.
export function siltHeight(x:number,z:number,h:number){
  const d=-z+2.7*Math.sin(x*.091)+2.1*Math.sin(x*.23+z*.078);
  const slope=12*terrace(44,63,d)+18*terrace(69,85,d)+26*terrace(93,129,d);
  const escarpment=1-terrace(45,75,Math.abs(x-5));
  const saddle=1-terrace(92,132,Math.abs(z));
  const rim=terrace(52,116,Math.abs(x))*terrace(136,180,-z)*(1-terrace(248,308,-z));
  const mesa=48+17*Math.sin(x*.082)+7*Math.sin(.26*x+.042*z);
  return h+slope*escarpment*saddle+rim*mesa;
}
