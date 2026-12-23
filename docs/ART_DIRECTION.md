# FRONTLINE — art direction (Phase 7, target 0.7.0-alpha)

The visual reference for everything drawn in Frontline from 0.7 on. Where this document and older code disagree, this
document wins; where it and the concept art disagree, this document wins (it records what is buildable in real time).

Code: `src/render/creatures/` (Sculpt — faceted lofting helpers; Fox — Hawthorn's parts and the shared body
construction every character wears; Species — the other five characters' heads, ears, eyes, tails and class
equipment, the class → character map and `characterKit`; CharacterRig — the animated character on the soldier
skeleton; FirstPerson — view arms; Culture — faction cultures and cloth recolouring; Woodland — pines, rocks, grass).
Developer showcase: `showcase.html` on the dev server. Budgets are enforced by `tests/characters.test.ts`.

**Primary character reference (Phase 7B, mandatory):** `docs/art/concepts/character_master_reference.webp`, the
"Squad Roster" sheet supplied by the project owner. Every character is modelled to match it as closely as real-time
faceted geometry allows: head construction, proportions, clothing layers, colours and equipment. Where this document
and that sheet disagree on how a character looks, **the sheet wins**; this document still decides budgets, the
skeleton, the hitbox and anything the sheet does not show. Side-by-side comparisons of the built character against the
sheet live in `docs/art/review/p7b/`.

The sheet shows six signature characters, each with its own colour (see §8 for how that relates to factions):

| Character | Species | Sheet role | Game class (stable id) | Signature colour |
|---|---|---|---|---|
| Hawthorn | red fox | Squad Leader | Squad Leader (`leader`) | crimson |
| Bramble | badger | Assault | Rifleman (`rifleman`) | purple |
| Clover | rabbit | Medic | Medic (`medic`) | cream |
| Rivet | otter | Engineer | Engineer (`engineer`) | blue |
| Oak | stag | Support | Support (`support`) | golden yellow |
| Wisp | owl | Recon | Marksman (`marksman`) | olive green |
| Acorn | red squirrel | (not on the sheet) | Scout (`scout`) | teal |
| Timber | beaver | (not on the sheet) | Vehicle crew (`crewman`) | rust orange |

Acorn and Timber are not on the master sheet. They follow the reviewer's Phase 7B brief and §2–3 of this bible.
Their signature colours were chosen to stay clear of the other six: teal, and the rust orange of the Demolition
banner in the roster concept.
- **Acorn:** small and slim, with a huge tail curling up behind the head. Tufted ears, a light leather vest, a
  shoulder-length cape, a small pack, a knife across the chest and a map case on the hip.
- **Timber:** wide, with a round head, goggles on the brow and orange front teeth. A flat paddle tail, a canvas
  mechanic's vest with chest pockets, heavy tan gloves, reinforced trousers, a hammer and an oil can, and a short
  cape that stays clear of vehicle seats.

Class mechanics do not change; the mapping is visual only.

What the sheet fixes for every character: angular, elongated heads with clear muzzle and jaw planes and expressive
eyes; tall, upright bodies with relatively long legs; layered torso clothing; angular shoulder armour; a defined waist
and hips; segmented gloves and boots; long draped capes or cloaks; belts, buckles and pouches. **No obvious sphere,
cylinder or box may be left as finished anatomy.**

Older concept references (also supplied by the project owner, kept in `docs/art/concepts/`), for the world,
environment and interface rather than the characters:

- `first-person.webp` — first-person view in a pine valley: fox and badger squadmates, rabbit further ahead, a
  fortified village with red-and-gold banners, smoke, layered mountains, compass top centre, minimap top right,
  squad portraits bottom left, ammunition bottom right, a furred forearm with a leather bracer and a gold acorn stud.
- `roster.webp` — the eight-character line-up in front of a castle, each above a heraldic class banner.
- `camp.webp` — a forward camp: canvas command tent, medical tent, crates, sandbags, watchtowers, a radar dish and
  a canvas-topped truck, fox banners.

These are paintings. The game reaches for their **shapes, colours, light and mood**, not for painted texture
detail: no image textures on characters, everything is faceted geometry with vertex colour.

## 1. The world in one paragraph

