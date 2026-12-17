function ramp(t, a, b) {
    const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
}
function beat(t, a, b, c, d) {
    return ramp(t, a, b) * (1 - ramp(t, c, d));
}
function impact(root, t, seat, power) {
    const u = t - seat;
    if (u <= -.09 || u >= .135) return;
    const j = power * (beat(u, -.014, .012, .024, .061) - .28 * beat(u, -.09, -.043, -.026, .005) - .42 * beat(u, .041, .071, .079, .135));
    root.position.y += .025 * j;
    root.position.z += .032 * j;
    root.rotateX(-.064 * j);
    root.rotateZ(.073 * j);
}
export function handling(root, paw, base, weight, amount, phase, look, t, load, empty, seat) {
    paw.slide = paw.lift = paw.sweep = paw.turn = paw.flex = 0;
    if (!amount || !(look || load)) return;
    const small = base === 'pistol', short = small || base === 'smr' || base === 'pdw';
    const mass = Math.min(1, Math.max(0, (weight - .75) / .65));
    const check = look * amount * (1 - load);
    if (check) {
        const first = 1 - ramp(phase, .355, .535);
        const second = ramp(phase, .41, .56) * (1 - ramp(phase, .74, .91));
        const cross = beat(phase, .33, .445, .455, .58);
        const gather = beat(phase, .095, .26, .34, .48);
        const follow = beat(phase, .58, .68, .71, .83);
        const slip = beat(phase, .1, .28, .67, .87);
        const free = beat(phase, .08, .16, .185, .29) + beat(phase, .655, .744, .78, .884);
        const draw = small ? .72 : 1 - .19 * mass;
        root.position.x += check * (.046 * first + .012 * cross + .066 * second) * draw;
        root.position.y += check * (.052 * first + .023 * cross + .061 * second) * draw;
        root.position.z += check * (.103 + .048 * gather + .059 * follow - .026 * cross) * draw;
        root.rotateY(check * (.156 * first + .095 * second - .07 * cross) * draw);
        root.rotateX(check * (.053 * gather - .065 * follow + .096 * cross));
        root.rotateZ(check * ((small ? .19 : .255) * first - (small ? .39 : .52) * second + .063 * follow));
        paw.slide = check * slip * (small ? -.014 : short ? -.021 : -.049);
        paw.lift = check * ((small ? -.012 : -.028) * slip - .065 * free);
        paw.sweep = -check * ((small ? .024 : .007) * slip + .049 * free);
        paw.turn = check * (-.12 * slip - .35 * free - .06 * cross);
        paw.flex = check * (.62 * free + .33 * slip + .095 * follow);
    }
    if (load) {
        const k = amount * load;
        const pickup = beat(t, .035, .154 + mass * .055, .25, .45);
        const float = beat(t, .27, .437, .49, .675);
        const meet = beat(t, seat - .15, seat - .032, seat - .014, seat + .034);
        const catchBeat = beat(t, seat - .013, seat + .024, seat + .032, seat + .099);
        const rebound = beat(t, seat + .035, seat + .103, seat + .115, .964);
        const snap = beat(t, .83, .928, .93, 1);
        const swing = 4 * (paw.transfer ?? 0) * (1 - (paw.transfer ?? 0));
        const returning = t > seat;
        root.position.x += k * (.029 * pickup + .053 * float + .018 * meet - .011 * rebound);
        root.position.y += k * (.025 * pickup + .038 * float - .013 * meet + .021 * catchBeat - .008 * snap);
        root.position.z += k * (.034 * pickup + .031 * float - .019 * meet + .018 * catchBeat) * (1 - .39 * mass);
        root.rotateX(k * ((short ? .133 : .09) * pickup + .102 * float + .05 * meet - .062 * catchBeat + .025 * rebound));
        root.rotateY(k * (.08 * pickup + .065 * float - .05 * rebound));
        root.rotateZ(k * ((short ? -.214 : -.149) * pickup - .17 * float - .123 * meet + .102 * catchBeat - .066 * rebound + .04 * snap));
        impact(root, t, seat, k * (.8 + .34 * mass + (empty ? .15 : 0)));
        paw.slide = k * swing * (returning ? -.026 : .045);
        paw.sweep = -k * swing * (returning ? .062 : .049);
        paw.lift = k * swing * (returning ? empty ? .016 : -.009 : -.018);
        paw.turn = k * swing * (returning ? .19 : -.16);
        paw.flex = k * (.24 * beat(t, 0, .045, .062, .13) + .28 * beat(t, seat + .024, seat + .075, seat + .087, .931));
    }
}
export function fingers(paw, right, offset, open) {
    if (!right) {
        offset.x += paw.sweep ?? 0;
        offset.y += paw.lift ?? 0;
        offset.z += paw.slide ?? 0;
    }
    return open + (1 - open) * (right ? 0 : paw.flex ?? 0);
}
export function carryAccent(gear, s, look, u, reload) {
    if (look) {
        const turn = ramp(u, .365, .565);
        gear.rotation.z += look * (.21 - .57 * turn);
        gear.rotation.y += look * (.085 - .12 * turn);
        gear.position.x += look * (.034 - .078 * turn);
        gear.position.z -= look * .044 * beat(u, .32, .44, .47, .61);
    }
    if (reload && s.reloadT > 0 && s.slot.def.reload > 0) {
        const t = 1 - s.reloadT / s.slot.def.reload;
        const seat = s.slot.ammo ? .74 : .64;
        const present = beat(t, .02, .18, .29, .51), settle = beat(t, seat - .06, seat + .018, seat + .035, seat + .14);
        gear.rotation.x += reload * (.112 * present - .083 * settle);
        gear.rotation.z += reload * (.125 * present - .117 * settle);
        gear.position.y += reload * (.017 * present + .022 * settle);
        impact(gear, t, seat, .55 * reload);
    }
}
export function attention(head, s, look, u, reload) {
    if (!(look || reload) || s.vehicle || s.state !== 'alive' || s.holstered || s.slot.def.kind !== 'gun' || s.climbing || s.swimming) return;
    const turn = ramp(u, .32, .54);
    const amount = s.prone ? .28 : 1;
    head.rotateX(-amount * (look * (.26 + .073 * turn) + .169 * reload));
    head.rotateY(amount * (look * (.108 - .19 * turn) + .08 * reload));
    head.rotateZ(amount * (look * (.105 - .185 * turn) + .051 * reload));
}
