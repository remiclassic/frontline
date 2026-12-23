# Frontline environment review

[Open the 44 comparisons](index.html) · [Warcamp](index.html#warcamp) · [Pilgrim Market](index.html#market) · [Gameplay measurements](gameplay.md)

The gallery pairs the 32 supplied landscape panels with their in-engine cameras. Four panels are different locations in Green Valley. The gallery also covers the Warcamp, the other four registered maps, four additional environments and three detail views. In total it covers all 33 registered maps, including the separate infantry and mech arenas. Views without a dedicated panel use a related image labeled **Shared style reference**.

## Reading the comparisons

The original frames come from the existing [world-detail archive](../world-detail/index.html). **Split view** starts with the immediately preceding version. The Warcamp arrival and Pilgrim Market approach have fresh, matched High baselines from a snapshot taken before editing. The other split comparisons use the prior detail pass. Where an earlier original is unavailable, the gallery labels the previous build explicitly. The concept frame shows the supplied artwork in its original proportions. Click any panel to enlarge it.

The Warcamp uses the live third-person arrival camera, its original HUD, and a clear golden hour at 17.65 on the game clock. The character is the starter avatar. Equipment, progression and NPC movement differ from the illustration. The landscape views use the running game's review cameras at 08:00, fixed weather per location and five simulation steps. Both presets disable automatic scaling for repeatability. The Low camera uses the game's touch path on desktop Chrome. It cannot establish frame rate, thermal behavior, controls or memory reliability on a physical phone.

## Visual and technical decisions

- The old Warcamp avenue combined uneven rows with many small loose stones. The new pavement fits each end cut, bevels each block and uses the same geometry for boot contact and wet footprints. The road remains a level navigation surface.
- The gate and seated limestone foxes share a scenery batch. The gate assembly measures 5,142 triangles nearby, 4,866 at medium distance and 4,430 in the distance. Main construction and heraldry survive the distance cuts. The shops, displays, cart and signs are scenery. Service points retain their established locations.
- Light and dark faces use restrained vertex colors. Muted stone, shaded timber, painted cloth, brass, lacquer and leaf ramps share the same materials. The repeating 512 × 512 pavement tile packs two slope channels, tone and height. There is no new photographic texture layer.
- A clear sky and a cool indirect light separate the shaded Warcamp entrance from the sun. The day cycle remains active during normal play. The industrial, volcanic and canal adjustments preserve regional weather. Overcast fog was restored after the first settings failed the atmospheric depth check.
- Thin fittings drop out before structural beams. District bounds use the nearest box face with a small transition band. Tree sectors and the nearby plant buffers are reused. Low uses thin local clumps, shorter distance bands and a smaller share of plants while keeping the major silhouettes. The existing automatic quality and internal resolution options remain available in play.
- Existing routes set the composition. Large clearings, factory aprons, transit lanes and arena landing pads are more open than the concept art. The gallery shows both this difference and the reduced density of Low vegetation.

## Pilot checks

[Raw pilot readings](pilots.json) include median, 95th and 99th percentiles in that order for CPU frame work, browser frame interval and available GPU samples. Studio pilots used a fixed view and a live clock. Arrival pilots used the live game at 2043 × 770 with desktop controls on both presets. These short exploratory runs varied with machine load. The [active gameplay report](gameplay.md) is the separate performance check.

| Pilot | Before p95 interval | Pilot p95 interval | Before median triangles | Pilot median triangles |
| --- | ---: | ---: | ---: | ---: |
| Live arrival, WebGPU High | 9.8 ms | 11.5 ms | 1,308,928 | 1,269,096 |
| Live arrival, WebGL 2 Low | 6.4 ms | 7.4 ms | 600,539 | 578,215 |
| Market, WebGPU High | 5.3 ms | 5.5 ms | 1,200,944 | 1,193,589 |
| Market, WebGL 2 Low | 4.6 ms | 4.8 ms | 913,809 | 915,816 |

An earlier Market WebGPU check hit 16.5 ms at p95. The longer repeat measured 5.4 ms. Both samples are retained. Studio counts vary when a shadow map refresh falls inside the sampled frame.

## Captured scene review

Each numeric cell is **draws / submitted triangles** for one captured frame, including any active passes. The 43 landscape views together went from 7,780 draws and 29,747,378 triangles to 7,780 draws and 29,921,841 triangles on High. That is a 0.59% increase in submitted geometry. Each view runs separately. The archive used WebGL 2 High and the new captures use WebGPU High. The same-renderer checks for Warcamp and Market are recorded in [prior High](prior-high.json) and [prior Low](prior-low.json).

[High capture data](high.json) · [Low capture data](low.json) · [Camera list](views.js)

| View | Prior High | Current High | Touch Low | Review |
| --- | ---: | ---: | ---: | --- |
| [The Warcamp · Golden Crown](index.html#warcamp) | 886 / 1,307,390 | 886 / 1,269,002 | 285 / 583,932 | The taller gate, twin fox statues and two banner brackets frame the arrival. NPC positions vary between frames. The live HUD covers part of the right banner. |
| [Green Valley · Market street](index.html#street) | 231 / 925,969 | 231 / 936,163 | 145 / 486,272 | Layered timber fronts, colored shutters and the clock frame a clear street. The paving narrows at the well. |
| [Green Valley · Pasture](index.html#woods) | 207 / 829,548 | 207 / 835,858 | 121 / 309,674 | Agricultural clearings remain large. The thinner Low grass leaves a much more open foreground. |
| [Dust Basin · Trading post](index.html#dust) | 152 / 549,735 | 152 / 556,599 | 95 / 312,818 | Warm stone courses and sparse yellow planting lead toward the tall lantern. The plaza remains open for movement. |
| [Frostline · Village square](index.html#snow) | 170 / 775,139 | 170 / 784,593 | 109 / 424,486 | White roof edges and dark timber stay distinct against the winter sky. Snow softens the paving. |
| [Green Valley · Field hospital](index.html#camp) | 244 / 614,826 | 244 / 618,608 | 94 / 191,620 | Cloth strips and red standards mark the open tents. The existing supply cases still occupy the foreground. |
| [Broken Coast · Tropical coast](index.html#coast) | 178 / 886,447 | 178 / 889,699 | 106 / 472,669 | Marine colors distinguish the clock and roofline. The town is set back from the water in this camera. |
| [Emerald Jungle · Sunbird shrine](index.html#jungle) | 143 / 837,335 | 143 / 838,011 | 68 / 338,142 | The gold and jade bird remains visible through the trees. The path and stair clearance are unchanged. |
| [Iron District · Factory road](index.html#iron) | 175 / 880,164 | 175 / 874,562 | 105 / 399,211 | Steel roof vents and the rail bed break up the factory wall. Haze still separates the far shed. |
| [Oakheart Keep · Temperate farmland](index.html#castle) | 241 / 1,237,234 | 241 / 1,256,976 | 159 / 714,879 | The red canopy and separate arch stones frame the gate without narrowing the entrance. |
| [Briarwood Cut · Autumn grove](index.html#autumn) | 201 / 883,605 | 201 / 884,137 | 119 / 376,551 | Forks and irregular crown edges separate overlapping trees. The leaf layer is much sparser on Low. |
| [Green Valley · Footbridge](index.html#bridge) | 174 / 691,931 | 174 / 699,067 | 101 / 323,698 | Warm tower lights, dark beams and a clear footbridge remain visible from both banks. |
| [Alpine Divide · High mountains](index.html#alpine) | 152 / 450,303 | 152 / 451,055 | 83 / 204,358 | The high pasture and cableway stay open. This distant view shows less joinery than the village close-ups. |
| [Sunspire · Riviera port](index.html#sunspire) | 139 / 546,004 | 139 / 551,284 | 47 / 331,462 | The compass dial, tile caps and outlined stone arch stand out from the pale arena walls. |
| [Mediterranean Coast · Breakwater](index.html#harbour) | 145 / 521,619 | 145 / 531,992 | 92 / 312,232 | Light pier caps and maritime heraldry separate this port from Shattered Coast. The loading deck stays open. |
| [Kingsfall Citadel · Pilgrim Market](index.html#market) | 295 / 1,603,459 | 295 / 1,609,437 | 184 / 897,945 | Red and green guild signs flank the cobbled approach. A narrow reflection remains along each wheel track. |
| [Capital District · Capital city](index.html#capital) | 131 / 544,433 | 131 / 546,743 | 81 / 241,456 | The front galleries repeat the dome colors. The game preserves the wide central lawn. |
| [Emberfall · Volcanic caldera](index.html#emberfall) | 144 / 379,171 | 145 / 379,607 | 94 / 220,446 | The lava stays distinct from the ash sky. Lit basalt vents frame the approach. |
| [Reactor Zone · Abandoned industrial](index.html#reactor) | 204 / 506,470 | 204 / 507,040 | 131 / 263,791 | Four raised braces, cyan glass and stepped copper rings make the armillary visible above the grass. |
| [Frostwatch Citadel · Snowy mountains](index.html#frostwatch) | 172 / 1,159,914 | 172 / 1,168,309 | 121 / 668,054 | White and blue towers frame the floating clock. Snow keeps the distant treeline soft. |
| [Sunstone Fortress · Desert](index.html#sunstone) | 176 / 998,455 | 176 / 995,303 | 119 / 648,836 | The gates keep their gold sun and warm light. Dry shoulders remain distinct from the central avenue. |
| [Ironwood Valley · Forest and farmland](index.html#ironwood) | 321 / 856,074 | 320 / 852,275 | 234 / 464,866 | Brass rings read against a pale forest basin. The foreground trees frame the existing machinery. |
| [Shattered Coast · Tidal inlets](index.html#shattered) | 189 / 588,327 | 189 / 591,711 | 140 / 402,591 | Timber decking, red pennants and crane cabs give the working pier a different silhouette from Harbour. |
| [Twinfang Canyon · Red sandstone gorge](index.html#twinfang) | 139 / 486,271 | 139 / 482,775 | 78 / 237,873 | The canyon towers and suspended cloth stay readable in the long light. The road remains clear beneath them. |
| [Frostbite Pass · Station in snow](index.html#frostbite) | 173 / 494,279 | 173 / 492,249 | 120 / 289,970 | Blue eaves, snow guards and short icicles break up the roof edge while keeping the platform open. |
| [Ashwick City · Canal district](index.html#ashwick) | 144 / 602,455 | 144 / 626,667 | 86 / 304,058 | The stepped gables and hanging flags frame the waterway. This view has the largest relative increase in High geometry. |
| [Blackhammer Works · Foundry yards](index.html#blackhammer) | 135 / 402,060 | 135 / 404,376 | 81 / 224,603 | Glowing furnace grilles and traveling cabs make the hoist more legible against the smoke. |
| [The Hollowlands · Old-growth basin](index.html#hollowlands) | 238 / 686,033 | 238 / 687,435 | 137 / 286,925 | The ancient tree keeps its double trunk and wide crown above the mist. Small details stay subordinate to the silhouette. |
| [Ravenspike Trenches · Churned woodland](index.html#ravenspike) | 156 / 668,559 | 156 / 668,665 | 87 / 299,466 | The chapel rose window remains visible through a cooler veil of mist above the trenches. |
| [Greywatch Heights · Mountain fortresses](index.html#greywatch) | 176 / 743,264 | 176 / 748,966 | 109 / 355,907 | The horned watchtower stays visible between layered conifers. A second tower remains visible through low cloud. |
| [Mourning Bells · Brick canal district](index.html#mourning) | 129 / 645,672 | 129 / 652,536 | 87 / 344,007 | Dark gables and warm clocks show through rain. The Low view still has a pronounced bank of fog. |
| [Titan’s Reach · Alpine foundries](index.html#titans-reach) | 380 / 608,209 | 380 / 606,221 | 301 / 369,315 | The new ore return spans the two northern sheds, above the travel lane. Each shed owns its trestle. |
| [Bellgarden · Mountain temple](index.html#bellgarden) | 165 / 535,515 | 165 / 543,915 | 64 / 297,636 | Lotus reliefs, gold knots and red and jade trim remain clear on the bell pavilion. |
| [Dreadmarsh · Moorings](index.html#wetland) | 192 / 779,025 | 192 / 781,019 | 112 / 316,536 | The swamp retains intentionally thick fog. The wide Low view loses some distant moorings in the haze. |
| [Rimeworks · Glacial dockyard](index.html#rimeworks) | 159 / 366,690 | 159 / 374,678 | 46 / 213,899 | Pulley wheels, collars and deck markings mark the hoist. Open landing spaces are preserved. |
| [The Brassworks · Autumn forge](index.html#brassworks) | 113 / 378,563 | 113 / 378,563 | 70 / 212,242 | Warm girders, the wheel and chimney caps remain distinct in the industrial yard. |
| [Starfrost Pass · Alpine observatory](index.html#starfrost) | 103 / 323,900 | 103 / 323,900 | 59 / 170,640 | Cold blue structures frame the astronomical instrument against the snowy valley. |
| [The Shatterpeaks · Mountain shrine](index.html#shatterpeaks) | 107 / 271,532 | 107 / 270,236 | 60 / 150,012 | The small shrine remains the focus on the summit. The steep cliff silhouettes are intact. |
| [Frostfall · Lantern Yard](index.html#frostfall) | 202 / 1,000,080 | 202 / 1,000,080 | 123 / 648,184 | The hanging street clock remains visible through snow. The scene uses the original scenario map definition. |
| [Ember Pass · High pass](index.html#ember-pass) | 131 / 427,466 | 131 / 428,814 | 80 / 245,235 | The high winter valley is seen through a broad layer of mist. Distant details are deliberately sparse. |
| [Big Valley · Windmill farm](index.html#big-valley) | 116 / 362,252 | 116 / 362,788 | 76 / 178,501 | The windmill and farmhouse define the field edge. Distant field cover thins noticeably on Low. |
| [Kingsfall Citadel · Market stalls](index.html#stalls) | 290 / 1,433,960 | 290 / 1,448,794 | 175 / 785,929 | A closer view of the guild signs, shop goods and paving where the two approach lanes meet. |
| [Bellgarden · Under the bell](index.html#courtyard) | 178 / 587,909 | 178 / 596,309 | 73 / 338,378 | The low angle shows the new brass and jade work on the gate posts and eaves. |
| [Green Valley · Mill bank](index.html#sawmill) | 170 / 677,522 | 170 / 683,826 | 95 / 320,339 | The water wheel and bridge remain separated by open water, with the mill roof clear of the treeline. |

## Reproduction and coverage

Run `node tools/realm-capture.mjs` from the project with the installed dependencies and Chrome. Pass individual scene IDs and an optional `--tier=low` or `--tier=high` to capture selected views. A Vite preview hook allows the studio to resolve the scenario-only Frostfall map. This hook leaves the shipped map selector unchanged. The harness checks the selected world, renderer, quality, touch state, nonempty geometry and browser errors for each shot.

Run `node tools/realm-proof.mjs` to verify all four frames per entry, check the touch and desktop metadata and rebuild the [Warcamp pair](pair-warcamp.jpg) and [Pilgrim Market pair](pair-market.jpg). Both pairs use the same High renderer and starting camera for each side.

The focused suite passed 579 tests in 54 files. Coverage includes paver support, movement, location access, navigation, destructible shells, vegetation distance changes, terrain, landmark budgets, weather, arenas and map loading. TypeScript checking and a production compilation in memory passed. The gallery was checked at 1440 and 390 CSS pixels, including image loading, scene selection, enlargement and the split control.
