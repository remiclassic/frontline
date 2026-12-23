import {trails,district,districts} from './Trails';
import {loadHunter} from '../core/Hunts';

export function regionMap(x:number,z:number,roads:number[][][]){
 const visited=loadHunter().fieldBook?.sites??[];
 const line=roads.map(r=>'M'+r.map(p=>p.join(' ')).join('L')).join('');
 const areas=[[0,86],[-89,58],[-68,-92],[79,-57],[95,17]];
 const pins=visited.map(i=>{
   const [a,b,k,name]=trails[i];
   return '<circle cx="'+a+'" cy="'+b+'" r="2.5" fill="'+(k==='fire'?'#ffcc66':'#f5e2ba')+'" stroke="#30241f"><title>'+name+'</title></circle>';
 }).join('');
 return '<details class="wc-region"><summary>Beyond the gates · '+visited.length+' / 20</summary>'+
 '<svg role="img" aria-label="Warcamp field survey, north up" style="display:block;width:100%;max-height:48vh" viewBox="-150 -150 300 300">'+
 '<rect x="-150" y="-150" width="300" height="300" rx="6" fill="#304d41"/>'+
 '<path d="M'+Array.from({length:76},(_,i)=>{const t=i*4-150;return [116+6*Math.sin(t*Math.PI/40)+3*Math.sin(t*Math.PI/80+Math.PI/2),t].join(' ')}).join('L')+'" stroke="#6facc3" stroke-width="9" fill="none"/>'+
 '<path d="'+line+'" fill="none" stroke="#dbb579" stroke-width="2.3"/>'+
 '<rect x="-26" y="-27" width="52" height="56" fill="#a56d41" stroke="#eec985"/>'+
 '<g text-anchor="middle" fill="#ffedc0" font-family="Georgia" font-size="8"><text y="2">Warcamp</text><text x="-135" y="-130">↑ N</text>'+
 areas.map(([a,b],i)=>'<text x="'+a+'" y="'+b+'">'+districts[i]+'</text>').join('')+'</g>'+pins+
 '<circle r="3.7" cx="'+x+'" cy="'+z+'" fill="#fff" stroke="#933a27" stroke-width="2"/></svg>'+
 '<p>White marks your position. Gold marks a visited hearth.</p>'+
 areas.map((_,i)=>visited.filter(n=>district(n)===i).map(n=>trails[n][3]).join(' · ')).filter(Boolean).join('<br>')+'</details>';
}
