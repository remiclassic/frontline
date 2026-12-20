import {Qt as Group,_n as Mesh,tr as Vector3,s as MeshLambertNodeMaterial,qt as Float32BufferAttribute,b as attribute,gt as time,pt as smoothstep,tt as positionLocal,St as vec3} from './three-DERiniFr-6060213467b2c3.js';
import {J as riverX,M as MAP_HALF,a as LOOK,j as MAP,n as UNIT,t as GeoAcc,z as WATER_Y,i as release,s as sharedMat,hn as tri} from './Geo-Da-_XqHe-6060213467b2c3-skyd-b57dbe7bb17b22.js';
import {d as mulberry32} from './math-Br3PUZMo.js';
import {n as Hearth,un as gather} from './Hearth-3tupMXTS.js';
import {a as keyName} from './Bindings-BiCnlm9M.js';
const THREE={Group,Mesh,Vector3},T={...THREE,MeshLambertNodeMaterial,Float32BufferAttribute,DoubleSide:2},sin=n=>n.sin();
export const riverSpecies = [
    {
        name: 'Silver chub',
        rarity: 'Common',
        weight: 35,
        min: 18,
        max: 34,
        flank: 0xcde7ec,
        back: 0x6384a8,
        fin: 0xc7d9df
    },
    {
        name: 'Brook trout',
        rarity: 'Common',
        weight: 30,
        min: 28,
        max: 53,
        flank: 0xe9af4e,
        back: 0x588c83,
        fin: 0xff7731
    },
    {
        name: 'Golden perch',
        rarity: 'Uncommon',
        weight: 20,
        min: 33,
        max: 58,
        flank: 0xffd23e,
        back: 0xb58018,
        fin: 0xf79726
    },
    {
        name: 'Rosefin',
        rarity: 'Rare',
        weight: 10,
        min: 42,
        max: 69,
        flank: 0xff91ab,
        back: 0xa53961,
        fin: 0xe63460
    },
    {
        name: 'Midnight pike',
        rarity: 'Epic',
        weight: 4,
        min: 66,
        max: 103,
        flank: 0x6aa4cd,
        back: 0x28305b,
        fin: 0x887af8
    },
    {
        name: 'Crown sturgeon',
        rarity: 'Legendary',
        weight: 1,
        min: 105,
        max: 148,
        flank: 0xffedb2,
        back: 0xb48b30,
        fin: 0xffc435
    }
];
export function rollFish(random) {
    let ticket = random() * 100;
    const species = riverSpecies.find((s)=>(ticket -= s.weight) < 0) ?? riverSpecies[5];
    const cm = species.min + Math.floor(random() * (species.max - species.min + 1));
    return {
        species,
        cm
    };
}
function fishShape(species) {
    const a = new GeoAcc();
    a.prim(UNIT.ico, 0, 0, 0, .165, .235, .65, species.flank);
    a.prim(UNIT.ico, 0, .046, -.01, .157, .159, .55, species.back);
    for (const side of [
        -1,
        1
    ]){
        a.prim(UNIT.ico, side * .053, .025, .19, .042, .046, .046, 0x152338);
        tri(a, [
            0,
            0,
            -.19
        ], [
            0,
            side * .129,
            -.41
        ], [
            0,
            0,
            -.36
        ], species.fin);
        tri(a, [
            0,
            -.035,
            .087
        ], [
            side * .12,
            -.1,
            -.09
        ], [
            0,
            -.06,
            -.08
        ], species.fin);
    }
    tri(a, [
        0,
        .064,
        .05
    ], [
        0,
        .178,
        -.12
    ], [
        0,
        .05,
        -.18
    ], species.fin);
    return a.build();
}
export function riverLife(root, terrain) {
    const random = mulberry32(MAP.terrain.seed + 975);
    const clock = time.mul(LOOK.waterAnim);
    const bed = new T.MeshLambertNodeMaterial({
        vertexColors: true,
        side: T.DoubleSide
    });
    const sway = sin(positionLocal.z.mul(1.9).add(positionLocal.x).add(clock.mul(2))).mul(attribute('bend', 'float'));
    bed.positionNode = positionLocal.add(vec3(sway.mul(.35), 0, sway));
    const body = new T.MeshLambertNodeMaterial({
        vertexColors: true,
        side: T.DoubleSide
    });
    const tail = smoothstep(.04, .41, positionLocal.z.negate());
    body.positionNode = positionLocal.add(vec3(sin(clock.mul(12).add(positionLocal.z.mul(6))).mul(tail).mul(.09), 0, 0));
    const spots = [];
    const stock = mulberry32(MAP.terrain.seed + 1803);
    const shapes = new Map(), reaches = [];
    for(let start = -MAP_HALF; start < MAP_HALF; start += 24){
        const group = new T.Group(), a = new GeoAcc(), bend = [];
        const mid = start + 12, cx = riverX(mid);
        for(let i = 0; i < 76; i++){
            const z = start + random() * 24, d = (random() - .5) * 10, x = riverX(z) + d, y = terrain.heightAt(x, z);
            if (y > -1.1) continue;
            const r = .12 + random() ** 3 * (Math.abs(d) > 1.7 ? 1.16 : .38);
            a.prim(UNIT.ico, x, y + .035, z, r * 1.3, r * .91, r, [
                0x526362,
                0x887662,
                0x526878,
                0xaaa07e
            ][i % 4], random(), random() * 6, random());
        }
        while(bend.length < a.vertexCount)bend.push(0);
        for(let i = 0; i < 31; i++){
            const z = start + random() * 24, x = riverX(z) + (i % 2 ? 1 : -1) * (.85 + random() * 3.7), y = terrain.heightAt(x, z);
            if (y > -1.2) continue;
            const h = Math.min(-y * .75, .36 + random() * 1.05);
            for(let j = 0; j < 9; j++){
                const angle = random() * 6.28, u = Math.cos(angle), v = Math.sin(angle), height = h * (.45 + random() * .62);
                const point = (t, w)=>[
                        x + u * (.1 + t * .33) + v * w,
                        y - .2 + height * t,
                        z + v * (.1 + t * .33) - u * w + .21 * t * t
                    ];
                const l = point(.56, -.063), r = point(.56, .063);
                tri(a, point(0, 0), l, r, 0x176347);
                tri(a, l, point(1, 0), r, [
                    0xaacf48,
                    0x4ab773,
                    0x75d298
                ][i % 3]);
                bend.push(0, .044, .044, .044, .145, .044);
            }
        }
        if (!a.vertexCount) continue;
        const geo = a.build();
        geo.setAttribute('bend', new T.Float32BufferAttribute(bend, 1));
        group.add(new T.Mesh(geo, bed));
        const schools = [];
        for (const z of [
            mid - 6,
            mid + 6
        ]){
            const x = riverX(z), slope = (riverX(z + 3) - riverX(z - 3)) / 6;
            const phase = random() * 6.28;
            let floor = -Infinity;
            for(let dz = -4; dz <= 4; dz++)for (const dx of [
                -1.5,
                0,
                1.5
            ])floor = Math.max(floor, terrain.heightAt(x + slope * dz + dx, z + dz));
            if (floor > -1.1) continue;
            const school = [];
            spots.push({
                x,
                z,
                fish: school
            });
            for(let i = 0; i < 6; i++){
                const specimen = rollFish(stock);
                const species = specimen.species;
                if (!shapes.has(species)) shapes.set(species, fishShape(species));
                const f = new T.Mesh(shapes.get(species), body), radius = .68 + random() * .59;
                const y = Math.min(-.57, Math.max(floor + .5, -1.28 - random() * 1.07));
                const length = specimen.cm / 73;
                const girth = length ** .72;
                f.scale.set(girth, girth, length);
                school.push({
                    ...specimen,
                    mesh: f
                });
                group.add(f);
                schools.push((t)=>{
                    const angle = phase + t * .39 + i * .29, c = Math.cos(angle), s = Math.sin(angle);
                    f.position.set(x + radius * c + slope * 3 * s, y + .12 * Math.sin(angle * 3), z + 3 * s);
                    f.rotation.y = Math.atan2(-radius * s + slope * 3 * c, 3 * c);
                });
            }
        }
        root.add(group);
        group.visible = false;
        reaches.push((eye, t)=>{
            group.visible = eye.y < 5 && Math.abs(eye.z - mid) < 40 && Math.abs(eye.x - cx) < 38;
            if (group.visible) for (const move of schools)move(t);
        });
    }
    return {
        spots,
        update (eye, t) {
            for (const update of reaches)update(eye, t);
        }
    };
}
export const rods = [
    {
        name: 'Bamboo',
        cost: 0,
        power: 0,
        color: 0xc38b43,
        detail: 'Standard odds'
    },
    {
        name: 'Willow',
        cost: 6,
        power: 1,
        color: 0x439784,
        detail: 'Favors larger fish'
    },
    {
        name: 'Kingfisher',
        cost: 18,
        power: 2,
        color: 0x3566cb,
        detail: 'Strongly favors larger fish'
    }
];
export const baits = [
    {
        name: 'Bare hook',
        cost: 0,
        power: 0,
        detail: 'No bait used'
    },
    {
        name: 'River grubs',
        cost: 3,
        power: 1,
        detail: 'Favors rarer species'
    },
    {
        name: 'Moonflies',
        cost: 8,
        power: 2,
        detail: 'Strongly favors rarer species'
    }
];
export const basicTackle = ()=>({
        rod: 0,
        owned: [
            0
        ],
        bait: 0,
        portions: [
            0,
            0,
            0
        ]
    });
