const paths={
  left:'M8 4 3 9l5 5M3 9h12a6 6 0 0 1 0 12h-4',
  right:'m16 4 5 5-5 5m5-5H9a6 6 0 0 0 0 12h4',
  replay:'M3 4v7h7M4 10a8 8 0 1 1 1 7',
  zoom:'M16 16l6 6M17 10A7 7 0 1 1 3 10a7 7 0 0 1 14 0M7 10h6m-3-3v6',
  turn:'M5 7 2 11l4 3M2 11C3 3 22 3 22 11s-11 7-14 6m0 0 4-3m-4 3 3 4',
  undo:'M9 4 3 10l6 6M3 10h11c5 0 7 3 7 9',
  redo:'m15 4 6 6-6 6m6-6H10c-5 0-7 3-7 9',
  reset:'M3 4v6h6M4 9a9 9 0 1 1 1 9M12 8v5l3 2',
  group:'M2 6h3c6 0 7 12 13 12h4l-3-3m0 6 3-3M2 18h3c2 0 3-1 5-4m4-5q2-3 4-3h4l-3-3m0 6 3-3',
  locked:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  open:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3'
};
export function ironIcon(id:keyof typeof paths){
  return `<svg class="iron-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
}

// Use the same DOM focus path for keyboard and standard gamepad activation.
export function bindPadFocus(dialog:HTMLDialogElement){
  let previous=0;
  const timer=window.setInterval(()=>{
    if(!dialog.open||document.hidden)return;
    const pad=navigator.getGamepads?.().find(p=>p?.mapping==='standard');
    if(!pad)return;
    const mask=pad.buttons.reduce((m,b,i)=>m|(Number(b.pressed)<<i),0);
    const press=mask&~previous;previous=mask;
    if(!press)return;
    const items=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input')).filter(b=>b.offsetWidth);
    const index=items.indexOf(document.activeElement as HTMLElement);
    if(press&1)items[index]?.click();
    else if(press&2)dialog.requestClose();
    else if(press&48)dialog.querySelector<HTMLButtonElement>(press&16?'[data-act=left]':'[data-act=right]')?.click();
    else if(press&0xf000){
      const next=items[(index+items.length+((press&0x5000)?-1:1))%items.length];
      next?.focus();next?.scrollIntoView({block:'nearest'});
    }
  },60);
  return ()=>clearInterval(timer);
}
