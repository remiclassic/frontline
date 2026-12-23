export type Slot='head'|'chest'|'gloves'|'boots';
export const slots:readonly Slot[];
export type Item={id:string;slot:Slot;kind:'armor';origin:string};
export type State={revision:number;xp:number;scrap:number;items:Item[];
  materials:{hide:number;horn:number;crystal:number};equipped:Partial<Record<Slot,string>>};
export type Action='craft'|'equip'|'unequip'|'salvage';
export type History={revision:number;action:Action|'play'|'win'|'restore';value:string;recorded_at:string;item:string|null;xp:number;scrap:number};
export function reconcile(raw:unknown):State;
export function officialLocker(captain:string,rpc:(name:string,parameters:Record<string,unknown>)=>PromiseLike<{
  data:unknown;error:{code?:string;message?:string}|null}>,active:()=>Promise<boolean>):{
  load():Promise<State>;history(before?:number):Promise<History[]>;change(state:State,action:Action,value:string):Promise<State>
};
