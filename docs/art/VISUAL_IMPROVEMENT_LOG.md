# Visual improvement log · 9C

## Compact desktop HUD · 824 × 420

[Initial capture](iterations/phase9c/hud-initial.png) · [Revised capture](iterations/phase9c/hud-revised.png)

The first capture clips the left ticket count behind the map. An opening message and an action prompt cross the central observation view. The supplied development board separates corner information from the central field. The compact desktop layout in [style.css](../../src/ui/style.css) scales down the map and moves the interaction prompt below the center. Both ticket counts are visible in the revision. The center is substantially clearer. The early revised capture still has crowded equipment labels across the lower edge.

The cameras, progress of the opening message and surrounding actors differ between shots. These captures establish layout changes only. No matched rendering cost was measured.

## Workshop loading bay · two states of one build

[Intact](iterations/phase9c/workshop-before.png) · [Opened](iterations/phase9c/workshop-after.png)

The gameplay issue was a gap below the floor on sloping sites. The architecture reference uses distinct masonry foundations beneath modular wall panels. [WorldBuilder.ts](../../src/world/WorldBuilder.ts) fits the foundation to the terrain and adds stepped approaches with collision. The opened view shows panel fragments above intact treads and the neighboring crate remains identifiable. The deep black opening makes interior depth difficult to judge. Inspect this threshold from both sides under different lighting.

These pictures compare two gameplay states. No pre-change image of the missing foundation was captured. The added treads are bounded at twelve per side. Their individual GPU cost was not measured.

## Earlier character comparison · 9B

[Original poses](../phase9b/stride-before.png) · [Updated poses](../phase9b/stride-after.png)

The original four-character lineup had very similar foot spacing. The revised lineup shows offset feet on the badger and a more visible fox tail, bringing the silhouettes closer to the roster reference. Character scale and capture sharpness differ. The reference board's expressive faces still need dedicated close-up review. Neither timing nor gait quality can be inferred from a single pose.

See [performance evidence](PERFORMANCE_LOG.md) and [visual acceptance notes](VISUAL_SCORECARD.md).
