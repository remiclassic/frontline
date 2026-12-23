import {frontierVisit,socialFrontier} from './Traits';
/** Solo trials never opt an ordinary room into a local economy. */
export function frontierFeature(k:'mount'|'hunt'|'angling'|'habitat'|'journal',query=typeof location==='undefined'?'':location.search){
 if(socialFrontier||frontierVisit())return true;
 if(!import.meta.env.DEV)return false;
 const q=new URLSearchParams(query);
 if(!q.has('living')||!q.has('region')||q.has('accountQA')||q.has('verticalQA')||q.has('browserHostQA'))return false;
 if(q.has('gateQA'))return (k==='hunt'||k==='mount'&&q.has('frontierQA'))&&q.has('huntQA')&&q.has('hunt')&&typeof location!=='undefined'&&location.origin==='http://127.0.0.1:35183';
 return q.has('frontier')||q.has(k);
}
