// Display cache only. This history never grants rewards, items or ratings.
export type Result={round:string;mode:string;map:string;result:'Win'|'Loss'|'Draw';at:number};
export function historyFor(storage:Pick<Storage,'getItem'|'setItem'>,link:{owner:string;source:string},row?:Result){
  const key='frontline.matchHistory.'+link.owner+'.'+link.source;
  let rows:Result[]=[];
  try{
    const data=JSON.parse(storage.getItem(key)??'[]');
    if(Array.isArray(data))rows=data.filter(q=>q&&typeof q.round==='string'&&typeof q.mode==='string'&&
      typeof q.map==='string'&&['Win','Loss','Draw'].includes(q.result)&&Number.isSafeInteger(q.at)&&Math.abs(q.at)<8e15).slice(0,30);
  }catch{/* A damaged display cache must never prevent login. */}
  if(row&&!rows.some(q=>q.round===row.round)){
    rows=[row,...rows].slice(0,30);
    try{storage.setItem(key,JSON.stringify(rows));}catch{/* Private browsing. */}
  }
  return rows;
}
export function drawResults(el:HTMLDetailsElement,link?:{owner:string;source:string}|null,row?:Result){
  el.replaceChildren();
  if(!link)return;
  let rows:Result[];
  try{rows=historyFor(localStorage,link,row);}catch{return;}
  if(!rows.length)return;
  const label=document.createElement('summary');
  label.textContent='Recent battles · '+rows.filter(r=>r.result==='Win').length+' wins in '+rows.length;
  el.append(label);
  for(const r of rows){
    const p=document.createElement('p');
    p.textContent=new Date(r.at).toLocaleDateString()+' · '+r.map+' · '+r.mode+' · '+r.result;
    el.append(p);
  }
  const note=document.createElement('small');
  note.textContent='Last 30 official PvP results on this device. Unranked.';el.append(note);
}
