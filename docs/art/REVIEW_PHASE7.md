# Phase 7 visual review checkpoint

**Current build** — [Continuous improvement log, comparisons and measured budgets](PHASE7_LOG.md).
Woodland characters are now the default. Use `play.html?classic` for the earlier infantry models.
The following checkpoints describe the earlier opt-in build and its measurements.

All pictures are real renders captured from the running build (WebGPU, Intel Gen-12LP integrated graphics) through
the dev server's screenshot hook. None is painted over or retouched. Concept references are in `docs/art/concepts/`.

## What to look at

| Sheet | Shows |
|---|---|
| `review/p7-sheet-turnaround.jpg` | Hawthorn front, three-quarter, side, rear (studio light) |
| `review/p7-fox-face.jpg` | Head construction: brow, almond amber eyes, cheek fur, white mask, muzzle, nose, ears |
| `review/p7-fox-battlefield.jpg`, `review/p7-fox-sunset-walk.jpg` | Same model in daylight and sunset battlefield light |
| `review/p7-sheet-poses.jpg` | Real rig poses: sprint, fire, crouch, prone, downed, victory |
| `review/p7-sheet-lod.jpg` | LOD0, LOD1, LOD2 and wireframe |
| `review/p7-sheet-factions.jpg` | One model in all six faction cultures (cloth recoloured, ids unchanged) |
| `review/p7-game-firstperson.jpg` | First-person fox arm in a live battle |
| `review/p7-sheet-ingame.jpg` | Foxes in a live Green Valley battle with the woodland pines, grass and lighting |

## Measured budgets (from the geometry, not estimated)

| Level | Triangles | Parts | Budget (art bible §16) |
|---|---|---|---|
| LOD0 hero (0–25 m) | 3,568 | 19 | 2,500–4,500 ✓ |
| LOD1 near (25 m – rig range) | 1,392 | 18 (eyelids hidden) | ≤ 1,400 ✓ |
| LOD2 far (rig range – draw range) | 273 static; 4-part swing model in game | 1 / 4 | ≤ 300 ✓ |

All parts use the one shared vertex-coloured material and go through the existing actor batch, so a character adds
no draw calls of its own. The self-test (19/19 on WebGPU in both modes) reports for Green Valley, 12 v 12:
252 draw calls / 571k triangles in the 0.6 look, 263 draw calls / 929k triangles with `?woodland`. The extra
triangles are mostly the new pines (about 200 triangles each against about 60). **No frame rate was measured**:
the browser pane used for these captures runs hidden, so its frame timing means nothing.

## Known weaknesses (my own review)

- The upper body is still fairly blocky next to the head; the jerkin and sleeves could take another pass of shaping.
- The cape reads well from the back and three-quarter view but is thin from the side.
- The victory pose holds the weapon straight overhead; it reads, but is stiff.
- The first-person view still uses the 0.6 weapons (equipment restyle is a later step).
- The environment slice only replaces pines, rocks and grass and warms the light. Terrain colours, buildings,
  banners and props are still 0.6.
- Every soldier is Hawthorn for now; species per class arrive with the roster after approval.

## How to see it yourself

- `npm run dev`, then open `http://localhost:5173/showcase.html` (add `?faction=mdp` etc., `?light=battle`).
  Drag to orbit, wheel to zoom; buttons switch view, pose, light, LOD and wireframe.
- `http://localhost:5173/play.html?woodland` for the live game with the woodland look.

---

## Phase 7B — fox refinement checkpoint (against the master reference)

Hawthorn was rebuilt to match `docs/art/concepts/character_master_reference.webp`. All images in
`docs/art/review/p7b/` are real-time captures from the dev build (showcase on WebGPU, plus one in-game capture); none
are concept art.

| File | What it shows |
|---|---|
| `p7b-compare-hero.jpg` | Reference hero pose beside the render at about the same scale and three-quarter angle |
| `p7b-compare-turnaround.jpg` | Reference turnaround row above render front / side / rear |
| `p7b-sheet-checkpoint.jpg` | The nine requested views (front, side, rear, three-quarter, face, equipment pose, battlefield light, first person, wireframe) plus victory, LOD1, LOD2 |
| `p7b-fox-*.jpg` | Each view at full size; `p7b-fox-ingame*.jpg` are squadmates in a live Green Valley match with `?woodland`; `p7b-fox-rifle.jpg` the rifle close-up; `p7b-fox-sprint.jpg` the cape at a sprint |

