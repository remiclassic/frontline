import './HomePairs.css';

const mirror = (half:string) => half + `<g transform="translate(96 0) scale(-1 1)">${half}</g>`;

// Keep the engravings independent of screen resolution and the WebGL material cache.
const back = `
  <path d="M48 6 80 48 48 90 16 48Z" stroke="#ca9448" opacity=".65" fill="none"/>
  <path d="M48 11 76 48 48 85 20 48Z" stroke="#eabd76" opacity=".42" fill="none"/>
  ${mirror(`<path d="m10 42 2 4 4 2-4 2-2 4-2-4-4-2 4-2zM9 21l3-8 8-4-3 8z" fill="#eabe75"/>
    <path d="M11 73q5 11 15 12M8 67q1 9 10 10Q17 69 8 67m7 12q4 9 13 8-4-9-13-8" fill="#dfac60"/>`)}
  <path d="M48 20 51 31 59 34 51 36 48 46 45 36 37 34 45 31Z" fill="#ffe4a0"/>
  <path d="m48 39-12 13 7-1-12 10 13-2-11 8 14-3-1 8h4l-1-8 14 3-11-8 13 2-12-10 7 1Z" fill="#f3c272"/>`;

const faces = [
  {
    name:'Fox', art:`
      <path d="M48 26 37 28Q23 15 11 11q-2 21 8 37l-8 10 10-1-5 8q23 2 32 15 9-13 32-15l-5-8 10 1-8-10q10-16 8-37-12 4-26 17z" fill="#e46925" stroke="#6e2a20" stroke-width="2"/>
      ${mirror(`
        <path d="M16 19q6 2 16 13l-9 11q-5-11-7-24" fill="#64282a"/>
        <path d="m20 29 8 6-4 6z" fill="#ffab78"/>
        <path d="m16 55 13-17 12-5 5 17-7-6-12 6z" fill="#ff9e2d"/>
        <path d="M48 68Q34 48 19 54l9 3-8 5q11 1 20 10l8 6" fill="#fff1c7"/>
        <path d="M29 49q11-3 11 8-9-1-11-8" fill="#351f20"/>
        <circle cx="35" cy="52" r="1.6" fill="#fffadb"/>
        <path d="M30 45q5-7 10 0l-5-1z" fill="#fff2ca"/>`)}
      <path d="m48 30 5 6-5 8-5-8Z" fill="#ffc466"/>
      <path d="M42 66q6-3 12 0 0 4-6 6-6-2-6-6" fill="#352329"/>`,
  },
  {
    name:'Acorn', art:`
      <path d="M51 38Q63 11 85 20q-7 6-2 11-10-1-10 8-14-5-22-1" fill="#568544" stroke="#35552b" stroke-width="2"/>
      <path d="M50 39Q64 28 78 23" fill="none" stroke="#e5d06f" stroke-width="2"/>
      <g transform="rotate(24 48 48)" stroke-linejoin="round">
        <path d="M46 36Q49 20 38 14l6-4q11 10 6 25Z" fill="#93481d" stroke="#592e19" stroke-width="2"/>
        <path d="M24 42Q22 70 44 78l4 7 4-7q22-8 20-36z" fill="#c56920" stroke="#6b3216" stroke-width="2"/>
        <path d="M28 51q3 20 19 24 13-6 15-24" fill="#eda129"/>
        <path d="M34 55q0 6 6 11" fill="none" stroke="#ffe8a2" stroke-width="4" stroke-linecap="round"/>
        <path d="M19 45q3-21 29-21t29 21q-29 12-58 0Z" fill="#78401f" stroke="#53291a" stroke-width="2"/>
        <path d="m24 39 11-9-2 5-6 6zm9 1 6-8 6 6-6 6zm11-9 4-4 5 4-5 5zm0 10 5-4 6 5-6 5zm10-4 5-5 5 7-5 5zm10-3 9 8-4 1z" fill="#dc9550"/>
      </g>`,
  },
  {
    name:'Toadstool', art:`
      <path d="M48 80Q21 81 13 63l14 5-5-11 26 16 28-14-5 11 13-2Q75 81 48 80" fill="#5a843b"/>
      <ellipse cx="48" cy="45" rx="34" ry="11" fill="#ca8041"/>
      <path d="M40 43q-1 15-6 24-4 12 12 12 22 0 16-11-7-12-6-25Z" fill="#ebbe73" stroke="#7f411c" stroke-width="2"/>
      <path d="m42 57-6 14q-2 6 12 5 2-9-2-19" fill="#fff3d0"/>
      <path d="M11 46Q25 14 47 14q24 0 38 32-3 9-15 5-21-8-43 0-13 4-16-5Z" fill="#c43523" stroke="#7c2619" stroke-width="2"/>
      <path d="M15 46Q30 15 49 17q10 0 19 10-24-5-31 13Z" fill="#f55e29"/>
      <g fill="#fff3cd">
        <ellipse cx="36" cy="28" rx="8" ry="5" transform="rotate(-32 36 28)"/>
        <circle cx="53" cy="36" r="6"/>
        <circle cx="58" cy="22" r="3"/>
        <circle cx="26" cy="43" r="4"/>
        <ellipse cx="72" cy="41" rx="3" ry="6" transform="rotate(-35 72 41)"/>
      </g>`,
  },
  {
    name:'Luna moth', art:`
      ${mirror(`
        <path d="M46 41Q26 16 9 21q-3 18 15 31-8 16 9 18l1 12q9-6 10-23Z" fill="#235074" stroke="#18344e" stroke-width="2"/>
        <path d="M45 45Q28 25 12 24q5 22 28 24Z" fill="#52bccc"/>
        <path d="M44 45Q22 25 15 26l8 8 6 1 3 5Z" fill="#b2eecc"/>
        <path d="M42 53q-13-9-18 2 1 13 11 12l1 7Z" fill="#3a9cab"/>
        <circle cx="30" cy="41" r="5" fill="#225179"/>
        <circle cx="30" cy="41" r="3" fill="#ffd675"/>
        <circle cx="33" cy="57" r="5" fill="#ffc564"/>
        <circle cx="33" cy="57" r="3" fill="#1d4455"/>
        <path d="M47 40Q47 22 35 17" fill="none" stroke="#334c4b" stroke-width="2.2" stroke-linecap="round"/>`)}
      <path d="M48 31Q37 35 44 57l4 13 4-13q7-22-4-26" fill="#273645"/>
      <path d="m48 35 3 7-3 10-3-10zM45 54h6l-3 6Z" fill="#e7bd68"/>`,
  },
];

