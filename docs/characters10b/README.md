# Character movement and silhouettes

The comparison starts from `aad64fb`. Static WebP sheets use the real rig in the studio. Animated WebPs include frames from the game's Green Valley review scene. The patrol starts at a fixed position and uses scripted forward movement, a brief sprint and a stop. Water, carrying and sidecar scenes use the game's existing scenario presets. The HUD is outside the canvas capture.

| View | Original | Revised |
| --- | --- | --- |
| Hawthorn | [Portrait](before-hawthorn.webp) | [Portrait](after-hawthorn.webp) |
| Roster | [All eight](before-roster.webp) | [All eight](after-roster.webp) |
| Faces | [Sheet](before-faces.webp) | [Sheet](after-faces.webp) |
| Front, three-quarter, profile and back | [Turnaround](before-turnaround.webp) | [Turnaround](after-turnaround.webp) |
| Lower detail | [Near](before-near.webp) · [Far](before-far.webp) | [Near](after-near.webp) · [Far](after-far.webp) |
| Clover stance transitions | [Animation](before-motion.webp) | [Animation](after-motion.webp) |
| Walking and sprinting | [First person](before-patrol.webp) | [First person](after-patrol.webp) |
| River crossing | [First person](before-swim.webp) | [First person](after-swim.webp) |
| Casualty assistance | [Carry](before-carry.webp) | [Carry](after-carry.webp) |
| Driver and passenger | [Sidecar](before-ride.webp) | [Sidecar](after-ride.webp) |
| Frames sampled in Chrome | [Contact sheet](before-samples.webp) | [Contact sheet](after-samples.webp) |

## Review notes

The first pass extended the overlapping shoulder plates and cheek locks, shaped the brow and lower lids, tapered the neck fur, widened boot toes and moved pack buckles onto folded straps. Back-facing geometry on the buckle was removed to keep the original budget. The second pass reduced upper sleeve overlap and the contrast of the lower lids after reviewing the close-ups. Individual species retain distinct colors, facial proportions and ear shapes.

Foot planting uses the character’s resolved travel during ground contact. Smooth leg targets now carry the stance into crawling and ladder poses. Secondary ear and tail movement uses damped follow-through. The wearer of a carried cape gathers it up, while the carrier shifts weight and braces the casualty. First-person sleeves use muted fabric and contrast piping, with different paw widths and feather cuffs. Hand motion now responds to water, climbing, vaulting and treatment. Reduced motion damps wrist movement.

This is scripted visual review. Animation capture samples at 100 ms intervals on a virtual clock. It does not establish visible frame pacing. Other agents changed environmental art and vehicle geometry during the same comparison. Remaining review includes shoulder and pack overlap across every custom outfit, fast turns on steep terrain, ladder exits, treatment sequences, construction, transitions into enclosed vehicles, and physical phone and controller play. Enclosed vehicle occupants are still hidden by the world view. The sidecar is the visible seating example.

Chrome ImageDecoder opened all ten sequences, with 49 studio, 18 patrol, 15 swimming, six sidecar and eight carry frames per comparison. The first frame of the carry preset begins with both characters stacked as the simulation and third-person camera settle. No transition frames were discarded. TypeScript and 32 focused tests passed including existing character detail budgets. Studio front-view geometry decreased by 20 submitted triangles per character, or 36 for Wisp, including the studio pass.

## Reproduce

Serve the frozen and working trees using Vite. Run the following commands from the working tree with local Chrome and Playwright Core available. The capture tool adjusts the review camera, step clock and renderer transparency in the test browser only. The after pass also refreshes the public 320-pixel portraits.

```sh
node tools/characters10b.mjs before http://localhost:5193/
node tools/characters10b.mjs after http://localhost:5173/
npx tsc --noEmit
npx vitest run tests/characters.test.ts tests/poses.test.ts tests/artReview.test.ts
```
