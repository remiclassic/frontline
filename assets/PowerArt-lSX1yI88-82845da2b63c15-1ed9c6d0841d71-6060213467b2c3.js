import{Lt as e,Mt as t,Nt as n,Vt as r,Wt as i,_n as a,dn as o,tr as s,vn as c}from"./three-DERiniFr-6060213467b2c3.js";import{t as l}from"./math-Br3PUZMo.js";const T = {
    Color: e,
    BufferAttribute: t,
    BufferGeometry: n,
    DataTexture: r,
    DynamicDrawUsage: i,
    Mesh: a,
    LinearFilter: o,
    Vector3: s,
    MeshBasicMaterial: c,
    DoubleSide: 2,
    AdditiveBlending: 2,
    NormalBlending: 1
};
const Vector3 = s, TAU = l;
function falloff() {
    const data = new Uint8Array(64 * 64 * 4).fill(255);
    for(let y = 0; y < 64; y++)for(let x = 0; x < 64; x++){
        const r1 = Math.hypot(x - 31.5, y - 31.5) / 32;
        data[4 * (y * 64 + x) + 3] = Math.round(255 * Math.max(0, 1 - r1 * r1) ** 3);
    }
    const map = new T.DataTexture(data, 64, 64);
    map.magFilter = map.minFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
}
class Layer {
    mesh;
    position;
    color;
    count = 0;
    origin;
    radius = 1;
    height = 1;
    opacity = 1;
    place(origin, radius = 1, height = 1, opacity = 1) {
        this.origin = origin;
        this.radius = radius;
        this.height = height;
        this.opacity = opacity;
    }
    constructor(scene, name, capacity, glow = false){
        const geometry = new T.BufferGeometry(), indices = [];
        this.position = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage);
        this.color = new T.BufferAttribute(new Float32Array(capacity * 16), 4).setUsage(T.DynamicDrawUsage);
        for(let i1 = 0; i1 < capacity * 4; i1 += 4)indices.push(i1, i1 + 1, i1 + 2, i1 + 2, i1 + 1, i1 + 3);
        geometry.setAttribute('position', this.position).setAttribute('color', this.color).setIndex(indices);
        if (glow) {
            const uv = new Float32Array(capacity * 8);
            for(let i1 = 0; i1 < uv.length; i1 += 8)uv.set([
                0,
                0,
                1,
                0,
                0,
                1,
                1,
                1
            ], i1);
            geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
        }
        const material = new T.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            forceSinglePass: true,
            map: glow ? falloff() : null,
            blending: glow ? T.AdditiveBlending : T.NormalBlending
        });
        this.mesh = new T.Mesh(geometry, material);
        this.mesh.renderOrder = glow ? 5 : 4;
        this.mesh.visible = this.mesh.frustumCulled = false;
        this.mesh.name = name;
        scene.add(this.mesh);
    }
    put(x, y, z, c1, alpha) {
        if (this.count >= this.position.count) return;
        if (this.origin) {
            x = this.origin.x + x * this.radius;
            y = this.origin.y + y * this.height;
            z = this.origin.z + z * this.radius;
            alpha *= this.opacity;
        }
        this.position.setXYZ(this.count, x, y, z);
        this.color.setXYZW(this.count++, c1.r, c1.g, c1.b, alpha);
    }
    finish() {
        this.mesh.visible = this.count > 0;
        this.mesh.geometry.setDrawRange(0, this.count / 4 * 6);
        if (!this.count) return;
        for (const buffer of [
            this.position,
            this.color
        ]){
            buffer.clearUpdateRanges();
            buffer.addUpdateRange(0, this.count * buffer.itemSize);
            buffer.needsUpdate = true;
        }
    }
    dispose() {
        this.mesh.removeFromParent();
        this.mesh.geometry.dispose();
        this.mesh.material.map?.dispose();
        this.mesh.material.dispose();
    }
}
class PowerArt {
    ink;
    light;
    tint = new T.Color();
    axis = new T.Vector3();
    offset = new T.Vector3();
    right = new T.Vector3();
    up = new T.Vector3();
    forward = new T.Vector3();
    constructor(scene, name = 'Field powers', quads = 2400, glows = 192){
        this.ink = new Layer(scene, name, quads);
        this.light = new Layer(scene, name + ' · light', glows, true);
    }
    place(origin, radius = 1, height = 1, opacity = 1) {
        this.ink.place(origin, radius, height, opacity);
        this.light.place(origin, radius, height, opacity);
    }
    begin(cam) {
        this.ink.count = this.light.count = 0;
        this.right.set(1, 0, 0).applyQuaternion(cam.quaternion);
        this.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
        this.forward.set(0, 0, -1).applyQuaternion(cam.quaternion);
    }
    finish() {
        this.ink.finish();
        this.light.finish();
    }
    clear() {
        this.ink.count = this.light.count = 0;
        this.finish();
    }
    dispose() {
        this.ink.dispose();
        this.light.dispose();
    }
    tone(hex, light = 1) {
        this.tint.setHex(hex).multiplyScalar(light);
    }
    vertex(x, y, z, alpha) {
        this.ink.put(x, y, z, this.tint, alpha);
    }
    point(p, alpha) {
        this.vertex(p.x, p.y, p.z, alpha);
    }
    triangle(a1, b, c1, alpha) {
        this.point(a1, alpha);
        this.point(b, alpha);
        this.point(c1, alpha);
        this.point(c1, alpha);
    }
    beam(a1, b, w1, w2, opacity) {
        const n1 = this.axis.subVectors(b, a1).cross(this.forward).normalize();
        this.vertex(a1.x - n1.x * w1, a1.y - n1.y * w1, a1.z - n1.z * w1, opacity);
        this.vertex(a1.x + n1.x * w1, a1.y + n1.y * w1, a1.z + n1.z * w1, opacity);
        this.vertex(b.x - n1.x * w2, b.y - n1.y * w2, b.z - n1.z * w2, opacity);
        this.vertex(b.x + n1.x * w2, b.y + n1.y * w2, b.z + n1.z * w2, opacity);
    }
    halo(p, w, h, opacity) {
        const x = this.axis.copy(this.right).multiplyScalar(w * .5), y = this.offset.copy(this.up).multiplyScalar(h * .5);
        this.light.put(p.x - x.x - y.x, p.y - x.y - y.y, p.z - x.z - y.z, this.tint, opacity);
        this.light.put(p.x + x.x - y.x, p.y + x.y - y.y, p.z + x.z - y.z, this.tint, opacity);
        this.light.put(p.x - x.x + y.x, p.y - x.y + y.y, p.z - x.z + y.z, this.tint, opacity);
        this.light.put(p.x + x.x + y.x, p.y + x.y + y.y, p.z + x.z + y.z, this.tint, opacity);
    }
    glint(p, size, alpha) {
        this.halo(p, size * 3, size * 3, alpha * .34);
        for(let i1 = 0; i1 < 2; i1++){
            const a1 = this.axis.copy(i1 ? this.right : this.up).multiplyScalar(i1 ? size * .72 : size);
            const b = this.offset.copy(i1 ? this.up : this.right).multiplyScalar(size * .14);
            this.vertex(p.x - a1.x, p.y - a1.y, p.z - a1.z, 0);
            this.vertex(p.x - b.x, p.y - b.y, p.z - b.z, alpha);
            this.vertex(p.x + b.x, p.y + b.y, p.z + b.z, alpha);
            this.vertex(p.x + a1.x, p.y + a1.y, p.z + a1.z, 0);
        }
    }
    ring(p, r1, width, alpha, tilt = 0, steps = 40) {
        const c1 = Math.cos(tilt), s1 = Math.sin(tilt), inner = Math.max(0, r1 - width);
        let x = 1, y = 0, z = 0;
        for(let i1 = 1; i1 <= steps; i1++){
            const a1 = TAU * i1 / steps, nx = Math.cos(a1), ny = Math.sin(a1) * s1, nz = Math.sin(a1) * c1;
            this.vertex(p.x + x * r1, p.y + y * r1, p.z + z * r1, alpha);
            this.vertex(p.x + x * inner, p.y + y * inner, p.z + z * inner, .06 * alpha);
            this.vertex(p.x + nx * r1, p.y + ny * r1, p.z + nz * r1, alpha);
            this.vertex(p.x + nx * inner, p.y + ny * inner, p.z + nz * inner, .06 * alpha);
            x = nx;
            y = ny;
            z = nz;
        }
    }
}
const fieldSpells = {
    veil: {
        name: 'Veil',
        preset: 'Smoke vortex',
        duration: 6,
        hint: 'Hide from soldiers beyond 12 m. Shooting or throwing breaks cover.'
    },
    spring: {
        name: 'Spring Step',
        preset: 'Buff',
        duration: 8,
        hint: 'Jump with 25% more takeoff speed for 8s. Air jumps and vaults stay unchanged.'
    },
    recall: {
        name: 'Hearth Recall',
        preset: 'Teleport',
        duration: 5,
        hint: 'Return to HQ from at least 15 m away. Bank cargo first. Full stamina for 5s.'
    },
    grapple: {
        name: 'Windline',
        preset: 'Sparks white',
        duration: 4,
        hint: 'Reel toward a clear point up to 16 m ahead. Move 10% faster for 4s.'
    },
    sentry: {
        name: 'Acorn Sentry',
        preset: 'Crystal effect green',
        duration: 9,
        hint: 'Plant a turret. It hits one visible soldier within 18 m for 12 damage each second.'
    },
    bulwark: {
        name: 'Amber Barricade',
        preset: 'Magic shield yellow',
        duration: 8,
        hint: 'Block half of incoming damage within 5 m. Allies share 60 shield points.'
    },
    rally: {
        name: 'Dawn Banner',
        preset: 'Star aura',
        duration: 9,
        hint: 'Clear suppression and restore 25% stamina per second to squadmates within 10 m.'
    },
    tracker: {
        name: 'Trailseeker',
        preset: 'Plexus',
        duration: 12,
        hint: 'Locate up to four beasts within 90 m. Refresh their positions every 2s.'
    },
    jammer: {
        name: 'Static Bloom',
        preset: 'Debuff',
        duration: 4,
        hint: 'Interrupt nearby infantry and suspend attacks within 12 m for 4s.'
    },
    cache: {
        name: 'Waystation',
        preset: 'Sparks yellow',
        duration: 12,
        hint: 'Restore 30% of maximum ammo reserves once per ally within 5 m.'
    }
};
const { sin, cos, PI } = Math;
const tau = 2 * PI;
const clamp = (n1)=>Math.min(1, Math.max(0, n1));
function ease(n1) {
    const x = clamp(n1);
    return x * x * (3 - 2 * x);
}
function polar(v, a1, r1, y) {
    return v.set(cos(a1) * r1, y, sin(a1) * r1);
}
class SpellEffects {
    art;
    constructor(art){
        this.art = art;
    }
    a = new Vector3();
    b = new Vector3();
    c = new Vector3();
    d = new Vector3();
    tip = new Vector3();
    draw(name, t1, origin, radius = 1, height = 1, opacity = 1, shield = 1) {
        this.art.place(origin, radius, height, opacity);
        switch(name){
            case 'Scorch':
                this.fire(t1);
                break;
            case 'Frost':
                this.ice(t1);
                break;
            case 'Roots':
                this.weave(t1, false);
                break;
            case 'Mending':
                this.weave(t1, true);
                break;
            case 'Shock':
                this.shock(t1);
                break;
            case 'Echo':
                this.echo(t1);
                break;
            case 'Bramble Ward':
                this.ward(t1, clamp(shield));
                break;
            default:
                this.field(name, t1, shield);
        }
        this.art.place();
    }
    shock(t1) {
        const { art, a: a1, b, c: c1 } = this, step = Math.floor(t1 * 15);
        const surge = 1 - ease((t1 - .24) / .85), fade = 1 - ease((t1 - 3.6) / .4);
        if (surge > 0) {
            art.tone(0x228bff);
            art.halo(a1.set(0, .93, 0), 2.2, 2.7, surge);
            for(let i1 = 0; i1 < 9; i1++){
                const angle = i1 * 2.4 + step * .27;
                a1.set(0, .95, 0);
                for(let j = 1; j <= 8; j++){
                    const u = j / 8, k = i1 * 43 + j * 19 + step * 17;
                    polar(b, angle + .25 * sin(k * 2), u * (.62 + .37 * sin(i1 * 4)), .95 + u * cos(i1 * 4) + .15 * sin(k));
                    art.tone(0x457bff);
                    art.beam(a1, b, .048, .035, .77 * surge);
                    art.tone(0xc1ffff, 1.6);
                    art.beam(a1, b, .014, .01, surge);
                    if (j === 5 || j === 7) {
                        polar(c1, angle + .48 * cos(k), .92 * u, b.y + .25 * cos(k));
                        art.beam(b, c1, .014, .002, surge);
                    }
                    a1.copy(b);
                }
                art.glint(b, .095, surge);
            }
        }
        art.tone(0x53eaff, 1.5);
        const y = 2.01 + .05 * sin(t1 * 5);
        for (const side of [
            -1,
            1
        ]){
            a1.set(0, y - .14, 0);
            b.copy(a1).addScaledVector(art.right, side * .17);
            b.y = y;
            c1.set(0, y + .14, 0);
            art.beam(a1, b, .025, .02, fade);
            art.beam(b, c1, .02, .012, fade);
        }
        art.glint(a1.set(0, y, 0), .08, fade);
    }
    echo(t1) {
        const { art, a: a1, b, c: c1 } = this;
        const phase = t1 % 1.5 / 1.5;
        for(let i1 = 0; i1 < 3; i1++){
            const u = (phase + i1 / 3) % 1;
            art.tone(i1 === 0 ? 0xd3faff : 0x47bfff, 1.4);
            art.ring(a1.set(0, .035, 0), .16 + u * 1.15, .06, .87 * (1 - u), 0, 32);
        }
        for(let side = 0; side < 2; side++){
            const angle = t1 * 3.1 + side * PI;
            for(let j = 0; j <= 36; j++){
                const u = j / 36, h = u * 1.76;
                polar(b, angle + u * 2.7, .78 - .4 * Math.sin(u * PI * .67), h + .07);
                if (j) {
                    art.tone(0x57caff, 1.35);
                    art.beam(a1, b, .021, .016, .7);
                    if (j % 4 === 0) {
                        polar(c1, angle + u * 2.7 - .5, .78 - .4 * sin(u * PI * .67), h + .07);
                        art.beam(b, c1, .014, .002, .72);
                    }
                }
                a1.copy(b);
            }
        }
        art.tone(0x94edff, 1.6);
        for(let i1 = 0; i1 < 3; i1++){
            const u = (phase + i1 * .105) % 1, h = .12 + u * 1.65;
            const radius = .85 - .4 * u;
            art.tone(i1 ? 0x2b9aff : 0xb8ffff, 1.6);
            art.ring(a1.set(0, h, 0), radius, .075, sin(PI * u) * (1 - i1 * .23), .08, 32);
            if (!i1) {
                art.halo(a1, 1.9, .62, .55 * sin(PI * u));
                for(let j = 0; j < 6; j++)art.glint(polar(b, j * tau / 6 + t1 * 3, radius, h), .072, sin(PI * u));
            }
        }
        art.tone(0x94edff, 1.6);
        art.ring(a1.set(0, 1.91, 0), .38, .052, .9, -.18, 24);
        art.glint(a1.set(0, 1.91, 0), .19, .95);
        art.halo(a1, 1.15, .76, .63);
    }
    ward(t1, shield) {
        const { art, a: a1, b, c: c1, d, tip } = this;
        const grow = ease(t1 / .44), r1 = .85 + .18 * (1 - grow), strength = .25 + .75 * shield;
        art.tone(0x9d55ff);
        art.ring(a1.set(0, .04, 0), 1.08, .095, strength);
        art.halo(a1.set(0, .82, 0), 2.6, 2.5, .42 * strength);
        for(let i1 = 0; i1 < 7; i1++){
            const angle = i1 * tau / 7 + t1 * .36;
            const y = .14 + grow * (.92 + .07 * sin(t1 * 3 + i1));
            polar(a1, angle, r1 + .14, y);
            polar(b, angle - .39, r1, y - .04);
            polar(c1, angle + .39, r1, y - .04);
            polar(d, angle, r1, y - .78 * grow);
            polar(tip, angle, r1 + .1, y + .72 * grow);
            const facing = cos(angle) * art.forward.x + sin(angle) * art.forward.z;
            const alpha = strength * (facing < -.36 ? .38 : .85);
            for (const edge of [
                b,
                c1
            ]){
                art.tone(edge === b ? 0x7847db : 0xb483ff);
                art.triangle(a1, edge, d, .52 * alpha);
                art.triangle(a1, tip, edge, .35 * alpha);
                art.tone(0xe6aeff, 1.3);
                art.beam(d, edge, .015, .027, alpha);
                art.beam(edge, tip, .027, .006, alpha);
            }
            art.tone(0xffd680);
            art.beam(d, a1, .013, .027, alpha);
            art.beam(a1, tip, .027, .001, alpha);
            art.glint(tip, .115, alpha);
            for (const sign of [
                -1,
                1
            ]){
                for(let j = 0; j <= 12; j++){
                    const u = j / 12, az = angle + u * tau / 7;
                    polar(c1, az, r1 + .11, y + sign * .38 * grow * cos(u * PI));
                    if (j) {
                        art.tone(0xb06eff, 1.35);
                        art.beam(b, c1, .034, .027, alpha);
                        if (j === 5 || j === 9) {
                            polar(d, az + .08, r1 + .36, c1.y + .16 * grow);
                            art.tone(0xffdb95);
                            art.triangle(b, c1, d, alpha);
                        }
                    }
                    b.copy(c1);
                }
            }
        }
    }
    field(name, t1, charge) {
        const { art, a: a1, b, c: c1, d, tip } = this;
        const ring = (y, r1, color, alpha, tilt = 0)=>{
            art.tone(color, 1.4);
            art.ring(a1.set(0, y, 0), r1, .048, alpha, tilt, 32);
        };
        if (name === 'Veil') {
            for(let i1 = 0; i1 < 7; i1++){
                let width = 0;
                for(let j = 0; j <= 26; j++){
                    const u = j / 26, theta = t1 * .86 + i1 * tau / 7 + u * 3.6 + .23 * sin(t1 * 2 + i1 + u * 7);
                    const r1 = .51 + .41 * u + .15 * cos(i1 + u * 5 + t1) + .32 * (1 - ease(t1 / .6));
                    polar(b, theta, r1, 1.95 - 1.86 * u + .095 * sin(i1 + t1 * 2 + u * 7));
                    const w = .19 * sin(PI * u);
                    if (j) {
                        art.tone(i1 % 2 ? 0x183956 : 0x21564c);
                        art.beam(a1, b, width, w, .42);
                        art.tone(0x76ffd2, 1.25);
                        art.beam(a1, b, width * .062, w * .062, .64);
                        if (j % 6 === 0) art.halo(b, .72, .59, .13);
                    }
                    width = w;
                    a1.copy(b);
                }
                const v = (t1 * .37 + i1 * .37) % 1;
                polar(c1, i1 * 2.4 + t1, .77, 1.96 * (1 - v));
                b.copy(c1).addScaledVector(art.right, .08);
                b.y += .14;
                d.copy(c1).addScaledVector(art.right, -.045);
                d.y += .1;
                art.triangle(c1, b, d, sin(PI * v));
            }
            return;
        }
        if (name === 'Spring Step' || name === 'Windline') {
            const jump = name === 'Spring Step', color = jump ? 0xffbe39 : 0x46e7ff;
            const u = t1 * (jump ? 1.4 : 1.9) % 1;
            ring(.03, .38 + u * .84, color, 1 - u);
            for (const side of [
                -1,
                1
            ]){
                for(let i1 = 0; i1 < 6; i1++){
                    const len = 1 - i1 * .117, phase = t1 * 4 + .45 * i1;
                    for(let j = 0; j <= 14; j++){
                        const v = j / 14, h = v * len;
                        if (jump) {
                            b.copy(art.right).multiplyScalar(side * (.15 + h * (.98 - .35 * h) + i1 * .075));
                            b.y = .05 + h * (1.44 + .16 * sin(phase)) + .14 * v * v;
                            b.z += .23 * sin(v * PI + i1 * .5);
                        } else polar(b, phase + side * 1.6 + v * 4, .27 + .54 * sin(v * PI), v * 1.86);
                        if (j) {
                            const w = .046 * sin(PI * v);
                            art.tone(color, 1.25);
                            art.beam(a1, b, w + .004, w, .82);
                            art.tone(0xfff6c8);
                            art.beam(a1, b, .009, .002, .86);
                        }
                        a1.copy(b);
                    }
                    art.glint(b, .085, .65 + .3 * sin(phase));
                }
            }
            return;
        }
        if (name === 'Hearth Recall') {
            const open = .35 + .65 * ease(t1 / .38), drift = t1 * .74;
            for(let i1 = 0; i1 < 3; i1++)ring(.04 + i1 * .07, (1.19 - .17 * i1) * open, i1 === 1 ? 0xffdd94 : 0xaf94ff, .92);
            for(let i1 = 0; i1 < 16; i1++){
                const theta = tau * i1 / 16 + drift, phase = (t1 * .46 + i1 * .387) % 1;
                polar(a1, theta, open, .13);
                polar(b, theta, open * (.84 + .16 * cos(t1 * 4)), 1.95);
                art.tone(i1 % 2 ? 0x9478ff : 0xffbb63);
                art.beam(a1, b, .046, .004, .26);
                c1.lerpVectors(a1, b, phase);
                art.glint(c1, .104, sin(PI * phase));
                if (i1 % 2 === 0) {
                    polar(d, theta + .21, open * .85, 1.42);
                    polar(tip, theta, open * .66, 1.93 + .18 * sin(t1 * 2));
                    art.tone(0xffe1ad);
                    art.beam(d, tip, .024, .009, .87);
                    polar(d, theta - .21, open * .85, 1.42);
                    art.beam(d, tip, .024, .009, .87);
                }
            }
            art.tone(0xba92ff);
            art.halo(a1.set(0, .88, 0), 2.3, 2.55, .51);
            return;
        }
        if (name === 'Amber Barricade') {
            const strength = .22 + .78 * clamp(charge);
            ring(.03, 1, 0xffab35, strength);
            for(let i1 = 0; i1 < 12; i1++){
                const theta = i1 * tau / 12, step = tau / 12;
                polar(a1, theta, 1, .035);
                polar(b, theta + step, 1, .035);
                polar(c1, theta, 1, 1.32);
                polar(d, theta + step, 1, 1.32);
                polar(tip, theta + step / 2, 1.02, 1.65 + (i1 % 3 === 0 ? .23 : 0));
                art.tone(0xff8926);
                art.triangle(a1, b, c1, .12 * strength);
                art.triangle(c1, b, d, .19 * strength);
                art.triangle(c1, d, tip, .27 * strength);
                art.tone(0xffda77, 1.6);
                art.beam(a1, c1, .013, .008, .74 * strength);
                art.beam(c1, tip, .017, .012, strength);
                art.beam(tip, d, .012, .017, strength);
                if (i1 % 3 === 0) art.glint(tip, .11, strength);
            }
            return;
        }
        if (name === 'Dawn Banner') {
            const cycle = t1 % 1;
            ring(.04, .32 + cycle * .94, 0xffb544, 1 - cycle);
            for(let i1 = 0; i1 < 3; i1++){
                const y = .32 + i1 * .42 + t1 * .55 % .42;
                a1.set(0, y + .24, 0);
                art.tone(i1 % 2 ? 0xffb331 : 0xffeb99, 1.45);
                for (const side of [
                    -1,
                    1
                ]){
                    b.copy(a1).addScaledVector(art.right, .49 * side);
                    b.y -= .24;
                    art.beam(a1, b, .055, .008, .86);
                }
                art.halo(a1, 1.1, .52, .39);
            }
            for(let i1 = 0; i1 < 14; i1++){
                const v = (t1 * .51 + i1 * .39) % 1;
                art.glint(polar(a1, i1 * 2.4, .68 + .15 * sin(t1 + i1), 1.9 * v), .079, sin(v * PI));
            }
            return;
        }
        if (name === 'Waystation') {
            for(let i1 = 0; i1 < 3; i1++){
                const v = (t1 * .63 + i1 / 3) % 1;
                ring(.15 + v * 1.31, .86 - .42 * v, 0x63ffc9, sin(PI * v));
            }
            for(let i1 = 0; i1 < 6; i1++){
                const theta = i1 * tau / 6 + t1;
                const y = .74 + .18 * sin(t1 * 3 + i1);
                polar(a1, theta, .64, y);
                polar(b, theta, .64, y + .4);
                art.tone(0x5fffd2);
                art.beam(a1, b, .072, .072, .95);
                c1.copy(b);
                c1.y += .14;
                art.tone(0xffdc8b);
                art.beam(b, c1, .072, 0, 1);
                art.halo(a1, .48, .73, .45);
            }
            return;
        }
        if (name === 'Trailseeker') {
            const phase = t1 % 2 / 2;
            ring(.05, .12 + phase * 1.2, 0x64ffff, 1 - phase);
            for(let i1 = 0; i1 < 4; i1++){
                const theta = i1 * PI / 2 + phase * tau;
                polar(a1, theta, .98, .16);
                polar(b, theta, .61, .91);
                polar(c1, theta + .4, .74, .46);
                art.tone(0x48eeff);
                art.triangle(a1, b, c1, .27);
                art.beam(a1, b, .016, .002, 1);
                art.glint(a1, .13, 1);
                ring(1, .64, 0x67dfff, .73, theta);
            }
            art.tone(0xe9ffff);
            art.glint(a1.set(0, 1, 0), .23, 1);
            return;
        }
        if (name === 'Static Bloom') {
            const pulse = t1 * 1.75 % 1;
            ring(.08, .3 + pulse, 0xff58b1, 1 - pulse);
            for(let i1 = 0; i1 < 10; i1++){
                const theta = i1 * tau / 10 + t1 * .61;
                for(let j = 0; j <= 10; j++){
                    const u = j / 10;
                    polar(b, theta + .14 * sin(i1 * 3 + j * 4 + Math.floor(9 * t1)), .09 + u * .91, .86 + .51 * sin(PI * u) + .49 * u * cos(i1 * 3 + t1 * 3));
                    if (j) {
                        art.tone(0xac2cff);
                        art.beam(a1, b, .052, .034, .59);
                        art.tone(0xff9ada, 1.5);
                        art.beam(a1, b, .013, .008, 1);
                    }
                    a1.copy(b);
                }
                art.glint(b, .09, .86);
            }
            return;
        }
        const beat = 1 - ease(t1 % 1 / .42);
        ring(.05, .89, 0xff603c, .85);
        for(let i1 = 0; i1 < 3; i1++){
            const theta = t1 * 2 + i1 * tau / 3;
            for(let j = 0; j <= 16; j++){
                const u = j / 16;
                polar(b, theta + u * 1.62, .58 + .23 * beat, .82 + .67 * u);
                if (j) {
                    art.tone(0xff6749, 1.65);
                    art.beam(a1, b, .066 * (1 - u), .021, .9);
                }
                a1.copy(b);
            }
            art.glint(b, .13, .87);
        }
        art.tone(0xffb84d);
        art.halo(a1.set(0, 1.2, 0), 1.9, 1.7, .46 + .46 * beat);
        art.glint(a1, .19 + .24 * beat, 1);
    }
    fire(t1) {
        const { art, a: a1, b } = this;
        const burst = 1 - ease(t1 / .32), heat = 1 - ease((t1 - .38) / .96);
        art.tone(0xff5410);
        art.halo(a1.set(0, .56, 0), 2.8, 2.7, heat);
        art.ring(a1.set(0, .03, 0), .23 + ease(t1 / .46), .14, 1 - ease(t1 / .7));
        art.tone(0xffed97);
        art.glint(a1.set(0, .58, 0), .74 * burst, burst);
        for(let i1 = 0; i1 < 13; i1++){
            const phase = i1 * 2.4, size = .55 + .45 * sin(i1 * 4) ** 2;
            const length = ease((t1 - .012 * (i1 % 5)) / .3) * size;
            let width = 0;
            for(let j = 0; j <= 26; j++){
                const u = j / 26, h = u * length;
                const angle = phase + 3.8 * h - 3 * t1 + .3 * sin(11 * h - 9 * t1 + i1);
                const r1 = (.19 + .62 * sin(h * PI)) * (1 - .045 * i1);
                polar(b, angle, r1, .1 + 1.96 * h + .35 * (1 - heat));
                const w = .16 * (1 - u) ** .72 * (.79 + .21 * sin(18 * u - 12 * t1 + i1)) * heat;
                if (j) {
                    art.tone(u > .6 ? 0xe6320b : 0xff6811);
                    art.beam(a1, b, width, w, .75 * heat);
                    art.tone(u > .45 ? 0xffac22 : 0xffec8e);
                    art.beam(a1, b, width * .46, w * .46, heat);
                    if (j % 6 === 0) art.halo(b, w * 6, w * 7, .33 * heat);
                }
                a1.copy(b);
                width = w;
            }
        }
        for(let i1 = 0; i1 < 64; i1++){
            const u = clamp((t1 - i1 % 9 * .071) / .99), angle = i1 * 2.4;
            const r1 = u * (.45 + .86 * sin(i1) ** 2);
            const y = .22 + u * (3.7 + 2 * sin(i1 * 7) ** 2) - 3.94 * u * u;
            polar(a1, angle, r1, y);
            polar(b, angle, r1 * .96, y - .045 * (1.2 - 2 * u));
            art.tone(i1 % 3 ? 0xffb031 : 0xffedb0);
            art.beam(a1, b, .011, .002, sin(PI * u));
            art.halo(a1, .12, .12, sin(PI * u));
            if (i1 % 2 === 0) {
                const ash = clamp((t1 - .48 - i1 % 7 * .05) / .82);
                polar(a1, angle + ash, .32 + ash * .48, .46 + ash * (1.1 + .54 * sin(i1)));
                b.copy(a1).addScaledVector(art.right, .026 * cos(i1 + ash * 9));
                b.y += .024;
                art.tone(0xa69b90);
                art.beam(a1, b, .013, .004, sin(PI * ash) * .76);
            }
        }
    }
    ice(t1) {
        const { art, a: a1, b, d, tip } = this;
        const shatter = clamp((t1 - 2) / .4), fade = 1 - shatter ** 2;
        art.tone(0x78eaff);
        art.halo(a1.set(0, .28, 0), 2.8, 1.5, fade * (.6 + .4 * cos(6 * t1)));
        art.glint(a1.set(0, .58, 0), .65, 1 - ease(t1 / .25));
        for(let i1 = 0; i1 < 16; i1++){
            const angle = i1 * 2.4, size = .5 + .5 * cos(i1 * 5) ** 2;
            const delay = i1 % 7 * .043;
            const grow = ease((t1 - .1 - delay) / .32);
            const r1 = .24 + .65 * (i1 % 5) / 5;
            art.tone(0xbdfaff);
            a1.set(0, .018, 0);
            for(let j = 1; j <= 6; j++){
                polar(b, angle + .105 * sin(j * 4 + i1), j * .2 * ease((t1 - delay) / .17), .018);
                art.beam(a1, b, .016, .008, fade);
                a1.copy(b);
            }
            if (!grow) continue;
            const h = (1.91 - r1) * size * grow;
            const lift = Math.max(0, shatter * (2.6 * size - 2.55 * shatter));
            const radius = r1 + shatter * .62;
            const intact = 1 - ease(shatter * 3);
            const w = .19 * size * grow * intact;
            polar(tip, angle, radius + .22 + shatter * .54, lift + h * (1 - shatter));
            polar(d, angle, radius, lift);
            for(let k = 0; k < 5; k++){
                const face = angle + k * tau / 5;
                polar(a1, face, w, h * .61 * (1 - shatter)).add(d);
                polar(b, face + tau / 5, w, h * .61 * (1 - shatter)).add(d);
                art.tone([
                    0x479acb,
                    0x72d7ff,
                    0xc8ffff,
                    0x3378bc,
                    0x92ecff
                ][k]);
                art.triangle(a1, b, d, .77 * fade);
                art.tone(k % 2 ? 0x9deaff : 0xecffff);
                art.triangle(a1, b, tip, .86 * fade);
                art.beam(a1, tip, .007, .002, fade * intact);
            }
            art.glint(tip, .11, fade * (.5 + .5 * sin(i1 + 7 * t1) + ease((t1 - 1.8) / .2) * intact));
            for(let j = 0; j < 3; j++){
                const u = shatter * (1 + j * .16);
                const spin = i1 + u * 8, scale = (1 - intact) * fade * size;
                polar(a1, angle + u * .65 * (j - 1), r1 + u * .77, h * (.25 + j * .29) + u * (1.8 - .23 * j) - 1.45 * u * u);
                b.copy(a1).addScaledVector(art.right, .12 * scale * cos(spin));
                b.y += .12 * scale * sin(spin);
                tip.copy(a1).addScaledVector(art.right, -.23 * scale * sin(spin));
                tip.y += .23 * scale * cos(spin);
                art.tone(j === 1 ? 0x72d7ff : 0xd6ffff);
                art.triangle(a1, b, tip, fade);
                art.glint(a1, .066, sin(PI * shatter));
            }
        }
    }
    weave(t1, heal) {
        const { art, a: a1, b, c: c1 } = this;
        const rise = ease(t1 / .86), release = ease((t1 - 1.68) / .72), fade = 1 - release;
        const pulse = .5 + .5 * cos(t1 * 8);
        art.tone(heal ? 0x37ffbf : 0xff8421);
        art.halo(a1.set(0, .58, 0), 2.3, 2.5, fade * (.45 + .28 * pulse));
        for(let i1 = 0; i1 < 2; i1++){
            art.ring(a1.set(0, .032 + i1 * .015, 0), (.95 + i1 * .17) * ease(t1 / .42), .036, .85 * fade);
        }
        for(let i1 = 0; i1 < 8; i1++){
            const phase = i1 * tau / 8, sign = heal && i1 % 2 ? -1 : 1;
            const length = ease((t1 - i1 * .034) / .91) * (heal ? 1 : fade);
            let width = 0;
            for(let j = 0; j <= 42; j++){
                const u = j / 42, v = u * length;
                const angle = phase + sign * (v * 5.8 + t1 * (heal ? 1.6 : .31));
                const radius = heal ? (.92 - .79 * v + .14 * sin(v * 9 - t1 * 3 + phase)) * fade : 1.13 - .7 * ease(v * 3) - .12 * rise + .075 * sin(16 * v + i1) + release * .34;
                polar(b, angle, radius, .047 + v * (heal ? 1.8 : 1.36 + .37 * sin(i1)) + release * (heal ? .35 : 0));
                const w = heal ? .016 + .009 * sin(7 * v + t1 * 5 + i1) : .093 * (1 - u) ** .75;
                if (j) {
                    art.tone(heal ? i1 % 2 ? 0xffca52 : 0x2afab5 : 0x743219);
                    art.beam(a1, b, width, w, fade);
                    art.tone(heal ? 0xfffbd0 : 0xffac39);
                    art.beam(a1, b, width * .35, w * .35, fade);
                    if (!heal && j % 6 === 0) {
                        polar(c1, angle + .15, radius + .22 * length, b.y + .16 * length);
                        art.triangle(a1, b, c1, fade);
                        art.beam(b, c1, .013, 0, fade);
                    }
                    if (j % 7 === 0) art.glint(b, .067, fade * length * (.52 + .48 * sin(i1 + j - t1 * 6)));
                }
                width = w;
                a1.copy(b);
            }
            art.glint(b, .14, fade * length);
        }
        if (heal) {
            art.tone(0xffefa9);
            const seal = fade * ease((t1 - .88) / .36);
            art.glint(a1.set(0, 1.84 + .35 * release, 0), .24 + .11 * pulse, seal);
            art.halo(a1, 1.2, 1.2, seal);
        }
    }
}

export{PowerArt as t,SpellEffects as spell,fieldSpells};