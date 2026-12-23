# Hall of Champions | Warcamp

[Open the gallery](index.html) or inspect the [front and aisle](comparison.jpg), [silhouette and clay](form.jpg), [architecture](exterior.jpg), [day and night](light.jpg), [ceremonial exhibits](exhibits.jpg) and [street views](street.jpg).

The Hall uses one indexed architectural district. The sign uses the existing camp text batch. The octagonal towers, exposed trusses, stepped masonry, deep window surrounds, slate, pennons and planters use the Ironwild library. IronwildCeremony.ts adds turned prizes, medal fronts, paired laurel branches, fire bowls and an unnamed wolf champion wearing the camp cuirass and shield. The six original cups remain environmental exhibits. No player claims or extra rewards are attached. The monument takes the last part of the rear bay and has a collision proxy. The existing archive, service record and Lodge gallery are the sources of actual achievements.

## Measurements

Local Chrome, i9-14900HX laptop with Intel UHD and RTX 4070 Laptop graphics. The active adapter was not independently identified. The tests used the game in Warcamp, fixed views with the surrounding district present, clear weather and dynamic resolution disabled. Desktop used WebGPU at 1152 by 648 on medium. Touch used WebGL 2 at 844 by 390 on low in desktop Chrome. This is browser emulation. Physical mobile performance and networked play are unverified.

Two consecutive windows per view after warmup, each with at least 55 measured frames. Intervals and renderer submission times are milliseconds. Percentiles are p50 / p90 / p95 / p99. CPU measures submission only. GPU uses the engine timer. Calls and triangles are end-of-window frame counters including shadows and surrounding buildings. Actors, particle systems and browser scheduling vary. The art shots use separate review cameras with near clipping to see past foreground scenery. Street views retain the ordinary foreground. Clay and silhouette renders use the actual generated geometry without the separate text and animation batches.

|Profile|View|Run|Calls|Triangles|Frame interval|CPU submit|GPU|
|---|---|---:|---:|---:|---|---|---|
|oldRepeat|front|1|442|1,117,982|6.1/7.7/9.8/11|3.8/4.2/4.6/5.6|1.245/1.245/1.442/1.442|
|oldRepeat|front|2|444|1,121,177|5.4/7.2/9.4/12.2|3.3/3.9/4.1/6.8|1.18/1.245/1.245/1.245|
|oldRepeat|inside|1|451|1,062,141|5.1/5.7/7.4/9.8|3.3/3.6/3.6/3.9|1.311/1.376/1.376/1.376|
|oldRepeat|inside|2|451|1,062,261|5.7/6.5/8.3/9.4|3.5/3.9/4/4.2|1.245/1.311/1.376/1.376|
|oldRepeat|night|1|439|1,123,376|5.3/6.5/8.5/8.6|3.3/3.9/4.3/4.4|1.114/1.18/1.245/1.245|
|oldRepeat|night|2|456|1,124,618|4.6/5.5/7.8/13.6|3/3.4/3.7/3.8|1.18/1.245/1.245/1.245|
|final|front|1|443|1,235,478|5.7/6.7/7.9/10.4|3.4/3.9/4.1/4.5|1.376/1.442/1.442/1.442|
|final|front|2|446|1,238,685|5.7/6.3/9.6/10.2|3.5/3.8/3.9/4|1.376/1.376/1.573/1.573|
|final|inside|1|452|1,179,629|5.4/6.3/9.3/10.8|3.4/3.7/3.8/4.2|1.442/1.573/1.573/1.573|
|final|inside|2|449|1,176,594|5.4/6.4/9.6/10.3|3.4/3.9/4.2/4.2|1.442/1.442/1.507/1.507|
|final|night|1|442|1,240,878|5.5/6.9/9.8/13.6|3.7/4.1/4.3/4.8|1.18/1.245/1.245/1.245|
|final|night|2|444|1,241,259|5.6/6.3/6.7/10.7|3.6/3.9/4/4.5|1.245/1.311/1.311/1.311|
|oldTouch|front|1|152|380,196|4.1/4.8/4.8/5.1|2.4/2.6/2.8/3|0.456/0.512/0.516/0.517|
|oldTouch|front|2|153|380,208|4.1/4.5/5.1/5.5|2.2/2.5/2.7/3.4|0.443/0.501/0.504/0.509|
|oldTouch|inside|1|156|386,099|4.1/4.5/4.7/5.2|2.3/2.5/2.6/3.6|0.531/0.581/0.588/0.589|
|oldTouch|inside|2|156|386,099|4.2/4.6/5.2/5.5|2.3/2.6/2.7/3.6|0.534/1.845/2.242/3.694|
|oldTouch|night|1|155|433,613|4.2/5/5.1/8.4|2.3/2.5/2.8/2.8|1.012/1.115/1.126/2.171|
|oldTouch|night|2|154|433,601|4.2/4.9/4.9/5.3|2.3/2.6/3/3.4|1.015/1.089/1.141/1.141|
|finalTouch|front|1|153|428,106|4.5/5.8/6/9.2|2.6/3.4/3.6/6.6|0.476/0.537/2.354/2.354|
|finalTouch|front|2|153|428,106|4.4/5.3/6/10.4|2.4/3.1/3.8/7.1|0.472/0.575/1.936/1.936|
|finalTouch|inside|1|158|444,257|4.1/5.1/5.4/7.1|2.4/2.9/3.5/3.5|0.638/0.703/0.714/0.714|
|finalTouch|inside|2|157|444,245|4.2/4.6/4.8/12.9|2.3/2.4/2.5/2.9|0.673/0.721/0.74/0.769|
|finalTouch|night|1|155|481,511|4.1/4.7/5.1/5.8|2.2/2.5/3/3.1|0.535/0.587/1.202/1.854|
|finalTouch|night|2|156|481,523|4.2/5.1/5.3/5.5|2.3/3.1/3.5/3.8|0.709/3.873/5.062/5.062|

