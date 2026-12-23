// The survey camp sits on a broad shelf. A narrow spine under the
// planks carries both player collision and navigation across the fault.
const ramp=(a:number,b:number,v:number)=>{
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
export const trail=(x:number)=>14-(x+399)*.191;
export function glacierHeight(x:number,z:number,h:number){
  if(x< -620||x>615||z< -330||z>330)return h;
  // The western moraine is an island between two faults. Three erosion
  // terraces carry the rib line high above a meandering valley floor.
  const reach=ramp(-604,-392,x)*(1-ramp(470,615,x));
  const centre=x< -200?trail(x):x<0?-24+.26*(x+200):x<172?28+.157*x:55-.229*(x-172);
  const d=Math.abs(z-centre);
  const side=z<centre?1:.74;
  const tooth=5*Math.sin(x*.057)+2.3*Math.sin(x*.191+z*.023)+4*Math.cos(z*.051);
  const bank=d+tooth;
  const shelves=17*ramp(29,50,bank)+28*ramp(66,97,bank)+46*ramp(124,192,bank)+13*Math.sin(x*.032)*ramp(95,157,d);
  const valley=h+reach*side*shelves*(1-ramp(207,320,d));
  if(x< -546||x> -229||z< -84||z>109)return valley;
  const edge=ramp(-546,-433,x)*(1-ramp(-276,-229,x))*(1-ramp(31,69,Math.abs(z-11)));
  const shelf=56-44*ramp(-401,-254,x);
  const slit=ramp(-378,-357,x)*(1-ramp(-331,-308,x))*ramp(4.6,12,d)*(1-ramp(20,31,d));
  return valley+(shelf-Math.min(shelf-4,36)*slit-valley)*edge;
}
