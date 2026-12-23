 const samples=[],transitions=[]
 const {kitFor}=await import('/src/core/Kits.ts')
 const movePitch=(to)=>{
   const k=.0021*g.settings.data.sens/(1+(g.pc.zoomFor(p)-1)*g.pc.ads)
   gr.canvas.dispatchEvent(new MouseEvent('mousemove',{movementY:Math.round((g.pc.pitch-to)/k),bubbles:true}))
 }
 const mark=async(name,deg=82,check=true)=>{
   degrees=deg
   const row=step(1/60,name,check)
   const r=rig(),w=r.weapon??r.gun,head=r.rivet?.model||r.head,cape=r.fabric.mesh
   const paws=r.paws.map(x=>x.mesh)
   for(const x of paws)x.skeleton.update()
   const parts=(r.carried?.parts||[]).filter(x=>x?.visible)
   function hits(a,b){
    if(!a.visible||!b.visible)return null
    return contact(a,b)
   }
   const wrists=paws.map((x,i)=>x.getWorldPosition(vec()).distanceTo(r.spine.localToWorld(r.hand[i].clone())))
   const hit={headGun:hits(head,w),headCape:hits(head,cape),headPaw:paws.map(x=>hits(head,x)),
    capePaw:paws.map(x=>hits(x,cape)),pawGun:paws.map(x=>hits(x,w)),gunCape:hits(w,cape),
    mounted:parts.map(x=>[x.name,hits(head,x),hits(x,cape),...paws.map(y=>hits(y,x))])}
   const options={}
   if(tag.startsWith('gridProbe'))for(const part of parts){
    const id=part.userData.weapon
    if(id!=='smr'||!['smr','rifle','sabre','carbine'].includes(id)||!['inspect','reverse28','ammoProne','ammo','rifle','silverHigh','silverLow','back'].includes(name))continue
    const pos=part.position.clone(),rot=part.rotation.clone()
    const b=part.geometry.boundingBox
    const height=id==='sabre'?.119*1.03:-b.min.y*part.scale.y-Math.min(.45*1.03,part.scale.y*(b.max.y-b.min.y)*.54)
    part.translateY(-height)
    const a=part.position.clone()
    options[id]=[]
    if(id!=='smr')continue
    for(const x of [.04,.085,.13])for(const tilt of [.12,.45,.72])for(const lean of [-.08,.12])for(const shift of [.1,.2,.3]){

     const dir=id==='sabre'?-1:1
     part.position.copy(a);part.position.y-=shift;part.position.x=dir*(.229*.91+x)
     part.rotation.set(lean,0,-dir*tilt,'XYZ')
     part.translateY(height);part.updateMatrixWorld(true)
     if(!hits(head,part)?.length)options[id].push([x,tilt,lean,shift,hits(part,cape)?.length??0])
    }
    part.position.copy(pos);part.rotation.copy(rot);part.updateMatrixWorld(true)
   }
   const bounds=w.geometry.boundingBox
   const weaponY=[]
   for(let j=0;j<w.geometry.attributes.position.count;j++)weaponY.push(r.root.worldToLocal(v.fromBufferAttribute(w.geometry.attributes.position,j).applyMatrix4(w.matrixWorld)).y)
   samples.push({name,y:[Math.min(...weaponY),Math.max(...weaponY)],options,blade:!!r.weapon,lean:p.lean,...row,wrists,hit,look:r.wardrobe?.helmet,release:r.interaction.release.slice()})
   console.log('QA',name,p.slot.def.id,p.pitch.toFixed(2),row.gun,JSON.stringify(hit).slice(0,130))
   await frame()
 }
 const change=async(kit,hat,style)=>{
   if(kitFor(p.cls,kit).id!==kit)throw Error('invalid '+kit)
   p.kit=kit;p.equip()
   const old=rig()
   await gear(hat,style)
   now+=1000/60;g.frame(now,false)
   if(old===rig())throw Error('stale appearance')
   await rig().rivet?.ready
   advance(40)
   console.log('QA equipment',hat,p.slots.map(s=>s.def.id).join(','))
 }
 const swap=async(name,digit,n,redirect)=>{
   tap('Digit'+digit)
   for(let i=1;i<=n+24;i++){
    if(i===n+1)tap('Digit'+redirect)
    const capture=[n,n+2,n+7,n+24].includes(i)
    if(capture)await mark(name+i,i===n+7?142:58,i===n+24)
    else transitions.push({name,i,...step(1/60)})
   }
 }
 mouse(2,false);advance(20)
 await mark('inspect',-40)
 await swap('reverse',1,4,2)
 await swap('redirect',1,12,3)
 await mark('repair',-40)
 tap('Digit4');advance(30);await mark('build',45)
 tap('KeyC');advance(30)
 await change('technician','boonie',{eyewear:'round',ears:'long',earring:'hoop'})
 await mark('smr')
 mouse(2,true);advance(28);key('KeyZ');advance(16);await mark('smrLean',-46)
 key('KeyZ',false);mouse(2,false);advance(20);tap('KeyH');advance(52)
 await mark('smrProne',78);await mark('smrRear',140,false)
 tap('Digit2');advance(33);await mark('ammoProne',75);await mark('pack',44)
 tap('KeyH');advance(43);await mark('ammo',76)
 await change('standard.rifle.silverclaw..sabre','graveking',{scar:'twin',tuft:'crest',ears:'tilted'})
 await mark('rifle')
 tap('Digit2');advance(35);mouse(2,true);advance(26)
 movePitch(1.15);advance(23);await mark('silverHigh',138);await mark('silverSide',75,false)
 movePitch(-.65);advance(25);await mark('silverLow',-43)
 movePitch(0);mouse(2,false);advance(20)
 tap('Digit5');now+=1000/60;g.frame(now,false)
 await rig().rivet?.ready;advance(32);await mark('sabre',56)
 tap('KeyH');advance(45);await mark('sabreH',80);tap('Digit1');advance(40);await mark('back',62)
 rows.push({samples,transitions})
