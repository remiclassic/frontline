// A local paper prototype. All choices live only in this page.
'use strict';
const byId = id => document.getElementById(id);
function showPage() {
  const target = location.hash.slice(1);
  const key = target === 'homecoming' ? 'story' : byId('page-' + target) ? target : 'cover';
  document.querySelectorAll('.page').forEach(page => { page.hidden = page.id !== 'page-' + key; });
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + (/^\d\d$/.test(key) ? 'chapters' : key)) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const main = document.querySelector('main');
  main.focus({preventScroll:true});
  document.title = main.querySelector('.page:not([hidden]) h1').textContent + ' · FRONTLINE';
  if (key === 'homecoming') byId('homecoming').scrollIntoView();
  else window.scrollTo(0,0);
}
function study(code, title, blurb, inside, initial) {
  const root = byId('test-' + code);
  root.innerHTML = `<div class="label">Try the puzzle &nbsp; / &nbsp; Chapter ${code}</div>
    <h2>${title}</h2><p>${blurb}</p>
    <div class="panel">${inside}</div>
    <div class="controls"><button class="solid check">Check answer</button><button class="undo">Undo</button>
      <button class="hint">Hint</button><button class="reset">Reset</button></div>
    <p class="status" role="status"></p>`;
  const el = q => root.querySelector(q);
  function say(text=initial,good=false) {
    el('.status').textContent=text;
    el('.status').classList.toggle('good',good);
  }
  say();
  return {el,say,root};
}

const routes=[
  ['04','One repair crew','Mast','Span',
    'Nell marks the Dreadmarsh landings. At Twinfang, the mast warns you which link the reserve will contest.',
    'The truck reaches the causeway at Dreadmarsh. A second load of supplies meets your first link at Twinfang.'],
  ['08','First carriage','Millwrights','Printers',
    'The millwrights rig a dry test at Blackhammer and restore the Colossus deck at Broken City.',
    'The printers mark the first bend in the mould and show the sheltered route through the city drain.'],
  ['12','Who gets the seal?','Public record','Graft council',
    'A squad stands down in the capital. Rowan testifies before the Assembly. Senn signs the public correction.',
    'Couriers open a covered path to the square. Nell holds the survey while Rowan and Senn answer to the families.'],
  ['16','Which ground gives way?','Orchard','Rail yards',
    'The old trees go under. Winter freight comes through. Plant Bramble’s cutting in the station garden.',
    'The rail yards go under. The orchard flowers again. Carry the first basket onto Rivet and Timber’s ferry.']
];
const selected = [0,0,0,0];
const choicePanel=byId('choices');
choicePanel.innerHTML = '<p>Change any decision to follow one version of the journey. Every route brings all 43 households home. This preview leaves game saves untouched.</p>' +
  routes.map(([code,title,a,b],i)=>`<div class="gridpair"><div><div class="label"><a href="#${code}">Chapter ${code} ↗</a></div><h3>${title}</h3></div>
  <div class="options" role="group" aria-label="${title}">${[a,b].map((name,n)=>`<button data-i="${i}" data-n="${n}">${name}</button>`).join('')}</div></div>`).join('') +
  '<div id="result" aria-live="polite"></div><a class="choicesText" href="#16">Try the sanctuary puzzle →</a>';
function showDecisions(){
  choicePanel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',selected[+b.dataset.i]===+b.dataset.n));
  const variation=1+selected.reduce((n,v)=>2*n+v,0);
  byId('result').innerHTML=`<div class="label">Route ${variation} of 16 &nbsp; / &nbsp; Homecoming</div>
    <h2>${selected[3]?'The first ferry':'The station garden'}</h2>`+
    routes.map((r,i)=>'<p>'+r[4+selected[i]]+'</p>').join('')+
    '<p><em>Fit the last leaf. Ring the ninth bell.</em></p>';
}
choicePanel.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b)return;
  selected[+b.dataset.i]= +b.dataset.n;
  showDecisions();
});
showDecisions();