## Loading and memory

The original Hall shared its geometry buckets with other buildings. Whole-scene geometry and renderer texture counters below are sampled at the first front window in MiB. Loading is game boot time in the local development server, one boot per configuration. Asset streaming and caching affect these counters.

|Profile|Boot ms|Geometry|Texture memory|Textures|
|---|---:|---:|---:|---:|
|oldRepeat|6192|160.84|76.40|34|
|final|6351|169.38|68.41|34|
|oldTouch|15539|153.92|52.34|32|
|finalTouch|15321|162.45|52.34|32|

The Hall mesh uses 9.22 MiB for attributes and indices, with 22,042 / 53,404 / 63,640 triangles. Touch street captures used the middle range and interior captures used the full range. The Hall shares the architectural atlas and pendant effects. No per-exhibit material, real-time point light or update loop was added.

At night the original and updated scenes dropped to 180 calls and approximately 554k and 614k triangles respectively with shadow lights disabled. With shadows on they drew about 1.12M and 1.24M triangles. The shadow-off GPU samples were 0.85 and 1.90 ms. Subsequently hiding point and spot lights gave 0.79 and 0.92 ms. The shadow-off sample for the new scene was slower than the normal pass. These short global toggles do not isolate a reliable Hall-specific lighting cost. The full measurements are in [performance.json](performance.json).

## Checks and limits

TypeScript passed. Of 71 checks across 11 suites, 69 passed. The two pre-existing warcampWorld failures concern Burr and the Armory approach. The dedicated Hall test checked the aisle, the six pedestals, Elm's position and proximity lookup, rear monument, Lodge approach and low-detail selection. The trees can partially hide the facade on the avenue. The faceted statue and flower sprays retain the game's stylization. The materials use painted procedural atlases. Lighting and sky follow the existing Warcamp cycle.

A clean Chrome session opened the Hall menu via the game debug handle. Actual menu clicks opened the Hall of keepsakes, travelled to Warden Lark at the Lodge, and opened the service record. [Interaction screenshots](interactions.jpg). No saved achievements were modified.

## Rollback

Run these from the project root with the current files in place.

```powershell
git apply --check docs/warcamp/hall/revert.patch
git apply docs/warcamp/hall/revert.patch
```

The patch restores only the original Hall wiring, builder and storefront. Leave Hall.ts and IronwildCeremony.ts disconnected or archive them along with tests/warcampHall.test.ts, which targets the new mesh. The two .before.txt snapshots are preserved for reference. If the check fails after later edits, merge the Hall hunks manually to retain other work. The capture tools are tools/hall.mjs and tools/hall-sheets.mjs.
