import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { PARKOUR_STEPS, parkourTime, type ParkourRun } from '../core/Parkour';

/** Render on the ordinary drill HUD clock. Input labels follow the same
 * active device and custom key assignments as the movement controls. */
export function parkourPanel(g:Game,run:ParkourRun,escape:(s:string)=>string) {
  const touch=g.touch, pad=!touch && g.input.padActive;
  const key=(id:string,padName:string,touchName:string)=>touch?touchName:pad?padName:
    escape(keyName(g.settings.data.binds[id]??id));
  const jump=key('Space','A','Jump'),slide=key('KeyC','B','Slide');
  const sprint=key('ShiftLeft','L3','stick fully forward'),forward=key('KeyW','↑','');
  const start=touch?'Push the stick fully forward':`Sprint straight with ${forward} + ${sprint}`;
  const next=run.splits.length,finished=run.state==='finished',miss=run.state==='missed';
  const best=g.trainProg.parkourBest.at(-1);
  const title=miss?'Gate missed':run.record?'New best time':finished?'Finished':'Parkour time trial';
  const tip=[
    `Tap ${slide} at the first yellow stripe.`,
    `Hold ${jump} past the beam. Release on the left wall.`,
    `Release ${jump} on the wall to kick right.`,
    `At the second stripe, hold ${jump} to climb.`,
    'Run through the chequered gate.',
  ];
  const hint=miss?`Try again. ${tip[next]}`:finished?'':run.state==='ready'?`${start}. ${tip[0]}`:tip[next];
  const retry=touch?'Tap Retry to race again':pad?'Y to retry':'Home to retry · PgDn for next drill';
  const status=run.stopped?retry:pad?'Pause for training map':touch?'':'Home to reset · PgDn for next drill';
  const labels=[slide,'Hold '+jump,'Release '+jump,'Hold '+jump,'Run'];
  const rows=PARKOUR_STEPS.map((s,i)=>{
    const split=run.splits[i],diff=split-run.reference[i];
    const delta=Number.isFinite(diff)?`<small class="${diff<=0?'faster':'slower'}">${diff>0?'+':''}${diff.toFixed(2)}</small>`:'';
    return `<li class="${i<next?'done':i===next?'current':''}"><i>${i<next?'✓':i+1}</i>
      <span>${s.title}</span>${delta}<b>${split?parkourTime(split):labels[i]}</b></li>`;
  }).join('');
  const count=touch&&!run.stopped?` · ${next}/${PARKOUR_STEPS.length}`:'';
  return `<section class="parkour-panel" data-stage="${run.state}">
    <strong>${title}${count}</strong>
    <header><time>${parkourTime(run.time)}</time><span>Best ${best?parkourTime(best):'—'}</span></header>
    ${touch?'':`<ol>${rows}</ol>`}
    ${hint?`<aside>${hint}</aside>`:''}
    ${status?`<footer>${status}</footer>`:''}
  </section>`;
}