Woodland peoples at war in a storybook mountain country. Medieval towns of stone and timber; soldiers who are
foxes, badgers, rabbits, otters, stags, owls, squirrels and beavers, wearing tabards, capes and scarves over
modern-shaped kit made of leather, canvas, brass and painted steel; trucks and armour that look built in a
workshop in 1930. Warm low sun, cool blue shadows, pine and rock. Heroic and adventurous, never cute-for-cute's
sake: characters are capable, a little weathered, and serious about the job.

**Always:** chunky readable shapes, deliberate facets, warm/cool light contrast, earthy palette with one saturated
faction colour, heraldry. **Never:** photographic textures, realistic real-world uniforms, insignia or weapons
copied from real armies, gore, big-eyed baby proportions, outlines or toon shading lines.

## 2. Character proportions

All species share one skeleton and one gameplay hitbox (the 0.6 soldier: hips 0.88 m, shoulders 1.47 m, top of
head about 1.78 m). Species differ in shape, never in hitbox. Ears, antlers, tails and capes are outside the hitbox
and never block shots.

| Part | Rule |
|---|---|
| Height | 1.72–1.80 m to the crown of the head. Ears/antlers may rise above it (rabbit ears +0.32 m, stag antlers +0.45 m). |
| Head | 1 : 5.5 of body height (larger than human 1 : 7.5) — big enough to read species at 40 m, not a mascot. |
| Torso | Barrel-shaped, slightly forward-leaning (8°) for predators; upright for stag, rabbit, owl. |
| Legs | Digitigrade **look** on human-length legs: the shin bends back slightly and the foot is a long paw. |
| Arms | Human length; forearms 15% thicker than 0.6 (fur and sleeves); paws 20% larger than human hands. |
| Width | Badger and beaver 112% shoulder width, stag 96%, squirrel and rabbit 92%, others 100%. |

Posture by species: fox alert and upright with the head slightly forward; badger low and square; rabbit tall and
light on its feet; otter loose and curved; stag straight-backed; owl hunched with the head sunk into the cloak;
squirrel crouched-forward and twitchy; beaver heavy, stable, wide stance.

## 3. Silhouette

Every character must be identifiable as a black shape at 40 m, from the front and from the side.

| Character | Silhouette signature |
|---|---|
| Hawthorn (fox, leader) | Tall pointed ears, long tapering snout, ankle-length crimson cape hanging mostly off the right shoulder, angular grey pauldrons, ochre knee plates, bushy white-tipped tail. |
| Bramble (badger, rifleman / Assault) | Wide, square, no visible neck; rounded small ears; striped wedge head; olive scarf bulk. |
| Clover (rabbit, medic) | Very long upright ears (one may flop), narrow body, satchel on the hip. |
| Rivet (otter, engineer) | Rounded head, small ears, goggles on the brow, long tapering tail, tools sticking out. |
| Oak (stag, support) | Antlers, longest neck, tall pack above the shoulders. |
| Wisp (owl, marksman) | No neck, hood forming a rounded peak, ragged leafy cloak to the knees. |
| Acorn (squirrel, scout) | Huge curled tail rising behind the head, small body, tufted ears. |
| Timber (beaver, vehicle) | Pear-shaped heavy body, flat paddle tail, goggles, round head with big front teeth. |

Rules: one dominant shape per character (cape, antlers, tail, ears); asymmetric details on one side only (holster,
map case, rolled blanket); weapon held so it does not cut through the head silhouette.

## 4. Facial construction

Heads are **lofted shapes**: a series of cross-section rings from the back of the skull to the nose, each placed by
hand, joined into flat-shaded quads. Never a sphere, cube or cone with a nose stuck on.

- **Skull**: 8-sided cross-section, wider than tall, flattened on top.
- **Brow**: a ridge ring above the eyes, slightly forward of them, so the eyes sit in shadow and read as focused.
- **Eyes**: set into the skull surface; almond shape (fox, badger, otter, beaver), round (owl, squirrel, rabbit).
  Iris colour per species (fox amber, owl gold, others dark brown) with a dark pupil and one small light highlight.
  Eyes face forward-and-out at 15–25° (predators more forward, prey more sideways).
- **Cheeks**: the widest point of the head, behind and below the eyes. Fox, badger and squirrel have **angular cheek
  fur**: two or three flat triangular tufts pointing back and out.
