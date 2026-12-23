// Durations in seconds. Every cue feeds the same controller and rig.
export const programs={
 'A · Rifle patrol':[[1,'relaxed'],[1.6,'walk'],[1.3,'jog'],[1.6,'sprint'],[.54,'stop'],[1,'aim'],[.57,'burst'],[.4,'aim'],[2.85,'reload'],[.68,'low ready'],[1.55,'walk']],
 'B · Tactical movement':[[.8,'aim'],[1.25,'left aim'],[.58,'left burst'],[1.25,'right aim'],[.58,'right burst'],[1.2,'back aim'],[.63,'crouch aim'],[2.85,'crouch reload'],[.66,'stand'],[1.6,'sprint']],
 'C · Reactive combat':[[1.65,'run'],[.42,'stop'],[.68,'pivot 180'],[.8,'aim'],[.45,'burst'],[.55,'dodge'],[.52,'alert'],[2.85,'reload'],[1.55,'run']],
 'D · Bow combat':[[1.5,'jog'],[1.14,'walk draw'],[1.3,'left draw'],[.68,'draw'],[.55,'release'],[1.25,'right jog'],[1.72,'back draw'],[1.15,'crouch draw'],[.95,'crouch release']],
 'E · Mixed combat':[[1.6,'sprint'],[.84,'sabre'],[2,'sabre combo'],[.65,'sabre dodge'],[.86,'equip'],[.88,'aim'],[.6,'burst'],[2.85,'reload'],[1,'combat']],
 'Sword study':[[1,'sabre'],[2.08,'sabre combo'],[1.14,'sabre']],
 'Movement study':[[1.25,'run'],[.85,'left aim'],[.62,'left burst'],[.77,'right aim'],[.62,'right burst'],[.86,'crouch right aim'],[.64,'crouch burst'],[2.65,'crouch reload'],[.65,'stand'],[1.25,'run']],
 'Reload study':[[.7,'aim'],[.44,'burst'],[2.65,'walk reload'],[.85,'crouch aim'],[2.65,'crouch empty reload'],[.7,'stand']],
 'Free control':[[Infinity,'free']],
 'Pivots and stops':[[1,'turn'],[.6,'pivot 90'],[1,'run'],[.6,'stop'],[.8,'pivot 180'],[1,'left run'],[1,'right run'],[1,'stop']],
 'Sprint ↔ aim':[[1.7,'sprint'],[1.4,'aim'],[1.7,'sprint'],[1.4,'aim']],
 'Crouch cycle':[[.8,'stand'],[1,'crouch'],[1.4,'crouch walk'],[1,'crouch back'],[1.2,'crouch left aim'],[.6,'crouch right burst'],[2.85,'crouch reload'],[1,'crouch turn'],[.8,'stand']],
 'Bow recovery':[[1.62,'draw'],[1.84,'release'],[1.48,'walk draw'],[1.8,'release']],
 'Bow on the move':[[1,'walk'],[1.7,'walk draw'],[1.2,'right draw'],[1.2,'crouch left draw'],[1,'crouch release'],[1,'walk']],
 'Switch weapons':[[1,'aim'],[1.6,'switch'],[1,'equip'],[1,'aim']],
 'Idle and carry':[[1.5,'relaxed'],[1.5,'alert'],[1.5,'combat'],[1.5,'low ready'],[1.5,'high ready'],[1.5,'aim'],[1,'lower']],
};
for(const cue of ['relaxed','alert','combat','low ready','high ready','walk','jog','run','sprint','crouch','crouch walk','crouch turn','turn','pivot 90','pivot 180','aim','walk aim','left aim','back aim','single','burst','auto','crouch aim','crouch burst','reload','empty reload','walk reload','left reload','crouch reload','dodge','draw','walk draw','crouch draw']){
 const firing=/single|burst|auto/.test(cue);
 programs[cue]=[[.8,firing?'aim':'alert'],[firing?1.55:3.6,cue],[1,'low ready']];
}
export const directions=['forward','forward right','right','back right','back','back left','left','forward left'];
export function cueAt(program,t){
 let start=0;
 for(const [duration,name] of programs[program]){
  if(t<start+duration)return {name,age:t-start,duration,start};
  start+=duration;
 }
 return null;
}
export const lengthOf=p=>programs[p].reduce((a,b)=>a+b[0],0);
