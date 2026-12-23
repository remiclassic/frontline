import type {Game} from '../Game';
import {Vector3} from 'three/webgpu';
import {discoverMoon,moon} from '../core/CampDiscoveries';
import {button,grid} from './Guide';
import {books,plate} from './housing/HomeBooks';
import {MoonMoth} from './MoonMoth';
import {MoonTrail,LANTERN_SITE,MOON_SITE} from './MoonTrail';
import type {Walker} from './Walker';

const book=books.find(b=>b.id==='moth')!;

export class MoonDiscovery {
  private trail:MoonTrail;
  private moth?:MoonMoth;
  private state=moon();
  private flight=0;
  private landing?:Vector3;
  private approach=new Vector3();
  constructor(private game:Game,private walker:Walker){
    this.trail=new MoonTrail(game,walker);
  }
  reload(){this.state=moon();}
  get destination(){
    if(this.state.stage==='followed')return {...MOON_SITE,name:'Sorrel’s Garden · Moon moth'};
    if(this.state.stage!=='found')return {...LANTERN_SITE,name:'Infirmary · Clover’s lantern'};
  }
  action(){return this.trail.action();}
  finishBook(){
    if(this.state.stage!=='hidden')return {ok:true,message:this.state.hint};
    const result=discoverMoon('read');
    this.reload();
    return result;
  }
  toggle(){
    const result=discoverMoon('cosmetic');
    this.reload();
    this.landing=undefined;
    if(this.state.cosmetic)this.flight=1.85;
    return result.message;
  }
  use(action:'follow'|'meet'|'recall'){
    const result=action==='recall'?
      (this.state.cosmetic?{ok:true,message:'One little moon returns to your shoulder.'}:discoverMoon('cosmetic')):
      discoverMoon(action);
    this.reload();
    if(result.ok){
      this.landing=action==='meet'?this.trail.guidePosition.clone():undefined;
      if(this.state.cosmetic)this.flight=1.85;
      this.game.audio.award();
    }
    return {...result,track:result.ok&&action!=='recall'};
  }
  journal(){
    const {stage,hint,cosmetic}=this.state;
    const text={
      hidden:'Someone left a page from Clover’s notebook beside the infirmary lantern.',
      read:'She counted forty little moons. Thirty-nine flew out the window. Where did the last one go?',
      followed:'A pair of green wings lifted from the handle. I followed them toward Sorrel’s Garden.',
      found:'I held still. Six tiny feet found the seam of my coat. Now I know why Clover counted twice.'
    }[stage];
    const clue=stage==='found'?(cosmetic?'Visit Clover’s lantern to call the moth for another flight.':'The moth is resting. Wear it again here or call it at the lantern.'):hint;
    const target=this.destination;
    const read=button('moonbook',stage==='hidden'?'Read The Seventh Patient':'Reread Clover’s story','Clover · Infirmary notes','record');
    const reward=button('find:moth',cosmetic?'Let the moth rest':'Wear the moon moth','Animated shoulder cosmetic · Warcamp','custom',true);
    return '<article class="wc-find wc-moon"><div class="wc-plate">'+plate(book,3)+'</div><small>FIELD NOTES &nbsp; / &nbsp; 02</small><h3>The Fortieth Moon</h3><p>'+text+'</p><strong>'+clue+'</strong></article>'+
      grid(read,target?button('track:moon',stage==='hidden'?'Find the lantern':'Track discovery',target.name,'campaign',true):reward);
  }
  reading(){
    return '<article class="wc-find wc-letter"><small>CLOVER &nbsp; / &nbsp; INFIRMARY NOTES</small>'+
      book.pages.map((page,i)=>'<p>'+(i===0?'<span class="wc-plate">'+plate(book,i)+'</span>':'')+page.replaceAll('\n','<br>')+'</p>').join('')+
      '</article>'+button('moonfinish',this.state.stage==='hidden'?'Finish reading':'Return to field notes','The Fortieth Moon','record',true);
  }
  tick(dt:number,outside:boolean){
    this.trail.tick(dt,this.state.stage,outside);
    if(!this.state.cosmetic){
      if(this.moth){this.moth.dispose();this.moth=undefined;}
      return;
    }
    const shoulder=this.walker.actor.leftShoulder;
    // Follow the sleeve pivot in chest space without inheriting the swinging arm rotation.
    if(!shoulder.parent)return;
    if(!this.moth){
      this.moth=new MoonMoth();
      this.moth.root.name='The Fortieth Moon · Shoulder';
      this.moth.root.scale.setScalar(1.24);
    }
    const moth=this.moth;
    const root=moth.root;
    if(root.parent!==shoulder.parent)shoulder.parent.add(root);
    const reduced=this.game.settings.data.reducedMotion;
    this.flight=reduced?0:Math.max(0,this.flight-dt);
    const t=this.flight/1.85,arc=Math.sin(t*Math.PI),sweep=t*Math.PI*2;
    root.position.copy(shoulder.position);
    root.position.x-=.067+arc*(.36+.16*Math.sin(sweep));
    root.position.y+=.117+arc*.47;
    root.position.z+=.056+arc*.42*Math.cos(sweep);
    if(this.landing&&t>0){
      shoulder.parent.worldToLocal(this.approach.copy(this.landing));
      root.position.lerp(this.approach,t*t*(3-2*t));
    }else this.landing=undefined;
    root.rotation.set(.49-.36*arc,.38+arc*Math.sin(sweep),.24-.53*arc);
    moth.tick(dt,this.flight>.12,reduced);
  }
  dispose(){this.trail.dispose();this.moth?.dispose();}
}
