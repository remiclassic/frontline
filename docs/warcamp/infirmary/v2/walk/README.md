# Infirmary walkthrough

Run `node tools/infirmary.mjs --walk` from the repository root with Chrome and Playwright Core. Set WARCAMP_CAPTURES to a scratch directory for screenshots and walk.json. Add `--probe` for the fully upgraded pair alone.

The first two digits of each run identify the clinic and alchemist levels. The suffix indicates first or third person. The route starts on the street, circles past the banner posts, approaches the curtain tie, enters the tent, turns beside the cot and counter, looks at the shelves and ceiling, and exits through the opposite side of the doorway. The runner drives Walker movement and look inputs in the live game with in-memory upgrade changes.

The runner checks waypoint completion, animation and peak wind. Each third-person frame also checks the segment from head to lens plus 9 cm against the pavilion and upgrade meshes. First-person runs use waypoint captures for visual inspection. The ray measures the center line against undeformed geometry. The separate infirmaryWind test uses packed cloth weights at the shader's sway extremes to check post, hinge and aisle clearance.

- [Upgrade combinations](levels.jpg)
- [Ceiling before and after](roof.jpg)
- [Fully upgraded route](route.jpg)
- [Wind samples from the banner and curtain approaches](gust.mp4)
- [Route measurements](walk.json)

## Exterior and contact checks

Run `node tools/infirmary.mjs --walk --outside` with WARCAMP_CAPTURES pointing to a scratch folder. This uses the same WebGPU game and high wind settings as the interior walkthrough. The exterior harness drives the game's Walker in fixed 1/45 second steps between screenshots.

Each clinic and alchemist pairing gets one continuous lap per perspective and 14 separate attempts to walk through obstacles. The runner resets to a clear starting point for each attempt, holds movement toward the surface, turns through 360 degrees and varies camera pitch. The tests cover the banner from the front, post side and behind, both curtain edges from the aisle and front, both crate stacks, the side walls, rear wall and rear guy lines.

In [the results](outside.json), gap is the remaining distance to the waypoint during a lap or the player center's distance from the collision face during a push. Each push expects the Walker radius of 0.34 m within 5 mm. Body counts mesh intersections along six horizontal probes in the direction of pressure, from 0.16 m to 1.73 m above the feet. Hits counts camera center-line intersections during third-person steps. These checks cover player movement and camera clearance, not every vertex of animated clothing or equipment.

- [Exterior lap](perimeter.jpg)
- [Contact views](contacts.jpg)

