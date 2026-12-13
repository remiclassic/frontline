import type { ArsenalItem } from '../core/Arsenal';

// Small, flat cutouts in the same palette as the guild's illustrated recipes.
const ink='#283036', steel='#71868a', silver='#c1d7d2', light='#fff2c6';
const oak='#b7673d', bark='#6b392c', brass='#e6ab56', bronze='#a86932';
const path=(fill:string,d:string)=>`<path fill="${fill}" d="${d}"/>`;
const disc=(x:number,y:number,r:number,fill:string)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const group=(transform:string,art:string)=>`<g transform="${transform}">${art}</g>`;
const crest=(x:number,y:number,color:string)=>group(`translate(${x} ${y})`,
  path(brass,'M-6 0L0-5L6 0L0 5Z')+path(color,'M-3 0L0-3L3 0L0 3Z')+path(light,'M-6 0L0-5L6 0L0-2Z'));

function woodwork(n:number,dye:string) {
  const tail=[
    path(oak,'M6 16H30L40 21V27L24 28L9 36H5Z')+path(bark,'M7 30L26 24H40V27H25L7 36Z'),
    path(dye,'M6 15H21L31 19H42V26H21L8 34H6Z')+path(steel,'M7 30L21 23H40V27H22L7 35Z'),
    path(steel,'M6 16H23L32 20H41V27H21L11 35H6Z')+path(ink,'M11 20L27 22L11 29Z')+path(oak,'M5 14H23L27 19H5Z'),
  ][n%3];
  return tail+path(brass,'M5 16H9V35H5ZM15 18H22L17 21Z')+path(light,'M5 15H9V18H5Z')
    +path(bark,'M34 24H47L42 41H31Z')+path(oak,'M34 26H44L39 39H30Z')+path(brass,'M30 38H42V41H30Z');
}

const glass=path(steel,'M44 9H66V16H61V19H49V16H44Z')+path(ink,'M47 11H66V15H47Z')
  +path(brass,'M42 7H47V16H42ZM63 9L71 6V17L63 15Z')+path(silver,'M70 6H73V17H70Z');

function fieldArt(f:ArsenalItem['family'],n:number,dye:string) {
  const long=f==='marksman'||f==='sniper', broad=f==='light'||f==='heavy';
  const compact=f==='smg'||f==='carbine', heavy=f==='heavy', double=f==='shotgun';
  const end=(long?126:compact?103:120)-n%3*3;
  const rail=group(`translate(${end} 0)`,
    path(steel,'M-44 18H-4V24H-44Z')+path(silver,'M-44 18H-4V20H-44Z')
    +path(brass,n%2?'M-12 16H0V26H-12Z':'M-6 16H0V26H-6Z')
    +path(ink,'M-4 20H0V24H-4Z'));
  const base=woodwork(n,dye)+rail+(
    double?path(steel,'M58 23H118V28H58Z')+path(silver,'M78 24H118V26H78Z')+path(brass,'M112 23H118V29H112Z')
    :broad?path(bronze,'M52 23H78V42H53Z')+path(dye,'M54 25H76V39H54Z')+path(brass,'M57 33H60V40H57ZM64 33H67V40H64Z')
    :long?path(steel,'M52 22H67V34H54Z')
    :n%3===2?disc(61,33,10,steel)+disc(61,33,7,ink)+disc(61,33,4,brass)
    :path(steel,'M54 23H65L71 40L59 43Z')+path(silver,'M61 26H64L68 39L65 40Z'));
  const top=long?glass:heavy?path(steel,'M37 17L44 7H68L75 17H69L65 11H47L43 17Z')
    :n>=6?group('translate(14 3) scale(.78)',glass)
    :double?'':n%2?path(brass,'M39 18V10H50L55 18Z')+path(ink,'M42 13H48L50 18H42Z')
    :path(steel,'M38 14H65V18H38Z');
  const nose=compact?79:heavy?104:long?83:99;
  const body=path(ink,`M29 16H${nose}V27L67 31H31Z`)
    +path(dye,`M28 16H${nose}V25H68L65 28H33Z`)
    +path(silver,`M28 16H${nose}V18H28Z`)
    +path(brass,'M31 16H34V28H31ZM59 16H62V28H59Z')
    +path(ink,'M38 20H55V24H38Z')+crest(46,22,dye);
  const fore=group(`translate(${nose-15} 0)`,double?
    path(oak,'M-5 21H18V32H-6Z')+path(brass,'M-5 21H-2V32H-5ZM13 21H16V32H13Z')
    :path(broad?brass:f==='battle'?oak:steel,'M-1 16H16V27H-1Z')+path(ink,'M2 19H5V24H2ZM9 19H12V24H9Z'));
  const trim=n>=6?path(brass,'M70 19H74V26H70ZM76 19H80V26H76ZM82 19H86V26H82Z')
    :heavy?path(steel,'M27 13H80V17H27ZM78 27H100L95 32H78Z')+path(brass,'M36 13H39V17H36ZM67 13H70V17H67Z')
    :f==='battle'?path(oak,'M12 18H33L37 25H18ZM62 17H83V25H62Z')+path(brass,'M68 20H79V22H68Z')
    :f==='sniper'?path(brass,'M102 17H115V25H102Z')+path(steel,'M75 24L92 39H87L71 26Z')
    :f==='smg'?path(dye,'M71 25H79V37L74 36Z'):'';
  const art=base+top+body+fore+trim;
  return compact?group(f==='smg'?'translate(21 -2) scale(.89 1.06)':'translate(12 0)',art):art;
}