What changed:
- **Body and clothing:** crimson tunic with a defined waist; open olive leather vest with buckled straps; red cowl over
  white chest fur; angular two-plate steel pauldrons; wide belt with a gold buckle and ochre pouches; olive kilt that
  swings with each thigh; ochre knee plates; tall boots with an ochre cuff, gold bands and toe cap; full-length dark
  vambraces with ochre bands; dark gloves; olive pack and bedroll.
- **Cape:** ankle length, double-sided with real thickness, angular folds. It is slung from the right shoulder, with a
  drape over the shoulder joining it to the cowl, and hangs down the right half of the back, flaring past the right hip.
  The pack, back pouches and tail stay visible on the left, as in the reference rear view. The hem is lowest at the
  outer corner. It swings out when the fox turns and brushes with the stride. At a sprint it trails at most about 25°
  beyond its rest slope, with the lower panel bending, measured in world terms; before this fix a sprinting soldier's
  cape could lift to horizontal.
- **Rifle:** a wooden full stock running almost to the muzzle, dark steel receiver with a bolt handle, a telescopic
  sight on two mounts, brass bands and a leather sling. It is grip-centred like the old carbine, with the fore-end and
  muzzle in the same places, so poses, IK and muzzle flashes are unchanged. This is Hawthorn's third-person model; the
  first-person view still draws the player's equipped weapon.
- **Head:** ears 30% taller; eyelids rest slightly lowered for the reference's steady look.
- **Victory pose:** chest out, chin up, carbine upright at the shoulder, left fist on the hip, tail raised. This
  replaces the old weapon-overhead pump.
- **Colour rule:** crimson is Hawthorn's signature and no longer changes with faction. The faction shows on a shoulder
  patch. The full faction uniform is optional (`uniform` flag).
- **Faction palette:** updated to the approved table.
- **Other models:** the first-person arms, the mid-distance swing model and the LOD2 far model were recoloured to the
  same build.

Measured: LOD0 3,732 triangles (19 parts), LOD1 1,553, LOD2 273. Budget notes are in ART_DIRECTION §16.

Checks run on this build:
- `npm run check`: tsc clean, 346/346 tests, build OK.
- `play.html?selftest&woodland`: 19/19 on WebGPU and 19/19 on **WebGL 2** (`&webgl`).
- WebGL 2 Green Valley: 204 draw calls / 922k triangles. That number is environment-dominated; vegetation LOD work is
  still to do.
- Not measured: frame rate, real phones.

Known gaps against the reference:
- The muzzle underside reads grey under the studio key light. The reference's white muzzle is brighter.
- From the side, the cape's lower panel still reads as a flat board seen edge-on.
- The far model (LOD2) shows the cape on the right shoulder, but its rifle is a plain bar.
- The kilt is a skirt ring, not separate tassets.

---

## Phase 7B — the other five signature characters (second checkpoint)

After the fox was approved, the badger, rabbit, otter, stag and owl were built on Hawthorn's construction. Images
are in `docs/art/review/p7c/`; all are real-time captures from the dev build.

| File | What it shows |
|---|---|
| `p7c-compare-roster.jpg` | Reference roster above the render line-up at a similar three-quarter angle |
| `p7c-sheet-characters.jpg` | Each new character: front, three-quarter, side, rear, face, victory |
| `p7c-lineup-*.jpg` | All six: front, three-quarter, rear, victory, battlefield light, LOD1, LOD2 (mid-range model) |
| `p7c-<character>-*.jpg` | Each view at full size |
| `p7c-fp-*.jpg` | First-person arms as badger, rabbit, owl and stag: the sleeve follows the player's class |
| `p7c-ingame-classchange.jpg` | In a live match, a soldier who switched to Engineer re-dressed as the otter |

How they are built:
- **Shared body:** one construction (tunic, vest, belt and pouches, kilt, boots, pack, cape) built in each character's
  signature colour and fur.
