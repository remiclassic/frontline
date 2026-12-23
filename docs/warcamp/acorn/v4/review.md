# The Copper Acorn · Master Artisan review

Local candidate. No production deployment. [Gallery](index.html) · [Evolution](overview.jpg) · [Iterations](passes.jpg) · [Kit](kit.md) · [Performance](performance.md)

## Layout and composition

V4 retains the V3 truss, entry width, bench centers, hearth, circulation and lilac. The [V3 plan](../v3/plan.svg) still applies. Existing collision shapes represent the structural masses, with the projecting trim and pier chamfers treated as visual detail. The red runner guides the eye between the shared tables to the left-hand bar. The offset hearth balances the bar. The host remains near the entrance and the staff appear in the tavern activity. The aisle stays clear of extra stools and patrons.

## Iteration

The initial study had a dark crest and a pale salmon awning. The first revision separated neutral weave from dyed cloth, corrected the displaced hearth bounce and added local reflected light around the upper windows. The second revision tucked the support rail behind the fabric, controlled scallop drop, deepened shingle seams, moved the flower boxes forward and changed the cap highlights. The installed build instances the rigid batten strips and defers the tiny secondary acorns until closer views.

## Isolated studies

Each plate shows V3 above V4 under a fixed white key and hemisphere, at a common orthographic scale. Columns show vertex paint, gray clay and the final color textures in a neutral inspection shader. It reproduces the wash and trim blend. It omits wind, live shadows, distance fade, ink and tone mapping. Refer to the matched game views for actual renderer output. These studies use staged geometry captured before integration.

| Study | Decision |
|---|---|
| [Roof](Patina-Shingles.jpg) | Keep the kicked tail, raised lips and gaps. Course separation reads best in raking light. |
| [Post](Patina-Post.jpg) | Square shoulders and transverse pegs preserve the long grain face. |
| [Ashlar](Patina-Ashlar.jpg) | Keep the recessed bed joint, clipped corners and darker lower course. |
| [Seal](Patina-Acorn.jpg) | Use rolled scale ends, a hooked stem, green folded leaves and a narrower highlight. |
| [Fitting](Patina-Ferrule.jpg) | Raised borders and rivets separate the plate from the timber in clay. |
| [Lantern](Patina-Lamp.jpg) | Keep the hood, finial and braces without adding light sources. |
| [Canopy](Patina-Canopy.jpg) | Reject the first washed-out dye. The concealed rail preserves the sweep of the cloth. |
| [Barrel](Patina-Cask.jpg) | Retain the staves with a raised head, bung and hoop closures. |
| [Planter](Patina-Planter.jpg) | Paired blossoms and pointed trailing leaves break up the sill. |
| [Fireplace](Patina-Hearth.jpg) | Keep the jambs and keystone. This plate isolates the lower masonry and fire. |
| [Furniture](Patina-Supper.jpg) | Keep trestle cheeks, end cleats and upholstered benches in the existing footprint. |

## Rendering audit

The old left-side hearth term still lit the wrong side of the room. The local profile now uses the right-hand hearth, less base room bounce and cooler lower stone faces. Contact shading follows the actual pier line. The canopy gets localized fill. The paired windows are subdued beside the crest at night.

Clear and overcast views use the existing environment hemisphere and directional key, PCF shadows and ACES Filmic exposure curve. The painted trim carries local color variation. No global grading, exposure shift, extra bloom, new shadow light or full-screen edge filter. Existing derivative ink fades on small faces. Chamfers and painted edge breaks provide most of the contours. Roughness uses the wood, mineral, metal and fabric masks (.73, .88, .439 and .964 before blending). Hardware uses a metal mask. The acorn body has fixed painted glints and an under-cap ramp. Highlights on the body do not follow the camera.

## Remaining differences and gates

The reference has stronger individual roof shadows, broader oak lobes and brighter light catching the stone corners. The hanging side sign is less legible from straight ahead. Nearby buildings, the right-side lilac, markers and moving visitors share the street. The painting has a cleaner surround and more visible roof layers. It retains its own perspective.

The in-game walk reached world X 22.87 with zero measured floor rise, backed out and opened the tavern. Oak, Pip, Nell and Tess were present. Bar and piano controls opened. TypeScript passed. The 18-file regression run had 157 passing tests and two known failures for Burr and the Armory aisle, previously isolated to probes at ground height versus the raised deck. The added batten-inclusive budget test passed separately. Quest, service and network logic remain unchanged. Physical mobile and live multiplayer have not been verified. Both and art approval are required before release.

## Reproduction

Use local Chrome and Playwright Core from the project root. Run each command separately. The plate tool reads captured geometry from tmp. Installed is a fresh label so the historical Patina plates remain available.

```
node tools/acorn-v4.mjs Before --v3 --isolated --props --skip-kit
node tools/acorn-v4.mjs Installed --isolated --props --skip-kit
node tools/acorn-v4-plates.mjs Installed
node tools/acorn-v4.mjs V4 --hd --profile --review
node tools/acorn-v4.mjs V4GL --webgl --bench --pair --skip-kit
node tools/acorn-v4.mjs V4far --hd --far --skip-kit
node tools/acorn-v4.mjs Matched3 --hd --v3 --profile --skip-kit
node tools/acorn-v4-sheets.mjs
```

The overview reuses the archived Original, V1, V2 and V3 captures. Local camera (-0.35, 2.48, 12.59) targets (0, 4.03, -1) with a 43° field of view at 23:00. The [V3 snapshot](v3/) preserves Acorn, AcornRoof, IronwildTavern, IronwildArchitecture and the original test. Compare those with the matching files in src/warcamp and tests before restoring to protect unrelated workspace edits. The --v3 flag loads the archive in memory.
