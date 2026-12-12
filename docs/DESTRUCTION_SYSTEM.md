# Phase 8B · Destruction and routes

Match.damageSection owns damage transitions. Dynamic.setStage updates the collider and linked bridge. DynProps consumes the same stage for four instanced pieces per bay. Intact, damaged, shortened and open states are discrete. Fires temporarily mask a local navigation area when hazards are enabled. Smoke and debris have bounded lifetimes. The bridge closure mask for a destroyed span is separate from an operable gate.

A raised gate stores its previous stage. A destroyed gate cannot be wound shut. A brass winch works near the jamb from either side, after the corresponding Siege unlock. Closure checks the deck and gate for occupants, restores the old damage stage and adds a local blocker. An AI arrival or a nine-second timeout reopens the connection. Collision changes at command time. The gate and deck visually interpolate for 0.75 s, with repeat input locked during travel. The swept volume has no physics simulation.

Ground wrecks use a hull box and one local navigation mask per destroyed land vehicle. Both are removed at respawn, and the shared dynamic world clears stale boxes on reuse. Aircraft and floating hulls retain their earlier behavior. Journey endpoints now remember rear openings so the related indoor approach is reconsidered on breach. Nearby dynamic updates use the existing grid queue. No universal structural solver, fully deformable interiors, spreading fire or multi-storey collapse.

Run tests/phase8b.test.ts and tests/sandbox.test.ts for bridge, gate, breach, wreck, reset and routing coverage. Check actual clearance around large hulls and the visual transition on slow hardware.
