# Live finisher review

Both [WebGL2](review-webgl.md) and [WebGPU](review-webgpu.md) completed 16 of 16 scripted duels in Chrome. These reports include nine-frame sheets and quarter-speed replay links. Each fighter won once with each of eight matching equipment sets. Mixed loadouts and network play are outside this sample.

The [early maul frame sheet](first-pass-maul.jpg) and [initial measurements](first-pass.json) document the earlier contact problem. Across the final runs the largest measured separation on impact was 0.057 mm rounded up. The knockout and impact cue landed together. Both grip targets stayed aligned on two-handed attacks. A grip target measures attachment, so finger curl still needs visual review.

No sampled receiving head, ear, facial detail or equipment vertex passed through the floor during the respective measurement windows. The largest entry boot penetration was 1.82 mm. The largest one-tick movement with both consecutive boot samples under 12 mm above ground was 39.27 mm in the otter spear entry at tick 7. This measurement can include a rolling step.

The initial unpaused otter maul test measured [WebGL2](playback-webgl.json) at 0.257× overall. [WebGPU](cold-webgpu.json) had a startup hitch in the Side view, advancing just 0.05 seconds in 1.28 seconds. The following four views averaged 0.249×. The scripted sheets advance one tick at a time and cannot reveal startup stalls.

After waiting for the first WebGPU submission before starting autoplay, the [retest](playback-webgpu.json) averaged 0.249× over all five views. Initialization still occurs on page load.

With the development server on port 5298 and Chrome and playwright-core available, run from the repository root.

```powershell
node tools/ironwild-v11-review.mjs --playback
node tools/ironwild-v11-review.mjs --webgpu --playback
```
