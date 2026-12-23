export {StagPace} from './StagMotion';
import {stagNames,tackDyes,type FieldBook} from './FieldBook';

export function fitTack(book:FieldBook,arg:string){
 const m=book.mount;
 if(!m||!(/^[ndc]\d+$/.test(arg)))return false;
 const i=Number(arg.slice(1));
 if(arg[0]==='n'&&stagNames[i])m.name=stagNames[i];
 else if(arg[0]==='d'&&tackDyes[i])m.dye=i;
 else if(arg[0]==='c'&&book.found.includes(i)){
  if(m.charm===i)delete m.charm;else m.charm=i;
 }else return false;
 return true;
}
