import type {BellRun} from './BellRun';

// Joining a later chapter should not silently mark the earlier ones complete.
export function visitOnly(saved:BellRun|undefined,incoming:BellRun){
  if(saved)return !!compareCheckpoint(saved,incoming);
  return incoming.id!=='01'||incoming.stage!=='talk'||incoming.field!==0||incoming.solved||
    !!incoming.returnTo||Object.keys(incoming.book).length>0;
}

export function compareCheckpoint(saved:BellRun|undefined,incoming:BellRun){
  if(!saved)return;
  const prior=Object.keys(saved.book);
  const missing=prior.filter(id=>!Object.hasOwn(incoming.book,id));
  const changed=prior.filter(id=>Object.hasOwn(incoming.book,id)&&saved.book[id]!==incoming.book[id]);
  if(!missing.length&&!changed.length&&prior.length===Object.keys(incoming.book).length
    &&saved.id===incoming.id&&saved.stage===incoming.stage&&saved.field===incoming.field
    &&saved.solved===incoming.solved&&saved.returnTo===incoming.returnTo)return;
  return {missing,changed};
}

export function describeCheckpoint(run:BellRun){
  const stage={talk:'conversation',board:'investigation',battle:'battle '+(run.field+1),
    vote:'decision',bell:'ring the bell',done:'complete'}[run.stage];
  return (run.returnTo?'Dispatch '+run.id+' after chapter '+run.returnTo:'Chapter '+run.id)+' · '+stage;
}
