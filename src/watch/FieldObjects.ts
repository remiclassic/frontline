import * as T from 'three/webgpu';
import type { Move } from './Road';
import { block } from './FieldKit';

export class FieldObjects {
  root=new T.Group();
  private objects=new Map<string,T.Group>();
  private sprouts=new T.Group();
  private lid=new T.Group();
  constructor(){
    const bronze=0xe2ae64,bark=0x482f24;
    const group=(tag:string)=>{
      const g=new T.Group();this.objects.set(tag,g);this.root.add(g);return g;
    };
    const beds=group('garden');beds.add(this.sprouts);
    block(beds,0x432e22,0,.09,-.83,1.12,.17,.52);
    for(const z of [-.56,-1.1])block(beds,0xbc7950,0,.105,z,1.2,.21,.06);
    for(let i=-2;i<=2;i++){
      for(const d of [-1,1])block(this.sprouts,0x8fbe53,i*.21+d*.044,.26,-.85,.055,.23,.095).rotation.z=-d*.56;
    }
    const chest=group('chest');
    block(chest,0x854027,0,.22,-.79,.75,.42,.44);
    chest.add(this.lid);this.lid.position.set(0,.43,-1.01);
    block(this.lid,0xb77544,0,.06,.22,.78,.13,.47);
    for(const x of [-.25,.25])block(chest,bronze,x,.23,-.79,.052,.44,.47);
    const water=group('water');
    for(let i=0;i<12;i++)block(water,0x94dffa,Math.sin(i)*.16,.45,-.7+.11*Math.cos(i),.022,.055,.022);
    const tree=group('timber');
    block(tree,bark,0,.52,-.96,.47,1.04,.43);
    block(tree,0xd89f69,0,1.05,-.96,.48,.03,.44);
    const rail=group('rail');
    for(const x of [-.96,.96])block(rail,bark,x,.5,-.55,.12,1,.12);
    block(rail,0xae754e,0,1,-.55,2.2,.13,.14);
    const seat=group('seat');
    block(seat,0xa26440,0,.405,.22,1.4,.1,.48);
    for(const x of [-.55,.55])block(seat,bark,x,.21,.22,.15,.42,.35);
    const beam=group('bridge');block(beam,0xd7a76a,0,.014,0,.33,.024,4);
    const gate=group('gate');
    for(let i=-2;i<=2;i++)block(gate,i%2?bark:0x70442e,i*.23,.54,-1.18,.21,1.08,.15);
    block(gate,0xaf815d,0,.5,-1.09,1.19,.12,.08);
  }
  pose(key:Move,p:number,native=false,before=false){
    this.root.visible=!native;
    if(native)return;
    const tag=key.startsWith('Farm')?'garden':key==='Chest_Open'?'chest':key.includes('Rail')?'rail':
      key.includes('Sitting')?'seat':key.includes('Tree')||key.includes('Fixing')||key.includes('GripShoulder')?'timber':
      key==='A_TPose'?'bridge':key.startsWith('Punch')||key==='Push_Loop'||key.startsWith('Melee_Hook')?'gate':'';
    for(const [id,g] of this.objects)g.visible=id===tag;
    const water=this.objects.get('water')!;
    water.visible=key==='Farm_Watering'&&!before;
    if(water.visible)water.children.forEach((d,i)=>d.position.y=.27+.57*(1-(p*3+i*.24)%1));
    const timber=this.objects.get('timber')!;
    timber.scale.y=key==='Fixing_Kneeling'?.43:.88;
    timber.position.x=key==='Fixing_Kneeling'?.22:0;
    this.lid.rotation.x=before?0:-1.34*T.MathUtils.smoothstep(p,.25,.8);
    this.sprouts.scale.y=before?.15:key==='Farm_Harvest'?1-p:key==='Farm_Watering'?.33+.67*p:p*.33;
    this.objects.get('gate')!.position.z=!before&&key==='Push_Loop'?-p*.85:0;
  }
}
