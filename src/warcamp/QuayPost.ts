import * as T from 'three/webgpu';
import { quayRole, type QuayData } from '../core/Quay';
import type { Order } from '../core/BlackwakeSave';
import { GeoAcc, sharedMat, release } from '../world/Geo';
import { BlackwakePost } from './BlackwakePost';

/** A permanent, readable copy of the signed dispatch by the north rail of East Bridge. */
export class QuayPost {
  private root?:T.Group;
  private sheet?:T.MeshBasicNodeMaterial;
  private role='';
  private station?:BlackwakePost;
  constructor(private scene:T.Scene){}
  get prompt(){return this.station?.label??'Gull Quay · Crew notice'}
  near(p:{x:number,z:number}){
    return !!this.root&&Math.hypot(p.x-118,p.z+42.3)<3.9||
      !!this.station&&Math.hypot(p.x-119.35,p.z+42.3)<3.9;
  }
  tick(dt:number,reduced:boolean,walker?:{x:number,z:number}){
    this.station?.tick(dt,reduced,walker);
  }
  sync(q:QuayData,order?:Order){
    // Blackwake is independent of the optional crossing. A signed order
    // can precede either of the two changes to the original notice.
    if(this.station?.order!==order){
      this.station?.dispose();
      this.station=order?new BlackwakePost(this.scene,order):undefined;
      this.clearNotice();
    }
    const role=q.stage==='complete'?quayRole(q.route):'';
    const names=q.bank&&(q.bank.stage==='complete'||q.bank.stage==='home')?
      (q.bank.first==='porter'?'Mara  ·  Penn':'Penn  ·  Mara'):'';
    if(this.role===role+names)return;
    this.clearNotice();
    if(!role)return;
    this.role=role+names;
    const g=new GeoAcc(),root=this.root=new T.Group();
    for(const s of [-1,1]){
      g.box(.72*s,.96,0,.12,2.08,.14,0x593b2c);
      g.box(.72*s,2,0,.155,.12,.18,0xe1a548);
    }
    g.box(0,1.54,0,1.55,1.1,.1,0x3f2923);
    g.box(0,2.11,0,1.83,.12,.44,0x354e5e);
    g.box(0,2.05,.16,1.64,.036,.04,0xd99d41);
    root.add(new T.Mesh(g.build(),sharedMat));
    const c=document.createElement('canvas');c.width=768;c.height=512;
    const ink=c.getContext('2d')!;
    ink.fillStyle='#ffe6ae';ink.fillRect(0,0,c.width,c.height);
    ink.strokeStyle='#a76d37';ink.lineWidth=5;ink.strokeRect(22,22,724,468);
    ink.textAlign='center';ink.fillStyle='#90352b';ink.font='bold 44px Georgia';
    ink.fillText('G U L L   Q U A Y',384,98);
    ink.fillStyle='#152c3b';ink.font='bold 73px Georgia';ink.fillText('Night crossing',384,205);
    ink.font=names?'italic bold 59px Georgia':'bold 47px Georgia';ink.fillText(names||'CREW WANTED',384,285);
    ink.font='italic 43px Georgia';ink.fillText('Captain · '+role,384,390);
    ink.fillStyle='#9c4335';ink.beginPath();ink.arc(652,416,41,0,Math.PI*2);ink.fill();
    ink.fillStyle='#ffda86';ink.fillText('✦',652,430);
    const art=new T.CanvasTexture(c);art.colorSpace=T.SRGBColorSpace;
    this.sheet=new T.MeshBasicNodeMaterial({map:art,toneMapped:false});
    const poster=new T.Mesh(new T.PlaneGeometry(1.32,.88),this.sheet);
    poster.position.set(0,1.54,.078);root.add(poster);
    root.position.set(order?117.12:118,2.15,-42.3);this.scene.add(root);
  }
  private clearNotice(){
    release(this.root);
    this.root?.removeFromParent();
    this.root?.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});
    this.sheet?.map?.dispose();this.sheet?.dispose();
    this.sheet=undefined;this.root=undefined;this.role='';
  }
  dispose(){
    this.clearNotice();this.station?.dispose();this.station=undefined;
  }
}
