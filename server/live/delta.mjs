// Player rows only. Each receiver reconstructs a new array, preserving previous render frames.
// Optional v2. Only apply this to server-originated pose objects. A removed
// property (expired notice or completed duty) must disappear on every replica.
function record(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  // Worker replicas contain plain data only. Walk to the first different
  // leaf without allocating two large JSON strings per pose per team.
  if(Array.isArray(a)&&a.length!==b.length)return false;
  for(const k in a)if(!Object.hasOwn(b,k)||!same(a[k],b[k]))return false;
  for(const k in b)if(!Object.hasOwn(a,k))return false;
  return true;
}
function objectChanges(a,b){
  const set={},remove=[];
  for(const k in a)if(a[k]!==undefined&&b[k]===undefined)remove.push(k);
  for(const k in b)if(a[k]!==b[k]&&b[k]!==undefined&&!same(a[k],b[k]))set[k]=b[k];
  return [set,remove];
}
export function patchRows(before,after,nested=false){
  if(!before||before.length!==after.length)return null;
  const changes=[];
  for(let i=0;i<after.length;i++){
    const a=before[i],b=after[i];
    if(a[0]!==b[0]||a.length!==b.length)return null;
    const row=[i];
    for(let j=1;j<b.length;j++){
      if(a[j]===b[j])continue;
      if(nested&&record(a[j])&&record(b[j])){
        const patch=objectChanges(a[j],b[j]);
        if(patch[1].length||Object.keys(patch[0]).length)row.push(-j,patch);
        continue;
      }
      if(same(a[j],b[j]))continue;
      row.push(j,b[j]);
    }
    if(row.length>1)changes.push(row);
  }
  return changes;
}

// Large TDM only. Movement and countdowns already arrive from the worker at
// hundredth precision. Consecutive displacement values compress much better
// than absolute coordinates. Keep arbitrary values on the normal patch path.
const motion=new Set([1,2,3,5,6,8,11,12,19,23,25,28,29]);
// Visual feedback only. Leave simulation precision, timing and damage alone.
export function arenaPose(row){
  const pose=row[30];
  if(!pose)return row;
  const copy=row.slice();
  copy[30]={...pose};
  for(const k of ['suppress','impactX','impactZ','aimWeight']){
    if(typeof pose[k]==='number')copy[30][k]=Math.round(pose[k]*1000)/1000;
  }
  return copy;
}
export function compactRows(before,changes){
  const columns=new Map(),other=[];
  for(const edit of changes){
    const seat=edit[0],rest=[seat];
    for(let n=1;n<edit.length;n+=2){
      const j=edit[n],v=edit[n+1],a=before[seat][j];
      const moving=motion.has(j)&&typeof a==='number'&&typeof v==='number'&&Math.abs(a)<1e7&&Math.abs(v)<1e7;
      const start=moving?Math.round(a*100):0,end=moving?Math.round(v*100):0;
      if(moving&&start/100===a&&end/100===v){
        let pairs=columns.get(j);
        if(!pairs)columns.set(j,pairs=[]);
        pairs.push(seat,end-start);
      }else if(j===-30&&v[0].gait&&before[seat][30].gait){
        const {gait,...pose}=v[0];
        rest.push(j,[pose,v[1],objectChanges(before[seat][30].gait,gait)]);
      }else rest.push(j,v);
    }
    if(rest.length>1)other.push(rest);
  }
  const shifts=[];
  for(const [j,pairs] of columns){
    if(pairs.length<before.length/2){shifts.push([-j,...pairs]);continue;}
    const dense=Array(before.length+1).fill(0);
    dense[0]=j;
    for(let i=0;i<pairs.length;i+=2)dense[pairs[i]+1]=pairs[i+1];
    shifts.push(dense);
  }
  return {changes:other,shifts};
}

// Effects are ordered immutable events. Reuse only the matching suffix of
// the previous window so late joiners still get a complete first frame.
export function compactShots(previous,shots){
  if(!shots.length||!previous?.length)return 0;
  const start=previous.findIndex(e=>e[0]===shots[0][0]);
  if(start<0||previous.length-start>shots.length)return 0;
  for(let i=start;i<previous.length;i++)if(previous[i][0]!==shots[i-start][0])return 0;
  return previous.length-start;
}

export function createDecoder(){
  let previous,serial,shots;
  return message=>{
    if(message.t!=='state')return message;
    if(message.changes){
      if(!previous||serial!==message.base)throw Error('Missing player snapshot');
      const rows=previous.slice();
      for(const edit of message.changes){
        const row=rows[edit[0]]=rows[edit[0]].slice();
        for(let i=1;i<edit.length;i+=2){
          const index=edit[i],value=edit[i+1];
          if(index>=0){row[index]=value;continue;}
          const [set,remove,gait]=value;
          const next={...row[-index],...set};
          for(const key of remove)delete next[key];
          if(gait){
            next.gait={...next.gait,...gait[0]};
            for(const key of gait[1])delete next.gait[key];
          }
          row[-index]=next;
        }
      }
      if(message.shifts){
        const apply=(seat,j,d)=>{
          if(!d)return;
          if(rows[seat]===previous[seat])rows[seat]=previous[seat].slice();
          rows[seat][j]=(Math.round(previous[seat][j]*100)+d)/100;
        };
        for(const col of message.shifts){
          if(col[0]<0){
            for(let i=1;i<col.length;i+=2)apply(col[i],-col[0],col[i+1]);
          }else for(let i=1;i<col.length;i++)apply(i-1,col[0],col[i]);
        }
        if(message.keep)message.fx.shots=shots.slice(-message.keep).concat(message.fx.shots);
      }
      message.players=rows;
    }
    shots=message.fx?.shots;
    previous=message.players;
    serial=message.serial;
    return message;
  };
}