function bells(code,call) {
  const final=code==='16';
  const labels=['High','Low','Rest'];
  const info=final ? `<p>Forty-three delegates arrived. Forty-two walked and one was carried. Both work sites are clear. The river brings nine marks. The Cut holds six at most. Only one low site can take the remaining water, up to three marks.</p>
    <label class="tuner">Graft’s status <select class="town"><option value="">Choose</option><option>Occupied</option><option>Vacant</option></select></label>` : '';
  const row=call.map((n,i)=>`<select aria-label="Reply beat ${i+1}"><option value="">·</option>${labels.map(v=>'<option>'+v+'</option>').join('')}</select>`).join('');
  const water=final?`<div class="label">The surveyor’s model</div>
    <p>Divide nine marks between the Cut and the low site. Leave the spare vessel empty. Choose a source and then a receiver. Pour until one empties or the other fills.</p>
    <div class="model">
      ${lockBoard([9,5,4],['Cut','Low site','Spare'])}
      <div class="pour-actions"><button class="back">Undo pour</button> <button class="guide">Pour hint</button></div>
      <div class="help" role="status"></div>
    </div>
    <label class="tuner">Low site <select class="basin"><option value="">Choose a site</option><option>Orchard</option><option>Rail yards</option></select></label>
    <div class="consequence"></div>`:'';
  const {root,el,say}=study(code,final?'The last answer':'The chapel reply',
    final?'Senn sets down his key. “Show me where the other three go.” Account for Graft, answer the bell and preview which ground to flood.':
      'The chapel book shows a call of high, low, rest answered by rest, low, high. Set all four tabs to answer the call below. A silent beat still occupies a slot.',
    info+'<div class="label">Incoming call</div><div class="answer">'+call.map(x=>'<span class="note">'+x+'</span>').join('')+
    '</div><div class="label">Your reply</div><div class="answer reply">'+row+'</div>'+water,
    final?'Use the chapel rule from chapter 03. Both evacuation certificates are signed.':'The receiver is waiting. There is no time limit.');
  const fields=[...root.querySelectorAll('select')], notes=[...root.querySelectorAll('.reply select')];
  const model=final?bindLocks(el('.model'),[9,5,4],['Cut','Low site','Spare'],[6,3,0],(msg,good)=>{
    el('.help').textContent=good?'The gauge holds. Six through the Cut, three through one low site.':msg||'Select a vessel to pour from.';
    say();
  }):null;
  const read=()=>fields.map(f=>f.value);
  const first=read(),history=[];
  let current=first;
  function display(values){
    current=values;
    fields.forEach((f,i)=>{f.value=values[i];});
    el('.undo').disabled=!history.length;
    if(final){
      const pick=el('.basin').selectedIndex;
      el('.consequence').textContent=pick?routes[3][3+pick]:'Choose a site to see the cost.';
    }
    say();
  }
  fields.forEach(f=>f.onchange=()=>{history.push(current);display(read());});
  el('.undo').onclick=()=>display(history.pop());
  el('.reset').onclick=()=>{history.length=0;model?.reset();display(first);};
  el('.hint').onclick=()=>say('Read the incoming call from right to left, including rests.'+(final?' Count the delegate on the stretcher. Aim for six in the Cut and three at the low site.':''));
  el('.check').onclick=()=>{
    if(final&&el('.town').value!=='Occupied')return say('A missing star means someone was carried. Check the household leaves.');
    if(notes.some(n=>!n.value))return say('Choose a value for every beat. Use Rest for silence.');
    const wrong=notes.findIndex((n,i)=>n.value!==call[call.length-1-i]);
    if(wrong!==-1)return say('The receiver rejects beat '+(wrong+1)+'. Check its matching beat at the other end of the call.');
    if(!final)return say('The chapel gutters light up. A scratched sign points to the timber passage.',true);
    if(!model.solved()||!el('.basin').value)return say('The bell answers. Choose a low site and route all nine marks within capacity.');
    selected[3]=el('.basin').selectedIndex-1;
    showDecisions();
    say('Nine marks accounted for. Eight bells answer, then a little hand bell. '+routes[3][4+selected[3]],true);
  };
  if(final){
    el('.check').textContent='Set the river';
    el('.undo').textContent='Undo selection';
    el('.controls').insertAdjacentHTML('afterend','<a class="choicesText" href="#choices">See the whole journey →</a>');
  }
  display(first);
}
bells('03',['Low','Rest','High','High']);
bells('16',['High','Rest','Low','High','Low']);

function lockBoard(cap,vessels) {
  return '<div class="jugs">'+cap.map((n,i)=>`<button><span class="tank" style="height:${n*17}px"><i></i></span><span>${vessels[i]}</span><strong></strong></button>`).join('')+'</div><div class="label tally"></div>';
}

function equalLocks() {
  const cap=[8,5,3],vessels=['West','East','Spare'];
  const {root,el,say}=study('06','The equal locks',
    'Leave four measures in each of the two large vessels. Choose a source, then a receiver. A pour stops when the source is empty or the receiver is full.',
    lockBoard(cap,vessels),
    'Select a vessel to pour from.');
  el('.check').remove();
  const model=bindLocks(root,cap,vessels,[4,4,0],say);
  el('.reset').onclick=model.reset;
}

