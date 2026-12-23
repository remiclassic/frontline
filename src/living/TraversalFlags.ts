import {frontierVisit,socialFrontier} from './Traits';
// Only the isolated dedicated lab can opt in to shared traversal.
export function verticalQA(){
 if(!import.meta.env.DEV||typeof location==='undefined'||location.origin!=='http://127.0.0.1:35183')return false;
 const q=new URLSearchParams(location.search);
 return q.has('traverse')&&q.has('gateQA')&&q.has('verticalQA')&&!q.has('browserHostQA');
}
export function expeditionQA(){
 if(!import.meta.env.DEV||typeof location==='undefined'||location.origin!=='http://127.0.0.1:35183')return false;
 const q=new URLSearchParams(location.search);
 return ['living','region','gateQA','hunt','huntQA','frontierQA','traverse','mastery'].every(k=>q.has(k))&&
   !['verticalQA','browserHostQA','accountQA'].some(k=>q.has(k));
}
export function traversalEnabled(){
 if(socialFrontier||frontierVisit())return true;
 if(!import.meta.env.DEV||typeof location==='undefined')return false;
 const q=new URLSearchParams(location.search);
 return q.has('traverse')&&(!q.has('gateQA')||verticalQA()||expeditionQA());
}

export function masteryEnabled(){
 if(socialFrontier||frontierVisit())return true;
 if(!traversalEnabled()||!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return false;
 const q=new URLSearchParams(location.search);
 return expeditionQA()||q.has('mastery')&&!q.has('gateQA')&&!q.has('browserHostQA');
}
