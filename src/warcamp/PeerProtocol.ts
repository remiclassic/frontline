export type Turn={online:number;inputs:(number[]|null)[]};
export type PracticeStep={t:'state';tick:number;prior:number;check:number;inventory:number;score:number[];turns:Turn[];
  before:{inventory:number;score:number[]}};

export function validControls(c:unknown):c is number[]{
  return Array.isArray(c)&&(c.length===8||c.length===9)&&c.every(n=>Number.isFinite(n)&&Math.abs(n)<=0x7fffffff);
}
export function validStep(m:PracticeStep,size:number,previous?:Pick<PracticeStep,'check'|'tick'>){
  return m?.t==='state'&&m.tick===(previous?.tick??0)+2&&m.prior===(previous?.check??0)&&
    Number.isInteger(m.check)&&m.check===(m.check>>>0)&&Number.isInteger(m.inventory)&&
    m.score?.length===2&&Array.isArray(m.score)&&m.score.every(Number.isFinite)&&Array.isArray(m.turns)&&m.turns.length===2&&
    m.turns.every(t=>Number.isInteger(t?.online)&&t.online>=0&&t.online<2**size&&Array.isArray(t.inputs)&&
      t.inputs.length===size&&t.inputs.every(c=>c===null||validControls(c)));
}

