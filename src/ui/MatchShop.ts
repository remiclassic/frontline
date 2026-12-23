import type { Game } from '../Game';
import { clearAfterExit, gameDialog } from './ScreenExit';
import type { Match } from '../sim/Match';
import type { FieldOffer } from '../sim/FieldShop';
import { arsenalItem, families, familyIds } from '../core/Arsenal';
import { savedKit } from '../core/Kits';
import { keyName } from '../core/Bindings';
import { arsenalArt } from './ArsenalArt';
import './matchShop.css';

const crest = '<svg viewBox="0 0 24 24" class="mc-coin" aria-hidden="true"><path fill="currentColor" d="M12 1 22 6.5v11L12 23 2 17.5v-11Z"/><path fill="#55300f" d="m12 5 5 7-5 7-5-7Z"/><path fill="#ffdf80" d="m12 9 2 3-2 3-2-3Z"/></svg>';
const pips = (rank:number) => '<span class="mc-rank" aria-label="Tier '+rank+' of 3">'+[1,2,3].map(i=>'<i class="'+(i<=rank?'filled':'')+'"></i>').join('')+'</span>';
const art = (item:FieldOffer) => arsenalArt(arsenalItem(item.id)!);
const cost = (value:number) => crest+value.toLocaleString('en');
const escapeText = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export class MatchShop {
  private panel = gameDialog('matchShop', true);
  private match?: Match;
  private resume = false;
  private category='all';
  private selected='';
  private note='';
  private game:Game;
  private last='';

  constructor(game:Game) {
    this.game=game;
    const panel=this.panel;

    panel.setAttribute('aria-labelledby','mcTitle');
    document.body.append(panel);
    panel.addEventListener('wheel',e=>{
      const tabs=(e.target as HTMLElement).closest<HTMLElement>('.mc-families');
      if (!tabs || !e.deltaY || e.deltaX || tabs.scrollWidth<=tabs.clientWidth) return;
      e.preventDefault();
      tabs.scrollLeft+=e.deltaY;
    },{passive:false});
    panel.addEventListener('cancel',e=>{e.preventDefault();this.close();});
    panel.addEventListener('click',e=>{
      const el=(e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!el || !this.match || el.disabled) return;
      const shop=this.match.shop;
      const {pick, family, go}=el.dataset;
      game.audio.uiClick();
      this.note='';
      if(go==='back') {this.close();return;}
      if (family) {
        this.category=family;
        const options=this.filtered(shop.offers());
        if (!options.some(o=>o.id===this.selected)) this.selected=options[0]?.id ?? shop.equipped;
      } else if (pick) this.selected=pick;
      else if (go==='upgrade' || go==='equip') {
        const item=shop.offers().find(o=>o.id===this.selected);
        if (!item) return;
        const error=go==='upgrade' ? shop.upgrade() : shop.buy(item.id);
        this.note=error ?? (go==='upgrade' ? item.name+' · Tier '+shop.level : item.name+' equipped');
        if (!error) game.audio.resupply();
        this.last='';
      }
      this.draw(!!family,el.dataset.pick?'pick':family?'family':'go');
    });
  }

  get open() {return this.panel.open;}
  key(code:string) {
    if (this.open) {
      if (code==='Escape'||code==='Digit9') this.close();
      return true;
    }
    if (code!=='Digit9') return false;
    this.show();
    return true;
  }

  show() {
    const g=this.game, m=g.match;
    if (!m || m.frostfall || m.mechs?.arena || m.over || g.ui.modalOpen || g.ui.mapOpen || g.spectate || this.open ||
        !['deploy','playing','paused'].includes(g.state) || g.state!=='deploy' && m.player.state!=='alive') return;
    this.match=m;
    this.resume=g.state==='playing';
    if(this.resume) g.pause();
    if(g.state==='deploy') {
      const cls=m.roleTaken(m.player,g.choice.cls)?'rifleman':g.choice.cls;
      m.shop.preview(cls,m.opts.training||g.testing?'standard':savedKit(cls).id);
    }
    m.shopping=true;
    this.note='';
    this.category='all';
    this.selected=m.shop.equipped;
    this.draw(true);
    this.panel.showModal();
    this.panel.querySelector('.mc-card.selected')?.scrollIntoView({block:'nearest'});
    this.panel.querySelector<HTMLButtonElement>('.mc-card.selected')?.focus({preventScroll:true});
  }

  close(dispose=false) {
    if(this.match)this.match.shopping=false;
    this.match=undefined;
    if(this.open)this.panel.close();
    clearAfterExit(this.panel);
    if(this.resume && !dispose)this.game.resume();
    this.resume=false;
    this.last='';
  }

  update(m:Match) {
    const shop=m.shop, g=this.game;
    const key=keyName(g.settings.data.binds.Digit9??'Digit9');
    const version=shop.credits+'/'+shop.level+'/'+key;
    if(this.last===version)return;
    this.last=version;
    const deploy=document.getElementById('depShop')!;
    deploy.innerHTML='Shop <span>'+cost(shop.credits)+'</span>';
    document.getElementById('shopBalance')!.innerHTML=(g.touch?'•••':'<kbd>'+escapeText(key)+'</kbd>')+' Shop '+cost(shop.credits)+(shop.level?pips(shop.level):'');
  }

  private filtered(all: FieldOffer[]) {
    return all.filter(q=>this.category==='all'||(this.category==='owned'?q.owned:q.family===this.category))
      .sort((a,b)=>Number(b.owned)-Number(a.owned)||a.price-b.price);
  }

  private draw(reset:boolean,focus?:string) {
    const shop=this.match!.shop, panel=this.panel;
    const all=shop.offers(), list=this.filtered(all);
    const current=all.find(q=>q.equipped);
    const selected=all.find(q=>q.id===this.selected)??current??list[0];
    const shelf=panel.querySelector('.mc-shelf')?.scrollTop??0;
    const scroll=panel.querySelector('.mc-families')?.scrollLeft??0;
    const shortNames:Record<string,string>={smg:'SMGs',light:'Light',heavy:'Heavy',marksman:'Marksman',sniper:'Sniper',assault:'Assault',battle:'Battle',launcher:'Pulse',hunt:'Hunts'};
    const filters=[['all','All'],['owned','Owned'],...familyIds.filter(f=>all.some(i=>i.family===f)).map(f=>[f,shortNames[f]??families[f]])];
    const actions=()=>{
      if(!current)return '<p>This mission reserves your primary slot.</p>';
      const upgrade=selected.equipped;
      const price=upgrade ? shop.upgradeCost : selected.owned ? 0 : selected.price;
      const short=price===null?0:price-shop.credits;
      const label=upgrade ? price===null?'Fully upgraded':'Upgrade to tier '+(selected.level+1) : selected.owned?'Equip':'Buy & equip';
      return '<button data-go="'+(upgrade?'upgrade':'equip')+'" class="mc-buy" '+(price===null||short>0?'disabled':'')+'>'+label+(price?' <span>'+cost(price)+'</span>':'')+'</button>'+
        '<p class="mc-note" aria-live="polite">'+escapeText(this.note||(short>0?'Earn '+short+' more credits':upgrade?'Equipped · '+current.name:'Using '+current.name))+'</p>';
    };
    panel.innerHTML=
      '<header><div><small>Squad quartermaster</small><h2 id="mcTitle">Match shop</h2></div>'+
      '<strong class="mc-cash">'+cost(shop.credits)+'</strong>'+
      '<button class="mc-back" data-go="back">'+(this.resume?'Resume':'Done')+' &times;</button></header>'+
      '<nav class="mc-families" aria-label="Filter equipment">'+filters.map(([id,title])=>
        '<button data-family="'+id+'" aria-pressed="'+(id===this.category)+'">'+title+'</button>').join('')+'</nav>'+
      '<div class="mc-layout"><div class="mc-shelf">'+list.map(o=>
        '<button data-pick="'+o.id+'" class="mc-card '+(selected.id===o.id?'selected':'')+'" aria-pressed="'+(selected.id===o.id)+'">'+
        '<span class="mc-info">'+(o.equipped?'Equipped':o.issued?'Issued':o.owned?'Owned':cost(o.price))+pips(o.level)+'</span>'+
        art(o)+'<b>'+escapeText(o.name)+'</b></button>').join('')+'</div>'+
      '<section class="mc-detail"><small>'+families[selected.family]+'</small><h3>'+escapeText(selected.name)+'</h3>'+
      '<div class="mc-display">'+art(selected)+'</div>'+
      '<div class="mc-tier">Tier '+selected.level+' / 3 '+pips(selected.level)+'</div>'+
      '<p class="mc-effect">Each tier gives 8% faster recovery and 8% steadier handling.</p>'+
      actions()+'</section></div>'+
      '<footer>Earn credits for time alive, score and teamwork. Keep purchases through respawns. Credits and upgrades reset each match.</footer>';
    panel.querySelector('.mc-shelf')!.scrollTop=reset?0:shelf;
    if(reset || this.note)panel.querySelector('.mc-card.selected')?.scrollIntoView({block:'nearest'});
    panel.querySelector('.mc-families')!.scrollLeft=scroll;
    const target=focus==='pick'?'.mc-card.selected':focus==='family'?'[data-family][aria-pressed=true]':'.mc-buy:not(:disabled)';
    if(focus)(panel.querySelector<HTMLButtonElement>(target)??panel.querySelector<HTMLButtonElement>('.mc-card.selected'))?.focus({preventScroll:true});
  }
}
