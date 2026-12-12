# Runtime material library · 9C

[Look.ts](../../src/render/Look.ts) defines the shared node materials. [GeoAcc](../../src/world/Geo.ts) supplies colored geometry. The guide's named finishes are artistic targets. Several finishes share one vertex-colored shader.

|Surface|Implementation and reuse|Inspection concern|
|---|---|---|
|Moving figures and vehicles|actorMat samples positionGeometry before batching. [ActorBatch](../../src/render/ActorBatch.ts) groups shared-material geometry.|Paint must stay attached to turning and moving parts.|
|Architecture and static props|worldMat combines vertex color, grain and weather. High-range lamp colors drive emissive output.|Avoid dark openings without readable interior edges.|
|Ground|terrainMat uses two grain scales, low-frequency color drift and dry flecks.|Check broad planes and repetition from the overhead camera.|
|Vegetation|foliageMat applies height-weighted wind. [Woodland](../../src/render/creatures/Woodland.ts) supplies needle #4c6038, bark #5a3e28, rock #8e8676 and grass #6a8b3c.|Compare silhouette, shade and wind across distance changes.|
|Character finishes|[Fox](../../src/render/creatures/Fox.ts) includes wood #7d5634, brass #b8892d and plate #67635a. Species and culture builders vary colors.|Verify identity under snow and shade.|
|Water and atmosphere|makeWater uses transparency and foam-dependent roughness. makeSky and makeFog provide atmospheric layers.|Check shoreline transitions, reflections and fog on both renderers.|

Do not interpret a palette swatch as a calibrated final screen color. Lighting, grading and shadows alter the result.