- **Muzzle**: narrows in 3–4 rings to the nose; the lower jaw is a separate, lighter-coloured lower half of the rings.
  Lengths: fox 0.17 m, otter 0.10 m, badger 0.14 m, rabbit 0.07 m, stag 0.16 m, beaver 0.10 m, squirrel 0.07 m, owl
  beak 0.05 m.
- **Nose**: dark, a small faceted pad at the end of the muzzle, slightly overhanging.
- **Mouth**: a dark crease along the side of the muzzle where top and bottom rings meet.
- **Ears**: tapered pyramids with a front face recessed and coloured (cream or pink-grey) and a darker tip.

Colour masks are painted by position on the loft (e.g. the fox's white lower jaw, cheeks and throat; the badger's
white stripe) so they always follow the shape.

## 5. Fur geometry

No hair cards, no shells, no fur shaders. Fur is suggested by **silhouette breaks**:

- Tufts: flat triangular fins at cheeks, elbows, chest ruff and tail tip, 2–5 per area, pointing along the fur.
- Faceted edges: rings on tails and cheeks are slightly irregular (±8% radius), so the outline is jagged like fur.
- Colour steps: two to three shades per fur area, changing at facet borders (never gradients across a face).
- Tails: lofted rings along a curve, widest one-third of the way out, tip coloured (fox white, squirrel lighter).

## 6. Clothing construction

Layers, from body outward, each a separate shape with a visible thickness:

1. Base: tunic in the character's **signature colour** with a defined waist, a short kilt or tassets over dark
   trousers, tall boots.
2. Protection: an open-fronted leather vest or brigandine over the tunic, angular two-plate shoulder armour, knee
   plates, a vambrace covering the forearm, segmented gloves.
3. Identity: the cape, cowl or cloak in the signature colour; the **faction** shoulder patch on the left pauldron.
4. Equipment: a wide belt with a large buckle and a ring of pouches, harness straps, backpack and bedroll, class tools.

Hawthorn as built (the pattern for the others): crimson tunic and cowl over white chest fur; dark olive vest with two
buckled straps; grey steel pauldrons; dark belt, gold buckle, ochre pouches; olive kilt; dark olive trousers; ochre knee
plates with gold studs; brown boots with an ochre cuff, gold bands and an ochre toe cap; dark vambraces with ochre
bands; dark gloves; olive pack; ankle-length crimson cape with real thickness, slung from the right shoulder
so the pack, back pouches and tail stay visible from behind; a wooden full-stocked rifle with a telescopic sight.

Rules: cloth hems are cut with 2–3 points (no straight bottom edges on tabards, capes, cloaks); straps are 3–4 cm
wide and overlap edges by 1 cm; buckles and studs are brass; every garment shows one darker trim colour at its edge.

## 7. Material palettes

Materials are vertex colours on one shared flat-shaded material. "Material" here means a colour family plus a value
range:

| Family | Light / mid / dark | Notes |
|---|---|---|
| Leather | #8a5a36 / #6b4226 / #46291a | Boots, gloves, belts, jerkins. |
| Canvas | #b7a47a / #8f7f57 / #5e5338 | Packs, tents, truck covers. |
| Wool cloth | faction colour ±18% value | Tabards, capes, scarves. |
| Brass | #e0b552 / #b8892d / #7a5a1c | Buckles, studs, emblems, fittings. |
| Painted steel | #4a5246 / #3a4038 / #262a25 | Weapon bodies, vehicle panels (faction tint). |
| Bare steel | #8c9094 / #5f6366 / #393b3d | Barrels, edges, tools. |
| Wood | #a97a4a / #7d5634 / #523720 | Stocks, crates, timber framing. |
| Stone | #b9b1a2 / #8e8676 / #5f594e | Walls, towers, bridges. |

Fur colours: fox #c8642a body, #f1e6d2 white, #2a1d16 dark legs and ear backs; badger #3a3a3c body, #e9e6df stripes;
rabbit #b48a5e, #efe2cc; otter #6e4a30, #c9ad8a; stag #9a6a40, #e2cfa9; owl #8c7a5c, #e8dcc0, #f2b134 eyes;
squirrel #b4582a, #f0dfc4; beaver #7a5232, #a87c56.

