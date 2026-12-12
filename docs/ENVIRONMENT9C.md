# Environmental damage and cleanup

## Screen and movement check

An isolated WebGL 2 Chrome run loaded the Green Valley depot during a 6v6 match, medium quality, 940 × 486 pixels. The initial rear approach exposed an elevated visual slab and no stair access. The first set of treads stopped movement at x133.6. The revised grade sampling accounts for the character radius. From a staged view behind the workshop, the test advanced the rear panel to stage 3 through Match.damageSection. Keyboard input then moved the player up the steps, across x139.175 and into the workshop, reaching x145.16, y15.06. The match stayed in the playing state. This check used scripted damage and browser controls. No human review has been recorded.

[Workshop before damage](phase9c/workshop-before.png) · [Workshop after damage](phase9c/workshop-after.png)

## Individual coverage

|Feature|Implementation|Evidence and remaining work|
|---|---|---|
|Depot and workshop loading bay|WorldBuilder, Dynamic, Indoor and DynProps split the back wall into a fixed frame and a steel panel. Panel stages retain steel collision. The final stage exposes a rear entrance. An elevated slab and up to twelve treads per side follow sloping approaches.|destruction9c.test.ts and the browser trial above. Extreme terrain, other approaches and other maps need further visual review.|
|Barn and HQ|Existing rear bays preserve the original wall material. Ground-level rear trim and decorative windows no longer hang across the opening. Open barn entrances participate in indoor route planning without a fictitious hinged door.|Three damage and reset cycles at the barn, workshop and HQ verify connector state, panel height, collider removal and baseline counts. Tests do not cover every interior layout.|
|Watchtower|Both side parapets are separate timber modules with height-dependent collision and four fixed render slots each. The deck, supports and ladder stay intact.|destruction9c.test.ts verifies protection, loss, repeated damage and reset. Human review of damaged silhouettes remains open.|
|Tactical map|MapView draws a pale green opening between gold side markers for destroyed house bays and ramparts at 2× zoom or above with objectives visible.|Static inspection only. Check readability on small screens.|
|Transient colliders|Game.disposeMatch and the simulation harness share Match.disposeBattleObjects. This clears registered wrecks, objective pedestals, placed structures and dynamic navigation masks before another match starts.|The seed 20–22 disposal trial previously counted one remaining vehicle wreck. A separate fixture checks a fresh wreck and live pedestals, then calls cleanup twice. Authored scenery is restored at match initialization.|

The project retains staged destruction, bounded debris and independent static supports. Tall residential shells, tower platforms, roofs and structural interiors do not have general collapse simulation. Existing door, pane, fence, pine, bridge and castle transitions remain in use. Full art review and human playthroughs remain outstanding.
