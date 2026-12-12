# Gameplay improvement log

## 0 · Audit

Fast-forwarded the offline branch to include the published paint repair. No unrelated changes. Reviewed the supplied docs, inspected current registries and simulated Oakheart in the game renderer. Baseline and priority estimates in PHASE8B.md.

## 1 · Movement, camera and supplies

PlayerController measures resolved displacement for footfalls and gait, brakes more quickly and damps small steps. Settings and UI expose a 2–5 m shoulder distance. Five collision probes and a terrain test retract the camera immediately and ease it out. Reduced motion disables smoothing and step offsets. Match checks distance, height and obstruction for parcel pickup and sharing. The pack offers each nearby supply type independently. New phase8b regression covers mixed drops, obstructions and conservation. Typecheck, 444 tests, Vite and [Chrome touch at Oakheart](phase8b/shoulder.png) passed. Step and shoulder feel still require a person.

## 2 · Care and assignments

Match, Soldier, AI, Assignments, PlayerController, UI and DebugOverlay now distinguish travel, treatment, transfer and cancellation. Nearby care has a single progress clock even with multiple vehicles. Interrupted hands-on care expires. Unattended recovery awards no self-revive points. Added deterministic medic replacement and critical station tests plus a browser check. Typecheck, 34 focused tests and build passed. [Aid station HUD](phase8b/care.png) shows actual progress on a simulated phone. Background camera can still intersect large props on incapacitation.