## 8. Signature colours and faction colours

**Signature colours belong to characters; faction colours belong to sides.** Hawthorn's cape and tunic are crimson
whichever faction he fights for, Bramble is always purple, and so on (table above §1). A signature cape is never
recoloured automatically.

The faction is shown by:

- the faction **shoulder patch**: a heraldic shield on the left pauldron in the faction's primary with a trim inset;
- emblems on banners, vehicles, buildings and the interface;
- secondary materials where the sheet leaves them free (metal finish, trim);
- the friend/foe indicators (nameplates, HUD markers, the player-chosen friendly/enemy palette), which always win
  over any colour on a model.

Customization may switch on an **optional full faction uniform** (`foxKit(level, faction, uniform = true)` in code):
the signature cloth and its gold trim are then recoloured to the faction's primary and trim, keeping each face's
shading. It is off by default.

The six internal faction ids from 0.6 stay; only names and looks change, so saved battles, scenarios and campaign
progress keep working. Colours as approved by the project owner (values in `src/render/creatures/Culture.ts`):

| Id | 0.6 name | 0.7 name | Primary | Trim | Emblem |
|---|---|---|---|---|---|
| `nwc` | Northwind Coalition | **The Golden Crown** | crimson #9c2a22 | gold #d9a531 | Three-pointed crown over a fox mask |
| `mdp` | Meridian Pact | **The Blackthorn Order** | purple #5a3270 | silver #c4c8cc | Thorned branch in a ring |
| `aurora` | Aurora Highland Guard | **The Frostborn** | ice blue #7fa8cc | steel #8a9298 | Six-point snow star over a peak |
| `karst` | Karst Republic | **The Sunstone League** | ochre #c98a2e | bronze #a8743e | Sun disc over a cut stone |
| `tidewater` | Tidewater League | **The Tidewatch Alliance** | teal #1f7a78 | brass #d0a646 | Lighthouse between two waves |
| `ironwood` | Ironwood Free Corps | **The Ironwood Pact** | olive #5c6a2e | iron #7c8186 | Oak leaf crossed with a hammer |

## 9. Equipment design

Fictional weapons built from painted steel, wood, brass and leather. Each has: a wooden or leather-wrapped stock, a
boxy receiver with a brass plate carrying the faction emblem, an exposed barrel with a shroud or cooling ribs, a
canvas or leather sling. Optics are brass tubes or square framed sights (as in the first-person concept), not modern
red dots. Silhouette by class: leader carbine with a map case; rifleman long rifle; medic short carbine; engineer
compact gun plus a wrench and toolbelt; support drum-fed gun with bipod; marksman long rifle with a brass scope;
scout stubby carbine; vehicle specialist compact gun plus goggles and heavy gloves. Gameplay statistics are unchanged.

## 10. Architecture

Each battlefield gets its own culture (no single medieval village everywhere):

| Battlefield | Culture |
|---|---|
| Green Valley | Golden Crown farmland: timber-framed houses, thatch, a windmill, stone bridge. |
| Dust Basin | Sunstone League: sandstone houses with flat roofs, arches, awnings, a stepped tower. |
| Frostline / Alpine Divide | Frostborn: steep shingle roofs, stone bases, log walls, watchtowers. |
| Iron District / Capital District | Blackthorn Order: tall stone blocks, slate roofs, iron balconies, a keep. |
| Broken / Mediterranean Coast | Tidewatch Alliance: whitewashed walls, blue doors, harbour, lighthouse. |
| Reactor Zone | Ironwood Pact workshops: brick, riveted tanks, chimneys, a great water wheel. |
| Emerald Jungle | Ancient overgrown temple of an older woodland people. |

Shapes: roofs at 40–55°, overhanging eaves, chimneys offset; walls taper outward at the base; towers round or
octagonal with crenellations; windows deep (dark recess). Banners hang from poles and walls in the owning faction's
colours. Layouts, collision, navigation and objectives stay as they are: buildings are re-dressed, not moved.

## 11. Environmental shapes