- **Per species:** a lofted head, eyes and eyelids, ears, tail and class equipment.
  - Badger: two grenades.
  - Rabbit: a medic satchel with a **green** cross. The red cross is a protected emblem, so it is not used.
  - Otter: a wrench and a screwdriver.
  - Stag: an ammunition can and a bandolier.
  - Owl: binoculars.
- **Owl:** wears a hood and a full two-shoulder cloak.
- **Shoulders:** only the fox keeps the steel pauldrons. The others have signature-colour sleeve caps, as in the
  reference. All carry the faction shoulder patch.
- **In game (`?woodland`):** each class plays its character. That covers the hero rig, the near/far switch, the
  mid-range model and the first-person sleeves. A soldier who changes class is rebuilt as the new character.
- **Scouts and vehicle crew** keep the 0.6 soldier until the squirrel and beaver are built. In first person they
  show the fox's arms.
- **Showcase:** a character picker, a line-up mode, a faction switch and the full-uniform switch.

Budgets: see the table in ART_DIRECTION §16. The stag is the one exception, because of its antlers.
`tests/characters.test.ts` builds every character and fails if one exceeds its ceiling.

Checks run:
- `npm run check`: tsc clean, 355/355 tests (9 new), build OK.
- `play.html?selftest&woodland`: 19/19 on WebGPU and on WebGL 2.
- Not measured: frame rate, real phones.

Known gaps against the reference:
- The reference heads are larger relative to the body (about 1 : 4.5). Ours are about 1 : 5.5, as the art bible
  set for the fox.
- In the reference every character wears a loose scarf in the signature colour. Ours have the fox's tighter cowl.
- Everyone carries Hawthorn's scoped rifle in third person. Per-class weapon models have not been built.
- The badger's tail, under the cape, is barely visible. Fine at range; noted for the close-up camera.
- The far models use simplified heads: ears as two triangles, a single-fork antler, a closed hood.

---

## Phase 7B: environment performance and showcase presets

### Vegetation levels of detail (§9)

The reviewer flagged that the woodland pines raised Green Valley from about 571k to 929k triangles. Trees and
ground cover now switch level of detail per instance with distance. The design and the distances are in
ART_DIRECTION §11; the code is `src/render/VegLod.ts`.

**How it was measured:**
- Green Valley, woodland, WebGPU, 1280 × 960 in the dev browser pane, dynamic resolution off.
- Three fixed camera poses, the same for every run: `src/dev/vegmeasure.js` and the dev-only `__game.fixedCam`.
- "Off" forces every instance to full detail.
- "Triangles drawn" is everything the renderer drew in the frame, shadow pass included.
- "Vegetation in range" counts the vegetation the distance culler left on, before view culling.

| Quality | Spot | Draw calls (off → on) | Triangles drawn (off → on) | Vegetation in range (off → on) |
|---|---|---|---|---|
| High | village | 118 → 127 | 568k → 228k | 972k → 198k |
| High | forest edge | 64 → 81 | 235k → 143k | 897k → 198k |
| High | overlook | 117 → 128 | 598k → 182k | 893k → 188k |
| Ultra | village | 145 → 129 | 773k → 234k | 972k → 212k |
| Medium | village | 93 → 93 | 467k → 196k | 779k → 157k |
| Low | village | 81 → 83 | 419k → 180k | 775k → 152k |
| High, WebGL 2 | village | 118 → 122 | 566k → 220k | — |

- **Original non-woodland look, high, same spots:** 322k / 207k / 247k triangles drawn. The woodland look with
  levels of detail now draws fewer triangles than the original look.
- **Draw calls:** up by about 0–17 per frame, because each sector now has a mesh per level.
- **Self-test valley figure:** 376k triangles (WebGPU), down from 922k (WebGL 2) at the last checkpoint. The scene is
  not identical, so this is indicative only.
- **CPU cost:** a forced re-sort of all 9,825 vegetation instances takes 0.6 ms on average and 1.1 ms at most. In
  play it runs only after 4 m of movement, and sectors that stay at one level are skipped.
- **Not measured:** frame rate, GPU time, real phones. The touch-device distances were tested in a unit test only.

**Visual check:**
- `p7d-veg-compare.jpg` shows each spot with everything at full detail beside the levels of detail.
- The first attempt drew the distant pines as fat, bright cones. They are now narrower and darker. At the overlook
  the far tree line still reads a little blockier than at full detail.
