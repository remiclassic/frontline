/** Relative abundance and adult lengths in centimetres, shared by both fishing modes. */
export const riverSpecies=[
  {name:'Silver chub',rarity:'Common',weight:35,min:18,max:34,flank:0xcde7ec,back:0x6384a8,fin:0xc7d9df},
  {name:'Brook trout',rarity:'Common',weight:30,min:28,max:53,flank:0xe9af4e,back:0x588c83,fin:0xff7731},
  {name:'Golden perch',rarity:'Uncommon',weight:20,min:33,max:58,flank:0xffd23e,back:0xb58018,fin:0xf79726},
  {name:'Rosefin',rarity:'Rare',weight:10,min:42,max:69,flank:0xff91ab,back:0xa53961,fin:0xe63460},
  {name:'Midnight pike',rarity:'Epic',weight:4,min:66,max:103,flank:0x6aa4cd,back:0x28305b,fin:0x887af8},
  {name:'Crown sturgeon',rarity:'Legendary',weight:1,min:105,max:148,flank:0xffedb2,back:0xb48b30,fin:0xffc435},
] as const;

export type RiverSpecies=typeof riverSpecies[number];
export function rollFish(random:()=>number){
  let ticket=random()*100;
  const species=riverSpecies.find(s=>(ticket-=s.weight)<0)??riverSpecies[5];
  const cm=species.min+Math.floor(random()*(species.max-species.min+1));
  return {species,cm};
}
export type RiverCatch=ReturnType<typeof rollFish>;

export type FishRecords=Partial<Record<RiverSpecies['name'],{count:number;best:number;stock?:Record<number,number>}>>;
export function recordFish(records:FishRecords,{species,cm}:RiverCatch){
  const prior=records[species.name];
  const stock=prior?.stock??{};
  stock[cm]=(stock[cm]??0)+1;
  records[species.name]={stock,count:(prior?.count??0)+1,best:Math.max(cm,prior?.best??0)};
}

export function validFishRecords(records:FishRecords,total:number){
  if(!records||typeof records!=='object'||Array.isArray(records))return false;
  let caught=0;
  for(const [name,row] of Object.entries(records)){
    const fish=riverSpecies.find(s=>s.name===name);
    if(!fish||!row||!Number.isSafeInteger(row.count)||row.count<1||
      !Number.isSafeInteger(row.best)||row.best<fish.min||row.best>fish.max)return false;
    if(row.stock!==undefined){
      if(!row.stock||typeof row.stock!=='object'||Array.isArray(row.stock))return false;
      let remaining=0;
      for(const [key,n] of Object.entries(row.stock)){
        const cm=Number(key);
        if(!Number.isInteger(cm)||String(cm)!==key||cm<fish.min||cm>row.best||!Number.isSafeInteger(n)||n<1)return false;
        remaining+=n;
      }
      if(remaining>row.count)return false;
    }
    caught+=row.count;
  }
  return caught<=total;
}
