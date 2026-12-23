import {MAPS} from '../world/maps';
import {MODES} from '../config';
import {arenaMaps,capacity,liveMaps,modesFor,versusModes,type Operation} from '../sim/LiveInfantry';
import {storyChapters,storyPhases} from '../core/StoryChapters';
import {campaignRoutes} from '../sim/LiveCampaign';
import {atlasActivity} from '../world/atlas/Activities';

export type Practice={key:string;label:string;map:string;max:number;op?:Omit<Operation,'seed'>};
let labels:Map<string,Practice>|undefined;
export function practiceLabels(map:string,activity:string){
  labels??=new Map(practiceChoices().map(q=>[q.map+'/'+q.key,q]));
  const spec=labels.get(map+'/'+activity);
  if(spec){
    const activityLabel=spec.op&&!spec.op.chapter&&atlasActivity(map,spec.op.mode);
    return {mapName:MAPS[map]?.name??(map==='ninth-bell'?'Campaign':map==='blackwake'?'Blackwake':map),mode:activityLabel||spec.label};
  }
}
export function practiceChoices():Practice[]{
  const list:Practice[]=[];
  for(const map of arenaMaps){
    list.push({map,key:'duel',label:'Team deathmatch',max:['valley','dust'].includes(map)?16:8},
      {map,key:'wild',label:'Wild Hunt',max:8});
  }
  list.push({map:'ninth-bell',key:'story',label:'The Ninth Bell · Shared story',max:8});
  list.push({map:'blackwake',key:'blackwake',label:'Blackwake · Captain and companion',max:2});
  for(const map of liveMaps)for(const mode of modesFor(map)){
    const max=capacity(map,mode),label=MODES[mode].name;
    list.push({map,key:'front:'+mode,label:'Co-op · '+label,max,op:{map,mode}});
    if(versusModes.includes(mode))list.push({map,key:'versus:'+mode,label:'Opposing teams · '+label,max,op:{map,mode,versus:true}});
  }
  for(const route of campaignRoutes)if(route.missions.length>1)list.push({map:route.missions[0].map,
    key:'campaign:'+route.id,label:'Play campaign · '+route.name,max:Math.min(...route.missions.map(m=>m.limit))});
  for(const route of campaignRoutes)route.missions.forEach((m,index)=>{
    list.push({key:'route:'+route.id+':'+index,label:route.name+' · '+m.title,map:m.map,max:m.limit,
      op:{title:m.title,map:m.map,mode:m.mode,chapter:{id:route.id,index,reserves:0,supplies:0}}});
  });
  for(const c of storyChapters){
    const phases=storyPhases(c.id,{},'normal');
    phases.forEach(({battle:{map,mode}},field)=>{
      list.push({key:'bell:'+c.id+':'+field,label:'The Ninth Bell · '+c.title+(phases.length>1?' · '+(field+1):''),map,max:8,
        op:{map,mode,title:c.title,chapter:{id:'ninth-bell',story:c.id,index:0,field,choices:{},reserves:0,supplies:0}}});
    });
  }
  return list;
}
export function practiceMenu(root:HTMLElement){
  const all=practiceChoices();
  const activity=root.querySelector<HTMLSelectElement>('[aria-label="Practice activity"]')!,
    map=root.querySelector<HTMLSelectElement>('[aria-label="Practice map"]')!,
    limit=root.querySelector<HTMLSelectElement>('[aria-label="Player limit"]')!,
    detail=root.querySelector<HTMLElement>('[data-peer=capacity]')!;
  const nav=navigator as Navigator&{deviceMemory?:number;connection?:{downlink?:number;rtt?:number}};
  const cpu=nav.hardwareConcurrency||4,memory=nav.deviceMemory??4,net=nav.connection;
  const suggested=(net?.downlink??10)<3||(net?.rtt??0)>180||memory<4||cpu<6?4:8;
  const refresh=()=>{
    const max=all.find(q=>q.key===activity.value&&q.map===map.value)?.max??4;
    const before=Number(limit.value)||suggested;
    limit.replaceChildren(...[2,4,6,8,12,16].filter(n=>n<=max).map(n=>new Option(String(n)+(n>8?' · Experimental':''),String(n),false,n===Math.min(before,max))));
    detail.textContent='Suggested limit '+Math.min(max,suggested)+' based on this device. All players simulate the battle. Keep the tab active.';
  };
  const maps=()=>{
    const old=map.value;
    map.replaceChildren(...all.filter(q=>q.key===activity.value).map(q=>{
      const extra=q.op&&!q.op.chapter&&atlasActivity(q.map,q.op.mode);
      return new Option((MAPS[q.map]?.name??(q.map==='ninth-bell'?'Campaign':q.map==='blackwake'?'Blackwake':q.map))+(extra?' · '+extra:''),q.map,false,q.map===old);
    }));
    refresh();
  };
  const seen=new Set<string>();
  for(const q of all)if(!seen.has(q.key)){seen.add(q.key);activity.add(new Option(q.label,q.key));}
  activity.onchange=maps;map.onchange=refresh;maps();
  return ()=>({activity:activity.value,map:map.value,limit:Number(limit.value),experimental:Number(limit.value)>8});
}