export function validTackle(t) {
    return !!t && Array.isArray(t.owned) && t.owned.includes(0) && t.owned.includes(t.rod) && t.owned.every((i)=>Number.isInteger(i) && !!rods[i]) && new Set(t.owned).size === t.owned.length && Number.isInteger(t.bait) && !!baits[t.bait] && Array.isArray(t.portions) && t.portions.length === baits.length && t.portions[0] === 0 && t.portions.every((n)=>Number.isSafeInteger(n) && n >= 0 && n <= 9999) && (!t.bait || t.portions[t.bait] > 0);
}
export function selectTackle(camp, action, index) {
    if (!Number.isInteger(index)) return false;
    return camp.change((d)=>{
        const t = d.tackle ??= basicTackle();
        if (!validTackle(t)) return false;
        if (action === 'rod' && rods[index]) {
            if (!t.owned.includes(index)) {
                if (d.crowns < rods[index].cost) return false;
                d.crowns -= rods[index].cost;
                t.owned.push(index);
            }
            t.rod = index;
        } else if (action === 'pack' && index > 0 && baits[index]) {
            if (d.crowns < baits[index].cost || t.portions[index] > 9994) return false;
            d.crowns -= baits[index].cost;
            t.portions[index] += 5;
            t.bait = index;
        } else if (action === 'bait' && baits[index] && (!index || t.portions[index])) t.bait = index;
        else return false;
        return true;
    });
}
export function prepareCast(camp) {
    const t = camp.data.tackle ?? basicTackle();
    if (!validTackle(t)) return;
    const { rod, bait } = t;
    if (bait && !camp.change((d)=>{
        const stock = d.tackle;
        if (!stock || stock.bait !== bait || !stock.portions[bait]) return false;
        if (--stock.portions[bait] === 0) stock.bait = 0;
        return true;
    })) return;
    return {
        rod,
        bait
    };
}
export function chooseHook(gear, school, random = Math.random) {
    const power = rods[gear.rod].power, lure = baits[gear.bait].power;
    const pool = school ?? Array.from({
        length: power || lure ? 8 : 1
    }, ()=>rollFish(random));
    const weights = pool.map(({ cm, species: s })=>{
        const size = (cm - s.min) / (s.max - s.min) + cm / 75;
        return (1 + size) ** (power * 1.6) * (35 / s.weight) ** (lure * .55);
    });
    let draw = random() * weights.reduce((sum, w)=>sum + w, 0);
    const slot = Math.max(0, weights.findIndex((w)=>(draw -= w) < 0));
    return {
        slot,
        fish: pool[slot]
    };
}
export function tackleShop(data) {
    const t = data.tackle ?? basicTackle();
    if (!validTackle(t)) return '';
    const button = (key, label, disabled = false)=>`<button data-camp="tackle:${key}" ${disabled ? 'disabled' : ''}>${label}</button>`;
    return `<style>
    #wc-panel .fish-stall .gear-shop{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,365px),1fr));border-top:1px solid #a37a42}
    #wc-panel .gear-shop .fish-row{flex-wrap:wrap;padding:7px 10px}
    #wc-panel .gear-shop .gear-name{font-weight:750}
    #wc-panel .gear-shop .gear-buttons{display:flex;gap:6px;align-items:center}
    #wc-panel .gear-shop button:disabled{opacity:.55;cursor:default}
    #wc-panel .gear-shop .fish-head{font-size:14px}
  </style><div class="gear-shop">
  <div><div class="fish-head">Rods · Permanent</div>${rods.map((r, i)=>`<div class="fish-row"><div><div class="gear-name">${r.name}</div>${r.detail}</div>
    ${t.rod === i ? '<strong>Equipped</strong>' : button('rod:' + i, t.owned.includes(i) ? 'Equip' : 'Buy · ' + r.cost + ' crowns', !t.owned.includes(i) && data.crowns < r.cost)}</div>`).join('')}</div>
  <div><div class="fish-head">Bait · 1 per cast</div>${baits.map((b, i)=>`<div class="fish-row"><div><div class="gear-name">${b.name}${i ? ' · ' + t.portions[i] + ' left' : ''}</div>${b.detail}</div>
    <div class="gear-buttons">${t.bait === i ? '<strong>In use</strong>' : !i || t.portions[i] ? button('bait:' + i, 'Use') : ''}
    ${i ? button('pack:' + i, 'Buy 5 · ' + b.cost + ' crowns', data.crowns < b.cost) : ''}</div></div>`).join('')}</div></div>
  <div class="fish-caption">Purchases equip automatically. Choose Bare hook to save bait. Your last portion switches you back to Bare hook.</div>`;
}
const premiums = {
    Common: 0,
    Uncommon: 2,
    Rare: 5,
    Epic: 10,
    Legendary: 20
};
export function fishPrice(species, cm) {
    return Math.floor(cm / 10) + premiums[species.rarity];
}
export function sellFish(camp, index, cm) {
    const species = riverSpecies[index];
    if (!Number.isInteger(index) || !species || !Number.isInteger(cm) || cm < species.min || cm > species.max) return 0;
    const price = fishPrice(species, cm);
    const sold = camp.change((d)=>{
        const stock = d.fishRecords?.[species.name]?.stock;
        if (!stock || !Number.isSafeInteger(stock[cm]) || stock[cm] < 1) return false;
        if (--stock[cm] === 0) delete stock[cm];
        d.crowns += price;
        return true;
    });
    return sold ? price : 0;
}
function catchBadge(species){
  const pigment=(c)=>'#'+c.toString(16).padStart(6,'0');
  const {back,flank,fin}=species??{back:0xcb7925,flank:0xffdd87,fin:0xe8a336};
  return `<svg class="catch-badge" aria-hidden="true" viewBox="0 0 72 46" fill="${pigment(fin)}" stroke="#46251b" stroke-width="1.6" stroke-linejoin="round">
    <path d="M26 14Q36 3 51 5L47 15M32 31L47 40L44 30M53 22L68 10L65 22L69 34Z"/>
    <path fill="${pigment(flank)}" d="M3 24Q21 0 57 21L57 24Q26 44 3 24Z"/>
    <path fill="${pigment(back)}" stroke="none" d="M6 22Q23 2 56 22Q35 16 6 22"/>
    <path stroke="#fff3bc" fill="none" d="M11 18Q25 8 44 16M11 27Q25 35 44 29"/>
    <path d="M21 15Q27 24 21 31M5 25L12 24" fill="none"/>
    <path d="M28 23L39 21L36 28Z"/><circle cx="15" cy="21" r="2.8" fill="#241826" stroke="#fff0b7"/>
  </svg>`;
}

