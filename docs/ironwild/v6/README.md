# Ironwild Motion development checkpoint

Open [the live duel](http://127.0.0.1:5298/ironwild.html?duel) with the local lab server running. Nothing deployed. All demonstrations are lab-only.

## Review path

- [Half-speed sparring](http://127.0.0.1:5298/ironwild.html?duel&combo=spar&view=Side&speed=0.5) runs a seeded 30-second exchange. Toggle Before V6 to compare the motion layer. Use the camera menu, step controls and orbit. [Classic](http://127.0.0.1:5298/ironwild.html?duel&classic) disables the new exchange layer.
- [Loaded overhead](http://127.0.0.1:5298/ironwild.html?duel&combo=charge&view=Side&speed=0.5), [leaping cut](http://127.0.0.1:5298/ironwild.html?duel&combo=leap&view=Side&speed=0.5), [backstep counter](http://127.0.0.1:5298/ironwild.html?duel&combo=backcut&view=Side&speed=0.5), [ridge](http://127.0.0.1:5298/ironwild.html?duel&combo=ridge&view=Footwork&speed=0.5). Inspect [sparring](spar11.jpg), [leap](leap11.jpg) and [slope](ridge11.jpg) stills.
- WASD moves. J chains, U reverses, I thrusts, O cuts overhead, Q feints, L holds a loaded overhead until release, H leaps from idle. K guards, F parries, B bashes and Space dodges. Pausing clears the held load. Additional motions preserve normal attack timing and damage. Hits, breaks, blocks, parries, misses, evades and rail rebounds have separate recovery curves. Sampled blade sweeps position effects on combat events. They do not guarantee continuous solid collision or change authoritative damage.
- [Arsenal](http://127.0.0.1:5298/ironwild.html?arsenal&cast=otter&weapon=longsword&action=half) previews eight species and eight loadouts. Try half-sword, pommel and the [rabbit draw](http://127.0.0.1:5298/ironwild.html?arsenal&cast=rabbit&weapon=sabre&action=draw). See [handling](../v7/handlingSide.jpg) and [hands](../v7/handlingHands.jpg). Spear, paired daggers and unarmed are preview studies. The hip draw lacks a modeled scabbard.
- [Bow recovery](http://127.0.0.1:5298/ironwild.html?v=3&sequence=Bow%20recovery&view=Wrists), [reloads](http://127.0.0.1:5298/ironwild.html?v=3&sequence=Reload%20study&view=Wrists) and [free control](http://127.0.0.1:5298/ironwild.html?v=3&sequence=Free%20control&weapon=bow&view=Shoulder) cover ranged handling. Z/F lean, V changes camera shoulder and B lowers the drawn bow. Rapid re-nocking can compress the reach.
- [Formation practice](http://127.0.0.1:5298/ironwild.html?crowd=100) supports 1, 8, 32, 64 and 100 visible fighters. Compare overview and front row. Toggle distance sampling. A single visible character still has a hidden simulation partner.

## Evidence and limits

See [full tests](full-tests.txt), [repeat](retest.txt), [inventory](validation/inventory.json), [drills](validation/after-drills.json), [transitions](validation/after-matrix.json), [species](validation/after-species.json) and [earlier browser probes](validation/README.md). The [later touch check](validation/retest/webgl-touch-reverse.jpg) shows the prompt moved below the feet. The new slope test checks planted boot origins within −1 to +3 cm on the scripted ridge. The two-client TCP loopback compares damage, positions, phases and stamina for 600 ticks and rejects eight invalid inputs including injected damage. Real match reconciliation, physical mobile devices and sustained touch combinations remain open.

[CPU pose medians](validation/cpu.json) in milliseconds from the first full run compare the saved pre-V5 baseline with this checkpoint. They exclude rendering and most gameplay. One fighter uses the otter pose and grip path.

| Fighters | Baseline | Current |
|---:|---:|---:|
|1|0.201|0.181|
|8|2.260|1.094|
|32|6.270|4.840|
|64|9.168|7.941|
|100|16.280|14.406|

At 100 the CPU p95 increased from 21.754 to 22.164 ms. Short headless browser meter readings [before](crowd.txt) and [after](crowd-after.txt) skipping invisible warm-up poses still show a slow overview. Measurements can vary with concurrent tests. Prioritize batching distant rigid parts, pooling drill resets and profiling on hardware.

The automated passes do not certify the requested visual standard. Outstanding work includes frame review of all pairings, sustained weapon locks, rolls, gameplay wall response, weapon-specific finishers beyond the current six, facial acting and visual sign-off. Keep the lab isolated until approval.

To reproduce in PowerShell with the original comparison tree at tmp/iwbaseline and local dependencies installed, use the following commands. The zip overlays this workspace and requires its existing engine and assets.

~~~powershell
$env:IW_AUDIT="after"
$env:IW_BENCH="1"
$env:IW_REPORT_DIR="docs/ironwild/v6/validation/"
node node_modules/vitest/vitest.mjs run tests/ironwild ironwildLatency actorSnapshot footPlacement stairAscent arenaPractice arenaCombo arenaEvade --maxWorkers=3
~~~
