import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {foxParts} from './FoxParts';
import type {InteractionPose} from '../render/InteractionPose';

const Q=T.Quaternion,V=T.Vector3;
const facing=new Q().setFromAxisAngle(new V(0,1,0),Math.PI);
const down=new V(0,-1,0);

export async function loadFox(fingers=false){
  const bytes=await (await fetch(fingers?'/finger-experiment.glb':'/tmp/f10/fox.glb')).arrayBuffer();
  // This GLB has packed float weights. Keep an independent copy because
  // GLTFLoader normalizes them during parsing.
  const size=new DataView(bytes).getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
  const a=json.accessors[json.meshes[0].primitives[0].attributes.WEIGHTS_0];
  const view=json.bufferViews[a.bufferView];
  if(a.componentType!==5126||view.byteStride||a.type!=='VEC4')throw Error('Unexpected fox skin');
  const raw=new Float32Array(bytes,28+size+(view.byteOffset??0)+(a.byteOffset??0),4*a.count).slice();
  const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'/tmp/f10/');
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh;
  mesh.geometry.attributes.skinWeight.array.set(raw);
  mesh.frustumCulled=false;
  const {bones,boneInverses}=mesh.skeleton;
  const bind=boneInverses.map(m=>m.clone().invert());
  const bone=(name:string)=>{
    const b=bones.find(o=>o.name===name);
    if(!b)throw Error('Missing authored joint '+name);
    return b;
  };
  const pos=(b:T.Bone)=>new V().setFromMatrixPosition(bind[bones.indexOf(b)]);
  const rotation=(b:T.Bone)=>new Q().setFromRotationMatrix(
    new T.Matrix4().extractRotation(bind[bones.indexOf(b)])).normalize();
  // Recover the authored rest pose from the inverse binds, never a clip frame.
  scene.updateMatrixWorld(true);
  bones.forEach((b,i)=>{
    const parent=bones.indexOf(b.parent as T.Bone);
    const world=parent<0?b.parent!.matrixWorld:bind[parent];
    world.clone().invert().multiply(bind[i]).decompose(b.position,b.quaternion,b.scale);
  });
  scene.updateMatrixWorld(true);
  const rest=bones.map(b=>b.quaternion.clone());
  const positions=mesh.geometry.attributes.position;
  const p=new V(),skinned=new V();
  let maxError=0;
  for(let i=0;i<positions.count;i++){
    p.fromBufferAttribute(positions,i);
    mesh.applyBoneTransform(i,skinned.copy(p)).applyMatrix4(mesh.matrixWorld);
    maxError=Math.max(maxError,p.distanceTo(skinned));
  }
  console.info('Authored bind',positions.count,'vertices, max error',maxError);
  if(!(maxError<1e-5))throw Error('Bind verification failed');

  const frame=new T.Group();
  frame.add(scene);
  frame.quaternion.copy(facing);
  frame.scale.setScalar(2);
  const hips=bone('Hips');
  const hipOffset=pos(hips).applyQuaternion(facing).multiplyScalar(2);
  let current:T.Object3D|undefined;
  let links:{target:T.Bone;source:T.Object3D;offset:T.Quaternion}[]=[];
  function connect(root:T.Object3D){
    const parts=foxParts.get(root)!;
    const tagged=(tag:string,i=0)=>[...parts].filter(([,t])=>t===tag)[i][0];
    links=[];
    // In character space: live game rotation * inverse(game T-rest)
    // * authored bind rotation. Only rotate joints, never resize segments.
    function link(name:string,source:T.Object3D,gameRest=new Q()){
      const target=bone(name);
      const offset=gameRest.clone().invert().multiply(facing).multiply(rotation(target));
      links.push({target,source,offset});
    }
    function limb(name:string,end:string,source:T.Object3D){
      const axis=pos(bone(end)).sub(pos(bone(name))).applyQuaternion(facing).normalize();
      link(name,source,new Q().setFromUnitVectors(down,axis));
    }
    link('Hips',root.getObjectByName('Pelvis')!);
    link('Spine02',root.getObjectByName('Spine')!);
    link('Head',tagged('head'));
    for(const [i,s] of ['Left','Right'].entries()){
      limb(s+'Arm',s+'ForeArm',tagged('shoulder',i));
      limb(s+'ForeArm',s+'Hand',tagged('glove',i));
      // Paw -Z along open fingers, +Y toward the thumb.
      link(s+'Hand',root.getObjectByName(s+' wrist')!,
        new Q().setFromAxisAngle(new V(0,1,0),i?-Math.PI/2:Math.PI/2));
      limb(s+'UpLeg',s+'Leg',tagged('leg',i));
      limb(s+'Leg',s+'Foot',tagged('knee',i));
      link(s+'Foot',tagged('boot',i));
    }
    current=root;
  }
  type Trial={clock:number;clip:string;interaction?:InteractionPose;solve:boolean};
  const world=(o:T.Object3D)=>o.getWorldPosition(new V());
  const orient=(o:T.Object3D)=>o.getWorldQuaternion(new Q());
  function rotate(b:T.Bone,q:T.Quaternion){
    b.quaternion.copy(orient(b.parent!).invert()).multiply(q).normalize();
    b.updateMatrixWorld(true);
  }
  // Convert a bend in bind space to the joint's own local axes.
  function curl(side:string,sign:number,amount:number){
    for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
      const thumb=digit==='Thumb';
      for(const [j,angle] of [.22,.35,.18].entries()){
        const b=bone(side+digit+'_0'+(j+1));
        const axis=(thumb?new V(-1,0,0):new V(0,sign,0)).applyQuaternion(rotation(b).invert());
        b.rotateOnAxis(axis,angle*amount*(thumb ? .3 : digit==='Index'&&sign===1 ? .35 : 1));
      }
    }
  }
  const tails=fingers?animations.map(clip=>clip.tracks.filter(t=>/^Tail_.*[.]quaternion$/.test(t.name))
    .map(t=>({joint:bone(t.name.split('.')[0]),sample:t.InterpolantFactoryMethodLinear(),duration:clip.duration}))):[];
  function arms(gun:T.Object3D|undefined,trial:Trial,solve:boolean){
    const scale=frame.getWorldScale(new V()).x;
    const chest=bone('Spine');
    const restToWorld=orient(chest).multiply(rotation(chest).invert());
    const errors:number[]=[],bends:number[]=[];
    if(fingers)for(const {joint,sample,duration} of tails[trial.clip==='Sprint'?1:0]){
      joint.quaternion.slerp(new Q().fromArray(sample.evaluate(trial.clock%duration)),.35);
      joint.updateMatrixWorld(true);
    }
    for(const [i,s] of ['Left','Right'].entries()){
      const clav=bone(s+'Shoulder'),arm=bone(s+'Arm'),fore=bone(s+'ForeArm'),hand=bone(s+'Hand');
      const socket=trial.interaction?.sockets[i];
      const active=gun?.visible&&socket&&socket.grip===(i?'wrap':'barrel')&&
        (trial.clip==='Sprint'||trial.clip==='Rifle aim')&&!trial.interaction?.release[i];
      // Paired surface samples on the open palms of this specific GLB.
      const index=i?467:6502;
      const palm=new V().fromBufferAttribute(positions,index);
      const point=active?gun.localToWorld(new V(...socket.at)):undefined;
      if(solve){
        const axis=(a:T.Bone,b:T.Bone)=>pos(b).sub(pos(a)).applyQuaternion(restToWorld).normalize();
        function aim(a:T.Bone,b:T.Bone,dir:T.Vector3){
          const swing=new Q().setFromUnitVectors(axis(a,b),dir.normalize());
          rotate(a,swing.multiply(restToWorld).multiply(rotation(a)));
        }
        const a=pos(arm).distanceTo(pos(fore))*scale,b=pos(fore).distanceTo(pos(hand))*scale;
        const pole=world(links.find(l=>l.target===fore)!.source);
        // Relax the raised bind clavicle. Protract toward a distant contact.
        const lateral=new V(i?-1:1,.08,0).applyQuaternion(restToWorld);
        if(point){
          const reach=point.clone().sub(world(clav));
          lateral.lerp(reach.clone().normalize(),T.MathUtils.clamp(reach.length()/(a+b)-.55,.12,.78));
        }
        aim(clav,arm,lateral);
        if(point&&gun){
          // Fingers run along the stock (-Z). Palm +Z faces up under
          // the fore-end or inward against the side of the pistol grip.
          const basis=new T.Matrix4().makeBasis(new V(0,0,i?1:-1),
            i?new V(0,1,0):new V(-1,0,0),i?new V(-1,0,0):new V(0,1,0));
          const wrist=orient(gun).multiply(new Q().setFromRotationMatrix(basis));
          const goal=point.clone().sub(palm.clone().sub(pos(hand)).applyQuaternion(wrist).multiplyScalar(scale));
          const start=world(arm),line=goal.sub(start);
          const d=T.MathUtils.clamp(line.length(),Math.abs(a-b)+1e-5,a+b-1e-5);
          line.normalize();
          const bend=pole.sub(start).projectOnPlane(line);
          if(bend.lengthSq()<1e-8)bend.copy(lateral).projectOnPlane(line);
          const along=(a*a-b*b+d*d)/(2*d);
          const elbow=line.clone().multiplyScalar(along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,a*a-along*along)));
          aim(arm,fore,elbow.clone());
          aim(fore,hand,line.multiplyScalar(d).sub(elbow));
          rotate(hand,wrist.multiply(rotation(hand)));
        }else{
          // Free hands follow the authored forearm without a forced grip.
          hand.quaternion.copy(rest[bones.indexOf(hand)]);
          hand.updateMatrixWorld(true);
        }
      }
      if(fingers){
        curl(s,i?1:-1,point ? (i ? .95 : .53) : .18);
        hand.updateMatrixWorld(true);
      }
      if(fingers)bends.push(180/Math.PI*world(hand).sub(world(fore)).angleTo(
        world(bone(s+'Middle_02')).sub(world(hand))));
      if(point)errors.push(mesh.applyBoneTransform(index,palm).applyMatrix4(mesh.matrixWorld).distanceTo(point)*2/scale);
    }
    document.documentElement.dataset.wristAngles=JSON.stringify(bends);
    document.documentElement.dataset.palmErrors=JSON.stringify(errors);
  }
  return (root:T.Object3D,bindOnly:boolean,camera:T.Camera,study:string,trial?:Trial)=>{
    if(root!==current)connect(root);
    root.updateWorldMatrix(true,true);
    bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
    frame.position.set(0,0,.2);
    if(!bindOnly)frame.position.copy(links[0].source.position).sub(hipOffset);
    root.add(frame);
    const hidden=new Map<T.Mesh,number>();
    try{
      frame.updateMatrixWorld(true);
      if(!bindOnly)for(const {source,target,offset} of links){
        // Parent first, so unmapped intermediate joints retain their local bind.
        target.quaternion.copy(target.parent!.getWorldQuaternion(new Q()).invert())
          .multiply(source.getWorldQuaternion(new Q())).multiply(offset).normalize();
        target.updateMatrixWorld(true);
      }
      const parts=foxParts.get(root)!;
      const gun=[...parts].find(([,tag])=>tag==='weapon')?.[0];
      if(trial&&!bindOnly)arms(gun,trial,trial.solve);
      root.traverse(o=>{
        if(!(o instanceof T.Mesh)||o===mesh)return;
        for(let a:T.Object3D|null=o;a;a=a.parent)if(!bindOnly&&a===gun)return;
        hidden.set(o,o.layers.mask);o.layers.mask=0;
      });
      if(study==='Left hand'||study==='Right hand'){
        const center=bone(study.split(' ')[0]+'Hand').getWorldPosition(new V());
        camera.position.copy(center);
        if(new URLSearchParams(location.search).has('gripSide')){
          camera.position.add(new V(study==='Left hand'?-.78:.78,.12,.12)
            .applyQuaternion(orient(root)));
        }else camera.position.z+=.52;
        camera.up.set(0,1,0);camera.lookAt(center);camera.updateMatrixWorld(true);
      }
      return restore;
    }catch(error){restore();throw error;}
    function restore(){
      frame.removeFromParent();
      hidden.forEach((mask,o)=>o.layers.mask=mask);
    }
  };
}
