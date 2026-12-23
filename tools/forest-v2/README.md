# West Wood · Hero study

Start the loopback review with `node tools/grove/serve.mjs` and open [the V2 gallery](http://127.0.0.1:5197/tools/forest-v2/). Restart after editing the modules. The local review server has file watching disabled. The reference panel uses the supplied PNG from the review output directory.

[Walk V2](http://127.0.0.1:5197/play.html?camp&grove=V2&quality=high) · [Compare V1](http://127.0.0.1:5197/play.html?camp&grove=B&quality=high) · [Measurements](../../output/forest-v2/review.md)

The study uses eight indexed hero templates plus four supporting botanical or debris meshes. WestWood.ts holds the authored placements and the terrain-space blend. WoodlandHeroes.ts builds the meshes, including the rock plane intersections, curved oak frames, lifted bark plates, cap profiles and folded blades. The oak reuses the standing-tree bough builder and Woodland Bark V2.1 paint. A small set of palette variations dresses each template without changing the trees. Full geometry and distance meshes are independent of the V1 recipes.

The gallery's neutral studio view allows orbit, wireframe and scale inspection. The in-game tab shows the selected object in the actual scene. Compare against the corresponding region of the original reference alongside it. These views are for art review. Nothing here authorizes rollout.

## Reproduce

With the server running, Chrome installed and Playwright Core available locally, run from the workspace root.

```sh
node tools/forest-v2/validate.mjs
node tools/forest-v2/release.mjs
```

The validation script runs WebGL2 High, emulated touch, WebGPU, live movement and gallery checks. The release check builds in memory with public file copying disabled. Captures and reports are local under output/forest-v2. The game returns to the ordinary map when the grove query is omitted. V2 is development-only and has the live Warcamp connection disabled.
