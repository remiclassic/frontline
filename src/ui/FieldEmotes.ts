import type { Game } from '../Game';
import { celebrationName } from '../core/Career';
import { keyName } from '../core/Bindings';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import { activeCelebration, canCelebrate, startCelebration, stopCelebration } from '../sim/FieldCelebration';
import { emoteIcon } from '../warcamp/EmoteWheel';
import { classPortrait, fillPortraits } from './Portraits';
import './fieldEmotes.css';

const signals=[['wave','Wave'],['point','Point'],['cheer','Cheer'],['signal','Rally']] as const;

export function equippedMove(g:Game) {
  return g.career.celebrationFor(CLASS_CHARACTER[g.match!.player.cls]);
}

function ready(g:Game) {
  const m=g.match!,pc=g.pc!;
  return !m.over&&!m.drop?.active&&!m.colossus?.assault?.turrets.seated&&
    !pc.using&&!pc.build.open&&!pc.aimOn&&!pc.scoped&&!pc.treatProg&&canCelebrate(m.player,m.time);
}

export function fieldWheel(g:Game,box:HTMLElement) {
  const m=g.match!,s=m.player,pad=g.input.padActive;
  const playing=activeCelebration(s,m.time),available=playing||ready(g);
  const hint=playing?'Move to stop':available?'Your equipped celebration':'Stand still on foot with your hands free';
  const key=(id:string)=>g.touch||pad?'':'<kbd>'+keyName(g.settings.data.binds[id]??id).replaceAll('<','&lt;')+'</kbd>';
  const name=celebrationName(playing?.id??equippedMove(g));
  box.innerHTML=`<section class="field-wheel" role="dialog" aria-modal="true" aria-label="Field emotes">
    <div class="field-ring">
      <button data-act="field-pose" class="field-feature" ${available?'':'disabled'} aria-describedby="field-hint">
        ${classPortrait(s.cls)}<small>${playing?'Stop':'Equipped'}</small>
        <strong>${name}</strong>${pad?'<kbd>X</kbd>':key('Digit9')}
      </button>
      ${signals.map(([id,label],i)=>`<button data-act="packed" data-pack="${id}" class="field-signal">
        ${emoteIcon(id,'currentColor')}<span>${key('Digit'+(i+1))}${label}</span></button>`).join('')}
    </div>
    <footer><div><strong>Emotes</strong><span id="field-hint">${hint}</span></div>
      <button data-act="pack-back">${pad?'B · ':''}Close</button></footer>
  </section>`;
  fillPortraits(box);
  const wheel=box.querySelector<HTMLElement>('.field-wheel')!;
  wheel.addEventListener('keydown',e=>{
    if(e.code.startsWith('Arrow')){
      e.preventDefault();e.stopPropagation();
      fieldWheelKey(g,box,e.code);
    }
  });
  wheel.querySelector<HTMLButtonElement>('button:enabled')?.focus({preventScroll:true});
}

export function fieldWheelKey(g:Game,box:HTMLElement,code:string) {
  // A menu choice must not also select a slot, open the shop or jump on resume.
  const pad=g.input.padActive;
  g.input.pressed.delete(code);
  const buttons=box.querySelectorAll<HTMLButtonElement>('.field-ring button');
  const direction=[['ArrowUp','KeyW','KeyQ'],['ArrowRight','KeyD'],['ArrowDown','KeyS','KeyB'],['ArrowLeft','KeyA']];
  const i=direction.findIndex(keys=>keys.includes(code));
  if(code==='Escape'||code==='F2'||code==='KeyC'||code==='Backspace')g.resume();
  else if(code==='Digit9'||pad&&code==='KeyR')buttons[0]?.click();
  else if(pad&&(code==='Digit1'||code==='Digit2'))buttons[code==='Digit1'?4:2]?.focus();
  else if(/^Digit[1-4]$/.test(code))buttons[Number(code[5])]?.click();
  else if(i>=0)buttons[i+1]?.focus();
  else if(pad&&(code==='Space'||code==='KeyE'))box.querySelector<HTMLButtonElement>('button:focus')?.click();
}

export function performEquipped(g:Game) {
  const m=g.match!,s=m.player;
  if(activeCelebration(s,m.time))stopCelebration(s);
  else {
    if(!ready(g)||!startCelebration(s,m.time,equippedMove(g)))return;
    // Nearby free squadmates answer just as they do for a signal.
    for(const ally of m.squad)if(ally!==s&&s.dist2(ally)<225&&canCelebrate(ally,m.time)&&
      !activeCelebration(ally,m.time)&&ally.gestureUntil<=m.time){
      ally.gesture='cheer';
      ally.gestureUntil=m.time+2.6;
    }
  }
  g.resume();
}
