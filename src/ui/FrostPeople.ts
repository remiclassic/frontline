import type {Game} from '../Game';
import type {Frostfall} from '../core/Frostfall';
import {letters} from '../core/FrostPost';
import {frostContacts,type FrostContact} from '../sim/FrostCrowd';
import {flatDistance,districtName} from '../sim/FrostRoute';

const person=(id:string)=>frostContacts.find(c=>c.id===id)!;
const track=(c:FrostContact,label='Track')=>`<button data-act="frost-track" data-v="${c.id}">${label} ↗</button>`;
const post=(verb:string,id:string,text:string)=>`<button class="ffSend" data-act="frost-post" data-v="${verb}/${id}">${text}</button>`;
const location=(c:FrostContact)=>c.y<6?'Platform Seven':districtName(c);
function envelope(id:string){
  const letter=letters[id];
  return `<div class="ffEnvelope">
    <div class="ffPostmark" aria-hidden="true">✳</div>
    <small>WINTER POST &nbsp; / &nbsp; ${person(id).name} → ${person(letter.to).name}</small>
    <b>${letter.subject}</b><p>${letter.note}</p>
  </div>`;
}

/** All address and dialogue strings come from the fixed resident directory. */
export function peopleBook(g:Game,l:Frostfall,chart:boolean){
  const f=chart?g.frost:undefined,who=f?.contact;
  const {carrying,delivered=[]}=l.state.post??{};
  const to=carrying?person(letters[carrying].to):undefined;
  const answer=who&&delivered.find(id=>letters[id].to===who.id);
  let html=`<div class="ffRow"><strong>The Winter Post</strong><span>${delivered.length} / ${frostContacts.length} delivered</span></div>`;
  if(who){
    const status=f?.city.flight.state(who.id);
    const aside=status==='running'?'Keep moving! Follow me out of the street.':status==='hiding'?'Keep your voice down. They could still be outside.':'';
    html+=`<div class="ffStory"><b>${who.name} · ${who.role}</b><p>“${aside||(answer?letters[answer].answer:who.detail)}”</p></div>`;
  }
  if(carrying&&to){
    html+=envelope(carrying);
    html+=who?.id===to.id?post('deliver',to.id,'Hand the letter to '+to.name):
      `<div class="ffLine"><div><b>Find ${to.name}</b><small>${location(to)} · ${to.role}</small></div>${chart?track(to,'Follow letter'):''}</div>`;
  }else if(who&&!delivered.includes(who.id)){
    const dest=person(letters[who.id].to);
    html+=envelope(who.id)+post('collect',who.id,'Take to '+dest.name+' · '+location(dest));
  }else if(delivered.length===frostContacts.length){
    html+='<div class="ffStory"><b>All nine letters arrived</b><p>Thirteen came in through the kitchen. Behind shuttered windows they sang the old crossing song, just loud enough to hear.</p></div>';
  }else{
    html+='<p>Talk to a resident to collect a letter. Take it to the named recipient for a supply. Letters travel free and stay with you between expeditions.</p>';
  }
  if(delivered.length){
    html+=`<details><summary>Delivered letters · ${delivered.length}</summary>`+delivered.slice().reverse().map(id=>
      envelope(id)+'<p>'+person(letters[id].to).name+' · “'+letters[id].answer+'”</p>').join('')+'</details>';
  }
  html+='<div class="ffRow"><strong>Resident directory</strong><span>Three districts</span></div>';
  const order=f?frostContacts.map(c=>f.city.flight.at(c)):[...frostContacts];
  if(f)order.sort((a,b)=>flatDistance(f.position,a)-flatDistance(f.position,b));
  for(const c of order){
    const distance=f?Math.round(flatDistance(f.position,c))+' m · ':'';
    const mode=f?.city.flight.state(c.id);
    const state=(c.id===to?.id?' · Recipient':delivered.includes(c.id)?' · Sent':'')+
      (mode==='running'?' · Fleeing':mode==='hiding'?' · In cover':mode==='returning'?' · Returning':'');
    html+=`<div class="ffLine"><div><b>${c.name}</b> · ${c.role}<small>${distance}${location(c)}${state}</small></div>
      ${c.id===who?.id?'<em>Here</em>':chart?track(c):''}</div>`;
  }
  return html;
}
