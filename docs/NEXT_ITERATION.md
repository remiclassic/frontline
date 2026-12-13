# Remaining offline work after Phase 10

1. Replay the five remaining no-progress cases and two transport stalls. Inspect the exact waypoint, clearance, service radius and task lifetime. Preserve completed journeys and the trunk-overlap fixture in manual10.test.ts.
2. Review the longest castle queue (10.35 seconds). Check crowds at multiple floors, underground transitions and walkways. Re-run the 54 trials after each navigation change.
3. Profile the 20v20 combined simulation p95 increase. Keep late 50v50 crowd and shadow costs visible in testing. Compare renderer work with the same number of nearby rigs before changing LOD distances.
4. Inspect character expressions and shoulder seams in motion, vehicle seating, camp interiors, courtyard variation and sparse village ground cover. Verify that further roof damage cannot remove walkable surfaces without navigation updates.
5. Play full campaigns with physical touch and controller input. Check mobile landscape orientation, backgrounding and resume, small-screen charts and readability. Repeat long-session heap profiling and inspect GPU allocations.
6. Carry forward unfinished Phase 9C checks for specialist kits, relays, natural campaign defeat, replay event markers and interrupted multi-key saves. See the [individual evidence](OFFLINE_COMPLETION_MATRIX.md).

## Prior Phase 9C backlog

1. Replay the 42 no-progress jobs in [matches.json](phase9c/matches.json). Separate unreachable destinations from interrupted approaches. Test patient pickup, transfer, delivery and crew release with no scripted dispatch. Run the same checks for towing and supply return after destination loss.
2. Inspect Frostwatch seed 124 team 1 at the doorway and seed 93 team 0 after the last gate opens. Compare maximum queue time and recoveries together. Verify all castle floor transitions with human players.
3. Complete specialist AI, kit inspection, layered communications, construction variants and missing structural sections. Test observation loss on both renderers, seat changes, stops and handback with a physical controller and phone.
4. Run longer campaign trials to observe a natural defeat, replay real ownership changes, and repeat recovery tests through interrupted storage writes.
5. Profile retained heap across multiple warm 24-round batches. Repeat late-frame sampling on WebGL 2 and mobile. Test backgrounding, orientation changes and Resume on real devices. Keep 32 and 50 per side experimental.
6. Recheck the individual [acceptance records](OFFLINE_COMPLETION_MATRIX.md) before changing release status. Keep the visual reference and actual screenshots together for the dedicated graphics pass.

## Phase 10B follow-up

1. Reproduce the seven outdoor no-progress cases and three stalled transports from [the two final rotations](reliability10b/README.md). Keep the default Conquest pacing check and all 66 scored endings. Trace patient availability through the final leg to a station. Only one of the four completed rides in the standard set arrived there.
2. Profile the visible rig parts separately from driver submission overhead. The 96-character instance experiment lowered draw calls but increased frame time in paired tests. Keep it opt-in until it improves measured pacing. Check the 20v20 simulation tail, where combined p95 increased even as the mean fell.
3. Trace post-GC heap growth across repeated map changes. Check long sessions on the final build under controlled load, including entry into late battles. Capture device-level GPU and thermal data separately.
4. Check the first frame of casualty carrying, outfit intersections, seat visibility on narrow devices and the complete controller-only path. Follow [the hardware checklist](MANUAL_CHECKLIST.md). Review the score and effects by ear at game volume before approving the mix.
