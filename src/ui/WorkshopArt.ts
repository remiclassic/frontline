import { armorDyes, pieceDyes } from '../core/ArtisanLook';
import { gearSlots, materials, type Rarity, type Recipe } from '../core/Recipes';
import { stitchById, stitchMarks } from '../core/Stitches';

export const rarity:Record<Rarity,string>={Common:'#d1c4ad',Uncommon:'#9bd39e',Rare:'#86c6ff',Epic:'#ceb0ff',Legendary:'#ffc477',Mythic:'#ff9684'};
const anvil='<path fill="#afc6c5" d="M2 13H20V9H46L43 21H33Q29 31 41 34V40H14V34Q26 31 22 22L12 21Z"/><path fill="#60747e" d="M11 18H44L43 21H33Q29 31 41 34L19 36L26 28L22 22Z"/><path fill="#ffe4ab" d="M2 13H20V9H46L45 12H23V16H5ZM9 1L11 6L16 7L11 8L9 12L8 8L3 7L8 6Z"/>';
export const forgeSeal='<svg width="44" height="44" aria-hidden="true" viewBox="0 0 48 48">'+anvil+'</svg>';
const symbols:Record<string,string>={
  wood:'<path fill="#93623e" d="M5 22L29 4Q41 1 45 19L20 42Z"/><path fill="#cd8d52" d="M5 22L29 4L36 5L12 26Z"/><path fill="#5d3b31" d="M15 35L44 14L45 19L20 42Z"/><ellipse cx="14" cy="32" rx="11" ry="13" transform="rotate(-39 14 32)" fill="#ffdb91"/><ellipse cx="14" cy="32" rx="6" ry="8" transform="rotate(-39 14 32)" fill="#df9456" stroke="#aa6a3a" stroke-width="2"/>',
  ore:'<path fill="#738190" d="M2 29L11 12L27 5L41 14L47 31L34 42H13Z"/><path fill="#c1cccc" d="M2 29L11 12L27 5L22 21Z"/><path fill="#a4a9ad" d="M22 21L27 5L41 14L38 25Z"/><path fill="#49576a" d="M13 42L22 21L38 25L34 42Z"/><path fill="#ebb86a" d="M12 24L24 18L27 8L30 19L39 24L26 22L21 31Z"/>',
  herb:'<path stroke="#a0b65c" d="M10 44L31 10" stroke-width="3"/><path fill="#9bc672" d="M18 37Q2 30 4 12Q24 17 18 37M18 37Q23 18 46 21Q36 42 18 37M23 25Q15 9 34 2Q39 18 23 25"/><path fill="#49875b" d="M4 12L18 37Q2 30 4 12M18 37L46 21Q36 42 18 37M34 2L23 25Q39 18 34 2"/><g fill="#e77a48"><circle cx="32" cy="34" r="5"/><circle cx="23" cy="39" r="4"/></g>',
  fish:'<path fill="#6fbac4" d="M2 11L14 20Q32 3 46 24Q34 44 14 28L2 36L5 24Z"/><path fill="#b8e4d2" d="M5 24H46Q34 44 14 28L2 36Z"/><path fill="#367895" d="M16 17L20 9L33 11L26 15ZM20 23L32 22L22 28Z"/><circle cx="37" cy="22" r="3" fill="#234151"/>',
  scrap:'<path fill="#ba8058" d="M6 10L14 13L19 10L20 3H29L31 10L36 13L42 10L47 18L40 24L42 29L47 32L42 40L34 37L30 39L28 46H19L17 39L12 36L6 39L1 31L7 26L6 21L1 18Z"/><circle cx="24" cy="24" r="15" fill="#ecc88c"/><circle cx="24" cy="24" r="9" fill="#495354"/><path fill="#242c2e" d="M16 28Q24 15 32 28A9 9 0 1 0 16 28"/>',
  hunt:'<path fill="#c88852" d="M7 3Q23 13 41 3L46 15Q36 25 44 35L34 45Q23 38 13 45L4 35Q12 25 2 15Z"/><path fill="#885134" d="M12 12L24 18L37 12L33 24L39 34L30 38L17 37L10 31L16 24Z"/><path fill="#f8c88a" d="M24 18L29 24L24 32L19 24Z"/>',
  journey:'<path fill="#90c9e9" d="M6 24L24 2L42 24L24 46Z"/><path fill="#e3f1fe" d="M6 24L24 2L18 21Z"/><path fill="#84a8e0" d="M24 2L18 21L24 46L32 21Z"/><path fill="#455b9b" d="M24 46L32 21L42 24Z"/><path fill="#fff" d="M38 1L40 8L46 10L40 12L38 19L36 12L30 10L36 8Z"/>',
  refine:'<path fill="#a3afb6" d="M1 28L9 16L30 8L42 11L47 25L21 40Z"/><path fill="#e0ebe8" d="M9 16L30 8L42 11L20 21Z"/><path fill="#66788a" d="M20 21L42 11L47 25L21 40Z"/><path fill="#eacd87" d="M19 12L30 16L33 33L30 35L28 18L15 14Z"/>',
  meal:'<path fill="#9acfd1" d="M16 6H32V18L42 28L39 40L33 45H15L9 40L6 28L16 18Z"/><path fill="#843435" d="M10 28L38 25L35 38L30 42H17L13 38Z"/><path fill="#e06751" d="M10 28L29 26L17 42L13 38Z"/><path fill="#f1bc6c" d="M14 4H34V12H14Z"/><path stroke="#fff" stroke-width="3" d="M19 14V20L12 27"/>',
  build:'<path fill="#c5915c" d="M7 21L23 6L41 21V42H7Z"/><path fill="#643f2f" d="M22 42V28H33V42ZM11 25H18V34H11Z"/><path fill="#dd7848" d="M1 21L23 1L47 21L42 24L23 9L6 25Z"/><path fill="#f7c984" d="M23 1L47 21L42 24L23 9Z"/>',
  tool:anvil,
};
export function icon(id:string){
  const src=/crystal|pearl|lens/i.test(id)?'journey':materials[id]?.source??id;
  return `<svg class="wsIcon" aria-hidden="true" viewBox="0 0 48 48">${symbols[src]??anvil}</svg>`;
}
const dye=(n:number)=>'#'+n.toString(16).padStart(6,'0');
// The three layers follow the fabric, shadow and trim of the equipped model.
const cuts:Record<string,[string,string,string]>={
  head:['M5 25Q6 6 24 4Q43 7 43 25L38 42L29 37L33 26H15L19 37L10 42Z',
    'M5 25L24 22V4Q42 8 43 25L38 42L29 37L33 26Z','M6 21H42V25H28L26 33H22L20 25H6ZM20 6L24 1L28 6L24 19Z'],
  shoulders:['M3 23Q9 7 26 7Q41 7 46 25L39 38L21 43L5 34Z',
    'M3 23L25 29L46 24L39 38L21 43L5 34Z','M3 20L25 26L45 21L46 25L25 31L4 25ZM26 11L32 17L26 24L20 17ZM6 30L22 39L39 34L38 38L21 43L6 34Z'],
  chest:['M17 3L24 10L31 3L42 8L38 20L41 27L36 44H12L7 27L10 20L6 8Z',
    'M24 10L31 3L42 8L38 20L41 27L36 44H24ZM8 25L24 31V42H12Z',
    'M13 5L17 3L24 10L31 3L35 5L24 16ZM8 23L22 27L24 23L27 27L40 23L39 27L24 32L9 27ZM11 37H37V41H11Z'],
  hands:['M14 44L12 31L4 21L6 15L14 19L15 8L20 4L35 6L41 11L39 23L33 33L34 43Z',
    'M14 19L24 26L39 16L39 23L33 33L34 43L14 44L12 31L4 21L6 15Z',
    'M13 30L34 29L33 33L13 35ZM14 40L34 39V43L14 44ZM18 11L37 12L36 16L18 15Z'],
  legs:['M8 4H40L38 44H27L24 23L20 44H9Z','M24 4H40L38 44H27L24 23L20 44H14Z',
    'M8 6H40V10H8ZM9 34H21L20 38H9ZM26 34H38V38H27Z'],
  feet:['M15 4H39L36 27L40 38L35 43H5L4 36L20 25Z','M26 4H39L36 27L40 38L35 43H5L4 36H24Z',
    'M15 6H39L38 12H16ZM18 23L36 19V24L19 28ZM5 39H39L35 43H5Z'],
  back:['M16 5Q24 1 32 5L45 40L24 46L3 40Z','M24 6L32 5L45 40L24 46L27 30L21 39Z',
    'M15 6L18 4L24 9L30 4L33 6L24 14ZM24 17L29 24L24 32L19 24ZM4 35L24 41L44 35L45 40L24 46L3 40Z'],
  pack:['M10 12L18 5H30L38 12L43 40L24 45L5 40Z','M9 18L24 24L39 18L43 40L24 45L5 40Z',
    'M12 10H16V39H12ZM32 10H36V39H32ZM20 21H28V28H20Z'],
  accessories:['M4 14L10 7H37L44 14L37 26L42 41L30 45L25 29L12 27Z',
    'M4 14L10 7H37L44 14L19 21Z','M5 16L25 22L43 16L42 20L25 26L7 21ZM29 39L41 35L42 40L30 44Z'],
};
function wearableIcon(id:string){
  const paths=cuts[id]??cuts[gearSlots[id]];
  if(!paths)return icon('hunt');
  const colors=pieceDyes(id);
  return `<svg class="wsIcon" aria-hidden="true" viewBox="0 0 48 48">${paths.map((path,i)=>
    `<path fill="${dye(colors[i]??0xffcf87)}" d="${path}" ${i?'':'stroke="#ffe8bd" stroke-width="1.5" stroke-linejoin="round"'}/>`).join('')}</svg>`;
}
// Keep the skyline and trade symbol readable at list size. The windows
// light up on construction, then a gilded foundation frames the final tier.
function buildingIcon(id:string,level:number){
  const master=level>=2;
  const trim=master?'#ffda74':level?'#e9ac55':'#b88b62';
  const pane=level?'#ffea9f':'#493737',ivory='#ffe4ac',night='#362530';
  const path=(fill:string,d:string)=>`<path fill="${fill}" d="${d}"/>`;
  const disc=(fill:string,x:number,y:number,r:number)=>`<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
  const gable=(paint:string)=>path(paint,'M2 24L24 7L46 24Z')+path('#ffffff44','M2 24L24 7V24Z')+
    path(trim,'M2 24L24 6L46 24V27L24 11L2 27Z');
  const front=path(level?'#d8a16a':'#ad845e','M8 23H40V43H8Z')+
    path('#815043','M24 23H40V43H24Z')+path(night,'M8 24H40V28H8ZM19 43V35Q24 28 29 35V43Z')+
    path(pane,'M11 31H16V38H11ZM32 31H37V38H32Z');
  let art=front;
  switch(id){
    case 'smith':
      art+=path('#b7573c','M10 25L12 7H21L22 25ZM28 25L29 13H37L39 25Z')+
        path(trim,'M9 5H23V10H9ZM27 11H39V15H27Z')+
        path('#8d3332','M4 21H44V28H4Z')+path('#ff9341','M4 21H44V24H4Z')+
        path(night,'M10 42V26H38V42Z')+path(ivory,'M11 29H22V26H36L34 32H28Q26 36 32 37V40H17V37Q23 36 21 33H16Z');
      break;
    case 'tailor':
      art+=path('#88479a','M24 5Q19 15 2 22V26Q7 32 13 26Q19 32 24 26Q29 32 35 26Q41 32 46 26V22Q29 15 24 5')+
        path(ivory,'M24 6Q20 17 12 22V26Q18 32 23 26ZM24 6L25 26Q30 32 36 26V22Q28 17 24 6')+
        path(trim,'M2 21H46V24H2ZM24 1L27 6L24 10L21 6Z')+
        path('#643469','M8 29Q18 34 8 43ZM40 29Q30 34 40 43Z');
      break;
    case 'workshop':
      art+=gable('#386c9b')+disc(night,24,25,14)+
        '<g transform="translate(9 10) scale(.625)">'+symbols.scrap+'</g>'+disc(pane,24,25,3);
      break;
    case 'alchemist':
      art+=path('#8162a3','M5 30L10 22H38L43 30Z')+
        path('#8de9e5','M18 6H30V14Q46 28 31 34H17Q2 28 18 14Z')+
        path('#2672ad','M13 23Q20 25 26 22L35 21Q41 31 30 33H18Q10 31 13 23')+
        path('#dffff8','M20 10H23V16L15 24L15 20Z')+
        path(trim,'M16 4H32V9H16ZM11 30H37V34H11Z');
      break;
    case 'mill':
      art+=path('#668951','M5 24L24 4L43 24Z')+path('#96b361','M5 24L24 4V24Z')+
        path(trim,'M5 23H43V26H5Z')+
        [0,90,180,270].map(t=>`<g transform="rotate(${t+28} 24 22)">`+
          path(night,'M22 2H26V23H22Z')+path(ivory,'M16 2H23V20L16 15Z')+'</g>').join('')+
        disc('#9f5b35',24,22,5)+disc(trim,24,22,3);
      break;
    case 'foundry':
      art+=path('#d66b3d','M14 7H34L39 26H9Z')+path('#ffab55','M14 7H19L17 26H10Z')+
        path('#544250','M11 5H37V11H11ZM6 21H42V28H6ZM15 43V35Q24 21 33 35V43Z')+
        path(trim,'M11 5H37V8H11ZM6 21H42V24H6Z')+
        path('#ff7331','M17 42Q15 38 24 29Q35 40 30 42Z')+path('#fff6ae','M21 42L24 35L28 42Z');
      break;
    case 'warehouse':
      art+=gable('#328476')+path(trim,'M22 14H26V28H22Z')+disc(ivory,24,16,3)+
        path('#7a412d','M13 24H35V43H13Z')+path('#f5bd6d','M15 26H33V41H15Z')+
        path('#b36a3e','M17 28H31V39H17Z')+path('#ffda8d','M17 28H20L31 37V39H28L17 30Z');
      break;
    case 'barracks':
      art+=path('#466798','M8 25L24 7L40 25Z')+path(trim,'M22 19V2H25V19Z')+
        path('#71afe4','M25 2L40 5L25 10Z')+path('#dbc8a3','M5 17H12V22H17V17H22V22H26V17H31V22H36V17H43V28H5Z')+
        path('#3a5888','M17 27H31V36L24 41L17 36Z')+path(trim,'M19 30L24 33L29 30V33L24 36L19 33Z');
      break;
    case 'clinic':
      art+=path('#4aa398','M5 24C5 0 43 0 43 24Z')+path('#78d6b8','M5 24Q6 7 24 6Q13 13 14 24Z')+
        path(trim,'M4 22H44V26H4Z')+disc(ivory,24,24,12)+path('#bd423b','M21 15H27V21H33V27H27V33H21V27H15V21H21Z');
      break;
    case 'training':
      art=path('#ac6945','M7 23H14V43H7ZM34 23H41V43H34Z')+
        path(trim,'M4 23H44V28H4ZM6 36H15V40H6ZM33 36H42V40H33Z')+gable('#b95139')+
        disc(night,24,23,13)+disc(ivory,24,23,11)+disc('#a43434',24,23,8)+disc(ivory,24,23,5)+disc('#b13328',24,23,2.5);
      break;
    case 'lab':
      art+=path('#478e9c','M5 29Q24 5 43 29Z')+path(trim,'M5 28H43V31H5Z')+
        [-38,38].map(t=>`<ellipse cx="24" cy="17" rx="18" ry="7" fill="none" stroke="${trim}" stroke-width="3" transform="rotate(${t} 24 17)"/>`).join('')+
        disc('#30afca',24,17,7)+disc('#b6fffd',22,15,4)+disc(ivory,38,7,3);
      break;
    case 'hall':
      art+=path('#933d69','M4 19H44L40 27H8Z')+path(trim,'M5 8H43Q40 23 24 21Q8 23 5 8M10 11Q13 18 24 18Q35 18 38 11Z')+
        path('#f3ae40','M13 5H35Q34 20 26 21V25L33 28V30H15V28L22 25V21Q14 20 13 5')+
        path('#ffe9a4','M12 5H36V9H12ZM16 10H21L23 19Q18 17 16 10');
      break;
    case 'keep':
      art+=path('#d7bd95','M3 19H13V42H3ZM35 19H45V42H35Z')+
        path('#c34c48','M1 20L8 7L15 20ZM33 20L40 7L47 20ZM14 18H34V27H14Z')+
        path(trim,'M1 20H15V23H1ZM33 20H47V23H33ZM13 7L20 12L24 2L28 12L35 7L32 21H16Z')+
        path(night,'M6 27H10V34H6ZM38 27H42V34H38Z')+path('#ac323f','M24 12L27 16L24 20L21 16Z');
      break;
    default:return icon('build');
  }
  const base=path(trim,'M4 41H44V45H4Z')+path('#633a31','M6 44H42V46H6Z');
  const gilding=master?path('#fff4bb','M5 0L6.5 4L10 6L6.5 7.5L5 12L3.5 7.5L0 6L3.5 4ZM44 0L45 3L48 4L45 5L44 9L43 5L40 4L43 3Z')+
    path('#ffe89b','M1 39L12 43H36L47 39L44 46H4Z')+path('#d28a38','M24 39L30 43L24 48L18 43Z')+disc('#fff7c1',24,43,2):'';
  return `<svg class="wsIcon" aria-hidden="true" viewBox="0 0 48 48"><g${level?'':' transform="translate(3 4) scale(.875)"'}>${art}${base}${gilding}</g></svg>`;
}
/** Miniature pennants carry the same stitched crest as the finished cloak. */
export function stitchEmblem(id:string){
  const pattern=stitchById(id)!;
  const [cloth,shadow,trim,enamel]=pattern.colors.map(dye);
  const mark=stitchMarks[pattern.style[4]];
  return `<svg class="wsIcon" aria-hidden="true" viewBox="0 0 48 48">
    <path fill="${shadow}" stroke="${trim}" stroke-width="1.8" d="M6 6H42V35L24 45L6 35Z"/>
    <path fill="${cloth}" d="M9 8H39V33L24 41L9 33Z"/>
    <path fill="none" stroke="${trim}" stroke-dasharray="2 2" d="M11 8V32L24 39L37 32V8"/>
    <path fill="${trim}" d="M3 3H45L47 5L45 7H3L1 5Z"/>
    <circle cx="24" cy="22" r="12" fill="${shadow}"/>
    <path transform="translate(24 22)" fill="${enamel}" stroke="${trim}" stroke-width="1.1" stroke-linejoin="round" d="${mark}"/>
  </svg>`;
}
export function emblem(r:Recipe,level=0){
  if(r.stitchId)return stitchEmblem(r.stitchId);
  if(r.kind==='build')return buildingIcon(r.id,level);
  if(r.kind==='gear')return wearableIcon(r.id);
  if(r.kind!=='armor')return icon(r.kind==='vehicle'?'scrap':Object.keys(r.output??{})[0]??r.kind);
  const [body,dark,gold,lacquer]=armorDyes[r.id as keyof typeof armorDyes].map(dye);
  const horn=r.id==='thornback'?'M14 63Q-1 51 8 18Q11 45 28 40L34 53Z':
    r.id==='stormwing'?'M32 64L1 41L15 44L3 24L19 34L6 6L35 27Z':
    r.id==='tidebreaker'?'M31 63Q-4 52 1 32L20 37L9 8L35 28Z':'M10 54L5 14L22 36L22 7L36 29L29 56Z';
  const side=`<path fill="${dark}" d="M60 26L28 14L9 31L16 69L27 65L20 102L60 116Z"/>
    <path fill="${gold}" d="${horn}"/><path fill="${body}" d="M60 34L29 15L10 30L12 47L31 55L41 41L60 62Z"/>
    <path fill="${lacquer}" d="M29 15L10 30L31 27L42 40L60 34Z"/><path fill="${gold}" d="M8 33L32 28L42 40L33 33L11 39ZM18 65L31 58L46 67L30 64L21 70Z"/>
    <path fill="${body}" d="M35 46L60 64L60 99L34 88L30 78L45 82L30 70Z"/>
    <path fill="${lacquer}" d="M35 46L60 64L60 76L41 64L47 72L30 63Z"/>
    <path fill="${gold}" d="M30 70L60 83L60 87L33 76ZM30 87L60 98L60 105L29 93Z"/>`;
  return `<svg class="wsIcon" aria-hidden="true" viewBox="0 0 120 120">${side}<g transform="translate(120 0) scale(-1 1)">${side}</g>
    <path fill="${dark}" stroke="${gold}" stroke-width="4" d="M28 15L47 10L60 14L73 10L92 15L60 44Z"/>
    <path fill="${gold}" d="M40 50L60 42L80 50L60 76Z"/><path fill="${dark}" d="M49 52L60 46L71 52L60 66Z"/>
    <path fill="${gold}" d="M55 54L60 49L65 54L60 61Z"/><path fill="#fff" opacity=".18" d="M60 42L80 50L60 76Z"/>
  </svg>`;
}
