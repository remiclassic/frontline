# Ironwild Architecture V3 · Armory

![The new entrance seen from the avenue](v3final-hero.jpg)

[Stair detail](v3final-steps.jpg) · [Three-quarter view](v3final-angle.jpg) · [Interior](v3final-inside.jpg) · [Night](v3final-night.jpg) · [Player view](v3final-third.jpg)

The shop keeps its footprint, roof pitch, doorway, aisle, display bays and interaction coordinates. Four 10.5 cm risers now lead up to the shop. The floor, runner, smithing equipment and weapon displays rise together. The existing resident floor query seats Burr on the deck. Each course has one collision surface. Bevels, metal straps, mortar and decorative gravel remain visual details.

The entrance gable projects farther over the avenue. Framed window bays have recessed glazing, sloped caps, timber reveals and projecting sills. Stepped corbels carry the lintel. The crown banner hangs from a separate timber crosshead.

The atlas adds tapered grain ribbons, highlighted knots, chipped edges and larger facets of painted stone. An Armory-only shader uses UV derivatives to draw a dark contour and a finer wear line along visible faces. Lines soften on small projected surfaces and fade with distance. This leaves the character and weapon rendering unchanged.

The inspection camera uses a near clip to see past foreground objects. The player views retain the normal game camera. The V2 captures and timing report below document the previous revision.

---


# Ironwild Architecture V2 · Armory

![Armory in the western avenue](webgpu-hero.jpg)

The Armory is the only pilot. The V2 assembly preserves V1's roof spans, western walk-up, Burr, open aisle and working smith table. Inside, the counters, firebox and hoist are visual storytelling. Equipment changes use Burr's existing Armory and Gunsmith screens. The live blacksmith station remains under the red awning.

## Visual review

| First overhaul | V2 |
| --- | --- |
| ![V1 exterior](v1-angle.jpg) | ![V2 exterior](v2-angle.jpg) |
| ![V1 interior](v1-inside.jpg) | ![V2 interior](v2-inside.jpg) |
| ![V1 low profile](v1Mobile-front.jpg) | ![V2 low profile](v2Mobile-front.jpg) |

| Day | Night |
| --- | --- |
| ![Daytime](v2-day.jpg) | ![Nighttime](v2-night.jpg) |

[Original generic lodge](base-front.jpg) · [Original interior](base-inside.jpg) · [Front](v2-front.jpg) · [Roof](v2-roof.jpg) · [Side](v2-side.jpg) · [Rear](v2-rear.jpg) · [Forge](v2-forge.jpg) · [Night interior](v2-nightInside.jpg)

[Third person](v2-third.jpg) · [First person](v2-first.jpg) · [Burr's station](v2-equipment.jpg) · [WebGPU detail](webgpu-detail.jpg) · [Measurements](performance.md)

All captures use play.html and the live Warcamp. Inspection shots use a fixed lens per view and hide most HUD elements. A nearer clipping plane excludes foreground obstructions in several views, especially the palisade behind the rear wall. The matched front view retains the street tree. The first- and third-person shots restore the game's player camera.

## Review decisions

The first rebuild used rectangular slates, evenly sized plinths, uniform emissive swatches and geometric strokes for grain. It also placed an awning support through the live smith bench. The following passes retain the building plan.

- [Geometry](geometry-angle.jpg) introduced clipped slate corners, offset courses, chamfered supports and two-course foundation stones. An outer brace now supports the canopy.
- [Materials](materials-inside.jpg) replaced most geometric grain with mapped strokes and separated iron, steel and worn brass. The first atlas pass exposed overly bright lamps and fire.
- [Lighting](light-night.jpg) lowered window and coal intensity and baked joint and perimeter shade. Contact light uses the camp's existing lamp field.
- [Props](props-inside.jpg) introduced an arch with radial mortar joints, shaped anvil horns, tapered barrels, linked chain, winding drum, flanged pulleys and armor with articulated plates.
- [Optimization](optimized-day.jpg) reduced bevel coverage, omitted undersides resting on other surfaces and shared vertices at matching UV and shading seams.
- [Street review](v2-day.jpg) cleared the Blacksmith lettering, added apron stones, improved sign corners and placed the crest on the awning.

## Reuse

[IronwildArchitecture.ts](../../../src/warcamp/IronwildArchitecture.ts) implements the static batch, seeded stone and slate templates, UV mapping, detail ranges and illustrated world material. [IronwildKit.ts](../../../src/warcamp/IronwildKit.ts) provides assembly functions. [Ironwild.ts](../../../src/warcamp/Ironwild.ts) places the modules, equipment, smoke and collision proxies.

Dimensions are in metres. Y is up and local +Z faces the street. Choose a target accumulator with `architectureKit(() => batch)`. The same functions accept a plain GeoAcc for miniatures. Keep contact geometry in the owning building. Use box proxies for major barriers and leave small parts out of the collision model.

| Function | Use |
| --- | --- |
| beam, rod, strap, disc | Inset timber faces, angled braces, iron cheeks and fasteners |
| stone, cutBlock | Seeded eight-corner profiles. Stone gets an extra bevel ring. Both variants need a solid bed |
| roof | Half-span, peak, slope, front and back Z, course count and optional seed. Retains a patterned deck when individual slates drop |
| windowBay, hangingLamp | Recessed glazing, shutters, muntins, sill and framed lantern |
| arch | Radially placed stones around the hearth mouth |
| Architecture.part | Map a normalized template with an explicit finish and optional detail tier |

The Armory-specific occlusion function works in local coordinates before the batch rotates. Adapt its contact positions for another building. Repeated parts share templates and merge into a single indexed mesh. Hard normals, UV seams and banner movement stay independent. The nearby moving gear, chain, pennant, embers and flames use a separate unshadowed draw with vertex motion fading between 17 and 39 m. The miniature is static. No new scene lights are required.

## Painted surfaces

Run `python tools/ironwild-atlas.py` with Pillow to rebuild [ironwild.webp](../../../src/warcamp/ironwild.webp). The lossless 1024 × 1024 atlas packs linear reflectance variation in red, roughness in green and metalness in blue. The packed image is data, so its raw colors differ from the rendered surfaces. One mipmapped sample modulates the existing Warcamp world material. UV orientation follows each part's longest face direction. End faces use growth rings. Texture modulation fades from 14 to 48 m.

Rows hold timber, end grain, plank joints and iron, then brass, steel, masonry and slate, then plaster, leather, woven cloth and the distant roof. The final row is neutral. Embroidery and the drill rifle reuse the existing game assets. The shader retains the camp's ink and weather pipeline. Small cracks and edge strokes are baked. There is no new global outline pass.

## Fallback and limits

[The preserved V1 source](Ironwild-v1.ts.txt) can replace src/warcamp/Ironwild.ts directly. The review tool's --v1 option loads it in memory. The original generic lodge predates both versions.

The concept still has deeper stairs, denser vegetation, more varied cloth damage, richer edge highlights and finer painted silhouettes. V2 kept the walk-in route level. V3 adds walkable steps. The crane is decorative. The entrance and weapon racks share the game's established proportions. No physical phone, multi-client session or purchase transaction is certified by the browser captures.