- Grass past 28 m is thinner. In these shots it is hard to tell apart.

**Not done from §9:**
- Spatial culling beyond the existing 160 m sectors.
- A separate shadow LOD. The distant level casts no shadow, which covers most of it.

### Showcase (§7)

- **Framing presets:** front, three-quarter, side, rear, portrait, full body and face, fitted to each character's
  height (the stag's antlers, the rabbit's ears).
- **Animation speed:** pause, ¼×, ½×, 1×, 2×.
- **`__show.shootAll(prefix)`** captures every framing of the character on show.
- **Sheet:** `p7d-showcase-presets.jpg` covers all six characters.
- **Not added from §7:** species, class and equipment as separate choices. That needs the customisation work in §8.

### Checks

- `npm run check`: 359/359 tests (4 new vegetation tests), build OK.
- `play.html?selftest&woodland`: 19/19 on WebGPU and on WebGL 2. The original look (`?selftest`) is 19/19 on
  WebGPU.
- **Console:** during the measurement runs, a WebGPU message about a destroyed shadow texture appeared once. It
  showed up while switching quality presets in quick succession, which resizes the shadow map. I have not traced
  whether it predates this work.

---

## Phase 7B: Acorn and Timber, completing the roster of eight

Images are in `docs/art/review/p7e/`; all are real-time captures.

| File | What it shows |
|---|---|
| `p7e-lineup-eight.jpg` | All eight characters, studio and battlefield light |
| `p7e-lineup-*.jpg` | Line-up front, three-quarter, side, rear, victory, LOD1, LOD2, a Blackthorn patch, the full Blackthorn uniform |
| `p7e-sheet-squirrel-beaver.jpg` | Both new characters: four turnaround views, portrait, face, victory, sprint, LOD1, LOD2 |
| `p7e-fp-squirrel.jpg`, `p7e-fp-beaver.jpg` | First-person arms: teal sleeve; rust sleeve with a tan work glove |
| `p7e-ingame-*.jpg` | A live 12 v 12 battle |

**What was built:**
- **Shared-body options**, so species differ beyond head and tail (`Look7` in Fox.ts): cape length, pack size, and
  kit colours (vest, gloves, trousers, kilt).
- **Tail pose per species:** an offset to each segment's resting pitch. The rig's sway, stride and speed lift are
  kept.
- **Simpler distant tails:** each character can supply its own for the mid-range model.
- **Classes:** `scout` and `crewman` now play their characters. No class falls back to the 0.6 soldier in the
  woodland look any more.

**Iterations:**
- **Acorn's tail:** first sat inside the pack and cape, then read as a second pack. It now sweeps back clear of the
  pack and rises behind the shoulders in a curl with a cream tip.
- **Acorn's colouring:** with ruddy fur and a white jaw he read as a second fox. He is now tawny grey-brown, with
  cream only on the throat and round the eyes.
- **Timber's mid-detail model:** came out at 1,589 triangles. It is now 1,557, after simpler goggles and teeth and
  one chest panel instead of two pockets at that level.

**Budgets:**

| Character | LOD0 | LOD1 | LOD2 |
|---|---|---|---|
| Acorn | 3,592 | 1,517 | 300 |
| Timber | 3,740 | 1,557 | 299 |

`tests/characters.test.ts` holds all eight to their ceilings.

**Checks:**
- `npm run check`: 361/361 tests, build OK.
- `play.html?selftest&woodland`: 19/19 on WebGPU and on WebGL 2.
- In a live woodland battle, scouts and crew appear as Acorn and Timber. The first-person sleeves switch for both
  classes.

**Known gaps:**
- **Vehicles:** the game draws no occupants inside vehicles (`Views.ts` hides any soldier who is in one, as before
  Phase 7). The reviewer's item on testing seating in every vehicle type therefore has nothing to test. Showing
  seated crew would be new work.
- **Silhouette:** Timber is wider (112 %), but the reference's pear-shaped body is not modelled. Every character
  shares one torso shape.
- **Acorn's tail from behind:** it reads as a flat-backed column. From the front three-quarter view the cape hides
  most of it.
- **Weapons:** both carry Hawthorn's scoped rifle in third person, like the rest of the roster.
