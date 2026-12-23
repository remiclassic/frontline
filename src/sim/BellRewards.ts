// Stable chapter IDs in the co-op journal. Two fields belong to each of
// chapter 08 and dispatch D02. Reordering the story menu must not shift IDs.
export function bellBattleIndex(id:string,field:number){
  const dispatch=id.startsWith('D'),num=Number(dispatch?id.slice(1):id);
  return (dispatch?17:0)+num-1+Number(num>(dispatch?2:8))+field;
}

const hunts=[
  [bellBattleIndex('05',0),'thornback'],
  [bellBattleIndex('D04',0),'frostfang'],
  [bellBattleIndex('D05',0),'stonemaw']
] as const;

export function bellHarvest(index:number){
  return hunts.find(([battle])=>battle===index)?.[1];
}
