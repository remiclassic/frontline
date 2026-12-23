import './HomeBooks.css';

type Book = {
  id:string; title:string; by:string; binding:string;
  sky:[string,string]; pages:string[];
};

/** IDs are used in the apartment save. Each string is one leaf, with a
 * newline for a paragraph break. The characters tell their own stories. */
export const books:Book[]=[
  {
    id:'moth',title:'The Seventh Patient',by:'Clover',binding:'#235749',sky:['#103944','#83b596'],
    pages:[
      'I counted six patients into the wagon at the ford and seven out at the infirmary.\nThe seventh was a moon moth. She rode on the handle of my lantern, one green wing trailing in the dust.',
      'I gave her my smallest bed, a walnut shell lined with lint. By morning she had laid a string of little pearls along the rim.\nI put the shell on my desk, where I could keep an eye on it.',
      'The pearls hatched on a Tuesday. By Friday the caterpillars had eaten a whole willow branch and the corner of my register.\nBramble brought fresh leaves. I started a new page.',
      'Tonight the cocoons opened. I counted forty little moons out of the window.\nThirty-nine, I mean. One had turned back to ride on the handle of my lantern.'
    ],
  },
  {
    id:'ferry',title:'The Silver Ribbon',by:'Rivet',binding:'#294665',sky:['#415c82','#ffce87'],
    pages:[
      'Half a mile from the finish, I could barely hear Timber’s paddlewheel behind me.\nThen a voice in the reeds called out, “I say! Would you mind coming back?”',
      'A little owl in a soaked blue cap clung to a reed. I swung the ferry round.\nTimber steamed past, ringing his bell so hard it came off and bounced clean over the side.',
      'By the time I got the owl aboard, we’d lost the race. She emptied a minnow out of her cap.\n“Any chance you could still take me to the finish?”',
      'At the pier she pinned a silver ribbon to my coat. “I’m the judge,” she said. “Second place.”\nThen she knelt at the water’s edge with the bronze ribbon and waited for the minnow.'
    ],
  },
  {
    id:'orchard',title:'A Tree for Two',by:'Bramble',binding:'#80392c',sky:['#dc8055','#fff2ac'],
    pages:[
      'Mum planted a tree for every new kit in the village. The spring the miller had twins, we had one sapling left.\n“We’ll put two names on the tag,” I said. That worked for six summers.',
      'Then the twins tasted their first apples. One wanted a red one as sweet as toffee. The other liked a sharp green apple that made your ears stand up.\nTheir tree grew yellow ones.',
      'I cut a twig from our sweetest tree and another from the sour little crab by the gate. I grafted one on either side of the trunk.\nFor three years the twins took turns watering it.',
      'Today they brought me a warm pie. I asked which half was sweet.\n“Oh, Bramble. We mixed them.”\nThree slices later I’m still trying to work out how they got it so right.'
    ],
  },
  {
    id:'stars',title:'A Star Below',by:'Wisp',binding:'#493962',sky:['#141b48','#8e83bd'],
    pages:[
      'One clear night on the roof of the Golden Fox, I asked seven owlets to draw the North Needle.\nSix put a star over the mountains. The youngest drew hers under our feet.',
      'I crouched beside her slate. “That would put your star somewhere in the kitchen.”\n“A little lower,” she said. “Bring your scarf.”',
      'She led me to the old well. We leaned over the stones. Far below us, a tiny white point trembled on the water.\nI’d spent all winter climbing roofs to get above the lanterns.',
      'We hold our lessons at the well now. After the last owl flies home I lower a bucket, very gently.\nOn a still night, for the length of a sip, I get to drink a star.'
    ],
  },
];

