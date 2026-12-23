import { Mesh, type Scene } from 'three/webgpu';
import { ParkourRun, TRACK } from '../core/Parkour';
import { smoothstep } from '../core/math';
import type { PlayerController } from '../player/PlayerController';
import { Gait } from '../sim/Gait';
import type { Match } from '../sim/Match';
import { MAT_WOOD, type Collider } from '../world/Colliders';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';

const oak=0x874a2a, pine=0xb17443, dark=0x442e25, ink=0x1c3640;
const teal=0x217d7d, paint=0xffb52d, chalk=0xffedbe, red=0xb63629;

/** The entire yard is temporary, including its supports and collision.
 * Author boxes in runner coordinates (+X right, +distance ahead). */
export class ParkourCourse {
  run=new ParkourRun([]);
  private contacts:Collider[]=[];
  private mesh:Mesh;
  private beam:Mesh;
  private fade=sharedMat.clone();

  constructor(private m:Match, scene:Scene) {
    const a=new GeoAcc(), c=TRACK;
    const box=(x:number,d:number,bottom:number,w:number,l:number,h:number,color:number,solid=false)=>{
      a.box(x,bottom+h/2,-d,w,h,l,color);
      if(solid) this.contacts.push(m.col.addBox(c.x+x,c.z-d,w/2,l/2,0,c.y+bottom,c.y+bottom+h,MAT_WOOD));
    };
    const full=c.right-c.left, center=(c.left+c.right)/2, span=c.to-c.from, mid=(c.from+c.to)/2;
    const sides=[-1,1];
    // Raised oak running deck, pegged plank ends and two continuous side lines.
    // The joists sit below the boards. Only the combined deck is solid,
    // with a single seamless contact surface at exactly TRACK.y.
    box(center,mid,-.42,full,span,.29,dark);
    this.contacts.push(m.col.addBox(c.x+center,c.z-mid,full/2,span/2,0,c.y-.42,c.y,MAT_WOOD));
    for(let j=0;j<span*2;j++){
      const d=c.from+.25+j*.5;
      box(center,d,-.12,full,.5,.12,[pine,0xb77a47,0xbd8050,0xae7041,0xb87a46][j%5]);
      for(const side of sides){
        const x=center+side*(full/2-.24);
        if (j%2===0) box(x,d,.004,.08,.08,.006,dark);
        if (j%9===0) {
          box(x,d,-2.6,.37,.38,2.2,dark);
          box(x,d,-.73,.45,.46,.15,teal);
        }
      }
    }
    for(const side of sides) {
      const x=center+side*(full/2-.57);
      box(x,mid,.006,.16,span,.009,chalk);
      box(x+side*.16,mid,.006,.09,span,.009,teal);
    }
    const arrow=(x:number,d:number,y:number,color:number)=>{
      for(const side of sides) a.box(x+side*.27,y+.018,-d,.2,.018,.83,color,0,.8*side);
    };
    for(const d of [1,4.8,5.8,11.3,12.3,13.3]) arrow(0,d,0,chalk);
    for(const d of [26,27,31,32,33]) arrow(2.2,d,0,chalk);
    for(const d of [39,40,41]) arrow(2.2,d,c.rise,chalk);
    for(const d of [47,48,49]) arrow(2.2,d,0,chalk);
    for(const d of [c.start,c.start+.26]) box(center,d,.014,full-.8,.14,.008,chalk);
    // Orange floor stripes cue Slide and Scramble, before the actual obstacles.
    for(const [x,d,w] of [[0,c.arch-2.1,5.3],[center,c.ledge-2.2,full-2]]){
      for(const s of sides)box(x,d+s*.25,.012,w,.09,.012,ink);
      box(x,d,.012,w,.34,.013,paint);
    }
    const post=(x:number,d:number,h:number)=>{
      box(x,d,0,.36,.4,h,dark,true);
      for(const y of [.14,h-.44,h-.23])box(x,d,y,.39,.43,.12,paint);
      a.prim(UNIT.ico,x,h+.12,-d,.45,.55,.45,paint);
    };
    for(const s of sides)post(s*3.08,c.arch,2.66);
    const beam=new GeoAcc();
    const clearance=1.48;
    const crossbar=m.col.addBox(c.x,c.z-c.arch,2.9,.19,0,c.y+clearance,c.y+clearance+.6,MAT_WOOD);
    crossbar.fadeForChase=true;
    this.contacts.push(crossbar);
    beam.box(0,clearance+.3,-c.arch,5.8,.6,.38,teal);
    for(const y of [.025,.575])beam.box(0,clearance+y,-c.arch,5.8,.05,.4,paint);
    for(const x of [-2,-1,0,1,2])for(const s of sides){
      beam.box(x+s*.139,clearance+.29,-c.arch+.2,.37,.09,.035,chalk,0,0,s*.69);
    }
    this.fade.transparent=true;
    this.beam=new Mesh(beam.build(),this.fade);
    this.beam.name='Drill yard · slide beam';
    this.beam.position.set(c.x,c.y,c.z);
    this.beam.castShadow=this.beam.receiveShadow=true;
    scene.add(this.beam);
    // A single collision face along the boards. The seams and painted
    // arrows must never interrupt a run or catch a camera sweep.
    const wallLength=c.wallEnd-c.wall, wallCenter=(c.wallEnd+c.wall)/2;
    box(c.wallFace-.38,wallCenter,0,.76,wallLength,4.8,oak,true);
    for(let j=0;j<16;j++){
      const d=c.wall+(j+.5)*wallLength/16;
      box(c.wallFace-.39,d,0,.8,wallLength/16-.014,4.76,j%3===1?0x97562f:pine);
    }
    for(const h of [.12,3.98,4.55])box(c.wallFace-.38,wallCenter,h,.87,wallLength,.2,dark);
    box(c.wallFace+.024,wallCenter,1,.05,wallLength,1.84,teal);
    for(const h of [.91,2.84])box(c.wallFace+.024,wallCenter,h,.05,wallLength,.09,paint);
    for(let i=0;i<8;i++)for(const s of sides){
      a.box(c.wallFace+.058,1.92+s*.28,-c.wall-1-1.75*i,.026,.2,.89,i>1&&i<5?paint:chalk,-s*.78);
    }
    for(const d of [c.wall+.15,c.wallEnd-.15])box(c.wallFace-.4,d,.03,.83,.27,4.65,ink);
    // The tall step is above the ordinary vault range. The top is long
    // enough for a full stride before running off into the finish lane.
    const platform=(c.ledgeEnd+c.ledge)/2;
    box(center,platform,0,full,c.ledgeEnd-c.ledge,c.rise,oak,true);
    for(let j=0;j<7;j++)box(center,c.ledge,j*.33+.02,full,.034,.316,j%2===0?pine:0xa26438);
    box(center,c.ledge,c.rise-.27,full,.053,.27,paint);
    for(let i=-2;i<=2;i++){
      const x=center+i*2.5;
      box(x,c.ledge,.06,1.44,.06,1.96,teal);
      for(const y of [.65,1.42])for(const s of sides){
        a.box(x+.26*s,y,-c.ledge+.048,.78,.17,.044,chalk,0,0,-s*.69);
      }
    }
    for(const side of sides){
      const x=center+side*(full/2-.25);
      box(x,platform,c.rise,.18,c.ledgeEnd-c.ledge,.016,chalk);
      post(x,c.finish,4.76);
      // Pennants grow outward, leaving the entire finish gate clear.
      for(let j=0;j<4;j++)box(x+side*(.3+j*.32),c.finish,3.34+j*.12,.33,.084,1.04-j*.24,red);
    }
    box(center,c.finish,3.68,full-.66,.3,.64,ink,true);
    for(let i=0;i<36;i++)for(let j=0;j<2;j++){
      const x=center+(i-17.5)/3,cub=(i+j)%2?ink:chalk;
      box(x,c.finish+(j-.5)/3,.01,.334,.334,.014,cub);
      box(x,c.finish-.16,3.68+.32*j,.334,.025,.32,cub);
    }
    this.mesh=new Mesh(a.build(),sharedMat);
    this.mesh.name='Drill yard · parkour time trial';
    this.mesh.position.set(c.x,c.y,c.z);
    this.mesh.castShadow=this.mesh.receiveShadow=true;
    scene.add(this.mesh);
  }

  /** Hide just the overhead beam between runner and chase lens. Use the
   * actual lens position so a short boom or a longer chase setting works. */
  updateBeam(cameraZ:number,chasing:boolean) {
    const z=TRACK.z-TRACK.arch;
    const actor=this.m.player;
    const fade=chasing && actor.showBody && Math.abs(actor.pos.x-TRACK.x)<3.5
      ? smoothstep(-.75,.3,z-actor.pos.z)*(1-smoothstep(.12,.95,z-cameraZ)) : 0;
    this.fade.opacity=1-fade;
    this.beam.visible=fade<.9999;
  }

  restart(pc:PlayerController,best:readonly number[]) {
    const p=this.m.player;
    this.run=new ParkourRun(best);
    p.pos.set(TRACK.x,TRACK.y,TRACK.z);
    p.gait=new Gait();
    p.speed=p.walkPhase=p.yaw=0;
    p.pitch=-.13;
    p.stamina=1;
    p.winded=false;
    pc.resetForDrill();
  }

  dispose() {
    for(const col of this.contacts)this.m.col.remove(col);
    this.contacts.length=0;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    release(this.mesh);
    this.beam.removeFromParent();
    this.beam.geometry.dispose();
    this.fade.dispose();
    release(this.beam);
  }
}
