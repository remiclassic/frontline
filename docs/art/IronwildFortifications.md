# Ironwild architectural standard • timber review

The default build keeps the existing environment. Build the candidate separately with `node node_modules/vite/bin/vite.js build --config tools/ironwild-rc.config.ts`. The output is `tmp/ironwild-rc-build`. Run `node node_modules/vite/bin/vite.js preview --config tools/ironwild-rc.config.ts` to test [the staged game](http://127.0.0.1:54989/play.html?camp) without development flags. The config selects the integrated district, Academy verge alignment and fixed Treatment B. It never publishes files. Do not ship the capture server or enable the candidate in a release before approval.

## Authoring a site

Use the shared frame in metres. Local X advances along a bay, Y measures height from the surveyed sill and +Z faces the threat. The diagonal belongs inside. The nominal pitch is 3 m. Keep rails at 0.93 and 3.56 m. The adjoining bay must reuse the same sampled joint height. For a turn, set the neighbouring frame's yaw and finish the end against a post, tower or wall return.

1. Obtain one `timberMaterials()` per world from Fortifications. Keep its mesh factory and pass it to `timberDistrict(workshop,mesh)`. Each call to `line({x,z,yaw,length})` registers one independently culled run. Reuse the same district instance across a settlement.
2. Use `sampleBay(0,near,seed)` for an individual A bay. For straight and sloping runs the district fits the pitch, applies the slope to the local X basis and seats the midpoint halfway between both end samples. Keep runs short enough to cull individually. Subdivide abrupt banks instead of stretching one bay over a crest. Nonuniform scale and shear can distort lighting at steep grades.
3. The district reuses two seeded variants in two levels. Four shared geometries serve the runs. The near tier retains cut shoulders, three trunk sections and forged plates. The distant tier joins the same endpoints with fewer trunk sections and simplified fittings. The switch is 42 m or 28 m on touch with 9% hysteresis. Runs retire at 155 m. Fixtures switch at 34 m and retire at 132 m. Distances use group origins.
4. Fortifications.modules provides authoring examples for pillars, corners, damaged and broken panels, tower, platform, banner, lantern, wicket, military gate and crown. Some examples use older study geometry. Use the district run for intact walls. Gates in the live traversable layout must be open. The example closed leaves are for authoring only.
5. A visual line creates no physics. Preserve the map's collision slabs and navigation anchors. Survey any new foundations separately before deployment. The lookout decks are visual additions. The existing Academy gallery owns its walkable surface. Keep the side roads open across z = −3 to +4. Retest approach clearance for actors, merchants, training drills and player groups.

## Final Tier 1 construction

Two reusable casts, seeds 183 and 254, carry eight distinct log profiles. Use a stable hash of the site and pair index to choose AB or BA. Keep both tiers in the same order. Scale depth by 0.97–1.025 per instance, with no random translation of rail sockets. The visual pitch stays independent of collision. Variation belongs in the ten-sided section, radius, rotation, shoulder, grain direction, split and offset cut ridge.

Continue the original stave UV through the shoulder and blade planes. Keep the Axe surface classification so Treatment B skips metallic and timber-edge highlights there. Every shoulder shares all ten positions and texture coordinates with its trunk at both distances. A torn bark facet and a darker base blend into the freshly cut faces. Keep the local exposed colour at #e5c892 before linear atlas modulation. Do not add a cone or cap mesh. Keep the chestnut and walnut palette local to the stockade via finishes.logs.

Use one dark strap at each rail joint and a small pin at the other end. Reserve heavier fittings for the gate and tall supports. Keep each inward diagonal clear of the roadway. Bury log toes 23 cm at full size and darken the base over the first 58 cm. Use sparse, site-seeded earth or olive patches and scattered gravel. Keep the planted verge discontinuous. Preserve mature trees.

The installed collision survey covers 12 runs including both four-metre lookout returns. Returns continue the same 0.393 m slab width and 2.28 m blocking height. Test the sill and barrier every quarter metre, exercise mirrored slopes, and keep the open approaches clear. Use the Academy road turn at (−32, −4) only with the revised settlement. Never promote a disconnected site solely because its meshes share sockets.

## Surface contract

Use WorldStandard.finishes for the core palette. Keep regional variants in the caller. Carver accepts cloth and trim colours. Do not bake faction colours into the shared atlas.

| Surface | Source | Authoring rule |
|---|---|---|
| Hewn oak and weathered recesses | #9e6944, #86583c, #513831 | Align U along the local beam. Use short irregular ribbons and seven grain rows. Vary bevel width on large foreground posts. |
| Cut ends and axe shoulders | End, Axe, #e5c892 | Share the perimeter positions between bark and cut. Preserve the offset ridge. Use radial marks on end faces. |
| Shingles | finishes.shingles | Keep burgundy courses, dark lips and limited warm wear. |
| Forged iron | #676155 | Use hammer facets, a cooler broad edge and an occluded return. |
| Aged brass | #b58650 | Reserve warm glints for fittings, clasps and crest edges. |
| Stone | #917966 | Use angular courses, staggered joints, contact darkening and restrained moss. |
| Cloth | #923744 and #ffbc41 | Keep matte folds, narrow stitching and a fixed top attachment. |
| Window and lantern glass | linear RGB (1.53, .688, .127) and (2.01, .94, .16) | Red above 1 supplies the glassLight attribute. Cage in dark metal. |

TimberFinish generates one 1024² linear CanvasTexture, unflipped, mipmapped, anisotropy 4. Budget approximately 5.33 MiB including mipmaps. The upper 128 px contain eight 128 px swatches in Surface enum order from Plain through Axe. Finish.cover maps local 0–1 coordinates to the inner 89.6% of a swatch. The remaining seven rows run across the whole sheet. For timber use U = .013 + .974 times distance fraction and V = (row + .5 − transverse offset) / 8 with row 1–7 and offset clamped to ±.44. Keep UVs inside a single region per face. Never apply Finish twice to the same colour buffer.

The hybrid atlas bake is Finish mode C. The lighting preset is B. These names refer to separate controls. Near mesh occlusion samples a roughly 16 cm local grid. The double-sided Lambert node material reads colour, UV, glassLight, shelter and flutter. Warm bounce uses the painted pigment. Author normals before local rotation. Use the same TSL path on WebGPU and WebGL2. Keep distant geometry inexpensive and use instance colours for variation.

The fixed Warcamp hook in src/warcamp/DirectionalTimber.ts adjusts sun and hemisphere during rendering, then restores them. B increases daylight key intensity by up to 26%, fill by 9% and shadow radius by 48%. A smooth normal response is baked into fortification vertex colours. Other scene assets receive the shared lighting only. Check flags, weapons, faces and foliage at morning, noon, evening and night. Avoid stacking this pass over another site-specific colour bake.

## Tiers and recovery

WorldStandard.defensiveTiers retains the same socket for Timber Palisade, Reinforced Timber, Stone Bastion and Royal Citadel. Only tier 1 has a kit. No upgrades, currency or unlock behavior are attached.

The V5 snapshot lives in output/crown-v6/baseline. The approved V6 source snapshot and lighting harness are in output/ironwild/baseline. The previous integrated sources live in output/ironwild-rc/prior. Candidate measurements go in output/ironwild-rc. The local pre-candidate dist was copied to tmp/ironwild-pre-rc-dist. This copy has not been compared to the remote host. Use the isolated road configuration for integrated tests. Keep output and test-only changes out of release builds.



## Repeating the RC review

Run the isolated preview above. In a second terminal run `node tools/ironwild-rc-server.mjs` from the repository root. Restart the capture server after edits because it disables file watching. Keep the archived modules at output/ironwild-rc/prior and the original results named *-initial.json. Use Chrome on the same adapter, close competing GPU workloads where practical and run the following commands sequentially.

```powershell
node tools/ironwild-rc-review.mjs desktop
node tools/ironwild-rc-review.mjs mobile
node tools/ironwild-rc-offscreen.mjs
node tools/ironwild-rc-preview.mjs
node tools/ironwild-rc-review.mjs desktop-repeat
node tools/ironwild-rc-review.mjs mobile-idle
node tools/ironwild-rc-review.mjs desktop-idle
node tools/ironwild-rc-gallery.mjs
```

Start the two -idle captures when other GPU workloads have settled. The existing gpu.csv is the two-second nvidia-smi log of the final rerun. Refresh it when repeating this study. The gallery reads the existing server smoke report and Vitest JSON. Refresh those reports separately for later milestones. The mobile preset emulates a touch viewport on desktop. Record real hardware separately. Inspect the same-camera before and after blocks in order if frame times drift. Neither a single low frame time nor a busy workstation establishes performance acceptance.

