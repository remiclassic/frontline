import type { DynamicWorld, Section } from '../world/Dynamic';

/** The three north-south defences on the castle fields. Keep references
 * to the live bays so damage, raising a gate and saved breaches all agree. */
export class Curtains {
  readonly lines: {gate:Section; walls:Section[]}[]=[];

  constructor(dyn:DynamicWorld) {
    for (const {gate} of dyn.bridges) if (gate?.curtain) {
      const walls=dyn.sections.filter(b=>b.curtain && b.kind==='rampart' && b.x===gate.x);
      this.lines.push({gate,walls});
    }
  }

  blocking(sx:number,tx:number) {
    let first:Section|undefined;
    for (const {gate,walls} of this.lines) {
      if ((gate.x-sx)*(gate.x-tx)>=0 || gate.stage===3 || walls.some(b=>b.stage===3)) continue;
      if (!first || Math.abs(gate.x-sx)<Math.abs(first.x-sx)) first=gate;
    }
    return first;
  }

  near(x:number,y:number,z:number) {
    for (const {gate,walls} of this.lines) {
      const dx=Math.abs(x-gate.x);
      if (dx>3.6) continue;
      if (gate.stage<3 && Math.abs(z-gate.z)<=gate.w/2+.35 && Math.abs(y-gate.y)<3) return gate;
      for (const b of walls) {
        if (b.stage<3 && Math.abs(z-b.z)<=b.w/2 && y<b.y+b.h-2 && y>b.y-1) return b;
      }
    }
  }
}
