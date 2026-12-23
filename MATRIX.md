# R07 acceptance gates – open until evidence recorded
Current dirty Shooter Game snapshot without env files. R07 preview GLB and transform, neck and gear from preview.js/surface.js. No blend edits.
| Source / path | Required observation | Initial status |
|---|---|---|
| Species.otter, Views.createRig, CharacterRig, ActorBatch | Engineer only, one head per player/AI/remote, isolated morphs, distance transitions, shadows, class swap, death, respawn, reload, delayed/failed load, cleanup | open |
| CharacterRig, Motion, CampRig | front/profile/back neck and gear at idle, walk/run, crouch, prone, jump, climb, swim, mounted, ADS, fire, reload, melee, gestures, death, talking | open |
| Game / PlayerController | first and third person, scopes, camera collision, HUD/input unchanged | open |
| Career / Species.headwear / Faces / Captain / Stitches | goggles with standard/cap/boonie/beret/visor, artisan styles and dyes, graveking/dawnwoken replacement sculpts, custom fur, markings, ears, facial accessories, uniform, pack, charm, cape, aura, saves and other classes unchanged | open |
| R07 Head, Eye.L/R, LidsL/R | gaze, Half/Blink, Brow/Frown, independent eight-way speech, clock controls, neutral and blends | open |
| LiveCamp / VoiceChat / SfuVoice / CampActor | opt-in activity on nonprivate input, interruption, silence, no capture, verify existing talk and audio paths | open |
| LiveCamp / SquadField | two local clients, late join, respawn and gear changes | open |
| GameRenderer | baseline and R07 WebGL2 and WebGPU, default and lite, startup, frame distribution, memory and crowds, stall trace | open |
| package scripts | typecheck, regression, production build, baseline comparison and repeat after promotion | open |
 
## Final disposition
See HANDOFF.md for evidence, exact commands and limits, PERFORMANCE.md for measurements. No gate is waived.
- Partial — player and AI identity, spawn, failure fallback and detail. WebGPU bots.log and bot0.jpg through bot2.jpg show a non-player Engineer from three angles, with objective markers obscuring parts of the muzzle and neck. Not a remote client.
- Partial — motion and cameras. Final WebGL2 log records movement, crouch, ADS, firing, reload, V and class rebuild. Missing full motion matrix and menu verification.
- Blocked — all cosmetic combinations. Only standard, cap, boonie, beret and visor use fitted R07. Graveking and dawnwoken retain the game sculpts. Other bespoke faces and hats retain procedural fallback.
- Partial — eight cue channels, blink and expressions. Muted HTML clock and simulated activity only. Story narration events and actual live sessions not validated.
- Partial — multiplayer. Two socket clients saw class and spawn replication, including late camp join. Two graphical clients, in-progress join and remote R07 rendering blocked.
- Blocked — performance. Both backends exercised, broad preset coverage, bounded stalls and memory soak missing.
- Pass — candidate typecheck, production bundling, 182 selected regression tests and six existing server session tests. Added live fixture passed separately.
- Blocked — promotion and original-tree checks.