function pocket(n:number,dye:string) {
  return group(`translate(${n%3*2} 0)`,
    path(steel,'M47 19L41 43H58L61 33H73L78 19ZM64 23H73L70 30H61Z')
    +path(oak,'M49 21H61L55 40H42Z')+path(brass,'M41 39H58V43H40Z')
    +path(ink,'M40 11H91V24H42Z')+path(dye,'M39 9H89V21H42Z')
    +path(silver,'M40 9H92V12H40Z')+path(brass,'M45 10H48V21H45ZM79 10H82V21H79Z')
    +path(steel,n%2?'M83 9H97V21H83ZM44 6H51V10H44Z':'M83 9H89V21H83ZM50 6H66V10H50Z')
    +(n%3===2?disc(64,21,9,brass)+disc(64,21,6,ink):'')+crest(64,n%3===2?21:16,dye)
    +disc(51,30,2,light));
}

function relic(n:number,dye:string,hunt:boolean) {
  const antlers=[
    'M65 20L56 4L72 12L80 3L90 19ZM69 27L91 25L80 43L76 35L65 41Z',
    'M58 19L73 3L71 12L93 6L85 16ZM61 25L91 34L75 33L81 43Z',
    'M64 18L47 7L60 9L52 3L87 11ZM61 27L88 33L51 44L58 37L44 39Z',
    'M44 25V11L62 8L94 12L84 18ZM44 24V33L78 39L94 31Z',
  ];
  const flare=hunt?
    path(silver,antlers[n%4])
    +path(brass,'M75 18L90 12L124 7L109 19ZM76 24L116 26L122 37Z')
    +path(steel,'M66 18H107L124 22L108 26H66Z')
    +path(dye,'M78 20H105L119 22L107 24H78Z')
    :path(steel,'M31 13H97V32H31Z')+path(silver,'M35 12H98V16H35Z')
    +path(dye,'M82 12L110 7V37L82 32Z')+path(brass,'M100 8H111V36H100ZM40 10H46V34H40Z')
    +path(ink,'M104 12H108V32H104Z')+path(n%2?brass:steel,'M114 11L121 8V36L114 33Z');
  const trim=hunt?path(dye,'M91 13L118 9L100 14ZM92 28L115 33L107 29Z')
    :n%3===2?path(steel,'M34 9H91V13H34ZM34 31H91V35H34Z')
    :n%3===1?path(brass,'M82 8H88V36H82ZM91 8H95V36H91Z'):'';
  return woodwork(n,dye)+flare+trim+disc(65,22,15,ink)+disc(65,22,13,brass)+disc(65,22,10,dye)
    +path(light,'M56 20Q59 10 69 14L62 16Z')+crest(65,22,light);
}

// Each tool has its own outline and cutting-edge highlight.
const heads=[
  ['M55 17L69 19L101 14Q88 34 55 30Z','M55 27Q82 29 101 14Q88 34 55 30Z'],
  ['M81 10L105 5L99 20Q106 26 109 37Q90 45 74 37L82 22Z','M75 33Q96 39 108 33L109 37Q90 45 74 37Z'],
  ['M76 5H103L109 11V34L103 41H76L71 34V11Z','M71 10L76 5H103L109 11ZM71 34H109L103 41H76Z'],
  ['M48 18Q99 23 122 5Q110 29 48 30Z','M48 27Q98 27 122 5Q110 29 48 30Z'],
  ['M73 11Q112 2 117 42Q105 23 78 27Z','M73 11Q112 2 117 42Q105 10 73 16Z'],
  ['M77 19Q106 22 99 3Q127 32 82 34Z','M79 26Q116 31 99 3Q127 32 82 34Z'],
  ['M54 15L106 24L54 33Z','M54 24H106L54 33Z'],
  ['M83 12L105 7L97 23L107 34Q91 43 78 35L84 23Z','M80 31Q93 37 104 30L107 34Q91 43 78 35Z'],
  ['M75 10H105V32L97 39H83L75 32Z','M75 10H105V15H75ZM75 32H105L97 39H83Z'],
  ['M46 14L62 19L73 13L107 16L123 24L104 32L65 29L46 34Z','M46 24H123L104 32L65 29L46 34Z'],
];
function handArt(n:number,dye:string) {
  const [head,shine]=heads[n], guard=[55,88,90,48,85,81,54,89,90,46][n];
  const hilt=group(`translate(${guard} 0)`,path(brass,'M-4 13H2L4 35H-4ZM-26 19H-23V29H-26ZM-17 19H-14V29H-17Z')+crest(0,24,dye));
  return path(bark,`M14 19H${guard}V29H14Z`)+path(oak,`M14 19H${guard}V24H14Z`)
    +path(brass,'M12 17H19V31H12Z')+path(dye,head)+path(silver,shine)+hilt;
}

export function arsenalArt({family,variant,color}:ArsenalItem):string {
  const dye='#'+color.toString(16).padStart(6,'0');
  const art=family==='melee'?handArt(variant,dye)
    :family==='pistol'?pocket(variant,dye)
    :family==='hunt'||family==='launcher'?relic(variant,dye,family==='hunt')
    :fieldArt(family,variant,dye);
  return `<svg class="arsenal-art" viewBox="0 0 132 48" aria-hidden="true">${art}</svg>`;
}