export function fishMarket(data) {
    const rows = riverSpecies.flatMap((species, index)=>{
        const stock = data.fishRecords?.[species.name]?.stock ?? {};
        return Object.keys(stock).map(Number).filter((cm)=>Number.isInteger(cm) && cm >= species.min && cm <= species.max && Number.isSafeInteger(stock[cm]) && stock[cm] > 0).map((cm)=>({
                species,
                index,
                cm,
                count: stock[cm],
                price: fishPrice(species, cm)
            }));
    }).sort((a, b)=>b.price - a.price || b.cm - a.cm);
    const count = rows.reduce((n, row)=>n + row.count, 0);
    return `<section class="fish-stall" aria-label="Fish Market">
    <style>
      #wc-panel .fish-stall{
        --oak:repeating-linear-gradient(177deg,#ffd47915 0 1px,transparent 2px 5px,#250b051f 6px,transparent 8px 12px),linear-gradient(#ac5832,#76361e 48%,#53271e);
        margin:0 0 12px;color:#39241f;border:2px solid #492219;border-radius:8px;overflow:hidden;text-align:left;
        font:500 14px/1.3 var(--font);background:var(--oak);padding:5px;
        box-shadow:inset 0 2px #ffd184,inset 0 -2px #351615,0 3px 7px #28122555;
      }
      #wc-panel .fish-stall .fish-head{
        display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 12px;color:#ffe4a5;
        background:radial-gradient(ellipse at top,#2b6b68,transparent 80%),#102c39;
        border:1px solid #df9f50;box-shadow:inset 0 0 0 2px #14252d,inset 0 -5px 10px #09121f88;text-shadow:0 2px #131521;
        font-weight:700;
      }
      #wc-panel .fish-stall .fish-title{display:flex;align-items:center;gap:8px;font:700 22px/1.1 var(--royal-heading);color:#fff0c6}
      #wc-panel .fish-stall .catch-badge{width:48px;flex:none;filter:drop-shadow(0 2px 1px #31130c44)}
      #wc-panel .fish-stall .fish-title svg{width:42px}
      #wc-panel .fish-stall .fish-row,#wc-panel .fish-stall .fish-caption{
        background:linear-gradient(90deg,#b5793830,transparent 28%,#fff7dc55 64%,#ce883f29),#f9e7c5;
        box-shadow:inset 0 3px 5px #86441623,inset 0 -1px #b17e48;
      }
      #wc-panel .fish-stall .fish-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px}
      #wc-panel .fish-stall .fish-list{max-height:35vh;overflow:auto;scrollbar-color:#ab6838 #542f24}
      #wc-panel .fish-stall .fish-list .fish-row>div{flex:1;min-width:0}
      #wc-panel .fish-stall .fish-caption{padding:9px 12px;color:#543720;font-size:13px}
      #wc-panel .fish-stall .gear-shop{gap:4px;padding:5px 0;background:var(--oak)}
      #wc-panel .fish-stall .gear-shop>div{background:#f4dfb9}
      #wc-panel .fish-stall .gear-shop .fish-head{background:var(--oak);color:#fff2ca;text-shadow:0 2px #36181a}
      #wc-panel .fish-stall button{
        background:linear-gradient(#286e65,#10413e);color:#fff5d6;border:1px solid #472918;border-radius:5px;
        box-shadow:inset 0 0 0 1px #d9ac64,inset 0 3px #ffffff30,0 2px 2px #5b311f45;
        font:700 14px/1.2 var(--font);padding:10px 13px;min-height:40px;cursor:pointer;flex:none;
      }
      #wc-panel .fish-stall button:enabled:is(:hover,:focus-visible){background:linear-gradient(#a64f29,#692523);outline:2px solid #e7ae46}
      #wc-panel .fish-stall button:disabled{cursor:default}
      @media(max-width:540px){
        #wc-panel .fish-stall .fish-title{font-size:18px;gap:4px}
        #wc-panel .fish-stall .catch-badge,#wc-panel .fish-stall .fish-title svg{width:32px}
        #wc-panel .fish-stall .fish-row{gap:5px;padding:7px}
        #wc-panel .fish-stall button{padding:9px}
      }
    </style>
    <div class="fish-head"><span class="fish-title">${catchBadge()}Fish Market</span><span>${data.crowns} crowns</span></div>
    <div class="fish-list">${rows.map(({ species, index, cm, count, price })=>`<div class="fish-row">
      ${catchBadge(species)}<div><strong>${species.name} · ${cm} cm</strong><br>${species.rarity}${count > 1 ? ' · ' + count + ' available' : ''}</div>
      <button data-camp="sellfish:${index}:${cm}" aria-label="Sell one ${cm} cm ${species.name} for ${price} crowns">Sell · ${price} crown${price === 1 ? '' : 's'}</button>
    </div>`).join('')}</div>
    <div class="fish-caption">${count ? count + ' fish for sale. Each sale keeps your Fishing Journal records.' : 'Catch fish at a riverbank or East Bridge to sell them here.'} Larger and rarer fish earn more crowns.</div>
  ${tackleShop(data)}</section>`;
}
export class FloatTimer {
    state = 'ready';
    time = 0;
    cast(delay) {
        this.time = delay;
        this.state = 'waiting';
    }
    tick(dt, window) {
        if (this.state === 'ready') return;
        this.time -= dt;
        if (this.time <= 0) {
            if (this.state === 'waiting') {
                this.state = 'bite';
                this.time = window;
            } else this.state = 'ready';
        }
    }
    reel() {
        const caught = this.state === 'bite';
        this.state = 'ready';
        return caught;
    }
}
export class RiverClub {
    g;
    w;
    camp;
    active = false;
    timer = new FloatTimer();
    group = new THREE.Group();
    rod;
    line;
    float;
    fish;
    jump = 0;
    end = new THREE.Vector3();
    move = new THREE.Vector3();
    note = '';
    first = false;
    bank;
    hooked;
    slot = 0;
    previousView;
    origin = new THREE.Vector3();
    resultTime = 0;
    flight = 0;
    constructor(g, w, camp = new Hearth()){
        this.g = g;
        this.w = w;
        this.camp = camp;
    }
    field(dt, press) {
        const pc = this.g.pc, p = this.g.match.player;
        const pos = p.pos, life = this.g.world.updateRiver;
        if (!life || p.state !== 'alive' || p.vehicle || p.swimming || !pc.onGround || p.climbing || p.dragging || pc.build.open || pc.using || p.speed > 1 || pc.ads > .1 || this.g.input.buttons[0] || this.active && pos.distanceTo(this.origin) > 1) {
            this.stop();
            return;
        }
        const inp = this.g.input;
        const key = inp.touchMode ? 'E' : inp.padActive ? 'Y' : keyName(this.g.settings.data.binds.KeyE || 'KeyE');
        if (!this.active) {
            if (pc.prompt && !pc.prompt.startsWith('[B]')) return;
            let score = Infinity;
            this.bank = undefined;
            for (const spot of life.spots){
                const x = spot.x - pos.x, z = spot.z - pos.z, d = Math.hypot(x, z);
                if (d < 3 || d > 16 || !spot.fish.length || pos.y > WATER_Y + 6) continue;
                const aim = -(x * Math.sin(pc.yaw) + z * Math.cos(pc.yaw)) / d;
                if (aim < .68 || d + 12 * (1 - aim) >= score) continue;
                score = d + 12 * (1 - aim);
                this.bank = spot;
            }
            if (!this.bank) return;
            pc.prompt = '[' + key + '] Cast for fish';
            if (!press) return;
            this.origin.copy(pos);
            this.setRod();
        }
        if (press && !this.resultTime) this.act();
        const note = this.tick(dt);
        if (this.timer.state === 'ready') {
            if (!this.resultTime) this.resultTime = 2.6;
            this.resultTime = Math.max(0, this.resultTime - dt);
            pc.prompt = note;
            if (!this.resultTime) this.stop();
        } else pc.prompt = '[' + key + '] ' + (this.timer.state === 'bite' ? 'A bite! Reel now' : this.note);
    }
    shoreTarget() {
        const w = this.w;
        if (!w || this.active || w.intro || w.actor.soldier.swimming || w.actor.soldier.airborne || w.y < WATER_Y - .8 || Math.abs(w.x - riverX(w.z)) > 19) return;
        const dx = -Math.sin(w.yaw), dz = -Math.cos(w.yaw);
        let best = Infinity, target;
        for(let d = 4; d <= 16; d += .5){
            const x = w.x + dx * d, z = w.z + dz * d, offset = Math.abs(x - riverX(z));
            if (offset > 6.5) continue;
            const bed = this.g.terrain.heightAt(x, z);
            if (bed > WATER_Y - .12 || this.g.col.groundTop(x, z, Math.max(w.y, WATER_Y)) > WATER_Y - .12) continue;
            const score = offset + Math.abs(d - 9) * .45;
            if (score < best) {
                best = score;
                target = {
                    x,
                    z
                };
            }
        }
        return target;
    }
    castHere() {
        const w = this.w, target = this.shoreTarget();
        if (!w || !target) return false;
        let nearest, range = 9;
        for (const spot of this.g.world.updateRiver?.spots ?? []){
            const distance = Math.hypot(spot.x - target.x, spot.z - target.z);
            if (spot.fish.length && distance < range) {
                range = distance;
                nearest = spot;
            }
        }
        this.bank = {
            ...target,
            fish: nearest?.fish ?? []
        };
        this.previousView = {
            yaw: w.yaw,
            pitch: w.pitch
        };
        this.first = w.first;
        w.cancelActions();
        w.poseFirst(false);
        w.pitch = -Math.atan2(w.y + 1.62 - WATER_Y, Math.hypot(w.x - target.x, w.z - target.z));
        this.origin.set(w.x, w.y, w.z);
        this.setRod();
        this.note='Choose your rod and bait, then cast';
        return true;
    }
    setRod() {
        const pos = this.origin;
        this.camp.reload();
        this.active = true;
        this.setup();
        const angle = Math.atan2(pos.x - this.bank.x, pos.z - this.bank.z);
        this.rod.rotation.order = 'YXZ';
        this.rod.rotation.y = angle;
        this.rod.position.set(.43, 1.02, -.66).applyQuaternion(this.rod.quaternion).add(pos);
    }
    cycleGear(kind) {
        if (!this.active) return;
        const saved = this.camp.change((d)=>{
            const t = d.tackle ??= basicTackle();
            if (!validTackle(t)) return false;
            const available = kind === 'rod' ? t.owned : t.portions.map((_, i)=>i).filter((i)=>!i || t.portions[i] > 0);
            if (available.length < 2) return false;
            t[kind] = available[(available.indexOf(t[kind]) + 1) % available.length];
            return true;
        });
        if (saved) this.g.audio.uiClick();
        if (saved && kind === 'rod' && this.timer.state === 'ready') this.updateRod();
    }
    showGear(bar, rodKey, baitKey) {
        const t = this.camp.data.tackle ?? basicTackle();
        const label = (kind, name, key, enabled)=>{
            const button = bar.querySelector('[data-camp=' + kind + ']');
            const span = button.querySelector('span');
            const value = name + (enabled && key ? ' · ' + key : '');
            if (span.textContent !== value) span.textContent = value;
            if (button.disabled === enabled) button.disabled = !enabled;
        };
        label('rod', rods[t.rod].name, rodKey, t.owned.length > 1);
        label('bait', baits[t.bait].name + (t.bait ? ' ×' + t.portions[t.bait] : ''), baitKey, t.portions.some((n)=>n > 0));
    }
    get action() {
        return this.timer.state === 'ready' ? 'Cast' : 'Reel';
    }
    start() {
        if (!this.w || !this.camp.data.levels.workshop || this.active) return;
        this.active = true;
        this.first = this.w.first;
        this.w.poseFirst(false);
        this.w.teleport(114.2, -41.02, 0, 2.15);
        this.w.pitch = -.45;
        this.setup();
    }
    setup() {
        const a = new GeoAcc();
        a.prim(UNIT.ico, 0, .13, 0, .237, .33, .237, 0xff441f);
        a.prim(UNIT.cyl, 0, .165, 0, .24, .073, .24, 0xfff6cb);
        a.prim(UNIT.cyl, 0, .34, 0, .037, .19, .037, 0xffd983);
        this.float = new THREE.Mesh(a.build(), sharedMat);
        this.float.visible = false;
        this.rod = new THREE.Mesh(this.rodGeometry(), sharedMat);
        this.rod.position.set(114.79, 3.264, -42.08);
        const line = new GeoAcc().prim(UNIT.cyl, 0, 0, 0, .016, 1, .016, 0xffe1ac);
        this.line = new THREE.Mesh(line.build(), sharedMat);
        this.line.visible = false;
        this.group.add(this.float, this.rod, this.line);
        this.g.gr.scene.add(this.group);
        this.note = 'East Bridge · Cast and wait for a bite';
    }
    rodIndex = 0;
    updateRod() {
        if (this.rod && this.rodIndex !== (this.camp.data.tackle?.rod ?? 0)) {
            this.rod.geometry.dispose();
            this.rod.geometry = this.rodGeometry();
        }
    }
    rodGeometry() {
        this.rodIndex = this.camp.data.tackle?.rod ?? 0;
        const cane = new GeoAcc(), tip = (t)=>new THREE.Vector3(.334 * t, 1.13 * t - .47 * t * t, -2.8 * t);
        for(let j = 0; j < 12; j++){
            const p = tip((j - 1) / 11), q = tip(j / 11), mid = p.clone().lerp(q, .5), delta = q.clone().sub(p);
            const angle = Math.atan2(delta.y, Math.hypot(delta.x, delta.z)), yaw = Math.atan2(-delta.x, -delta.z);
            const r = j === 0 ? .074 : .054 - j * .0028;
            cane.prim(UNIT.cyl, mid.x, mid.y, mid.z, r, delta.length() + .01, r, j === 0 ? 0x653221 : rods[this.rodIndex].color, angle - Math.PI / 2, yaw);
            if (j % 3 === 0 || j === 11) cane.prim(UNIT.cyl, q.x, q.y, q.z, r * 1.24, .034, r * 1.24, 0xedc669, angle - Math.PI / 2, yaw);
        }
        cane.prim(UNIT.cyl, .021, .012, -.12, .143, .12, .143, 0x45332c, 0, 0, Math.PI / 2);
        cane.prim(UNIT.cyl, .101, .012, -.12, .152, .019, .152, 0xe7a94b, 0, 0, Math.PI / 2);
        return cane.build();
    }
    hook() {
        const gear = prepareCast(this.camp);
        if (!gear) return false;
        const choice = chooseHook(gear, this.bank?.fish.length ? this.bank.fish : undefined);
        this.slot = choice.slot;
        this.hooked = choice.fish;
        const { species, cm } = this.hooked;
        if (this.fish) {
            this.group.remove(this.fish);
            this.fish.geometry.dispose();
        }
        const trout = new GeoAcc();
        trout.prim(UNIT.ico, 0, 0, 0, .65, .226, .15, species.back);
        trout.prim(UNIT.ico, -.03, -.042, 0, .554, .173, .163, species.flank);
        for (const side of [
            -1,
            1
        ]){
            trout.prim(UNIT.ico, -.206, .019, side * .061, .046, .05, .029, 0x1d211f);
            trout.prim(UNIT.ico, .287, .053 * side, 0, .228, .091, .085, species.fin, 0, 0, side * .626);
        }
        this.fish = new THREE.Mesh(trout.build(), sharedMat);
        const length = cm / 65;
        this.fish.scale.set(length, length ** .72, length ** .72);
        this.fish.visible = false;
        this.group.add(this.fish);
        return gear;
    }
    act() {
        if (!this.active) return;
        if (this.timer.state === 'ready') {
            this.updateRod();const gear = this.hook();
            if (!gear) {
                this.note = this.camp.warning || 'Check your fishing gear';
                return;
            }
            this.flight = this.bank && !this.g.settings.data.reducedMotion ? 1 : 0;
            this.jump = 0;
            this.w?.emote('point');
            this.timer.cast(1.6 + Math.random() * 3.8);
            this.note = 'Watch the float · ' + rods[gear.rod].name + ' · ' + baits[gear.bait].name;
        } else if (this.timer.reel()) {
            const tier = this.camp.data.levels.workshop;
            this.w?.emote('cheer');
            if (this.camp.change(d=>{if(!this.bank&&!d.levels.workshop)return false;recordFish(d.fishRecords??={},this.hooked);d.catches++;d.crowns+=d.levels.workshop;return validFishRecords(d.fishRecords,d.catches)})) {
                if (this.bank?.fish.length) this.bank.fish.splice(this.slot, 1)[0].mesh.visible = false;
                this.jump = 1;
                const bobber = this.float.position;
                this.g.actionEffects?.reward(bobber.x, bobber.y + .12, bobber.z, 0xacf1df, 1.25, this.g.settings.data.reducedMotion);
                const catchLoot = gather('fish', 'river');
                const { species, cm } = this.hooked;
                this.note = species.name + ' · ' + cm + ' cm · ' + species.rarity + ' · ' + this.camp.data.catches + ' caught' + (tier ? ' · +' + tier + (tier === 1 ? ' crown' : ' crowns') : '') + ' · ' + catchLoot;
                this.g.audio.kingdom();
            } else this.note = this.camp.warning || 'Catch released';
        } else this.note = 'Too soon · Cast again';
    }
    tick(dt) {if(this.timer.state==='ready')this.updateRod();
        const f = this.float, was = this.timer.state;
        this.timer.tick(dt, this.g.settings.data.reducedMotion ? 4 : this.camp.data.levels.workshop > 1 ? 2.2 : 1.35);
        const bite = this.timer.state === 'bite';
        if (was !== this.timer.state) {
            this.note = bite ? 'A bite! Reel now' : 'It got away · Cast again';
            if (bite) {
                this.g.audio.uiClick();
                this.g.effects?.accent('ring', f.position.x, f.position.y + .045, f.position.z, .78, 0xc6fff0, 0, 1, 0);
            }
        }
        f.visible = this.timer.state !== 'ready';
        const sway = this.g.settings.data.reducedMotion ? 0 : Math.sin(this.timer.time * (bite ? 20 : 3));
        f.position.set((this.bank?.x ?? 114.5) + sway * .06, (this.bank ? WATER_Y : 0) + (bite ? -.11 : .01) + sway * .04, this.bank?.z ?? -51.65);
        f.rotation.z = sway * (bite ? .45 : .16);
        const rod = this.rod, line = this.line, fish = this.fish;
        this.jump = Math.max(0, this.jump - dt * 1.36);
        if (fish) fish.visible = this.jump > 0 && !this.g.settings.data.reducedMotion;
        if (fish?.visible) {
            const t = 1 - this.jump;
            if (this.bank) {
                fish.position.copy(f.position).lerp(rod.position, t * .81);
                fish.position.y += 7 * t * (1 - t);
            } else fish.position.set(114.5 - .8 * t, 6.4 * t * (1 - t), -51.65 + t * 2.2);
            fish.rotation.set(.17 * Math.sin(t * 19), rod.rotation.y + .46 * Math.sin(t * 13), 1.4 * t - .67, 'YXZ');
        }
        this.flight = Math.max(0, this.flight - dt * 2);
        rod.rotation.x = bite ? sway * .05 - .08 : this.jump * .23 + this.flight * .49;
        if (this.flight > 0) {
            const tip = this.end.set(.334, .66, -2.8).applyQuaternion(rod.quaternion).add(rod.position);
            f.position.lerp(tip, this.flight);
            f.position.y += 3 * this.flight * (1 - this.flight);
        }
        line.visible = f.visible || !!fish?.visible;
        if (line.visible) {
            const tip = this.end.set(.334, .66, -2.8).applyQuaternion(rod.quaternion).add(rod.position);
            const target = this.move.copy(fish.visible ? fish.position : f.position);
            target.y += fish.visible ? 0 : .409;
            line.position.copy(tip).lerp(target, .5);
            line.scale.y = tip.distanceTo(target);
            line.lookAt(target);
            line.rotateX(Math.PI / 2);
        }
        if (this.bank) return this.note;
        const camera = this.g.gr.camera;
        camera.position.set(115.25, 5.17, -39.02);
        camera.lookAt(114.4, 1.82, -44.3);
        return this.note;
    }
    stop() {
        if (!this.active) return;
        this.active = false;
        this.timer.reel();
        if (this.w) {
            this.w.poseFirst(this.first);
            this.w.pitch = this.previousView?.pitch ?? -.125;
            if (this.previousView) this.w.yaw = this.previousView.yaw;
            this.previousView = undefined;
            this.w.emote('idle');
        }
        this.bank = undefined;
        this.hooked = undefined;
        this.resultTime = 0;
        this.group.removeFromParent();
        for (const m of [
            this.float,
            this.line,
            this.rod,
            this.fish
        ])m?.geometry.dispose();
        release(this.group);
        this.group.clear();
        this.float = this.line = this.rod = this.fish = undefined;
        this.jump = 0;
    }
}

