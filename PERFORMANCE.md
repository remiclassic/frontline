# Training performance observations
Headless Chromium 1223, Intel UHD 0xA788 via ANGLE D3D11 or Intel gen-12lp WebGPU, Valley training, 1280×720 viewport. All durations in ms except Ready and Attach (navigation seconds to first observed player rig and model, including Vite and boot). Native is the candidate with r07native, not a pristine build. Browser context reused within each sequence, so cache and order matter. No causal speedup inferred. No hard FPS guarantee.
 
Fixed runs pin Low, 100%, dynamic resolution off and attempt to put up to four teammates near the player via Match.spawn. Heads counts attached near R07 groups, not verified on-screen pixel coverage. Bench runs use automatic quality and scaling. The lite flag is inherited from preview and does not guarantee a fixed preset. Frame samples are requestAnimationFrame wall intervals after eight warm-up samples. FPS includes stalls. Heap is performance.memory, renderer total is Three's estimate, both in MiB, neither is peak process or total device memory. GL probes in fixed.py wrap selected API calls and record calls over 200 ms including initialization. Other desktop activity and shader caches were uncontrolled.

| Run | Backend | Quality | Buffer start/end | Heads | Ready | Attach | N | Median | p95 | Worst | FPS | Heap | Renderer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| webgl&gpu&r07native | WebGL 2 | low | 1280×720 / 1280×720 | 0 | 46.39 | - | 63 | 45.8 | 85.1 | 20275.4 | 2.7 | 324.1 | 228.1 |
| webgl&gpu | WebGL 2 | low | 960×540 / 716×403 | 1 | 12.42 | 17.82 | 92 | 47.9 | 564.7 | 3168.7 | 8.3 | 350.5 | 305.6 |
| gpu&r07native | WebGPU | low | 1280×720 / 1280×720 | 0 | 13.48 | - | 48 | 61.4 | 150.2 | 11980.1 | 2.9 | 315.9 | 228.3 |
| gpu | WebGPU | low | 1280×720 / 640×360 | 1 | 14.53 | 23.42 | 92 | 54.2 | 490.1 | 7687.3 | 5.9 | 339.9 | 304.5 |
| webgl&lite&r07native | WebGL 2 | low | 1280×720 / 640×360 | 0 | 13.53 | - | 92 | 71.8 | 158.9 | 1647.3 | 10.7 | 602.4 | 214.7 |
| webgl&lite | WebGL 2 | low | 960×540 / 640×360 | 1 | 13.64 | 14.92 | 92 | 57.2 | 187.7 | 1875.5 | 11.3 | 452.3 | 304.5 |
| webgl&r07native&crowd | WebGL 2 | low | 1280×720 / 1280×720 | 0 | 37.0 | - | 62 | 72 | 144.7 | 167.1 | 13.0 | 370.7 | 227.2 |
| webgl&crowd | WebGL 2 | low | 1280×720 / 1280×720 | 4 | 10.24 | 14.88 | 62 | 42 | 94.4 | 111 | 20.4 | 605.9 | 316.7 |
| r07native&crowd | WebGPU | low | 1280×720 / 1280×720 | 0 | 13.0 | - | 62 | 64.3 | 97.1 | 125.9 | 15.5 | 520.7 | 227.1 |
| crowd | WebGPU | low | 1280×720 / 1280×720 | 4 | 12.23 | 14.64 | 62 | 63.7 | 97.6 | 104.7 | 15.2 | 405.5 | 316.8 |