Pines are stacked faceted cones with irregular tiers and a visible trunk (as in the concepts); broadleaf trees are
clustered faceted blobs; rocks are large low-poly boulders with flat planes and soft colour steps; grass is clumps
of tall blades in two greens with a warm tip colour. Mountains: three layers — near forested slopes, mid rock faces,
far blue-violet peaks with snow tips. Paths are trodden dirt with stone edging in towns.

**Vegetation levels of detail** (`src/render/VegLod.ts`, Phase 7B §9). Every tree and grass clump is assigned a level
by its own distance from the camera. Sectors are re-sorted after 4 m of camera movement.

| | Near | Mid range | Distance |
|---|---|---|---|
| Pine | full tiered pine, 204 tri | 4 tiers, 10 points, 88 tri | 4 tiers, 5 points, 26 tri, no shadow |
| Broadleaf | full, 3 blobs | full | one faceted blob, no shadow |
| Grass, flowers | full clump | a fixed share of clumps, lighter clump (grass) | culled (Culler.ts) |

- **Distances per quality preset** (`QUALITY.veg`):

  | Preset | Full trees | Simple trees | Full grass | Grass share beyond |
  |---|---|---|---|---|
  | Low | 20 m | 60 m | 15 m | 25 % |
  | Medium | 30 m | 90 m | 20 m | 30 % |
  | High | 40 m | 120 m | 28 m | 40 % |
  | Ultra | 55 m | 160 m | 38 m | 50 % |

- **Touch devices:** distances are 70 % of these and the grass share is 60 %. Phones already start on the Low preset.
- **No textured billboards:** a 26-triangle silhouette costs about the same as a billboard and keeps the flat-shaded
  look.
- **Colour:** the simpler pines are drawn about 80 % as wide, in darker tones, so they match the full pine's
  drooping, shadowed tiers at range.

## 12. Lighting

