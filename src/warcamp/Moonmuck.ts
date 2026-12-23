import * as T from 'three/webgpu';
import type {Game} from '../Game';
import {Muckhole,cellarDoor} from './Muckhole';
import {button,grid} from './Guide';
import {lanternPanel,lanternPrompt} from './LanternPanel';
import {nextStop,type Stop} from '../core/HollowLantern';
import {freightPanel} from './MooncapPanel';
import {Passage} from '../core/MooncapPassage';
import {crossing,voyages} from '../core/MooncapTrade';
import {PassageView} from './PassageView';
import {completePassage,freightState,tradeFreight,lanternState,runLantern,advanceMuck,muckCase,favours,collectMuckBook,muckBooks} from '../core/CampDiscoveries';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';
import type {Walker} from './Walker';

const watchNotice={x:-15,z:12.5,yaw:1.6};
export const muckSites:{x:number;z:number;yaw:number;id?:string;title?:string;by?:string;body?:string;end?:string}[]=[
  {x:15,z:15.9,yaw:-1.6,id:'soup',title:'The Soup Register',by:'Pip, Copper Acorn',
    body:'Tuesday. A fellow brought in six bottles of soup. I asked why the soup was glowing. “Fresh,” he said.',
    end:'Wednesday. Found him on the steps with a spoon, trying to get the last bit out through the neck. I lent him a bowl. He looked at it for a long time.'},
  {x:12,z:22.8,yaw:-1.6,id:'tally',title:'One Crate Short',by:'Fern’s pocket ledger',
    body:'Twelve bottles in the straw. Eleven seals in black wax, each stamped with a crescent. The twelfth had a moon cut from the heel of a boot.',
    end:'Ratwater. I know the cobbler who made that heel. He’s been walking round in circles all morning looking for it.'},
  {x:-16,z:5.5,yaw:1.6,id:'wick',title:'The Unlit Wick',by:'A carter’s night book',
    body:'At the fork I hung a lantern on the axle and pinched out the flame. A paw tapped twice under the boards. That was how I met the Hollow Lantern.',
    end:'They took the blue bottles and left a sack of letters. Every one addressed to a house the river took last spring. I know where three of those families went. I’ll start there.'},
  cellarDoor,watchNotice
];
const wood=0x693c2e,ink=0x201d30,paper=0xffdc95,blue=new T.Color(.04,1.8,2.6);
function notice(){
  const a=new GeoAcc();
  a.box(0,.83,0,.11,1.7,.1,wood);
  a.box(0,1.24,.06,.86,1.1,.06,wood);
  for(const side of [-1,1]){
    a.box(0,1.24,.06+side*.04,.77,1,.012,paper);
    const z=.06+side*.055;
    a.box(0,1.18,z,.26,.36,.018,ink);
    a.box(0,1.41,z,.12,.21,.018,ink);
    a.box(0,1.17,z+side*.012,.21,.23,.01,0x058ea3);
    for(const y of [.84,1.64])a.box(0,y,z,.59,.04,.02,ink);
    a.box(0,1.24,z+side*.023,.083,.83,.015,0xc72f22,0,0,-.8);
  }
  return a;
}
function stash(){
  const a=new GeoAcc();
  a.box(0,.13,0,.76,.26,.48,wood);
  for(const y of [.045,.24])a.box(0,y,0,.79,.04,.51,0xaa653d);
  for(const x of [-.18,.16]){
    const y=x<0?.26:.17;
    a.prim(UNIT.ico1,x,y+.15,0,.32,.33,.32,blue);
    a.prim(UNIT.cyl,x,y+.31,0,.108,.18,.108,0x007686);
    a.prim(UNIT.cyl,x,y+.36,0,.14,.055,.14,0xe2ad5b);
    a.prim(UNIT.ico1,x,y+.42,0,.18,.105,.18,0xb66c39);
    a.prim(UNIT.cyl,x,y+.16,.15,.12,.035,.12,ink,Math.PI/2);
    for(let i=-3;i<=3;i++){
      const t=i*.55;
      a.box(x-.036*Math.cos(t),y+.16+.037*Math.sin(t),.171,.016,.021,.008,paper);
    }
  }
  return a;
}
// A tied parcel marks a pickup. A waxed slip marks an empty drop,
// a trace to inspect or a summons pinned to the western watch notice.
function lanternMark(parcel:boolean){
  const a=new GeoAcc();
  if(parcel){
    a.box(0,.18,0,.54,.36,.31,0x956644);
    for(const x of [-.17,.17])a.box(x,.18,0,.04,.38,.33,paper);
    a.box(0,.18,0,.56,.04,.33,paper);
  }else{
    a.box(0,.17,0,.47,.32,.035,paper);
    for(const side of [-1,1])a.box(side*.113,.235,.024,.26,.017,.01,wood,0,0,side*.55);
  }
  const z=parcel?.18:.046;
  a.prim(UNIT.cyl,0,.17,z,.145,.04,.145,ink,Math.PI/2);
  a.box(0,.17,z+.025,.06,.078,.012,blue);
  for(const y of [.118,.222])a.box(0,y,z+.025,.095,.014,.015,0xffbb42);
  return new T.Mesh(a.build(),sharedMat);
}
export class Moonmuck{
  readonly cellar:Muckhole;
  readonly root=new T.Group();
  private volumes=new Map<string,T.Mesh>();
  private contract=lanternState();
  private parcel=lanternMark(true);
  private slip=lanternMark(false);
  private latest='';
  constructor(private game:Game,private w:Walker){
    this.cellar=new Muckhole(game,w);
    for(const s of muckSites){
      const mesh=new T.Mesh((s.id?stash():notice()).build(),sharedMat);
      if(s===cellarDoor){
        const hatch=new GeoAcc();
        for(let i=-3;i<=3;i++)hatch.box(i*.19,.022,.82,.181,.04,1.36,wood);
        for(const x of [-.46,.46])hatch.box(x,.052,.82,.064,.03,1.36,ink);
        hatch.box(0,.08,1.29,.26,.06,.065,0xd9a54e);
        mesh.add(new T.Mesh(hatch.build(),sharedMat));
      }
      mesh.rotation.y=s.yaw;
      mesh.position.set(s.x,game.terrain.heightAt(s.x,s.z),s.z);
      this.root.add(mesh);
      if(s.id){
        const a=new GeoAcc();
        a.box(0,.17,.29,.32,.39,.07,0x235549);
        a.box(0,.17,.33,.24,.18,.02,paper);
        a.box(0,.17,.346,.17,.025,.012,ink);
        const book=new T.Mesh(a.build(),sharedMat);
        book.rotation.x=-.32;
        mesh.add(book);
        this.volumes.set(s.id,book);
      }
    }
    this.root.add(this.parcel,this.slip);
    this.reload();
    game.gr.scene.add(this.root);
  }
  reload(){
    const found=muckBooks();
    this.ready=found.length===3;
    this.contract=lanternState();
    this.parcel.visible=this.slip.visible=false;
    const target=this.contract&&nextStop(this.contract);
    const index=muckSites.findIndex(s=>target==='watch'?s===watchNotice:!!target&&s.id===target);
    if(index>=0){
      const marker=this.contract?.stage==='collect'?this.parcel:this.slip;
      const anchor=this.root.children[index];
      marker.visible=true;
      marker.rotation.copy(anchor.rotation);
      marker.position.set(0,target==='watch'?.73:.015,target==='watch'?.16:.43)
        .applyQuaternion(anchor.quaternion).add(anchor.position);
    }
    for(const [id,mesh] of this.volumes)mesh.visible=!found.includes(id);
  }
  private near(){
    if(!this.root.visible)return;
    return muckSites.find((s,i)=>Math.abs(this.w.y-this.root.children[i].position.y)<2&&
      Math.hypot(this.w.x-s.x,this.w.z-s.z)<1.85);
  }
  private stop():Stop|undefined{
    if(this.cellar.inside)return this.cellar.station()==='nell'?'nell':undefined;
    const s=this.near();
    if(s===watchNotice||this.root.visible&&Math.hypot(this.w.x+3.07,this.w.z+18.65)<4)return 'watch';
    if(s?.id==='soup'||s?.id==='wick'||s?.id==='tally')return s.id;
  }
  get summoned(){return this.contract&&nextStop(this.contract)==='watch';}
  prompt(){
    const s=this.near();
    const task=s&&this.contract&&lanternPrompt(this.contract,this.stop());
    if(task)return task;
    if(s===cellarDoor&&this.ready)return 'Inspect the hidden hatch';
    if(s)return !s.id?'Read contraband notice':this.volumes.get(s.id)?.visible?'Search glowing crate':'Read recovered book';
  }
  private ready=false;
  use(){
    this.note="";
    const s=this.near();
    if(!s)return;
    if(s.id&&!collectMuckBook(s.id))return {ok:false,message:'Could not save this book. The crate is still here.',track:false};
    if(s.id&&this.volumes.get(s.id)?.visible)this.game.audio.award();
    this.latest=s.id??'';
    this.reload();
    return {ok:true,message:'',track:false};
  }
  encounter?:PassageView;
  pulse=false;
  finishPassage(){
    const view=this.encounter;
    if(!view)return;
    const {site,result}=view.sim;
    const f=freightState();
    if(result==='won'){
      if(site!=='dock'&&f&&f[site]!=='sealed')this.note='Practice complete. The original agreement stands.';
      else if(completePassage(site)){
        this.note=site==='dock'?'Moored safely. Unload to collect your payment.':'Raid won. Choose who takes custody.';
        this.game.audio.award();
      }else this.note='Could not save the outcome. Your order and custody choices are unchanged.';
    }else this.note=(result==='lost'?'Forced back. ':'Withdrew. ')+'No cargo or scrip lost. You can retry here.';
    view.dispose();
    this.encounter=undefined;
    this.pulse=false;
  }
  private note='';
  private atDoor(){return this.near()===cellarDoor;}
  act(action:string){
    const room=this.cellar,station=room.station();
    this.note='';
    if(room.underground){
      if(action==='back'){room.changeRoom(false);return true;}
      const site=room.cavernStation;
      if(action==='sea-play'&&this.contract&&!this.encounter){
        const f=freightState();
        if(!f||!site)return false;
        if(site==='dock'&&f.route&&!f.arrived){
          const t=crossing(f,this.contract,f.route);
          const passage=new Passage(site,f.route==='inlet',t.help,t.fog);
          if(f.stamped)passage.hp++;
          this.encounter=new PassageView(passage);
        }else if((site==='west'||site==='east')&&!f.route&&f.cleared!==site&&
          (site==='west'?voyages(f)>0:f.west!=='sealed'&&f.loads.every(Boolean))){
          this.encounter=new PassageView(new Passage(site,false,false,false));
        }
        return !!this.encounter;
      }
      if(!site||!action.startsWith('sea-')||!tradeFreight(site,action.slice(4))){
        this.note='Could not save this shipment. Check the stop and try again.';
      }else this.game.audio.award();
      return false;
    }
    if(action==='cave'&&station==='nell'&&freightState()){room.changeRoom(true);return true;}
    if(action.startsWith('run-')){
      const stop=this.stop();
      if(!stop||!runLantern(stop,action.slice(4))){
        this.note='The register did not change. Check the location and your save, then try again.';
      }else this.game.audio.award();
      this.reload();
      return false;
    }
    if(action==='leave'&&room.inside){room.leave();return true;}
    if(this.atDoor()&&!room.inside){
      if(action==='enter'&&muckCase().stage!=='sealed'){room.enter();return true;}
      if(action==='wrong'){this.note='A voice below whispers, “Try reading the carter’s book.”';return false;}
      if(action!=='tap')return false;
    }else if(action==='inspect'?station!=='ledger':station!=='nell'||action==='tap')return false;
    if(!advanceMuck(action)){this.note='Could not record that choice. Check your journal and try again.';return false;}
    if(action==='tap'){room.enter();return true;}
    this.game.audio.award();
    return false;
  }
  private investigation(count:number){
    const state=muckCase(),room=this.cellar,station=room.station();
    const done=state.stage==='signed'||state.stage==='quiet';
    const items=[
      ['spoon','Pip’s bent spoon','Stamped “For soup of ordinary brightness.”'],
      ['lantern','Unlit lantern','A tiny brass light with a hollow base for folded letters.'],
      ['seal','Crescent seal','A slice of boot heel. The cobbler wants it back.']
    ];
    const btn=(id:string,title:string,sub='')=>button('muck:'+id,title,sub);
    let line='',actions='';
    if(count<3)line='Fern is missing a crate. Find all three books and compare the carter’s signal with the watch notice north of the Copper Acorn.';
    else if(!room.inside){
      line='Find the crossed bottle just north of the Copper Acorn steps. The board covers a delivery hatch.';
      if(this.atDoor()){
        if(state.stage==='sealed'){
          line='A wick hangs beside a loose board. Someone below asks for the carter’s signal.';
          actions=grid(btn('wrong','Light the wick','Knock once'),btn('tap','Leave it dark','Tap twice'));
        }else actions=btn('enter','Return to The Muckhole','Lift the loose board');
      }
    }else if(station==='nell'){
      if(state.stage==='open'){
        line='Nell turns a bowl upside down. “You’ve come for the soup, I suppose.”';
        actions=btn('ask','Where is Fern’s missing crate?','Show Nell the three books');
      }else if(state.stage==='asked')line='“Under the false bottom I found letters. I can’t read the washed-out names. Look at my ledger on the west table.”';
      else if(state.stage==='ledger'){
        line='“Three families still at the mill? I’ll see they get their post. What will you tell the watch about me?” Choose one permanent account.';
        actions=grid(btn('signed','Name Nell as the source','The watch records her help'),btn('quiet','Keep Nell anonymous','File the addresses alone'));
      }else{
        line=(state.stage==='signed'?'“The watch sent me a receipt. First time they’ve spelled my name right.”':'“No name on the report. Thank you, Captain.”')+' Two favours earned. Choose any two keepsakes for your journal. '+favours(state)+' left.';
        if(favours(state))actions=items.filter(([id])=>!state.goods.includes(id)).map(([id,name,desc])=>btn(id,name,'1 favour · '+desc)).join('');
      }
    }else if(station==='ledger'){
      line=state.stage==='open'?'A paw covers the page. “Ask Nell at the bar first.”':'The impression of a boot heel matches Fern’s false seal. Beneath the blotter, three forwarding slips read “Mill Grove, west gate.” The missing crate carried the carter’s letters.';
      if(state.stage==='asked')actions=btn('inspect','Copy the three addresses','Bring them to Nell at the bar');
      if(state.stage==='ledger')line+=' Take the addresses to Nell.';
    }else line=state.stage==='asked'?'Inspect the open book on the west table, left as you face the bar.':'Walk to Nell at the far end of the green runner.';
    const result=done?'<p>Three letters delivered to Mill Grove. '+(state.stage==='signed'?'The watch credits Nell in its register.':'The watch files the delivery without naming its source.')+'</p>':'';
    const shelf=items.filter(([id])=>state.goods.includes(id)).map(([,name,desc])=>'<p><strong>'+name+'</strong> · '+desc+'</p>').join('');
    return '<article class="wc-find"><small>'+(room.inside?'THE MUCKHOLE':'MOONMUCK')+' · '+(done?'CASE CLOSED':'INVESTIGATION')+'</small><h3>Suspiciously Luminous Soup</h3><p>'+line+'</p>'+result+shelf+
      (this.note?'<p role="status">'+this.note+'</p>':'')+'</article>'+actions+(room.inside?grid(button('close','Resume exploring'),btn('leave','Climb out')):'');
  }
  journal(){
    const freight=freightState();
    if(this.cellar.underground&&freight&&this.contract){
      return (this.note?'<p role="status">'+this.note+'</p>':'')+freightPanel(freight,this.contract,this.cellar.cavernStation);
    }
    const found=muckBooks();
    const notice='<article class="wc-find"><small>WATCH NOTICE · '+found.length+' / 3 BOOKS</small><h3>Moonmuck prohibited</h3><p>Blue glow. Mushroom stopper. Crescent seal. Anyone declaring it as soup must provide a spoon.</p><strong>Search south of the Copper Acorn, south of the Quartermaster’s stall and north of the Barracks.</strong></article>';
    const entries=muckSites.filter(s=>s.id&&found.includes(s.id)).sort((a,b)=>Number(b.id===this.latest)-Number(a.id===this.latest))
      .map(s=>'<article class="wc-find"><small>'+s.by+'</small><h3>'+s.title+'</h3><p>'+s.body+'</p><p>'+s.end+'</p></article>');
    const jobs=this.contract?lanternPanel(this.contract,this.stop(),muckCase().stage==='signed'):'';
    const caseFile=this.investigation(found.length);
    const current=this.atDoor()||this.note?caseFile+jobs:jobs+caseFile;
    const passage=freight&&this.cellar.station()==='nell'?
      button('muck:cave','Descend to Mooncap Caverns','Regional orders · Shipping · The fourth house','campaign',true):
      freight?'<p>Mooncap Caverns · Speak to Nell at the Muckhole bar for passage.</p>':'';
    const letter=freight?.home?'<article class="wc-find"><small>MILL GROVE · THE FOURTH HOUSE</small><p>Nell unfolds a drawing. “See the little blue square? That’s the Reeds’ front door. Their youngest painted it the colour of the lamps so the post would always find them.”</p></article>':'';
    return passage+letter+current+(this.latest?entries.join('')+notice:notice+entries.join(''));
  }
  dispose(){
    this.encounter?.dispose();
    this.cellar.dispose();
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
  }
}

