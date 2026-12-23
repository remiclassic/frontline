import type { Game } from '../Game';
import { BlackwakeStage, type BlackwakeOptions, type Shot, type Voice } from '../render/BlackwakeStage';
import { QuayScreen } from './QuayFilm';

export type { BlackwakeOptions };
type Beat=[Shot,number,Voice,string];
const titles={wake:'The fourth knock',gate:'Coffin ships',truth:'The dead watch',choice:'One tide',dawn:'Roll call'};

/** The renewed flag of truce has been granted to a funeral ship. Every
 * reference to the crew or their evidence is conditional on this save. */
export function blackwakeScript({scene,cls,route,first,secret,ending}:BlackwakeOptions):Beat[]{
  const ally=cls==='medic'?'Rivet':'Clover',away=ending==='evacuate';
  switch(scene){
    case 'wake':return [
      ['wreck',5,'','Gull Quay. Both armies fall silent as a funeral ship runs aground.'],
      ['flag',4.4,'Iona','Fresh truce flag. I went up to the bridge. Nobody there.'],
      ['knock',3.7,'','Three knocks from inside the last coffin. Then a fourth.'],
      ['open',3.6,'Captain','Give me a hand with the lid. Easy.'],
      ['breath',5,'Survivor','Please. My mother’s out there. She buried me in March.'],
      ['roll',4.8,ally,ally==='Clover'?'I took his name off the ward list myself. His whole company drowned.':
        'I built the memorial for his company. I cut his name into the oak.'],
      ['buried',3.9,'Survivor','They read us the names before we sailed. In case we wrote home.'],
      ['evidence',5.6,'Iona',first==='baker'?'Mara bakes two hundred loaves every night for Blackwake. That fort’s been empty for years.':
        first==='porter'?'Penn copied the last transfers to Blackwake. This man was on the list. The date was yesterday.':
        'There’s salt in the hold and fresh bread in every coffin. The sacks are stamped Blackwake.'],
      ['lead',4.6,'Captain',route==='alongside'?'I’ll take the boat in under the crane at Smugglers’ Landing. Keep him here.':
        route==='beacon'?'I know that light. I’ll take the Signal Steps below the old clinic. Stay with him.':
        'Put us ashore at the South Mole. We’re going to find the rest of his company.']
    ];
    case 'gate':return [
      ['rise',5,'','Through the squall, the twin lights of Blackwake.'],
      ['convoy',4.4,ally,'One ship in. Two more behind her. All flying the truce.'],
      ['cargo',4.3,'','At the gatehouse, the lids come off. The dead stand up in ranks.'],
      ['orders',4.5,'Captain','That’s our uniform. Those are our officers giving the orders.'],
      ['witness',4.2,ally,'The Ferryman has seen us. Get off the skyline.']
    ];
    case 'truth':return [
      ['uniform',4.6,'Captain','Commodore Vey. How long have you been sending our people down here?'],
      ['vey',5,'Commodore Vey','Nine winters. The first year, I asked for volunteers.'],
      ['chain',4.7,'Commodore Vey','Then it came up through the well. Ate its way along the sea road.'],
      ['account',5,'Captain',secret?'I’ve got the roll. Your signature beside every name. Who signed for your son?':
        'We found your son’s coat in the chapel. Did he volunteer?'],
      ['son',5.1,'Commodore Vey','I signed for him. His mother still wears black.'],
      ['lure',3.9,'','The chains go slack. A yellow light breaks the surface.'],
      ['jaw',4.4,'Commodore Vey','There. Now you know what we’ve been holding back.']
    ];
    case 'choice':return [
      ['still',4.1,'','The Undertow sinks. Under the broken floor, something answers.'],
      ['eyes',4.7,ally,'More lights moving up the channel. We’ve got one tide.'],
      ['flood',5.8,'Iona','I can get them all off if we flood the sea road behind us. That cuts off every town on the coast.'],
      ['guard',5.4,'Commodore Vey','Hold the fort and the relief ships get through. I’ll need every soul left here. Yours too.'],
      ['weigh',4.6,'Captain','Open the line to the barracks. They’ll hear the order from me.']
    ];
    case 'dawn':return [
      ['verdict',5.2,'Captain',away?'All companies to the boats. Last one off opens the gates. Let the road go under.':
        'We hold Blackwake. Send the relief ships through. I’ll take first watch.'],
      ['change',5.4,'',away?'By dawn, the sea has swallowed the road. At East Bridge the field hospital fills up.':
        'Relief ships clear the strait. East Bridge becomes a garrison post for the coast.'],
      ['return',4.7,'Survivor',away?'I saw my mother through the ward window. I couldn’t go in.':
        'They’ve given me a bunk at East Bridge. I can see my mother’s house.'],
      ['proof',5.3,ally,secret?'We sent the roll to the families. Some are already here. They want Vey brought out in irons.':
        'Families have been coming up to the bridge all morning. We still don’t have a list.'],
      ['mother',4.2,'Survivor','What do I tell her when she asks where I’ve been?'],
      ['end',5.6,'Captain','Tell her what happened. When she asks who gave the order, send her to me.']
    ];
  }
}

export class BlackwakeFilm extends QuayScreen<Shot,Voice>{
  constructor(g:Game,host:HTMLElement,options:BlackwakeOptions,finish:(complete:boolean)=>void){
    const a=g.audio,scene=options.scene;
    super(g,host,{
      title:titles[scene],scene,cls:options.cls,beats:blackwakeScript(options),stage:()=>new BlackwakeStage(g,options),
      voiceIndex:{Captain:0,Clover:1,Iona:3,Rivet:2,Survivor:4,'Commodore Vey':5},
      score:shot=>shot==='rise'||shot==='change'||shot==='end'?'atlas':'quiet',
      cut:shot=>{
        if(['wreck','convoy','lead','flood'].includes(shot))a.play('carHorn','sfx',.24,.33);
        if(['rise','still','jaw','eyes','change'].includes(shot))a.play('boom','amb',.45,.37);
        if(['open','chain','uniform','cargo'].includes(shot))a.play('hatch','sfx',.46,.47);
        if(['flag','orders','return','proof'].includes(shot))a.play('cloth','sfx',.34,.57);
        if(['lure','son','verdict'].includes(shot))a.storyNote('call');
      },
      sound:(shot,age,n)=>{
        if(shot==='knock'&&age>[.19,.67,1.16,2.64][n])a.play('thud','sfx',n===3?.19:.43,.73-.054*n++);
        if(['wreck','uniform','chain','jaw','eyes'].includes(shot)&&n<4&&age>.21+n*.83){
          a.play('boom','amb',.09+n*.02,.5-.05*n++);
        }
        const motif=shot==='rise'?[5,4,1,0]:shot==='change'?[1,4,5,1]:shot==='end'?[5,4,1,5]:undefined;
        if(motif&&n<motif.length&&age>[.24,.9,1.55,3.19][n])a.piano(motif[n++],true);
        return n;
      },
    },finish);
    const root=host.querySelector<HTMLElement>('.quay-film')!;
    root.classList.add('blackwake-film');
    root.querySelector('small')!.textContent={wake:'Gull Quay',gate:'Blackwake',truth:'Sea well',choice:'Sea well',dawn:'East Bridge'}[scene];
    root.querySelectorAll<HTMLElement>('[data-quay-film]').forEach(b=>b.dataset.blackwakeFilm=b.dataset.quayFilm);
  }
}