- Sun: warm (#ffd9a0, a little stronger than 0.6), low (25–40° elevation by default) for long shadows.
- Shadows and ambient: cool blue-violet (#6f86b8 hemisphere ground/sky mix), never black.
- Sky: deep blue zenith to warm pale horizon; faceted stylised clouds with flat bright tops and cool undersides.
- Fog: blue-grey haze that tints distance towards the mountain colour; warmer at sunset.
- Sunset preset: orange-pink sun, purple shadows, gold rim light on characters.
- Characters: a soft fill from the camera side so faces read in shadow (cheap hemisphere boost, no extra lights).
- Post: mild warm grade, small saturation lift (+8%), restrained bloom on bright sky and flames only, no heavy
  vignette, no chromatic aberration.

## 13. Animation principles

Procedural, layered on the existing IK rig. Readability first: squash nothing, exaggerate timing slightly.

- Idle: breathing (chest 1–2%), weight shift every 4–7 s, ears flick every 3–8 s, tail sway 0.4 Hz, blink every
  2–6 s (0.12 s), occasional head look-around when calm.
- Locomotion: walk, run and sprint stride from speed; tail counter-swings; cape and scarf lag behind the body by a
  damped spring (two or three panels, no cloth simulation).
- Combat: aim pose locks the head to the sights; ears flatten slightly when firing; flinch on hits.
- Actions: reload, heal, build and repair use hand targets on the existing IK; victory gesture raises the weapon or
  a fist; incapacitation slumps with ears down.
- Distance: beyond 25 m drop blinking, ear and finger detail; beyond the rig distance use the four-piece model.

## 14. Visual effects

Muzzle flashes as warm faceted stars, smoke as grey-brown puffs with soft edges, dust in the ground colour, sparks
gold. Explosions are orange-to-black with a short shockwave ring. Healing and resupply use small gold or green
motes. All effects come from the existing pools; no new particle systems.

## 15. Interface styling

Keep the 0.6 layout and readability; restyle it:

- Warm neutral panels (#1b1712 at 85% with a 1 px #5c4a32 edge), parchment highlights (#efe3c8) for headings.
- Typography: the existing condensed sans for numbers and HUD; small caps for headings.
- Heraldic shields for factions and class banners (pointed bottom, as in the roster concept); class colours:
  leader crimson, rifleman olive, medic cream with red emblem, engineer steel blue, support amber, marksman moss,
  scout rust, vehicle specialist bronze.
- Squad list with round animal portraits (rendered from the in-game models).
- No ornament in combat beyond thin frame corners; menus may use banners, leather and parchment textures made from
  CSS gradients, not images.

## 16. Geometry and texture budgets

No textures on characters, vehicles or buildings except the shared noise texture already used for terrain.

| Level | Distance (12 v 12) | Character triangles | Separate parts | Animation |
|---|---|---|---|---|
| LOD0 hero | 0–25 m | 2,500–4,500 | ≤ 22 | Full: face, ears, tail, cape, fingers-as-paw |
| LOD1 near | 25 m – rig range | ≤ 1,400 | ≤ 14 | Body IK, tail and cape, no blink or ear twitch |
| LOD2 far | rig range – draw range | ≤ 300 | 4 | Swing-limb model, species head and tail silhouette |
| LOD3 | beyond draw range | 0 | 0 | Not drawn (markers only) |

Measured per signature character (triangles; LOD2 is the in-game mid-range swing model):

| Character | LOD0 | LOD1 | LOD2 |
|---|---|---|---|
| Hawthorn, fox | 3,732 | 1,553 | 297 |
| Bramble, badger | 3,536 | 1,477 | 292 |
| Clover, rabbit | 3,512 | 1,477 | 280 |
| Rivet, otter | 3,592 | 1,537 | 280 |
| Oak, stag | 3,804 | 1,609 | 352 |
| Wisp, owl | 3,616 | 1,525 | 288 |
| Acorn, squirrel | 3,592 | 1,517 | 300 |
| Timber, beaver | 3,740 | 1,557 | 299 |

The stag's antlers are the recorded exception (its dominant silhouette shape, §3).

Measured for Hawthorn (the benchmark): LOD0 3,732 triangles in 19 parts, LOD1 1,553 in 18, LOD2 273 (Phase 7B rebuild to the master reference; LOD0
is 4% and LOD1 11% over the ~3,600 / ~1,400 guide: the cape is double-sided with real edge thickness, the scoped
rifle costs 330 / 176 against the old carbine's 276 / 136, and the knee plates, pauldrons and belt pouches are kept at
LOD1, where they carry the silhouette at 25–60 m. Treat this as the ceiling for the other signature characters) (see
`docs/art/REVIEW_PHASE7.md`). LOD0 and LOD1 are built by the same code: at LOD1 cross-sections use about half
their points and parts marked fine detail are skipped (`src/render/creatures/Sculpt.ts`).

Rig range shrinks with battle size as in 0.6 (62 / 48 / 38 m). Vehicles: ≤ 6,000 triangles near, ≤ 1,200 far.
Buildings: ≤ 3,000 triangles for a house, merged per battlefield into static batches. All geometry is shared per
species, class, faction and customization combination and cached; nothing is generated per soldier.

## 17. Quality bar

A character passes review when:

1. Its species is obvious from the silhouette, front and side, at 40 m.
2. The head reads as an animal head built with intent: brow, eyes, cheeks, muzzle, nose, ears.
3. Clothing shows at least three layers and the faction colour is the dominant cloth colour.
4. It holds up in the studio light **and** in battlefield sunset light.
5. It stays inside the LOD budget.

The fox Squad Leader is the benchmark: no other character is converted until it passes this review.

## Woodland Realms

Keep the existing eight woodland silhouettes. The Grand Campaign uses a drawn regional board with mountain facets, river, trails and owner labels. Crownfall uses a blue and gold beacon, flattened after capture. Pause → Photo Mode opens behind the player with a downward tilt. Drag to look, use WASD and Q/E or the touch buttons, and adjust light, time and zoom. [Sunset export](phase9/webgpu.png) and [Crownfall HUD](phase9/crown.png) are actual Chrome renders. Fine fur animation, additional species and depth of field remain open.

## 9B · Directional pose work

[Eight-character gallery](phase9b/roster.png). Staged in-engine sideways movement [before](phase9b/stride-before.png) and [after](phase9b/stride-after.png) at 880×400. Travel projected onto local axes drives asymmetric steps. Motion tilts the spine and swings the tail and cloak. Airborne legs tuck on vaults, ears trail, and the body compresses briefly on landing. Sidecar arms, feet and seat offsets are specific to each seat. The first-person silhouette, collision radii and geometry budgets are unchanged. No blanket clipping or foot contact sign-off.
