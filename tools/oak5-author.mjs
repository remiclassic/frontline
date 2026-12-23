// Authoring units are metres. Each blade is anchored to a measured station
// on the woody spline. Angles describe yaw in degrees, rise, roll and tip curl.
import {CatmullRomCurve3,Vector3} from 'three'
import {writeFileSync} from 'node:fs'
const designs=[
 // Terminal flush. Paired young blades cupping a single long terminal.
 [[[0,0,0],[.02,.09,.24],[-.06,.14,.5]],[
 [.26,-71,.43,.22,.24,-.23,.19,1],[.39,65,.53,.23,.17,.24,.32,4],
 [.62,-41,.53,.24,.1,-.12,.32,0],[.76,36,.48,.215,.3,.28,.41,2],
 [.89,-6,.62,.27,.12,-.12,.48,7],[.55,16,.38,.17,.7,.32,.28,1]]],
 // Outward bough. A dark lateral fan below the near side.
 [[[0,0,0],[.13,.18,.35],[.1,.27,.72],[.28,.19,1.02]],[
 [.23,-64,.85,.43,.12,-.28,.34,11],[.42,74,.83,.45,.03,.26,.53,12],
 [.63,-31,.89,.49,.13,-.15,.55,10],[.8,29,.83,.45,.03,.32,.48,13],
 [.96,-7,.65,.29,.08,.13,.48,2],[.55,-56,.56,.25,.5,.41,.18,5],
 [.68,44,.53,.28,.59,-.17,.3,9]]],
 // Lateral arm, carried by a long crooked, almost horizontal runner.
 [[[0,0,0],[-.25,.12,.41],[-.19,.24,.94],[-.52,.18,1.43],[-.43,.13,1.7]],[
 [.15,76,1.06,.51,.18,-.32,.35,10],[.25,-83,.87,.48,.21,.41,.56,13],
 [.39,47,1.17,.58,.05,.29,.42,11],[.51,-65,.97,.51,.17,-.38,.35,12],
 [.65,62,1.12,.55,.07,.34,.61,10],[.75,-34,.96,.48,.12,-.23,.41,11],
 [.93,10,.85,.47,.09,.28,.63,13],[.36,-9,.69,.29,.4,.12,.24,3],
 [.58,21,.58,.25,.53,.29,.29,1],[.86,58,.53,.25,.24,-.35,.49,6]]],
 // Saddle. Two staggered rows on an ascending leader.
 [[[0,0,0],[.18,.32,.36],[.02,.49,.69],[.12,.52,1.12]],[
 [.24,-67,1.06,.57,.03,-.51,.57,10],[.27,88,.95,.49,.08,.49,.58,11],
 [.5,59,1.16,.56,.15,.31,.46,13],[.53,-46,1.21,.61,.13,-.37,.51,12],
 [.73,11,1.24,.6,-.07,.12,.49,10],[.74,-84,.77,.41,.44,-.31,.3,12],
 [.8,71,.73,.36,.48,.41,.28,11],[.91,-18,.82,.41,.37,.13,.35,13],
 [.88,32,.6,.26,.41,.28,.19,0],[.58,-25,.51,.24,.79,.22,.23,8]]],
 // Pendant fork, first rising through the branch then falling below it.
 [[[0,0,0],[-.09,.13,.37],[.02,.01,.72],[.17,-.33,1.07]],[
 [.21,71,.78,.37,.08,.48,.55,11],[.31,-63,.91,.44,.04,-.45,.64,12],
 [.55,46,.92,.48,-.22,.28,.66,13],[.68,-29,.88,.45,-.28,-.38,.81,10],
 [.92,9,.68,.275,-.54,.39,.68,4],[.53,-7,.63,.31,.03,.15,.66,9],
 [.86,52,.48,.23,-.29,.17,.59,6]]],
 // Broken edge with an exposed elbow and two swept side sprays.
 [[[0,0,0],[.16,.24,.31],[.61,.16,.69],[.65,.38,1.08],[.87,.31,1.29]],[
 [.14,-53,.91,.48,.25,-.21,.39,13],[.34,76,1.16,.49,-.04,.27,.62,12],
 [.55,-33,.77,.39,.52,.21,.29,10],[.78,52,.96,.5,.18,.37,.37,11],
 [.93,-12,.81,.38,.16,-.21,.58,13],[.57,83,.62,.28,.38,.22,.35,3],
 [.84,-53,.57,.26,.52,-.34,.28,8],[.94,23,.64,.28,.28,.31,.41,6]]]
]
function compile([path,leaves],compact){
 const spine=new CatmullRomCurve3(path.map(p=>new Vector3(...p)))
 const vertices=[],faces=[]
 function add(q,tile,u,v,shade,light,normal){
 vertices.push([...q.toArray(),tile,u,v,shade,light,...normal.toArray()].map(x=>Math.round(x*10000)/10000))
 return vertices.length-1
 }
 function connect(prev,row,reverse=false){
 for(let i=1;i<row.length;i++){
 const quad=[prev[i-1],prev[i],row[i-1],prev[i],row[i],row[i-1]]
 faces.push(...(reverse?quad.reverse():quad))
 }
 }
 let last=[]
 const segments=compact?2:path.length
 for(let i=0;i<=segments;i++){
 const t=i/segments,p=spine.getPoint(t),row=[]
 const across=new Vector3(0,1,0).cross(spine.getTangent(t)).normalize()
 const axis=spine.getTangent(t).cross(across).normalize()
 for(let j=0;j<=3;j++){
 const b=j*Math.PI*2/3,n=across.clone().multiplyScalar(Math.cos(b)).addScaledVector(axis,Math.sin(b))
 row.push(add(p.clone().addScaledVector(n,(1-.87*t)*.046),14,j/3,t,.9,-1,n))
 }
 if(i)connect(last,row)
 last=row
 }
 for(const [index,[t,angle,length,width,lift,roll,curl,tile]] of leaves.entries()){
 if(compact&&tile<10&&leaves.length>6&&t<.86)continue
 const b=angle*Math.PI/180,p=spine.getPoint(t)
 const forward=new Vector3(Math.sin(b),0,Math.cos(b)),across=new Vector3(Math.cos(b),0,-Math.sin(b))
 const fan=tile>=10
 const rows=compact?[[.07,.54],[.56,.99],[.98,.59]]:fan?[[.03,.28],[.33,.86],[.65,1],[.84,.89],[.99,.33]]:[[.01,.28],[.29,.93],[.61,1],[.83,.71],[.99,.16]]
 let prior=[]
 for(const [u,w] of rows){
 const row=[]
 for(const s of compact?[-1,1]:[-1,0,1]){
 const q=p.clone().addScaledVector(forward,u*length).addScaledVector(across,width*(s*w+.13*Math.sin(u*3+index)*u))
 q.y+=length*(u*lift+.117*Math.sin(Math.PI*u)-curl*u*u)+width*w*(s*roll-.28*Math.abs(s))
 const n=forward.clone().multiplyScalar(curl*1.48*u-lift).addScaledVector(across,.51*s-roll)
 n.y=1.03-.37*u;n.normalize()
 const light=Math.max(.04,Math.min(.99,.12+.52*t+.42*lift+.24*u-.12*curl))
 row.push(add(q,tile,.5+s*w*.5,u,.69+.31*u+.08*Math.sin(index*3),light,n))
 }
 if(prior.length)connect(prior,row,true)
 prior=row
 }
 }
 return {vertices,faces}
}
const output=designs.map(d=>[compile(d,false),compile(d,true)])
writeFileSync('src/world/oak5-branches.json',JSON.stringify(output))
console.log(output.map(levels=>levels.map(g=>g.faces.length/3)))
