# Infirmary V2

Open [the comparison](index.html) and move the slider to compare V1 on the left with V2 on the right. The front, interior, bed, banner and other views use the actual game. The concept link opens the supplied reference. V1 is the previous review set, captured earlier in this shared workspace.

The main revision replaces the narrow curtains with a broad, rounded cloth profile and weighted hems around oval bands. Normals and color gradients are baked at construction. Wind still follows the Warcamp motion settings. Local geometry supplies the bronze cages, shield, paired laurel leaves, carved sign corners, olive cases, bedding, cabinet fronts and wider deck. The same sign atlas draws INFIRMARY. No global shader, light, bloom, character, site or gameplay configuration was changed.

The initial, pre-repair [Chrome WebGPU capture](capture.txt) used medium quality at 1152 × 648. Close geometry increased from 38,720 to 49,876 triangles. The indexed batch now uses 7,036,632 bytes versus 5,862,292 in V1. Medium and far use 39,588 and 29,996 triangles. The two measured median frame intervals were 6.0 and 6.1 ms, with p95 values of 10.8 and 9.1 ms. These are whole-scene observations. V2 was not measured on physical mobile hardware or in live multiplayer. The V1 benchmark table in the parent folder describes the previous build.

The focused tests include ray checks at five heights along both sides of the entrance, comparison of the original collision boxes, bedside access and Sage's routine. The renderer harness also opened Sage's dialogue and checked medical service labels. It did not play through every lesson. The follow-up pass removed grass visible through the floor and canvas.

## Geometry review

[Compare 13 angles before and after repair](geometry.html) · [Final render measurements](repaired-capture.txt)

The repairs separate the cases and curtains, clear the bed frame and side walls, recess the sign backing, conform the banner emblem to the cloth, and separate the supplies. The deck has continuous backing and the meadow respects the pavilion footprint. The existing game collision proxies remain unchanged. The final district uses 6,942,284 bytes, with 49,324 close, 39,196 medium and 29,660 far triangles. The review used Chrome WebGPU. TypeScript and all 12 targeted tests passed, including new geometry probes of the case backs and cot. Run `node tools/infirmary.mjs checked --seams` with WARCAMP_CAPTURES set to a scratch directory to repeat the close-ups.

## Local rollback

The two files in v1-source are byte copies from before the V2 art pass. To return to the previous pavilion, preserve any later edits first, then run these commands from the project root.

```powershell
Copy-Item -LiteralPath docs/warcamp/infirmary/v2/v1-source/Infirmary.ts.txt -Destination src/warcamp/Infirmary.ts
Copy-Item -LiteralPath docs/warcamp/infirmary/v2/v1-source/IronwildMedical.ts.txt -Destination src/warcamp/IronwildMedical.ts
```

The entrance ray test in tests/infirmary.test.ts is additional validation only. The older rollback in the parent folder goes back to the original generic tent.
