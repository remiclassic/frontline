// Preserve immutable worker frames. No private resource counts are needed to
// draw another team's vehicle pose, ongoing casts or projectile effects.
function remoteVehicle(row){
  const v=row.slice();
  // Coarsen hull and component health while retaining damage feedback.
  v[6]=v[7]?Math.ceil(v[6]/25)*25:0;
  v[11]=0; // main ammunition
  v[14]=0; // ability ready time (active-until remains public)
  v[16]=0; // reload timer
  v[17]=0; // fuel
  v[18]=Math.round(v[18]*4)/4;
  v[19]=Math.round(v[19]*4)/4;
  return v;
}

function remoteMachinery(row){
  const v=row.slice();
  v[13]=0; // friendly recovery request
  // Each mount carries yaw, pitch, ammo, cooldown, refill and barrel side.
  for(let start=14;start+5<v.length;start+=6)v[start+2]=v[start+3]=v[start+4]=0;
  return v;
}

function remoteCast(cast){
  return {
    index:cast.index,
    // Opponents see the pulse, never the list of its sonar contacts. Root
    // restraints, grapples and service beams still need their visible endpoints.
    powers:cast.powers.map(({readyAt,shield,targets,...fx})=>({
      ...fx,readyAt:0,shield:shield>0?1:0,targets:fx.key==='echo'?[]:targets
    })),
    signature:cast.signature&&{...cast.signature,readyAt:0}
  };
}

export function filterEquipment(state,team){
  const w=state.world;
  if(!w?.op?.versus)return state;
  const friendly=i=>w.vehicles[i]?.[13]===team;
  const field=w.field;
  return {...state,world:{...w,
    vehicles:w.vehicles.map((v,i)=>friendly(i)?v:remoteVehicle(v)),
    machinery:w.machinery&&{...w.machinery,
      vehicles:w.machinery.vehicles.map((v,i)=>friendly(i)?v:remoteMachinery(v))},
    field:{...field,
      trucks:field.trucks.map((row,i)=>friendly(i)?row:[0,0]),
      camps:field.camps.map(c=>c.team===team?c:{...c,supplies:0,ammo:0,manualUntil:0}),
      structures:field.structures.map(s=>s.team===team?s:{...s,ammo:0,scanT:0}),
      casts:field.casts?.map(c=>state.players[c.index]?.[4]===team?c:remoteCast(c))
    }
  }};
}