export class HomePairs {
  private tiles:number[] = [];
  private shown:number[] = [];
  private matched = new Set<number>();
  moves = 0;

  constructor(){ this.reset(); }

  reset(){
    const next = faces.flatMap((_,i)=>[i,i]);
    for(let i=next.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [next[i],next[j]] = [next[j],next[i]];
    }
    // Even an unlikely repeat deal should visibly change the puzzle.
    if(next.every((id,i)=>id===this.tiles[i])) next.push(next.shift()!);
    this.tiles = next;
    this.shown = [];
    this.matched.clear();
    this.moves = 0;
  }

  turn(index:number):boolean {
    if(!Number.isInteger(index) || index<0 || index>=this.tiles.length || this.matched.has(index)) return false;
    if(this.shown.length===2) this.shown = [];
    if(this.shown[0]===index) return false;
    this.shown.push(index);
    if(this.shown.length===1) return false;

    this.moves++;
    if(this.tiles[this.shown[0]]!==this.tiles[index]) return false;
    for(const tile of this.shown) this.matched.add(tile);
    return this.matched.size===this.tiles.length;
  }

  panel(best:number):string {
    const pairs = this.matched.size/2;
    const won = pairs===faces.length;
    const [first,second] = this.shown;
    const miss = second!==undefined && !this.matched.has(first);
    const message = won ? (this.moves===4 ? 'Perfect game!' : 'All four pairs found!')
      : first===undefined ? 'Find all four pairs.'
      : second===undefined ? `Find the other ${faces[this.tiles[first]].name.toLowerCase()}.`
      : miss ? 'No match. Pick another tile.' : 'A pair! Keep going.';
    const buttons = this.tiles.map((id,i)=>{
      const fixed = this.matched.has(i);
      const current = this.shown.includes(i);
      const visible = fixed || current;
      const state = fixed ? 'found' : miss && current ? 'miss' : visible ? 'open' : 'down';
      const label = visible ? faces[id].name + (fixed ? ', matched' : '') : 'Face down';
      return `<button type="button" class="hp-tile hp-${state}${i===this.shown.at(-1)?' hp-turn':''}"
          data-camp="life:flip:${i}" aria-label="Tile ${i+1}, ${label}" ${fixed || (current && !miss) ? 'disabled':''}>
        <svg viewBox="0 0 96 96" aria-hidden="true">${visible ? faces[id].art : back}</svg>
      </button>`;
    }).join('');
    const pips = faces.map((_,i)=>`<i class="${i<pairs?'hp-lit':''}"></i>`).join('');
    return `<section class="hp-game${won?' hp-win':''}" aria-label="Woodland Pairs">
      <div class="hp-top">
        <h2 id="wc-title">Woodland Pairs</h2>
        <div class="hp-stat">Moves<b>${this.moves}</b></div>
        <div class="hp-stat">Best<b>${best>0?best:'—'}</b></div>
      </div>
      <div class="hp-board">${buttons}</div>
      <div class="hp-hint" role="status">
        <span class="hp-pips" role="img" aria-label="${pairs} of 4 pairs">${pips}</span>${message}
      </div>
      <div class="hp-actions">
        <button type="button" data-camp="life:shuffle">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/></svg>
          ${won?'Play again':'Shuffle'}
        </button>
        <button type="button" data-camp="life:back">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3H4v18h6m0-9h11m-5-5 5 5-5 5"/></svg>
          Stand up
        </button>
      </div>
    </section>`;
  }
}