const icons={
  shelf:'M3 4h5v16H3zM8 3h5v17H8zM14 5l4-1 4 15-4 1zM4 8h2m4 8h1M2 21h20',
  back:'M14 4H4v16h10M10 12h12m-5-5 5 5-5 5',
  previous:'M19 12H5m7-7-7 7 7 7',
  next:'M5 12h14m-7-7 7 7-7 7',
  mark:'M6 3h12v18l-6-4-6 4z',
  done:'M4 12l5 5L20 6',
};
function icon(key:keyof typeof icons){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
}
function button(action:string,label:string,key:keyof typeof icons,primary=false){
  return `<button type="button" data-camp="life:${action}"${primary?' class="hb-primary"':''}>${icon(key)}<span>${label}</span></button>`;
}
const stand=button('back','Stand up','back');
const star=(x:number,y:number,r:number)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0-1 .19-.2 .83 0 .19 .2 0 1-.19 .2-.83 0-.19-.2Z" fill="#fff4bc"/>`;
const pine=(x:number,y:number,r:number,c:string)=>`<path transform="translate(${x} ${y}) scale(${r})" fill="${c}" d="M-3 0v-8l-22 2 14-21-10 1 14-19-8 1L0-76l16 33-9-3 14 20-11-2L25-6 3-9v9Z"/>`;
const owl=(hat:boolean)=>`<path fill="#493134" d="M-18 20Q-29 38-19 52L0 48 20 53Q29 34 17 21Z"/>
  <ellipse cy="30" rx="16" ry="21" fill="#f3cea1"/>
  <path d="M-8 33l4 3 4-3 4 3 4-3M-4 41l4 3 4-3" stroke="#995732" stroke-width="2" fill="none"/>
  <path fill="#ac6041" d="M-24-9-11-4Q0-8 11-4L24-9 22 8Q18 29 0 29T-22 8Z"/>
  ${[-1,1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="10" cy="12" rx="10" ry="11" fill="#fff0c7"/><circle cx="8" cy="11" r="6" fill="#432832"/><circle cx="6" cy="9" r="2" fill="white"/><path d="M7 51h6" stroke="#f6aa55" stroke-width="5" stroke-linecap="round"/></g>`).join('')}
  <path fill="#d8812c" d="M-4 17 0 24 4 17Z"/>
  ${hat?'<path fill="#315d8e" d="M-21-3Q-16-29 15-16L23 1Z"/><path fill="#6998ad" d="M-25-6 32-1Q22 7-23 0Z"/><circle cx="3" cy="-18" r="4" fill="#f3c479"/>':''}`;

/** Original bookplates. The same stamp appears on the cover and inside.
 * The small changes between pages follow each story. */
function moth(page:number){
  const wings=[-1,1].map(s=>`<g transform="scale(${s} 1)">
    <path d="M4 1Q60-12 42 31Q35 44 59 66Q24 56 16 31Z" fill="#73c99d" stroke="#f8eaa6" stroke-width="2"/>
    <path d="M4 6Q30 43 64 6L86-29Q44-41 4-8Z" fill="#fff0af" stroke="#8b5032" stroke-width="2"/>
    <path d="M7 4Q29 30 57 4L75-22Q40-24 9-5Z" fill="#acd888"/>
    <path d="M5 3Q35 10 74-20M9 4 30 19M16-9 54-22M7 1Q29 19 34 38" fill="none" stroke="#508368" stroke-width="1.5"/>
    <circle cx="44" cy="-3" r="11" fill="#fff4b6"/><circle cx="44" cy="-3" r="8" fill="#b25239"/><circle cx="46" cy="-4" r="5" fill="#223f43"/>
    <circle cx="29" cy="28" r="5" fill="#e08943" stroke="#fff5af" stroke-width="2"/>
    <path d="M2-12Q5-36 22-41" fill="none" stroke="#ffdf81" stroke-width="3"/><circle cx="22" cy="-41" r="3" fill="#fff4b6"/>
  </g>`).join('');
  return `<circle cx="150" cy="80" r="71" fill="#fff3bf" opacity=".12"/>
    <circle cx="150" cy="80" r="61" fill="#ffe5a5" opacity=".14"/>
    <path d="M0 114 64 74 99 116 156 80 236 103 300 66V200H0Z" fill="#396b5c"/>
    ${[3,46,71,97,206,241,265,298].map((x,i)=>pine(x,163-i%2*22,.8+i%3*.22,'#234e48')).join('')}
    <path d="M0 132Q90 173 178 150T300 136V193H0Z" fill="#142e35"/>
    ${pine(22,181,1.84,'#0e3035')}${pine(281,181,1.65,'#102d32')}
    <g transform="translate(150 78) rotate(${page===2?-7:0})">${wings}
      <ellipse cy="4" rx="6" ry="24" fill="#d7823e"/><ellipse rx="6" ry="13" fill="#fff4c8"/>
    </g>
    ${Array.from({length:[7,12,18,31][page]},(_,j)=>star(37+(j*61)%230,23+(j*41)%143,j%4+2)).join('')}`;
}
function ferry(page:number){
  const bow=101+page*8;
  return `<circle cx="205" cy="59" r="37" fill="#fff1ba"/>
    <path d="M-5 44H91l-62 4M132 30l140-6 16 6M167 66l160-11v4Z" fill="#fff1c7" opacity=".66"/>
    <path fill="#795768" d="M0 91 47 37 75 59 109 30 184 99 241 66 274 44 300 72V125H0Z"/>
    <path fill="#ffddaa" d="M75 59l34-29 41 38-30-14-7 6-14-12-7 9-6-5Z"/>
    <path fill="#2c4b56" d="M0 46 41 75 116 97 181 100 300 64V118H0Z"/>
    ${[7,22,52,71,245,264,280,296].map((x,i)=>pine(x,111,i%3*.22+.44,'#213d4e')).join('')}
    <path fill="#468694" d="M0 109H300V193H0Z"/>
    <path d="M162 112h88l-34 7h39l-51 10 30 4-37 9 63 8-121 7Z" fill="#efac65"/>
    ${Array.from({length:22},(_,i)=>`<path d="M${(i*37)%297} ${114+i*3.2}h${9+i%6*4}" stroke="${i%3?'#27576a':'#ffefbe'}" stroke-width="2"/>`).join('')}
    <g transform="translate(${bow} 114)">
      <path d="M-60 0Q16 16 94-7L65 23H-39Z" fill="#522f33" stroke="#efb461" stroke-width="3"/>
      <path d="M-39 10H75L62 18H-37Z" fill="#a44932"/>
      <path d="M-12 0v-40h42l10 40ZM17-34h11l6 29H17ZM-6-34H9v29H-6Z" fill="#ffe2a4" fill-rule="evenodd"/>
      <path d="M-22-42 38-49 41-36H-17Z" fill="#743631"/>
      <path d="M-4-32H8V-7H-4ZM19-32h7l5 25H19Z" fill="#f7a943"/>
      <path d="M-26 3v-34h-10m10 4h-16" stroke="#4b3033" stroke-width="3" fill="none"/>
      <rect x="-40" y="-26" width="11" height="16" fill="#ffeb98" stroke="#64302c" stroke-width="2"/>
      <g transform="translate(57 -30) scale(.52)">${owl(true)}</g>
    </g>
    ${[-1,1].map(s=>`<g transform="translate(${s===1?20:281} 194) scale(${s} 1)">
      <path d="M0 0Q-22-51-31-52L-7-23 12-87 7-21 43-58 28-17 59-26 31 0Z" fill="#183947"/>
      <path d="M2 0 31-79M5-7 4-94" stroke="#243941" stroke-width="3"/>
      <path d="M27-66l7-19M4-86v-14" stroke="#573936" stroke-width="8" stroke-linecap="round"/>
    </g>`).join('')}`;
}
function orchard(page:number){
  return `<circle cx="154" cy="83" r="69" fill="#fff1b7"/>
    <path d="M0 114Q44 64 153 114T300 84V205H0Z" fill="#ba6232"/>
    <path d="M0 128Q68 149 188 112T300 122V203H0Z" fill="#88923f"/>
    <path d="M0 143Q91 119 178 158T300 136V200H0Z" fill="#456039"/>
    ${[12,55,97,221,262].map((x,i)=>`<path d="M${x} 156v-43" stroke="#53332b" stroke-width="5"/><circle cx="${x}" cy="122" r="${17+i%2*9}" fill="#657232"/>`).join('')}
    <path d="M-8 4Q99 50 149 29T324 2M33 20 0-9M172 26 242-7" fill="none" stroke="#4b2e26" stroke-width="13"/>
    ${[13,47,79,210,253,279].map((x,i)=>`<path fill="${['#334e30','#68822f','#17472d'][i%3]}" transform="translate(${x} ${i%2?14:23}) rotate(${i%2?28:-11})" d="M5-13Q27 21-14 52Q-30 12 5-13Z"/>`).join('')}
    ${[-1,1].map(s=>`<g transform="translate(${150+s*41} ${s===1?91:100}) rotate(${s*13})">
      <path d="M0-22Q-3-47 8-66" stroke="#663323" stroke-width="5" fill="none"/>
      <path d="M0-43Q-16-74-44-61Q-32-39 0-43Z" fill="#37552c"/>
      <path d="M0-26C-32-42-46-9-29 22S-10 28 0 32Q24 49 34-1C39-23 23-37 0-26Z" fill="${s===1?'#8fab36':'#bb3930'}" stroke="#693621" stroke-width="2"/>
      <path d="M-25-6Q-22-25-12-21" stroke="#ffe7a2" fill="none" stroke-width="7" stroke-linecap="round"/>
      <path d="M11 28Q25 9 28-12Q35 19 11 28" fill="#562226" opacity=".3"/>
    </g>`).join('')}
    ${Array.from({length:10+page*2},(_,i)=>`<g transform="translate(${(i*47+7)%300} ${162+(i*23)%31})">
      <path d="M0 0q-13-6-10-10T0-4Q4-17 9-11T5 0Q19-4 15 3T5 5Q3 17-3 11L-4 5Q-15 11-15 4T0 0" fill="${i%2?'#ffe9b9':'#f2af7b'}"/><circle r="4" fill="#db742e"/>
    </g>`).join('')}`;
}
function stars(page:number){
  return `<path d="M0 38Q135 108 300 0Q144 136 0 64Z" fill="#bcabdb" opacity=".28"/>
    ${Array.from({length:32},(_,i)=>star((i*43+14)%297,(i*21+17)%116,i%4+1)).join('')}
    <path d="M74 46 107 28 140 54 172 39 199 70 235 45" fill="none" stroke="#ffe4b2" stroke-dasharray="2 3"/>
    ${[[74,46],[107,28],[140,54],[172,39],[199,70]].map(([x,y])=>star(x,y,5)).join('')}
    <circle cx="235" cy="45" r="${21+page*3}" fill="#fff2b9" opacity=".12"/>${star(235,45,20)}
    <path d="M0 120 56 63 136 128 192 80 238 111 277 79 300 105V197H0Z" fill="#2c3662"/>
    <path d="M32 89 56 63 99 98 62 83 55 88 52 78ZM169 100 192 80 219 99 190 92 186 98 182 95Z" fill="#cbd3fb"/>
    ${[7,31,241,262,287,299].map((x,i)=>pine(x,181,1.42-i%3*.2,'#152641')).join('')}
    <path d="M0 194V149L87 115 240 177 303 147V196Z" fill="#191e3c"/>
    <path d="M104 184V149Q142 110 197 149V187Z" fill="#58496a"/>
    <path d="M89 152 151 103 212 152 203 159 151 122 99 159Z" fill="#24243d" stroke="#ba7890" stroke-width="2"/>
    <path d="M138 165v-16q12-17 25 0v16ZM112 157h11v9h-11Zm65 0h12v9h-12Z" fill="#ffd285"/>
    <path d="M151 140v30m-20-15h42" stroke="#6a3744" stroke-width="3"/>
    <g transform="translate(91 87) rotate(-9) scale(.93)">${owl(false)}</g>
    <path d="M-5 172H308V201H-5Z" fill="#0c203b"/>
    ${star(187,181,10)}<path d="M112 178h61m25 1h18m-66 9h34m10 0h34" stroke="#acb4e9" stroke-width="1.6"/>`;
}
export function plate(book:Book,page=0){
  const art=book.id==='moth'?moth:book.id==='ferry'?ferry:book.id==='orchard'?orchard:stars;
  return `<svg class="hb-plate" viewBox="0 0 300 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="hb-${book.id}" x2="0" y2="1"><stop stop-color="${book.sky[0]}"/><stop offset="1" stop-color="${book.sky[1]}"/></linearGradient></defs>
    <path fill="url(#hb-${book.id})" d="M0 0H300V190H0Z"/>${art(page)}
  </svg>`;
}

function leaf(book:Book,index:number){
  const n=book.pages.length;
  return Number.isInteger(index)?Math.max(0,Math.min(n-1,index)):0;
}
function cover(book:Book,index:number,finished:boolean){
  const page=leaf(book,index);
  const action=page?'Resume · Page '+(page+1):finished?'Read again':'Read · '+book.pages.length+' pages';
  return `<button type="button" class="hb-volume" data-camp="life:book:${book.id}" style="--hb-binding:${book.binding}">
    <span class="hb-scene">${plate(book,page)}</span>
    ${page||finished?`<span class="hb-ribbon" aria-label="${page?'Bookmarked':'Finished'}">${icon(page?'mark':'done')}</span>`:''}
    <span class="hb-imprint"><b>${book.title}</b><small>by ${book.by}</small></span>
    <span class="hb-action">${action}${icon('next')}</span>
  </button>`;
}

/** The owning panel handles actions, bookmarks and progress. Only authored
 * book data is interpolated here. Unknown or obsolete IDs reopen the shelf. */
export function library(id:string|undefined,page:number,bookmarks:Record<string,number>,finished:string[]):string{
  const book=books.find(b=>b.id===id);
  if(!book){
    const count=books.filter(b=>finished.includes(b.id)).length;
    return `<section class="hb-library" aria-label="Bookshelf">
      <div class="hb-tools">
        <div><small>Golden Fox · ${count} of ${books.length} finished</small><h2 id="wc-title">Your bookshelf</h2></div>${stand}
      </div>
      <div class="hb-shelf">${books.map(b=>cover(b,bookmarks[b.id],finished.includes(b.id))).join('')}</div>
    </section>`;
  }
  const i=leaf(book,page),length=book.pages.length,last=i===length-1;
  const back=i?button('page:'+(i-1),'Previous','previous'):'<span></span>';
  const next=last?button('finish','Finish book','done',true):button('page:'+(i+1),'Next page','next',true);
  return `<section class="hb-library hb-reading" aria-label="Reading ${book.title}" style="--hb-binding:${book.binding}">
    <div class="hb-tools">${button('library','Bookshelf','shelf')}
      <span class="hb-saved">${icon('mark')} Your place is saved</span>${stand}
    </div>
    <div class="hb-spread">
      <div class="hb-front">
        <div class="hb-frame">${plate(book,i)}</div>
        <div class="hb-title"><h2 id="wc-title">${book.title}</h2><span>by ${book.by}</span></div>
      </div>
      <article class="hb-paper" aria-live="polite" aria-atomic="true" tabindex="0">
        <div class="hb-text">${book.pages[i].split('\n').map(p=>`<p>${p}</p>`).join('')}
          ${last?'<div class="hb-end">The End</div>':''}
        </div>
      </article>
    </div>
    <div class="hb-nav">${back}<span class="hb-number" aria-live="polite">Page ${i+1} of ${length}</span>${next}</div>
  </section>`;
}
