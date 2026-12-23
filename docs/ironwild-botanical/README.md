# Ironwild Botanical Collection

[Offline gallery](index.html) · [Six forms](hero.png) · [Field captures](street.png) · [Inventory](inventory.md) · [Migration plan](migration.md) · [Render trials](benchmarks.md)

## Review build

This is a local opt-in study. Existing Warcamp Crownpine V4 is unchanged. Removing the botanical parameters restores the existing forest and static orchards. No Pages release is included.

| URL on the development server | Scope |
|---|---|
| `play.html?camp&botanical=lilac` | Rosebloom at the Quartermaster |
| `play.html?camp&botanical=wisteria,oak,broad` | Willow and two green forms |
| `play.html?camp&botanical=all&legacyTree=maple,birch` | All candidates except maple and birch |
| `play.html?camp&botanical=all&leafFall` | Full review including optional autumn drifts |

Use existing IDs from the inventory. The same parameters apply on battle maps. An opt-in is local to the page and does not change the procedural spawn sequence. Newly forwarded static trees keep their authored base and yaw. The Warcamp lilac still has its cylinder, planter and original location. Its horizontal radius is reduced to keep the shop lettering visible. Apple and cherry are reviewed in their orchard IDs. The atlas miniatures, individual landmarks, live destructible tree stages and other detached meshes stay on their originals pending separate approval.

## How to read the art

The supplied image guides the spreading crowns, warm twisted bark, pink flower tiers, golden leaves, old-growth silhouette and white orchard flowers. The green willow retains the game's violet racemes. The fitted bed and rocks remain environment details. Specimen portraits expose the model down to its roots.

- Ironwood uses a rounded crown with alternating slopes and green-to-lime edge sprays. Amberleaf has a different fork angle, wider shoulders and a reversed lower curve.
- Amethyst Willow carries longer, wind-weighted violet racemes. Rosebloom has cupped blossoms, shorter tassels and drifting petals. Apple uses ivory flowers on a green crown.
- Ancient Ironwood adds winding raised wood, a dark hollow, trailing greenery and a deeper root flare. Its scale follows the existing elderFig landmark. Ordinary forest sectors avoid the hero slot.
- The evergreen subjects reuse Crownpine V4. Snow uses the winter tile, larch changes color in autumn, and individual taxa retain their height and width ratios. The compact sheet reduces botanical texture pixels by 75%. Evergreen textures remain shared with V4.

The first round broke up evenly spaced foliage and added layered racemes. The next introduced fork-specific rosettes, individual blossom cups, a recessed hollow and climbing leaves. Follow-up checks brought floating flowers back onto their stems, shifted lower limbs away from signs and trimmed hidden fan bases. [Progression](passes.png) · [Clearance](sign.png)

## Limits

These are review candidates. Small-scale leaves are folded cutouts. Some canopies still expose planar edges, light gaps or a more angular skyline in the last two LODs. The eight designs are selectable per species in the gallery. In-world trees share templates by sector and retain their original per-instance transforms. Rare trees use fewer template batches.

GPU timers measure WebGL2 on the desktop adapter. WebGPU images are rendering checks. The touch profile is desktop Chrome emulation. Physical device performance, thermal behavior, long camera sweeps and multiplayer session load remain unverified. Determinism tests compare generated arrays and the field check compares collision and navigation data. The source art remains recoverable throughout the review.

## Recreate

Start Vite from the repository with `node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1`. Use Chrome and playwright-core for the review scripts. The stored iteration folders are historical samples.

```
node tools/botanical-audit.mjs
node tools/botanical-atlas.mjs
node tools/botanical-review.mjs all
node tools/botanical-review.mjs gpu gpu
node tools/botanical-review.mjs forest
node tools/botanical-camp.mjs desktop gpu before touch
node tools/botanical-sheets.mjs
node tools/botanical-review.mjs bench
node tools/botanical-report.mjs
```

Run timings alone on an idle machine. The offline gallery reads the texture assets from the project and all its other imagery from this folder. Drag the scrubber for 16 turntable angles or play the 12-frame wind samples. Playback is a discrete study, not a frame-rate measurement.

## Validation record

TypeScript and the local production build passed. The focused run passed 107 checks across 11 files. The full Vitest run with the preview disabled had 4,292 passing, five failing and one skipped. Failures include two merchant clearance and routing assertions in warcampWorld, the warcampAvenue sightline check, campProps pot and cache access, and warcampTable carousel selection. The focused run includes the later stamp tests. The matched world captures compare current preview and default behavior. They do not establish when those failures began.

The field sheet includes a canopy overlap close-up where the neighboring crown obscures the willow. Use the Amethyst Willow turntable to inspect the hanging blossoms. Touch mode was emulated in Chrome. Physical devices, networked sessions and sustained GPU measurements on WebGPU remain outstanding. Keep each species opt-in until reviewed.
