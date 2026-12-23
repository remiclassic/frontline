const steps=['front','side','back','run','crouch','aim','fire','reload','ready','cap','boonie','beret','visor','bare','half','closed','native']
const box=document.createElement('div')
box.style='position:fixed;left:0;top:0;z-index:999999;background:black;color:white;display:grid;grid-template-columns:repeat(5,255px);font:14px monospace'
document.body.append(box)
let i=0,time=0
window.qa=(g,dt)=>{
 const r=window.rivet,s=g.match.player,a=g.input
 if(!r?.r07||(!i&&!s.showBody))return
 const n=steps[i]
 if(i===3){a.keys.add('KeyW');a.keys.add('ShiftLeft')} if(!time){
 window.angle=[360,90,180,90,90,90,90,90,0][i]??360
 a.fakeLock=true
 a.keys.clear()
 if(i===3){a.keys.add('KeyW');a.keys.add('ShiftLeft');a.pressed.add('ShiftLeft')}
 if(i===4||i===8&&s.crouch)a.pressed.add('KeyC')
 a.buttons[2]=i===5||i===6;a.buttons[0]=i===6
 if(i===7)a.pressed.add('KeyR')
 r.force.lids=n==='half'?.5:n==='closed'?1:undefined
 if(i>=9)r.tryHat(['half','closed'].includes(n)?'bare':n)
 }
 time+=dt
 if(time<(i===8?2.7:i===6?.22:.48))return
 window.r07Capture=canvas=>{
 const d=document.createElement('div'),c=document.createElement('canvas')
 c.width=c.height=250
 const h=canvas.height
 c.getContext('2d').drawImage(canvas,(canvas.width-h)/2,0,h,h,0,0,250,250)
 d.append(c,n+' '+[s.sprinting?'sprint':s.speed.toFixed(1),s.crouch?'low':'',g.pc.ads.toFixed(1),s.slot.ammo,s.reloadT.toFixed(1)].join(' '))
 box.append(d)
 window.r07Capture=null;time=0
 if(++i===steps.length){window.qa=null;a.fakeLock=false}
 }
}



