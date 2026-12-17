import { vfxThree as T } from "./three-D7uzDdA1-fxaae478ba42.js";
import { U as arsenalItem } from "./config-BuOXMJuO.js";
import { z as MAP, q as WATER_Y, rt as roadDist, Z as fieldAt, ut as trenchDist } from "./Sounding-CzuhO02Z-fxaae478ba42.js";
const rnd = (a)=>(Math.random() - .5) * 2 * a;
const MAT_WOOD = 1, MAT_METAL = 2, MAT_SAND = 3;
export const surfaces = {
    asphalt: [
        0x605e60,
        'RockShard'
    ],
    brickwall: [
        0xb96943,
        'CementShard_Shard_'
    ],
    ceramic: [
        0xf6e7d4,
        'Glass_shard'
    ],
    concrete: [
        0xb3aba0,
        'CementShard_Shard_'
    ],
    crystal: [
        0xb997ff,
        'Glass_shard'
    ],
    dirt: [
        0x926443,
        'dust'
    ],
    drywall: [
        0xebe3cc,
        'CementShard_Shard_'
    ],
    electric: [
        0x7eeaff,
        'spark'
    ],
    fabric: [
        0xbaa57e,
        'fiber'
    ],
    flesh: [
        0xd78064,
        'soft'
    ],
    glass: [
        0xb2efff,
        'Glass_shard'
    ],
    grass: [
        0x859447,
        'fiber'
    ],
    gravel: [
        0x938880,
        'RockShard'
    ],
    ice: [
        0x9acfff,
        'Glass_shard'
    ],
    lava: [
        0xff5816,
        'spark'
    ],
    leaf: [
        0x659b36,
        'fiber'
    ],
    marble: [
        0xe4dfd6,
        'RockShard'
    ],
    metal: [
        0xffbe57,
        'spark'
    ],
    moss: [
        0x64773e,
        'fiber'
    ],
    mud: [
        0x654737,
        'drop'
    ],
    naturalwood: [
        0xc0884f,
        'WoodShard_'
    ],
    oil: [
        0x473d53,
        'drop'
    ],
    plank: [
        0xe2b475,
        'PlankShard_'
    ],
    plastic: [
        0xc3c7bc,
        'CementShard_Shard_'
    ],
    rock: [
        0x887e72,
        'RockShard'
    ],
    rustymetal: [
        0xe87739,
        'spark'
    ],
    sand: [
        0xe4c38a,
        'dust'
    ],
    sandstone: [
        0xd79d65,
        'RockShard'
    ],
    snow: [
        0xeaf6ff,
        'dust'
    ],
    tiles: [
        0xd5b7a7,
        'Glass_shard'
    ],
    water: [
        0x98dfff,
        'drop'
    ]
};
export function shotSurface(type, mat, x, y, z, c) {
    if (type === 'world') {
        if (c?.surface) return c.surface;
        if (mat === MAT_WOOD) return c?.trunk ? 'naturalwood' : 'plank';
        if (mat === MAT_METAL) return 'metal';
        if (mat === MAT_SAND) return 'sand';
        return 'concrete';
    }
    if (type === 'water') return 'water';
    if (type === 'chain' || type === 'vehicle' || type === 'propane') return 'metal';
    if (type === 'soldier' || type === 'beast' || type === 'colossus') return 'flesh';
    if (type !== 'ground') return;
    if (MAP.season === 'Winter' && !MAP.terrain.coast && y <= .15) return 'ice';
    if (MAP.weather.precip === 'snow') return 'snow';
    if ((MAP.terrain.coast || MAP.terrain.ponds) && y < WATER_Y + 1.2) return 'sand';
    if (y >= (MAP.terrain.peakLine ?? 44)) return 'rock';
    if (roadDist(x, z) < 3) return MAP.id === 'kingsfall' ? 'gravel' : 'dirt';
    if (trenchDist(x, z) < 2) return 'mud';
    if (fieldAt(x, z) >= 0) return 'dirt';
    return 'grass';
}
export function gunProfile(id) {
    if (id === 'shatterbell' || id === 'emberwake' || id === 'cannon') {
        const ice = id === 'shatterbell';
        return {
            atlas: 'shotgun',
            variant: ice ? 2 : 1,
            shell: '',
            size: ice ? .62 : id === 'cannon' ? 1.35 : .26,
            tint: ice ? 0x72ecff : 0xff8336
        };
    }
    const item = arsenalItem(id);
    if (!item || item.family === 'melee') return;
    const f = item.family === 'hunt' ? ({
        rifle: 'assault',
        smr: 'smg',
        pdw: 'smg',
        carbine: 'carbine',
        dmr: 'marksman',
        lmg: 'light',
        pistol: 'pistol'
    })[item.base] : item.family;
    const [atlas, shell, size] = {
        assault: [
            'ar',
            'AR',
            .49
        ],
        battle: [
            'ar',
            'AR',
            .56
        ],
        carbine: [
            'ar',
            'AR',
            .41
        ],
        smg: [
            'smg',
            'SMG',
            .37
        ],
        pistol: [
            'pistol',
            'HandGun',
            .32
        ],
        marksman: [
            'sniper',
            'Sniper',
            .55
        ],
        sniper: [
            'sniper',
            'Sniper',
            .68
        ],
        light: [
            'ar',
            'MG',
            .51
        ],
        heavy: [
            'ar',
            'MG',
            .62
        ],
        shotgun: [
            'shotgun',
            'SG',
            .64
        ],
        launcher: [
            'shotgun',
            '',
            .58
        ]
    }[f];
    const variant = (item.variant + (atlas === 'ar' ? 2 : 0)) % (atlas === 'shotgun' ? 2 : 3) + 1;
    const tint = item.family === 'hunt' || f === 'launcher' ? item.color : 0xffad5b;
    return {
        atlas,
        variant,
        shell,
        size,
        tint
    };
}
const textures = new Map();
const geometry = new Map();
const path = './' + 'gunfx/';
let loading = false;
function texture(name) {
    let map = textures.get(name);
    if (!map) {
        map = new T.TextureLoader().load(path + name + '.webp');
        if (name.includes('basecolor')) map.colorSpace = T.SRGBColorSpace;
        textures.set(name, map);
    }
    return map;
}
function preload() {
    if (loading || typeof document === 'undefined' || typeof document.createElementNS !== 'function') return;
    loading = true;
    for (const group of [
        'ar',
        'pistol',
        'smg',
        'sniper',
        'shotgun'
    ])for(let i = 1; i <= (group === 'shotgun' ? 2 : 3); i++)texture('muzzle_' + group + '_0' + i + '_3x3');
    for (const name of [
        'smokepuff_06',
        'flare_01',
        'watersplash_1',
        'sg_shell_basecolor',
        'basic_shells_basecolor'
    ])texture(name);
    fetch(path + 'meshes.json').then((r)=>r.json()).then((meshes)=>{
        for (const [name, { p, uv }] of Object.entries(meshes)){
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
            if (uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
            g.computeVertexNormals();
            geometry.set(name, g);
        }
    }).catch(()=>console.warn('GunFX geometry unavailable'));
}
class Pool {
    root;
    max;
    create;
    entries = [];
    next = 0;
    constructor(root, max, create){
        this.root = root;
        this.max = max;
        this.create = create;
    }
    play(life, tick) {
        let entry = this.entries.find((e)=>!e.o.visible);
        if (!entry && this.entries.length < this.max) {
            const o = this.create();
            this.root.add(o);
            entry = {
                o,
                age: 0,
                life,
                tick
            };
            this.entries.push(entry);
        }
        if (!entry) entry = this.entries[this.next++ % this.max];
        entry.age = 0;
        entry.life = life;
        entry.tick = tick;
        entry.o.visible = true;
        tick(entry.o, 0);
    }
    update(dt) {
        for (const e of this.entries)if (e.o.visible) {
            e.age += dt;
            if (e.age >= e.life) e.o.visible = false;
            else e.tick(e.o, e.age);
        }
    }
    dispose() {
        for (const { o } of this.entries){
            o.removeFromParent();
            if (o instanceof T.Sprite || o instanceof T.Mesh) {
                if (o instanceof T.Sprite) o.material.map?.dispose();
                o.material.dispose();
            }
        }
        this.entries.length = 0;
    }
}
const plane = new T.PlaneGeometry();
const up = new T.Vector3(0, 1, 0), front = new T.Vector3(0, 0, 1);
const jitter = ()=>Math.random() * 2 - 1;
function tile(o, source, n, i) {
    if (o.material.map?.source !== source.source) {
        o.material.map?.dispose();
        o.material.map = source.clone();
        o.material.needsUpdate = true;
    }
    const a = o.material.map;
    a.repeat.set(1 / n, 1 / n);
    a.offset.set(i % n / n, 1 - (Math.floor(i / n) + 1) / n);
}
export class GunFX {
    view;
    root = new T.Group();
    light;
    heat = 0;
    last = '';
    flashes = new Pool(this.root, 12, ()=>new T.Sprite(new T.SpriteMaterial({
            transparent:true,blending:5,blendEquation:100,blendSrc:204,blendDst:201,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201,
            depthWrite: false
        })));
    smoke = new Pool(this.root, 18, ()=>new T.Sprite(new T.SpriteMaterial({
            depthWrite: false,
            transparent:true,blending:5,blendEquation:100,blendSrc:204,blendDst:201,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201
        })));
    solids = new Pool(this.root, 36, ()=>new T.Mesh(plane, new T.MeshStandardMaterial({
            side: T.DoubleSide
        })));
    marks = new Pool(this.root, 32, ()=>new T.Mesh(plane, new T.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -3
        })));
    pools = [
        this.flashes,
        this.smoke,
        this.solids,
        this.marks
    ];
    constructor(parent, view = false){
        this.view = view;
        this.root.name = 'GunFX';
        parent.add(this.root);
        preload();
        if (view) {
            this.light = new T.PointLight(0xffa050, 0, 1.3);
            this.root.add(this.light);
        }
    }
    update(dt) {
        for (const pool of this.pools)pool.update(dt);
        if (this.light) this.light.intensity = Math.max(0, this.light.intensity - dt * 10);
        this.heat = Math.max(0, this.heat - dt * 2);
    }
    clear() {
        this.update(100);
        this.last = '';
    }
    dispose() {
        for (const pool of this.pools)pool.dispose();
        this.root.removeFromParent();
    }
    puff(p, scale, life, color, opacity) {
        const map = textures.get('smokepuff_06');
        if (!map?.image) return;
        const drift = jitter(), spin = jitter() * 3;
        this.smoke.play(life, (o, t)=>{
            const age = t / life;
            tile(o, map, 8, Math.floor(age * 64));
            o.position.copy(p);
            o.position.x += drift * t * scale * .38;
            o.position.y += t * scale * .6;
            o.scale.setScalar(scale * (.42 + age * 1.55));
            o.material.rotation = spin + t * .65;
            o.material.opacity = opacity * (1 - age);
            o.material.color.setHex(color);
        });
    }
    fire(id, p, yaw, quiet, ads = 0, detail = true) {
        const profile = gunProfile(id);
        if (!profile) return false;
        const { atlas, variant, shell, size, tint } = profile;
        const map = textures.get('muzzle_' + atlas + '_0' + variant + '_3x3');
        if (!map?.image) return false;
        const width = size * (this.view ? 1 : 1.36) * (1 - .48 * ads) * (quiet ? .52 : 1);
        const start = Math.floor(Math.random() * 3) * 3;
        this.flashes.play(quiet ? .028 : .05, (o, t)=>{
            tile(o, map, 3, start + Math.min(2, Math.floor(t * 60)));
            o.position.copy(p);
            o.scale.setScalar(width * (1 - 6 * t));
            o.material.color.setHex(tint).multiplyScalar(quiet ? .72 : 1.9);
            o.material.opacity = 1 - t * 10;
        });
        if (quiet) return true;
        if (this.light) {
            this.light.position.copy(p);
            this.light.position.y += .08;
            this.light.position.z += .09;
            this.light.color.setHex(tint);
            this.light.intensity = .39;
        }
        if (!detail) return true;
        if (this.view) {
            if (this.last !== id) this.heat = 0;
            this.last = id;
            this.heat = Math.min(7, this.heat + 1);
        }
        const hot = this.heat > 4;
        this.puff(p, size * (hot ? 1.3 : .86), hot ? 1.52 : .86, 0xe5e2dc, (hot ? .62 : .43) * (1 - .65 * ads));
        const flare = textures.get('flare_01');
        if (flare?.image) this.flashes.play(.047, (o, t)=>{
            tile(o, flare, 1, 0);
            o.position.copy(p);
            o.scale.setScalar(width * 1.54);
            o.material.color.setHex(tint);
            o.material.opacity = .35 * (1 - t / .047);
        });
        const geo = geometry.get('GunShells_' + shell);
        if (!geo) return true;
        const brass = texture((shell === 'SG' ? 'sg' : 'basic') + '_shells_basecolor');
        const a = Math.cos(yaw), b = Math.sin(yaw), speed = .73 + .12 * jitter(), spin = 21 + 6 * jitter();
        const origin = this.view ? p.clone().multiplyScalar(.51) : p.clone().add(new T.Vector3(.38 * b, 0, .38 * a));
        this.solids.play(this.view ? .43 : .7, (o, t)=>{
            if (!t) {
                o.geometry = geo;
                o.material.map = brass;
                o.material.color.setHex(0xffe2ad);
                o.material.metalness = .24;
                o.material.roughness = .36;
                o.material.needsUpdate = true;
                o.scale.setScalar(shell === 'HandGun' || shell === 'SMG' ? .034 : shell === 'SG' ? .07 : .052);
            }
            const side = .075 + t * speed * (this.view ? 1 : 2);
            o.position.set(origin.x + a * side, origin.y - .045 + t * (1.18 - t * 3.9), origin.z - b * side + .03 + t * .08);
            o.rotation.set(t * spin, yaw + t * 17, t * 24);
        });
        return true;
    }
    impact(surface, p, normal, quality, stationary) {
        const [color, kind] = surfaces[surface];
        const n = normal.lengthSq() > .01 ? normal.clone().normalize() : up;
        const count = quality < .55 ? 1 : quality < .9 ? 3 : 5;
        const stone = kind === 'RockShard' || kind === 'CementShard_Shard_';
        const powder = stone || kind === 'dust';
        const splash = textures.get('watersplash_1');
        if (surface === 'water' && splash?.image) {
            this.smoke.play(.56, (o, t)=>{
                tile(o, splash, 8, Math.floor(t / .56 * 64));
                o.position.copy(p);
                o.position.y += .21;
                o.scale.setScalar(quality > .55 ? 1.35 : .76);
                o.material.rotation = 0;
                o.material.opacity = .78 * (1 - t / .56);
                o.material.color.setHex(0xacdeff);
            });
        } else if (kind !== 'soft') this.puff(p, powder ? .95 : .56, powder ? .85 : .46, color, kind === 'spark' ? .42 : .82);
        const variants = kind === 'Glass_shard' ? 4 : kind === 'CementShard_Shard_' ? 6 : 5;
        if (quality > .35) for(let i = 0; i < count; i++){
            const geo = geometry.get(kind + '0' + (1 + Math.floor(Math.random() * variants)));
            if (!geo) break;
            const v = new T.Vector3(jitter() * 1.4, 1.6 + jitter(), jitter() * 1.4).addScaledVector(n, 1.7);
            const size = .045 + Math.random() * .069;
            this.solids.play(.55, (o, t)=>{
                if (!t) {
                    o.geometry = geo;
                    o.material.map = null;
                    o.material.color.setHex(color);
                    o.material.metalness = 0;
                    o.material.roughness = .82;
                    o.material.needsUpdate = true;
                }
                o.position.copy(p).addScaledVector(v, t);
                o.position.y -= 5 * t * t;
                o.rotation.set(t * 19, v.y + t * 12, t * 16);
                o.scale.setScalar(size * (1 - t * t * 3.3));
            });
        }
        if (!stationary || !loading || kind === 'soft' || kind === 'drop' || surface === 'glass') return;
        const group = kind === 'spark' ? 'metal' : stone ? 'concrete' : 'ground';
        const variant = group === 'ground' ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 3);
        const decal = texture(group + '_decal_basecolor_' + variant);
        const roll = Math.random() * 6.28;
        this.marks.play(16, (o, t)=>{
            if (!t) {
                o.position.copy(p).addScaledVector(n, .008);
                o.quaternion.setFromUnitVectors(front, n);
                o.rotateZ(roll);
                o.material.map = decal;
                o.material.needsUpdate = true;
                o.material.color.setHex(color).lerp(new T.Color(0xffffff), .5);
                o.scale.setScalar(powder ? .34 : .23);
            }
            o.material.opacity = Math.min(1, 16 - t);
        });
    }
}
export class Hooks {
    surfaceHit(surface, x, y, z, nx, ny, nz, stationary, pellet = false) {
        if (this.far(x, z, 85)) return;
        const quiet = this.reducedMotion();
        const quality = quiet ? .25 : Math.min(this.gr.particleScale, pellet || this.far(x, z, 38) ? .45 : 1);
        this.gunFX.impact(surface, new T.Vector3(x, y, z), new T.Vector3(nx, ny, nz), quality, stationary);
        const [color, kind] = surfaces[surface];
        const count = quiet ? 1 : Math.max(2, Math.round((kind === 'spark' ? 10 : 5) * quality));
        for(let i = 0; i < count; i++){
            const bright = kind === 'spark', speed = bright ? 5 : kind === 'drop' ? 2.8 : 1.6;
            this.spawn(x, y, z, nx * speed + rnd(speed), ny * speed + Math.random() * speed, nz * speed + rnd(speed), bright ? .24 : .47, kind === 'fiber' ? .055 : .08, kind === 'dust' ? .32 : .015, bright ? 0xfff6d0 : color, color, kind === 'dust' ? 1 : 8, 1, bright ? 2.4 : 1);
        }
    }
    hitFX(e, x, y, z, pellet = false) {
        if (this.far(x, z, 85)) return;
        const surface = shotSurface(e.type, e.mat, x, y, z, e.collider);
        if (surface) this.surfaceHit(surface, x, y, z, e.nx, e.ny, e.nz, e.type === 'world' || e.type === 'ground', pellet);
    }
    jetFX(e) {
        this.hitFX(e, e.ex, e.ey, e.ez);
        if (!this.far(e.ox, e.oz, 42)) {
            const origin = new T.Vector3(e.ox, e.oy, e.oz);
            if (!e.s.isPlayer || !this.playerMuzzle?.(origin)) {
                const dir = new T.Vector3(e.ex, e.ey, e.ez).sub(origin);
                origin.addScaledVector(dir, Math.min(1, .65 / Math.max(.01, dir.length())));
            }
            this.gunFX.fire('emberwake', origin, e.s.yaw, this.reducedMotion());
        }
    }
}
