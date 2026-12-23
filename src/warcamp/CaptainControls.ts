type Viewer=Pick<Awaited<ReturnType<typeof import('./RosterStage').rosterStage>>,'hold'|'turn'|'replay'>;
export function bindCaptainControls(left:HTMLButtonElement,replay:HTMLButtonElement,right:HTMLButtonElement,get:()=>Viewer|undefined){
    for(const [button,dir] of [[left,-1],[right,1]] as const){
      let held=false,timer=0;
      button.onpointerdown=e=>{
        if(e.button!==0)return;
        button.setPointerCapture(e.pointerId);held=false;
        timer=window.setTimeout(()=>{held=true;get()?.hold(dir);},180);
      };
      button.onlostpointercapture=()=>{clearTimeout(timer);get()?.hold(0);};
      button.onclick=e=>{if(!held||!e.detail)get()?.turn(dir);};
    }
    replay.onclick=()=>get()?.replay();
}
