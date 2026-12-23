import type {V3} from '../render/creatures/Sculpt';

// Roof and upgrade curbs use the same grid, including the sag between rafters.
export function pavilionRoof(side:number,u:number,v:number):V3{
  const {sin,PI}=Math;
  return [side*2.88*u,4.21-1.68*u-.101*sin(PI*u)
    -.062*sin(PI*v*4)**2*(.32+sin(PI*u))+.016*sin(21*u+v*3),3.9-7.8*v];
}
