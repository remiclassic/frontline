# Art performance evidence · 9C

## Renderer resources

The [WebGPU repeated-session log](../phase9c/soak.json) records 16 alternating Oakheart and Valley sessions. In these captures each after-sample has seven fewer tracked geometries and four fewer tracked materials than its paired before-sample. Oakheart after-samples span 80–86 geometries and 16 materials. Valley spans 87–94 geometries and 20 materials. Zero outstanding job and navigation counts were reported in each row.

These counts cover only what the harness tracks. Map resources can remain resident. JavaScript heap changes across sessions include garbage collection, and this short run cannot prove long-term stability or identify a leak. No frame rate is inferred from the resource data.

## Pacing and comparisons

The [earlier visible Oakheart benchmark](../phase9b/medium.json) used a 1920 × 1080 WebGPU medium-preset view. Its opening camera does not establish 9C performance. Use the [project performance report](../PERFORMANCE.md) for timing comparisons. CPU-only simulation runs and scripted frame stepping cannot establish rendered FPS.

No isolated timing was captured for the workshop opening, interface rearrangement or character poses. Compare matched camera, graphics preset, resolution, backend, weather and population before attributing any cost to an asset change. Physical device and long-session thermal checks remain open.
