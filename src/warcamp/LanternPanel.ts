import {nextStop,rank,runs,standing,type Lantern,type Stop} from '../core/HollowLantern';
import {button,grid} from './Guide';

const places={
  soup:'the crate south of the Copper Acorn',
  tally:'the crate south of the Quartermaster’s stall',
  wick:'the crate north of the Barracks',
  nell:'Nell at the Muckhole bar',
  watch:'Flint by the Grand War Table or his notice south of the Barracks'
};
const labels={idle:'Smuggling contract',collect:'Collect the parcel',carry:'Deliver the parcel',
  summons:'Watch summons',search:'Investigate the shipment',proof:'File the evidence'};

export function lanternPrompt(state:Lantern,stop?:Stop){
  if(stop&&stop===nextStop(state))return labels[state.stage]+' · '+runs[state.reports.length].title;
}
export function lanternPanel(s:Lantern,stop:Stop|undefined,named:boolean){
  const points=standing(s),job=runs[s.reports.length],target=nextStop(s);
  const at=!!target&&stop===target;
  const act=(id:string,name:string,detail='')=>button('muck:run-'+id,name,detail);
  let title='The night register',line='',controls='';
  if(job&&target){
    title=job.title;
    const where=places[target];
    switch(s.stage){
      case 'idle':
        line=at?job.pitch+' The parcel holds '+job.cargo+'.':'Meet '+where+' for the next smuggling contract.';
        if(at){
          controls=act('accept','Accept contract','Collect at '+places[job.pickup]);
          if(points>=3)controls+=act('direct','Take the parcel from Nell','Lamplighter privilege · Skip collection');
        }
        break;
      case 'collect':
        line='Pick up '+job.cargo+' at '+where+'.';
        if(at)controls=act('take','Lift the false bottom','Carry to '+places[job.drop]);
        break;
      case 'carry':
        line='You’re carrying '+job.cargo+'. Leave it at '+where+'.';
        if(at)controls=act('deliver','Make the drop','The watch will open an inquiry');
        break;
      case 'summons':
        line=at?'Flint · '+job.question+' Your report is permanent.':'Delivery made. Answer the summons from '+where+'.';
        if(at)controls=grid(act('route','Disclose the route','Close now · +1 trust'),act('look','Protect the courier','Find evidence · +2 trust on return'));
        break;
      case 'search':
        line='Flint · '+job.question+' Search '+where+' for another explanation.';
        if(at)controls=act('trace','Examine the packing','Record the evidence for Flint');
        break;
      case 'proof':
        line=job.clue+' Return to '+where+'.';
        if(at)controls=act('evidence','File the evidence','Keep the route secret · +2 trust');
        break;
    }
  }else line='All three inquiries are closed. '+(points>=5?'A folded letter waits under the last page.':'The Hollow Lantern marks your name beside the last delivery.');
  const records=s.reports.map((outcome,i)=>'<p><strong>'+runs[i].title+'</strong> · '+
    (outcome==='route'?runs[i].report:runs[i].verdict)+'</p>').reverse().join('');
  const bonus=points>=5?'<blockquote>Captain, the youngest at the mill drew a fourth house on the envelope. “For the next family,” she said. I’ve left a line for them in the book. — Nell</blockquote>':
    '<p>At 3 trust Nell can pack a remaining contract at the bar. At 5 she leaves a private letter.</p>';
  return '<article class="wc-find"><small>HOLLOW LANTERN · '+rank(points)+' · '+points+'/6 TRUST</small>'+
    '<h3>'+title+'</h3><strong>'+(job?labels[s.stage]+' · ':'')+s.reports.length+'/3 closed</strong><p>'+line+'</p></article>'+controls+
    '<article class="wc-find"><small>WEST WATCH · FLINT</small><p>'+
    (named?'“You named Nell in the old register. I’ll take your word for the rest, Captain.”':'“Your last report left a blank. I’ll take evidence in place of a name.”')+'</p>'+records+bonus+'</article>';
}
