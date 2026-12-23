import type { Soldier } from '../sim/Soldier';

// The runner faces north. All course geometry and timing gates use metres
// forward from the same point in the open meadow north of Green Valley.
export const TRACK = {
  x: -24, y: 16.42, z: -72, left: -4.5, right: 8.5, from: -5, to: 60,
  start: 3, arch: 9.5, wall: 13.2, wallEnd: 27.7, wallFace: -.58,
  ledge: 37, ledgeEnd: 44, rise: 2.45, finish: 52,
};

export const PARKOUR_STEPS = [
  {flag:'slideArch', title:'Slide', text:'Sprint under the first beam in a slide'},
  {flag:'runBoards', title:'Wall run', text:'Hold Jump beside the left wall'},
  {flag:'kickAway', title:'Kick off', text:'Release Jump during the wall run'},
  {flag:'climbDeck', title:'Scramble', text:'Hold Jump into the high ledge and climb on top'},
  {flag:'crossFinish', title:'Finish', text:'Cross the chequered line'},
];

/** Cumulative seconds for one complete lap. Never mix splits from different attempts. */
export function validSplits(value: unknown): value is number[] {
  return Array.isArray(value) && value.length===PARKOUR_STEPS.length &&
    value.every((s,i)=>Number.isFinite(s) && s>(i ? value[i-1] : 0));
}

export function parkourTime(t:number) {
  const cs=Math.round(t*100);
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
}

/** The clock only advances on gameplay ticks. Interpolate line crossings
 * inside the frame so arriving a fraction of a tick early counts. */
export class ParkourRun {
  state:'ready'|'running'|'missed'|'finished'='ready';
  time=0;
  splits:number[]=[];
  distance=0;
  private climbed=false;
  constructor(readonly reference:readonly number[]) {}

  get next() { return PARKOUR_STEPS[this.splits.length]; }
  get stopped() { return this.state==='missed'||this.state==='finished'; }
  get record() { return this.state==='finished' && (!this.reference.length || this.time<this.reference.at(-1)!); }

  tick(dt:number, p:Soldier) {
    if (this.stopped || dt<=0) return;
    const c=TRACK, x=p.pos.x-c.x, d=c.z-p.pos.z, height=p.pos.y-c.y;
    const prev=this.distance, g=p.gait;
    this.distance=d;
    // Reject shortcuts, teleports and leaving the raised track. Returning
    // to the start creates a fresh attempt with no leftover checkpoints.
    if (p.state!=='alive'||p.vehicle||p.climbing||p.swimming||x<c.left||x>c.right||
        d<c.from||height<-.22||Math.abs(d-prev)>Math.max(1,dt*16)) {
      this.state='missed';
      return;
    }
    if (this.state==='ready') {
      if (d<c.start) return;
      this.state='running';
      this.time=-dt*(c.start-prev)/(d-prev);
    }
    this.time+=dt;
    const {flag}=this.next;
    let passed=false, missed=false, split=this.time;
    switch(flag) {
      case 'slideArch':
        if (d>=c.arch) {
          passed=Math.abs(x)<2.9 && height<.15 && p.crouch && g.mode==='slide';
          missed=!passed;
          if(passed) split-=dt*(d-c.arch)/(d-prev);
        }
        break;
      case 'runBoards':
        passed=d>=c.wall-.5 && d<=c.wallEnd+.5 && Math.abs(x-c.wallFace)<1.1 && g.mode==='wallRun';
        missed=d>c.wallEnd+.5;
        break;
      case 'kickAway':
        passed=d>=c.wall-.5 && d<c.wallEnd+2 && g.wallKick>0;
        missed=d>=c.wallEnd+2;
        break;
      case 'climbDeck':
        if (d>=c.ledge-1.6 && d<=c.ledge+1.6 && g.mode==='scramble') this.climbed=true;
        passed=this.climbed && d>=c.ledge && d<=c.ledgeEnd && height>=c.rise-.04;
        missed=d>c.ledgeEnd;
        break;
      case 'crossFinish':
        if (d>=c.finish) {
          split-=dt*(d-c.finish)/(d-prev);
          this.time=split;
          this.state='finished';
          passed=true;
        }
        break;
    }
    if (missed) this.state='missed';
    else if (passed) {
      this.splits.push(split);
      return flag;
    }
  }
}