export function recordFish(records, { species, cm }) {
    const prior = records[species.name];
    const stock = prior?.stock ?? {};
    stock[cm] = (stock[cm] ?? 0) + 1;
    records[species.name] = {
        stock,
        count: (prior?.count ?? 0) + 1,
        best: Math.max(cm, prior?.best ?? 0)
    };
}
export function validFishRecords(records, total) {
    if (!records || typeof records !== 'object' || Array.isArray(records)) return false;
    let caught = 0;
    for (const [name, row] of Object.entries(records)){
        const fish = riverSpecies.find((s)=>s.name === name);
        if (!fish || !row || !Number.isSafeInteger(row.count) || row.count < 1 || !Number.isSafeInteger(row.best) || row.best < fish.min || row.best > fish.max) return false;
        if (row.stock !== undefined) {
            if (!row.stock || typeof row.stock !== 'object' || Array.isArray(row.stock)) return false;
            let remaining = 0;
            for (const [key, n] of Object.entries(row.stock)){
                const cm = Number(key);
                if (!Number.isInteger(cm) || String(cm) !== key || cm < fish.min || cm > row.best || !Number.isSafeInteger(n) || n < 1) return false;
                remaining += n;
            }
            if (remaining > row.count) return false;
        }
        caught += row.count;
    }
    return caught <= total;
}
export const fishingTopic = {
    id: 'fishing-journal',
    section: 'camp',
    title: 'Fishing Journal',
    intro: 'Riverbank and East Bridge records',
    steps: [
        'Face the river and press [KeyE] to start fishing. Choose a rod [KeyR] and bait [KeyB], then press [KeyE] to cast. Leaving before you cast uses no bait. If another activity is nearby, open Quick access [KeyQ] and choose Fish here. The East Bridge club still requires the workshop.',
        'When the float dips, press [KeyE] to reel in. Every landed fish counts, even while supply rewards recharge.'
    ],
    tags: 'fishing journal fish personal best biggest catch length rarity river ' + riverSpecies.map((s)=>s.name).join(' '),
    image: 'fields/valley.jpg'
};
function fishIcon(fish) {
    const hex = (n)=>'#' + n.toString(16).padStart(6, '0');
    return `<svg aria-hidden="true" width="46" height="28" viewBox="0 0 60 32">
    <path fill="${hex(fish.fin)}" d="M16 16 2 5l3 11-3 11zm9-6 6-9 10 8zm5 13 7 8 3-9z"/>
    <path fill="${hex(fish.flank)}" d="M12 16Q35 -5 58 16Q38 37 12 16Z"/>
    <path fill="${hex(fish.back)}" d="M12 16Q35 -5 58 16Q39 10 12 16"/>
    <circle cx="48" cy="15" r="2.3" fill="#172233"/></svg>`;
}
export function fishingJournal() {
    const { catches, fishRecords } = new Hearth().data;
    const records = fishRecords && validFishRecords(fishRecords, catches) ? fishRecords : {};
    const prior = catches - Object.values(records).reduce((sum, r)=>sum + r.count, 0);
    const colors = {
        Common: '#788fa0',
        Uncommon: '#188353',
        Rare: '#327bd7',
        Epic: '#904cbf',
        Legendary: '#cc7d00'
    };
    return `<style>
    .fj-reader:has(.catch-book) .fj-art{height:clamp(72px,15vh,136px)!important}
    .fj-reader:has(.catch-book) .fj-intro{display:none}
    .catch-book{font:500 14px/1.25 var(--font);color:#18273c;margin:10px 0 18px;background:#faebcb;border:1px solid #aa844a;border-radius:5px;overflow:hidden}
    .catch-book .fish-totals{background:#13283f;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;color:#ffda95;padding:8px 12px}
    .catch-book table{width:100%;border-collapse:collapse;font:inherit;color:inherit}
    .catch-book :is(th,td){text-align:right;padding:7px 10px;border-bottom:1px solid #ba995b42;font-variant-numeric:tabular-nums}
    .catch-book thead th{font-size:11px;text-transform:uppercase;color:#564029!important;letter-spacing:.06em}
    .catch-book tr>:first-child{text-align:left}
    .catch-book tbody tr:nth-child(odd){background:#8cbbd00a}
    .catch-book td{white-space:nowrap}
    .catch-book td:last-child{color:#5e3708;font-weight:700}
    .catch-book .fish-totals b{color:#ffe1a9!important}
    .catch-book span{display:flex;align-items:center;gap:9px}
    .catch-book small{display:block;font-size:12px;font-weight:500}
    .catch-book footer{padding:10px;color:#423529;font-size:13px}
    @media(max-width:850px){.catch-book svg{display:none}.catch-book{font-size:13px}.catch-book :is(th,td){padding:6px 3px}}
  </style><div class="catch-book"><div class="fish-totals"><b>${Object.keys(records).length} of ${riverSpecies.length} species</b><b>${catches} caught</b></div>
  <table aria-label="Fishing records"><thead><tr><th scope="col">Species</th><th scope="col">Caught</th><th scope="col">Longest</th></tr></thead><tbody>
  ${riverSpecies.map((s)=>{
        const row = records[s.name];
        return `<tr><th scope="row"><span>${fishIcon(s)}<b>${s.name}<small style="border-left:5px solid ${colors[s.rarity]};padding-left:5px;color:#243143">${s.rarity}</small></b></span></th>
      <td>${row?.count ?? 0}</td><td>${row ? row.best + ' cm' : '—'}</td></tr>`;
    }).join('')}</tbody></table>
  ${prior ? `<footer>Earlier catches without species or length records · ${prior}</footer>` : ''}</div>`;
}
