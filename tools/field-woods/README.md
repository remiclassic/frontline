# Battlefield and exploration tree review

Sculpted field trees are enabled by default. Use play.html?map=valley&vegetation=legacy for the previous field meshes. Add &bark=legacy to compare the original pigments. Warcamp keeps its own species selection.

## Geometry and pigment

- WorldBuilder selects the seasonal field templates after seeded placement. It preserves the six sector variants, sparse groups, scale and yaw, colour variation, shadow eligibility, visibility management and distance bands. Compact botanical templates share their first two slots. The nearest two generated bands are aligned to the authored middle-band height, with bounded width correction. The three existing distant meshes retain the original silhouettes and tree shader.
- Green oaks use the Ironwood V8N1 pack. Autumn maples use the refined red maple. These use their own five-band directional portrait path. Autumn oaks and gold maples use sculpted field forms with the source pigments. Field wisteria keeps violet flowers in place of Warcamp pink. Field needles use the Crownpine V4 generator with local conifer ramps and snow caps. Elder fig, palm, olive, cypress, jungle, birch, broadleaf and dead tree shapes use the botanical generator. Cacti retain their original treatment.
- Existing orchard and scenic stamp sites can hand off to the instancer. The authored grove retains its planting coordinates and its own sculpted five-level set. The Big Valley falling pines retain their existing pivot and 15 m length. Training Valley retains its independent compact selection. Unique monuments, background landscape sculptures and architectural tree props without a stamp hook remain bespoke.
- The direct review launch currently prepares both oak and maple libraries for subsequent synchronous map changes. This can fetch unused textures. Warcamp starts already prepare both. The renderer counters exclude compressed downloads and unuploaded CPU images. Browser test profiles choose the loaded budget on startup.

## Reproducing the checks

Run from the project root with local Chrome and Playwright Core available. The benchmark host serves the production-format build from node_modules/.vegetation-build. The map audit sets geometry off during seeded placement, restores it to build the five tree bands, then checks the resulting transforms and collider records against a separate baseline process. Image-backed assets run in Chrome. The headless pass exercises the generator fallback.

~~~powershell
npm run typecheck
npx vitest run tests/fieldWoods.test.ts tests/campVegetation.test.ts tests/woodlandBark.test.ts tests/treeLevels.test.ts tests/treeCache.test.ts tests/treeTransitions.test.ts tests/botanical.test.ts tests/forest.test.ts tests/campEvergreens.test.ts tests/crownpineV4.test.ts tests/oakV7.test.ts tests/valleyForest.test.ts tests/warcampFooting.test.ts tests/warcampDistrict.test.ts
npx vite build --outDir node_modules/.vegetation-build
node tools/field-woods/audit.mjs
$env:DEST='output/field-woods/final/'
node tools/field-woods/run.mjs valley-gl-high-old valley-gl-high-new oakheart-gpu-ultra-new oakheart-gpu-ultra-old jungle-touch-low-old jungle-touch-low-new frost-gl-high-new frost-gl-high-old hollowlands-gpu-high-old hollowlands-gpu-high-new medcoast-gl-medium-old medcoast-gl-medium-new dust-gl-high-new dust-gl-high-old briarwood-gpu-high-old briarwood-gpu-high-new dreadmarsh-gl-high-new dreadmarsh-gl-high-old combat-gl-high-old combat-gl-high-new
node tools/field-woods/run.mjs vermilion-gl-high-new vermilion-gl-high-old silt-gl-high-old silt-gl-high-new
$env:DEST='output/field-woods/repeat/'
node tools/field-woods/run.mjs dust-gl-high-old dust-gl-high-new valley-gl-high-new valley-gl-high-old oakheart-gpu-ultra-old oakheart-gpu-ultra-new
node tools/field-woods/report.mjs
~~~

Review output/field-woods/index.html before considering deployment. Compare the paired routes separately from the independent battle runs.

## Controlled rendering comparison

Build the local Vite client with public assets into node_modules/.vegetation-build or set BUILD to a matching build directory. Run these sequentially from the project root with Chrome and playwright-core installed.

~~~
node tools/field-woods/audit.mjs
node tools/field-woods/perf.mjs valley-gl-high oakheart-gpu-ultra silt-gl-high frost-gl-high hollowlands-gpu-high medcoast-gl-medium jungle-touch-low dust-gl-high briarwood-gpu-high dreadmarsh-gl-high vermilion-gl-high
node tools/field-woods/perf-report.mjs
~~~

Open output/field-perf/index.html. Both modes use the same loaded field assets. The harness toggles world.veg.viewCulling between passes. Each pass begins with an untimed forced sort and a settling frame. The route advances in 32 steps with a small yaw sweep. Alternating the pass order balances warming and drift. Each sample includes the scenery update, a full rendered frame and a WebGPU queue wait or WebGL pixel read. The game loop is stopped. These figures exclude simulation and networking. The audit separately compares all seeded placements and collisions and checks the tree batches from eight directions at the map origin.

The first three bands use padded side planes. Visible shadow casters come first in the same instance buffers used by the sun, with the original shadow population retained. Maple and wisteria weights follow the reordered slots. Ground cover applies its existing capacity limit before filtering. The field optimization adds 21 bytes of typed array storage per initialized tree plus a front counter per level. Renderer memory counters exclude these CPU arrays. To disable only the optimization, pass false to the VegLod constructor in WorldBuilder. Use vegetation=legacy for the previous field meshes.

For the longer priority repeat, set DEST to output/field-perf/repeat/ and CYCLES to 3, then run perf.mjs with silt-gl-high oakheart-gpu-ultra valley-gl-high followed by perf-report.mjs in the same environment. Each mode then receives 384 measured frames per route.

## Frame spike follow-up

Set DEST to output/field-perf/final/ and CYCLES to 3. Run perf.mjs once per route in separate processes for valley-gl-high, briarwood-gpu-high, dreadmarsh-gl-high, hollowlands-gpu-high and vermilion-gl-high, then perf-report.mjs. Use a fresh output directory when repeating. The fifth sample value is CPU time in updateScenery in milliseconds. A separate repeat uses CYCLES=6 and hollowlands-gpu-high only. GPU waiting and other renderer work are included in total frame time.

In addition to the visibility arrays, populated near bands cache four floats per allocated crown slot. The streaming cache retains sampled cells within 12 m of the active perimeter and stages up to one incoming cell per moving frame per streamed field. Only the original active radius participates in rendering. Renderer counters exclude those CPU caches. Disabling viewCulling also disables staging, the extra near crown checks and the distant-sector shortcut.
