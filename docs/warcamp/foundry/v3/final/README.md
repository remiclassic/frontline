# Mech Foundry · Final local comparison

[Review the captures](index.html) · [Compare CPU, GPU, frame times and p95](timing.md) · [Check the clearance margins](clearance.md)

The main frame pacing comparison used 6,912 intervals with GPU timing disabled. A separate 5,760 intervals with queries enabled provided GPU medians. These figures cover two views per renderer and equal samples per version. Results vary with actor poses, machine load and camera. They do not establish a general V3 speedup.

On desktop WebGPU, V3 improved the front median by 0.065 ms and increased the street median by 0.175 ms in the main test. On desktop WebGL2 the V3 medians rose by 0.248 ms front and 0.298 ms street, while p95 improved by 0.87 ms front and 0.08 ms street. Both WebGL2 median differences reversed in the separate timer session. That session also had large stalls, including a 59.74 ms V2 street p95 and a 38.49 ms V3 front p95. All are included in the raw data.

All 13 tests and the TypeScript check passed. Each stock frame passed both roles across 121 samples per role. The narrowest measured margin was 0.139 m beyond the Siege front-post guard. This margin is relative to the assertion threshold, not the absolute distance to a post.


With matching mobile detail, V3 took 0.048 ms longer at the front and 0.103 ms less on the street. Median draw counts dropped by four in all six main comparisons. The GPU timer showed a higher V3 front median on WebGPU and emulated touch, and a lower V3 median in the other four cases.

## What was verified

- All three local station visits opened the Foundry, switched between Yard, Assembly and Stride Trials, returned to the yard at night and released the walker and camera offset on close. Keyboard entry and exit were simulated. Physical mobile hardware and multiplayer were outside this check.
- [24 in-game captures](index.html) show the front, street, station cameras and nighttime lighting. Both mechs are present in the yard. The Assembly and Trials lenses follow the personal mech in its selected role. I saw no missing roofs, hoists, cables or mech limbs in the sampled views. In the front view the Foundry timber and paving carry less purple, and in the street view the hoist remains visible between the red standards. The low preset has a softer image and simpler shadows. Its narrower station panel leaves less space beneath the camera buttons. The street camera crops the trial walker at the right edge on both builds.
- These are visual spot checks with moving actors. No visual quality reductions or gameplay edits were made for the measurements. V2 and V3 intentionally differ in geometry and materials. The gallery compares their static batches in a shared environment.
- Desktop and close mobile views used 38,996 static Foundry triangles in V2 and 37,168 in V3. At the mobile front camera both used medium detail, 27,042 and 25,942 respectively. An earlier mobile transition arrived with unequal detail tiers and is reported separately in the [method](method.md).

## Evidence

[Timing tables](timing.md) · [Summary CSV](summary.csv) · [Individual blocks](blocks.csv) · [Clearance margins](clearance.md) · [Test log](tests.txt) · [Protocol and raw runs](method.md)

