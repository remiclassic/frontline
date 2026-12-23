// A tab binds to one character before Game constructs its career, inventory
// and story. Changing the last-played choice cannot redirect an older tab.
export const slotRoot='frontline.slot.';
export const lastSlotKey='frontline.last-captain';
export const validId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
export const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),
  n=>n.toString(16).padStart(2,'0')).join('');
export function slotPrefix(id:string){
  if(!id)return ''; // The original save stays in place.
  if(!validId(id))throw Error('Invalid Captain ID');
  return slotRoot+id+'.';
}
export function slotStore(db:Storage,id:string):Storage{
  if(!id)return db;
  const prefix=slotPrefix(id);
  const keys=()=>{
    const result:string[]=[];
    for(let n=0;n<db.length;n++){
      const k=db.key(n);
      if(k?.startsWith(prefix))result.push(k.slice(prefix.length));
    }
    return result;
  };
  return {
    get length(){return keys().length;},
    key:n=>keys()[n]??null,
    getItem:k=>db.getItem(prefix+k),
    setItem:(k,v)=>db.setItem(prefix+k,v),
    removeItem:k=>db.removeItem(prefix+k),
    clear:()=>{for(const k of keys())db.removeItem(prefix+k);}
  };
}

let active:Storage|undefined;
export let selectedSlot='';
export let ownerId:string|undefined;
export function bindSlot(id:string,owner?:string){
  active=id?slotStore(localStorage,id):undefined;
  selectedSlot=id;
  ownerId=owner;
}
export function progressKey(key:string){return slotPrefix(selectedSlot)+key;}
export function progressStore(){return active??globalThis.localStorage;}
export function rememberSlot(){
  try{localStorage.setItem(lastSlotKey,JSON.stringify(selectedSlot));}catch{/* The picker still lists saved characters. */}
}
