# West wood field study

Run `node tools/grove/serve.mjs` and open [the local gallery](http://127.0.0.1:5197/tools/grove/). The server binds to loopback and does not watch files. Restart it after editing source. The gallery uses a neutral studio light for inspection. The comparison pictures and walks come from the game renderer.

The playable links start a development Warcamp at (−80.4, −15.3). Use `grove=O` for an unchanged floor, `A` for sparse, `B` for balanced and `C` for dense. The review disables the live camp endpoint. Remove the parameter for normal play. The release build excludes the study. No new objects are synchronized.

The study samples a 29 m radius west of the mill. The foreground uses authored anchors, with navigation and collision registered before the decorative pass. Existing boulders retain their gameplay proxies. The rest of the grove draws from the actual tree and rock records. Hashes give repeatable groups without advancing the gameplay random stream. Terrain gradients are baked into each static instance batch. Existing cover fields handle chunking, distance, view and LOD. Geometry uses vertex pigments, the Woodland Bark painter and standard world and foliage surfaces.

Use `&habitat=woodland`, `autumn`, `pine`, `ancient`, `winter` or `mountain` for palette and species studies. These overrides affect dressing only. Default selection follows local tree species. The foreground is composed for the woodland review. The catalogue includes variants reserved for other terrain types. The mooncap uses a cool pigment with no new light source. Winter and ancient variants need further art review. Stable family and variant indices identify mesh recipes. They do not identify individual persistent pickups.

## Reproduction

Run these from the repository root with Chrome, Playwright Core and FFmpeg available.

```sh
node tools/grove/capture.mjs O A B C Ogpu Bgpu Omobile Bmobile Owalk Bwalk
node node_modules/vitest/vitest.mjs run --config tools/grove/vitest.config.ts
node tools/grove/report.mjs
node tools/grove/check.mjs
```

The last command checks the running gallery. Outputs go under `output/west-wood`. Compare [measurements](../../output/west-wood/review.md) alongside the raw JSON. The short walks use real movement input. They can encounter different obstacles. Only the scripted camera pass is used for paired rendering measurements.

Approval is pending. Keep multiplayer and the remaining maps out of this development trial until collision placement is generated in the shared authoritative world, actual hardware is profiled, and the visual treatment is approved.