function bindLocks(root,cap,vessels,goal,say) {
  const el=q=>root.querySelector(q);
  const jugs=[...root.querySelectorAll('.jugs button')];
  const undo=el('.back, .undo'),hint=el('.guide, .hint');
  let state=cap.map((v,i)=>i?0:v),src=-1;
  const history=[];
  function pour(values,a,b){
    const moved=Math.min(values[a],cap[b]-values[b]);
    return values.map((n,i)=>n+(i===b?moved:0)-(i===a?moved:0));
  }
  const won=s=>s.every((n,i)=>n===goal[i]);
  // A breadth-first search keeps the hint correct after any detour.
  function nextHint(){
    const queue=[[state,'']],seen=new Set([state.join()]);
    for(const [s,path] of queue){
      if(won(s))return path;
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        if(i===j)continue;
        const next=pour(s,i,j);
        if(seen.has(next.join()))continue;
        seen.add(next.join());
        queue.push([next,path||('Try '+vessels[i]+' → '+vessels[j]+'.')]);
      }
    }
    return 'Reset the model and start from the first vessel.';
  }
  function draw(msg){
    jugs.forEach((b,i)=>{
      b.setAttribute('aria-pressed',src===i);
      b.querySelector('strong').textContent=state[i]+' / '+cap[i];
      b.querySelector('i').style.height=(100*state[i]/cap[i])+'%';
    });
    undo.disabled=!history.length&&src===-1;
    el('.tally').textContent='Pours · '+history.length;
    if(won(state))say('The ferry floats level. The crew lowers its ramp. Solved in '+history.length+' pours.',true);
    else say(msg||(src===-1?undefined:'Pouring from '+vessels[src]+'. Choose the receiving vessel.'));
  }
  jugs.forEach((b,i)=>b.onclick=()=>{
    if(src===i){src=-1;return draw();}
    if(src===-1){
      if(!state[i])return draw('That vessel is empty.');
      src=i;return draw();
    }
    if(state[i]===cap[i])return draw('That vessel is full. Choose another.');
    history.push(state);state=pour(state,src,i);src=-1;draw();
  });
  undo.onclick=()=>{if(src===-1)state=history.pop();src=-1;draw();};
  hint.onclick=()=>{src=-1;draw(nextHint());};
  draw();
  return {solved:()=>won(state),reset:()=>{history.length=0;state=[cap[0],0,0];src=-1;draw();}};
}
equalLocks();

function timetable(){
  const initial=['Mail','Plough','Clinic','Bell'];
  const {root,el,say}=study('08','Snowbell departures',
    'The mail leaves immediately before the clinic. The plough runs earlier than the mail. The bell wagon leaves after the plough and cannot be last.',
    '<div class="options">'+initial.map(()=>'<button></button>').join('')+'</div>',
    'Select two departures to swap their positions.');
  const items=[...root.querySelectorAll('.options button')],history=[];
  let start=-1,list=initial.slice();
  function draw(){
    items.forEach((b,i)=>{b.textContent=(i+1)+' · '+list[i];b.setAttribute('aria-pressed',start===i);});
    el('.undo').disabled=start===-1&&!history.length;
    say(start===-1?undefined:'Choose a second departure to swap with '+list[start]+'.');
  }
  items.forEach((b,i)=>b.onclick=()=>{
    if(start<0)start=i;
    else{
      if(start!==i){
        history.push(list.slice());
        [list[i],list[start]]=[list[start],list[i]];
      }
      start=-1;
    }
    draw();
  });
  el('.undo').onclick=()=>{if(start<0)list=history.pop();start=-1;draw();};
  el('.reset').onclick=()=>{history.length=0;start=-1;list=initial.slice();draw();};
  el('.hint').onclick=()=>say('Keep Mail and Clinic together. With the plough ahead of both and the bell barred from the last slot, where can the pair fit?');
  el('.check').onclick=()=>{
    start=-1;draw();
    const [mail,plough,clinic,bell]=initial.map(item=>list.indexOf(item));
    if(mail+1!==clinic)return say('The clinic has to follow the mail immediately.');
    if(plough>mail)return say('The plough must run before the mail.');
    if(bell<plough||bell===3)return say('The bell must follow the plough and cannot finish the timetable.');
    say('The platform clears. Choose the crew for the first carriage on the Decisions page.',true);
  };
  draw();
}
timetable();
window.addEventListener('hashchange',showPage);
showPage();
