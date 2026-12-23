## 1. Your role and primary objective

Act as a senior technical artist, environment artist, level designer, world-building director, gameplay programmer and rendering optimization engineer working on Frontline: Ascendant.

Your assignment is to implement all 22 new playable environments documented in the attached Frontline: Ascendant Environment Concept Atlas PDF.

The PDF is the primary visual reference for this assignment. Every environment has a corresponding concept render, gameplay description, proposed dimensions, regional identity and narrative significance.

Your objective is to achieve the highest possible visual fidelity to these concepts while preserving our established high-detail, stylized low-poly art direction and maintaining excellent performance across desktop WebGPU, mobile WebGPU and the existing WebGL2 fallback.

Do not merely create simplified interpretations of the concepts. Reconstruct their architectural richness, composition, scale, atmosphere, environmental storytelling, landmarks and visual density.

These environments must feel like locations in a cohesive, professionally produced fantasy world, not procedural tech demos.

## 2. Non-negotiable art direction

Our visual style is **high-detail low-poly fantasy**, not basic low-poly.

The game must retain:

- Clean, readable geometry.
- Deliberately faceted rock formations.
- Stylized architectural shapes.
- Clean, handcrafted material surfaces.
- Rich, saturated but controlled color palettes.
- Strong silhouette definition.
- Beautiful lighting and atmospheric depth.
- Expressive environmental storytelling.
- Intricate architecture constructed from optimized modular components.
- Large-scale fantasy landmarks.
- Anthropomorphic animal civilization and culture.

The following must be avoided:

- Empty environments.
- Large featureless terrain surfaces.
- Buildings that look like undecorated boxes.
- Excessively repetitive architecture.
- Primitive geometry used as final-quality assets.
- Randomly scattered environmental clutter.
- Unrealistic proportions.
- Floating props and disconnected architecture.
- Excessively noisy photorealistic textures.
- Artificially removing environmental richness in the mobile preset.

Low-poly does not mean low-quality.

A scene containing thousands of efficiently instanced, intelligently placed details can remain highly optimized.

## 3. Mandatory initial repository audit

Before implementing anything, inspect the existing project.

Identify:

- Current rendering architecture.
- Existing WebGPU and WebGL2 rendering paths.
- Terrain generation systems.
- Environment and building generators.
- Asset libraries and reusable geometry.
- Lighting and shadow systems.
- Water rendering.
- Existing map definitions and identifiers.
- World map and campaign integration.
- AI navigation and combat systems.
- Collision and physics architecture.
- Vehicle systems.
- Environmental destruction systems.
- Existing mobile quality presets.
- Existing performance benchmarks.
- Existing automated screenshot comparison tools.
- Existing save-game and progression systems.

Reuse and improve existing systems wherever practical.

Do not replace functioning systems unnecessarily. Do not regress existing maps, gameplay, controls, rendering compatibility, character systems or campaign progression.

Establish a baseline performance report before introducing new environments.

## 4. Reference-driven implementation workflow

For every environment, follow this process.

### Step A — Analyze the concept

Extract the corresponding location render and description from the PDF.

Identify:

- Primary focal landmark.
- Secondary landmarks.
- Architectural style.
- Environmental materials.
- Regional vegetation.
- Color palette.
- Lighting direction.
- Time of day.
- Weather conditions.
- Elevation changes.
- Foreground details.
- Midground architecture.
- Background scenery.
- Traversal routes.
- Narrative details.
- Relative proportions and scale.

Create a map-specific implementation checklist from these observations.

### Step B — Establish the composition

Build the terrain and architectural blockout first.

Ensure the main concept composition can be recreated using an actual in-engine gameplay camera.

Implement the appropriate:

- Camera viewpoint.
- Horizon height.
- Building proportions.
- Landmark placement.
- Pathways.
- Elevation changes.
- Sightlines.
- Foreground framing.
- Background landmarks.

Do not proceed to detailed decoration until the large-scale composition resembles the concept.

### Step C — Reconstruct the architectural detail

Develop reusable architectural kits containing:

- Foundations.
- Walls and wall variations.
- Doors.
- Window frames.
- Roofs.
- Columns.
- Arches.
- Buttresses.
- Balconies.
- Stairs.
- Railings.
- Bridges.
- Decorative trim.
- Banners.
- Lanterns.
- Chimneys.
- Towers.
- Interior modules.

Avoid placing identical buildings repeatedly without modifications.

Use combinations of height, width, roof shape, material variation, architectural attachments and prop clusters to produce believable settlements.

### Step D — Add environmental storytelling

Every location must have evidence of its history and inhabitants.

Use meaningful prop placement:

- Supply crates beside loading platforms.
- Tools beside workshops.
- Books and documents inside archives.
- Cargo beside docks.
- Furniture inside houses.
- Signs near vendors.
- Machinery near industrial facilities.
- Memorials near historical landmarks.
- Expedition equipment near archaeological discoveries.
- Damaged architecture where appropriate.
- Vegetation reclaiming abandoned structures.

Decorative assets should reinforce the location's purpose and narrative.

### Step E — Conduct repeated visual comparisons

Capture an actual in-engine screenshot and compare it with the corresponding PDF render.

Evaluate both images side by side.

Identify what is missing in:

- Architecture.
- Scene density.
- Landscape.
- Terrain detail.
- Lighting.
- Color.
- Scale.
- Atmosphere.
- Foreground composition.
- Background composition.
- Environmental storytelling.

Perform another implementation pass after each comparison.

Do not declare a map finished after a single visual pass.

The objective is comparable visual richness, not pixel-perfect reproduction of concept art.

## 5. Implement all 22 environments

Use the following map requirements together with their corresponding full-page visual references in the PDF.

### MAP 01 — Oathstone Hall

PDF page 3.

Region: Northborn Homelands.

Primary mode: Siege.

Proposed dimensions: 600 × 600 m.

Target capacity: 64–100 players.

Reconstruct the enormous Northborn stronghold built into a snowy mountainside.

Required features:

- Monumental timber great hall with layered roofs.
- Large golden antler decorations.
- Carved timber pillars.
- Multi-level fortified mountain terraces.
- Frozen river valley.
- Large wooden bridges.
- Clan courtyard.
- Hunting lodges.
- Defensive gates.
- Warm braziers and lanterns.
- Frozen waterfalls.
- Dense pine forests.
- Distant mountains.

Create enterable great hall interiors, barracks, stables, kitchens, workshops and defensive towers.

The siege should progress naturally from the lower valley through the village and fortified terraces toward the ancestral hall.

Preserve the warm amber illumination against the cold snowy environment.

### MAP 02 — White Rib Glacier

PDF page 4.

Region: Frostreach.

Primary mode: Open-world expedition.

Proposed dimensions: 1,500 × 1,500 m.

Target capacity: 1–8 players.

Recreate the colossal frozen remains emerging from the glacier.

Required features:

- Gigantic ancient rib-like formations.
- Deep glacial crevasses.
- Translucent-looking ice caves.
- Frozen waterfalls.
- Archaeological expedition camps.
- Ancient ruins emerging through ice.
- Buried observatory.
- Snow-covered bridges and paths.
- Large underground chambers.
- Polar sunrise.
- Auroras and changing weather.

The giant skeletal formations must dominate the landscape and communicate extraordinary scale.

Use distant simplified geometry and layered atmospheric fog instead of rendering every distant object at full detail.

### MAP 03 — Long Night Station

PDF page 5.

Region: Great Tundra.

Primary mode: Survival.

Proposed dimensions: 350 × 350 m.

Target capacity: 1–32 players.

Create an isolated industrial research station surrounded by a frozen wilderness.

Required features:

- Industrial research buildings.
- Elevated enclosed walkways.
- Railway arrival platform.
- Communication towers.
- Large rotating antennas.
- Residential quarters.
- Laboratories.
- Underground records chamber.
- Central heating facility.
- Emergency warning lights.
- Snow accumulation.
- Green auroras.
- Steam and atmospheric fog.

Implement enterable interiors and connected routes between buildings.

Support survival mechanics involving power failures, heating, shelter and recoverable supplies.

Ensure nighttime visibility remains suitable for mobile gameplay.

### MAP 04 — Understep

PDF page 6.

Region: Great Tundra.

Primary mode: Conquest.

Proposed dimensions: 700 × 700 m.

Target capacity: 64–100 players.

Build an enormous inhabited city beneath the frozen tundra.

Required features:

- Gigantic subterranean cavern.
- Multi-level timber settlements.
- Underground markets.
- Warm window illumination.
- Geothermal pools.
- Thermal gardens.
- Freight elevators.
- Mine railways.
- Massive stone support pillars.
- Suspended bridges.
- Residential terraces.
- Underground lake.
- Steam vents.

The environment must feel like a functioning civilization.

Allow players to transition between the frozen surface and the underground city.

Use spatially partitioned rendering so different districts, interiors and vertical layers do not need to be rendered simultaneously.

### MAP 05 — Antler Cairns

PDF page 7.

Region: Great Tundra.

Primary mode: Great Hunt.

Proposed dimensions: 2,000 × 2,000 m.

Target capacity: 1–8 players.

Create an epic northern wilderness and prehistoric migration route.

Required features:

- Monumental antler-covered stone cairns.
- Ancient migration arches.
- Frozen lakes.
- Pine forests.
- Snow-covered hills.
- Migrating wildlife herds.
- Hunting shelters.
- Ancient ceremonial monuments.
- The colossal Crownback creature.
- Remote northern mountains.

The Crownback must be visually impressive, with enormous antlers, thick stylized fur and natural stone-like armor plates.

Implement wildlife tracking through fresh prints, disturbed snow and changing herd behavior. Let players follow a migration across frozen rivers, find shelter during sudden snowstorms and rescue separated animals. Give the Crownback room to move between the cairns without clipping its antlers against the arches.

Use distant herd silhouettes to lead players toward rare encounters. Preserve the herd’s direction and position as it moves into detailed simulation.

### MAP 06 — Nine Lift Exchange

PDF page 8.

Region: Durn Mountains.

Primary mode: Underground Conquest.

Proposed dimensions: 650 × 650 m.

Target capacity: 64–100 players.

Build a vertical city around a shaft so deep that its lower galleries disappear into amber haze. Frame the emerald-lit council district between moving lift cages.

Required features:

- Surface freight terminal and upper industrial district.
- Nine working elevators with distinct landings and visible counterweights.
- Suspended railway station with passing locomotives.
- Black granite arches, copper pipes, brass gears and molten channels.
- Council chambers, residential galleries and deep machinery halls.

Make each lift change which districts connect. Show its destination before boarding. Give infantry a stair or gallery route while mechs cross the broad loading decks. Test boarding, riding and disembarking on all nine lifts.

Let players step out of the freight exchange into a working seat of government. Give the Durn space to tell their own history of the Sundering.

### MAP 07 — Noon Meridian

PDF page 9.

Region: Southern Expanse.

Primary mode: King of the Hill.

Proposed dimensions: 550 × 550 m.

Target capacity: 32–64 players.

Set a great bronze and gold sundial at the heart of a circular sandstone observatory. Its long diagonal shadow should read clearly from the caravan settlement.

Required features:

- Concentric engraved stone rings and radial stairways.
- Western observatory and eastern mirror gardens.
- Broken aqueducts crossing the dunes.
- Terracotta stalls, water channels and distant pyramidal towers.
- Underground astronomical archive.

Build a King of the Hill variant in which the scoring zone follows the dial’s shadow. Drive the visible marker, scoring and AI from the same clock. Keep the boundary legible during sandstorms and with dynamic shadows disabled.

In the archive, let players compare a First Kingdom prediction with the sky above the dial. Leave one reading unexplained.

### MAP 08 — Silt Gardens

PDF page 10.

Region: Southern Expanse.

Primary mode: Conquest.

Proposed dimensions: 750 × 750 m.

Target capacity: 64–100 players.

Compose a single view with dry terraces on one side and flowering oasis gardens on the other. Join the two halves with an aqueduct and working water gates.

Required features:

- Dry riverbed and half-buried sandstone villas.
- Caravan market beneath the aqueduct.
- Bronze irrigation wheels, sluices and stepped channels.
- Oasis palace, palm groves and turquoise pools.
- Underground seed vault.

Let players trace a blocked channel upstream, restore its flow and follow the water back through the settlement. Fill canals in sequence, restart fountains and open garden gates. Update crossings and AI routes as each section fills.

Preserve the seed vault as a discovery. In a campaign version, show the consequences of how communities share the recovered seeds on a later visit.

### MAP 09 — Lantern Fleet

PDF page 11.

Region: Wreckers Coast.

Primary mode: Naval Assault.

Proposed dimensions: 1,800 × 1,800 m.

Target capacity: 32–64 players.

Build a floating city at sunset beneath steep coastal cliffs. Frame the ceremonial flagship through a forest of masts, rigging and lanterns.

Required features:

- Outer evacuation fleet and coastal harbour.
- Floating merchant district with linked decks and pontoon streets.
- Cliffside lighthouse and winding shore paths.
- Partially submerged ship graveyard.
- Weathered hulls, patched white sails and memorial lanterns.

Allow players to sail into the fleet, moor, cross between independently moving vessels and enter wrecks at low tide. Make the ends of each gangway follow their decks. Test crossings at the largest permitted difference in deck height.

Give individual lanterns a connection to missing passengers. Let players discover gaps in the official registers and retain the evidence for comparison at Ledger Steps.

### MAP 10 — Ebbgate

PDF page 12.

Region: Sunken Vale.

Primary mode: Siege.

Proposed dimensions: 800 × 800 m.

Target capacity: 64–100 players.

Build a pale marble city whose streets disappear beneath clear turquoise water. Use the great civic gates as the landmark at both extremes of the tide.

Required features:

- Outer tidal flats and broken ceremonial avenue.
- Flooded marketplace with moorings above the stalls.
- Coral-covered statues and gilded arches.
- Imperial bridge and great civic gates.
- Upper palace district with linked rooftops.

At low tide, lead the siege through exposed courtyards. At high tide, shift movement to boats, roofs and elevated walks. Mark the rising water on columns and give players a way out of every floodable objective area.

Place signs of organized evacuation along the route from the palace to the water.

### MAP 11 — Ledger Steps

PDF page 13.

Region: Sunken Vale.

Primary mode: Expedition.

Proposed dimensions: 350 × 350 m.

Target capacity: 1–6 players.

Lead players down a monumental staircase from a ruined temple into a submerged civic archive. Carve the names into the steps where players can stop and read them.

Required features:

- Sunlit marble vaults with broken roof arches.
- Carved shelves, tablets and bronze registers.
- Moving light patterns and fish passing through doorways.
- Hidden records chambers and visible high-water marks.

Open the archive during a low-water interval. Let a solo player or group reconstruct a passenger list, unlock a chamber and return before the tide turns. Provide a safe retry on the next tide and prevent duplicate rewards.

Compare departure entries with arrival evidence from Lantern Fleet. Distinguish a confirmed match from a missing record. Let players begin this expedition even if they have yet to visit the fleet.

### MAP 12 — Amber Crucible

PDF page 14.

Region: Ashkin Wastes.

Primary mode: Mech Conquest.

Proposed dimensions: 900 × 900 m.

Target capacity: 24–64 players.

Build an industrial complex inside a volcanic caldera. Centre the composition on a suspended machine component large enough to dwarf a player-controlled mech.

Required features:

- Basalt arrival platform and fire amber refinery.
- Cranes carrying glowing crystals between furnace towers.
- Central volcanic furnace and Titan assembly cradle.
- Cooling reservoirs and mechanical bridges.
- Ancient maintenance chamber and sheltered service corridors.

Give mechs room to turn, pass and contest the loading platforms. Connect the same objectives by smaller maintenance passages. Signal each furnace cycle with changes in machinery, light and sound before heat spreads across a route.

Use the scale and age of the maintenance tools to suggest what the Ashkin inherited. Reserve the full Titan discovery for the appropriate Book VII context.

### MAP 13 — Cinder Crossing

PDF page 15.

Region: Ashkin Wastes.

Primary mode: Convoy Escort.

Proposed dimensions: 1,200 × 450 m.

Target capacity: 32–64 players.

Follow a moving industrial convoy through black volcanic cliffs. Keep the next stretch of railway visible across a lava river before the route turns toward it.

Required features:

- Ashkin freight settlement and dispatch yard.
- Black glass canyon beneath natural stone arches.
- Reinforced geothermal railway bridge.
- Industrial tunnel with working gates and steam vents.
- Mountain receiving station above the ash fields.

Make the convoy’s progress determine the active section of the map. Give escorts usable side paths around steam eruptions and a clear way to restart a stalled convoy. Test a complete run through all five sections, including a stop inside the tunnel.

Use stranded workers and isolated settlements to show what reopening this route means.

### MAP 14 — Hollow Cathedral

PDF page 16.

Region: Black Marsh.

Primary mode: Hollow Night.

Proposed dimensions: 700 × 700 m.

Target capacity: 1–16 players.

Let players see a whole cathedral reflected in black water before the mist lifts to reveal the broken tower above it.

Required features:

- Abandoned pilgrimage road and flooded cemetery.
- Bell keeper’s village among twisted trees.
- Shattered stained glass, encroaching roots and boats inside the nave.
- Submerged crypt with candlelight below the surface.
- Upper tower with an enormous hanging bell.

Build a sound puzzle that leads from the village to the bell. Pair each audible clue with a visual or captioned equivalent. Let the intact reflection return at specific moments during Hollow Night encounters. Preserve the illusion on low settings with a separate simplified reflection of the intact silhouette.

Weave fragments of old conversations into the bell sequences. Let a name missing from the official record be heard clearly for the first time.

### MAP 15 — Reedlight Ferry

PDF page 17.

Region: Black Marsh.

Primary mode: Extraction.

Proposed dimensions: 500 × 500 m.

Target capacity: 1–24 players.

Build a stilt village where warm dock lanterns remain visible through blue marsh fog. Give the returning ferry a recognizable light and sound.

Required features:

- Ferry landing and ferryman’s cottage.
- Reed maze with narrow waterways.
- Leaning houses, fishing huts and broken boardwalks.
- Flooded customs house with recoverable documents.
- Old watchtower overlooking the settlement.

Arrive by ferry, search the marsh and return with survivors, supplies or records. Vary water depth and fog between crossings. Make the next departure readable from the village and allow a missed departure to lead into another extraction window.

Let players compare the ferryman’s unofficial list with much older entries in the customs house.

### MAP 16 — Chainhaven

PDF page 18.

Region: Shattered Isles.

Primary mode: Airship Assault.

Proposed dimensions: 1,500 × 1,500 m.

Target capacity: 64–100 players.

Frame the Grand Anchor between a busy airship harbour and a white citadel high above the clouds. Carry the eye upward along enormous golden chains and falling water.

Required features:

- Arrival Harbour with mechanical docking arms.
- Merchant Island with red roofs and white stone streets.
- Grand Anchor with moving links and service galleries.
- Windmill Terraces with working farms.
- High Citadel on the highest island.
- Skyship Yard with vessels under construction.

Make all six districts explorable. Connect them with suspended bridges, moving airships, gliding routes and boarding platforms. Test the trip from harbour to citadel in cloud and clear weather, including a missed landing and recovery.

Show generations of repairs alongside ancient mechanisms whose original purpose the crews only partially understand.

### MAP 17 — Windlass Cay

PDF page 19.

Region: Shattered Isles.

Primary mode: Skyfall.

Proposed dimensions: 400 × 400 m.

Target capacity: 16–32 players.

Arrange small islands around a colossal working winch. Keep the central drum visible as the islands rise, drop and draw together.

Required features:

- Timber landing decks and hanging chains.
- Rotating gears and large wind turbines.
- Moving platforms and retractable bridges.
- Cloud banks sweeping through the arena.

Tie bridge connections and elevation changes to the winch cycle. Show which chain is tightening before its island moves. Give players a chance to finish a crossing or retreat. Check spawn access and objective reachability through a full cycle.

Place crew stations where workers could actually inspect the mechanisms.

### MAP 18 — Smugglers' Loft

PDF page 20.

Region: Shattered Isles.

Primary mode: Team Deathmatch.

Proposed dimensions: 220 × 220 m.

Target capacity: 8–20 players.

Hang an evening harbour from the underside of a floating island. Let warm tavern windows and violet sky outline the playable levels.

Required features:

- Hidden tavern and navigator’s quarters.
- Cargo warehouse with working hoists.
- Suspended marketplace and rope bridges.
- Small airship landing beneath the rock shelf.
- Upper maintenance tunnels and walkable roofs.

Build a compact loop through connected rooms, roofs and hanging platforms. Give each major room more than one approach. Check sightlines from upper decks into both spawn areas and make playable drops easy to distinguish from open sky.

Place the navigator’s chart where a curious player can trace a forgotten route toward the Abyssal Sea.

### MAP 19 — Vermilion Steps

PDF page 21.

Region: Jadewind Isles.

Primary mode: Siege.

Proposed dimensions: 650 × 650 m.

Target capacity: 64–100 players.

Reveal the summit temple from Jade Harbour, then let bamboo, gates and cloud hide and reveal it during the climb.

Required features:

- Jade Harbour fishing village and docks.
- Bamboo Gardens with stone bridges and waterfalls.
- Temple Market beneath rows of paper lanterns.
- Vermilion Staircase framed by ceremonial gates and flowering trees.
- Navigator’s Shrine with layered golden roofs.

Carry the siege uphill through all five districts. Break up the long ascent with terraces, garden paths and side entrances. Let mountain rain give way to brief shafts of sunlight. Preserve a clear route through the mist.

Place navigational markings in the architecture so players can line them up with the islands visible from the shrine.

### MAP 20 — Great Whirlpool

PDF page 22.

Region: Abyssal Sea.

Primary mode: Naval Expedition.

Proposed dimensions: 3,000 × 3,000 m.

Target capacity: 1–32 players.

Make the ocean itself the landmark. From a ship’s deck, show a curved wall of water carrying wreckage past ancient observation towers.

Required features:

- Outer storm belt and lightning-lit horizon.
- Drifting wreckage field and circulating stone fragments.
- Observation towers rising above the waves.
- Inner current and glimpses of submerged gold architecture.
- Submerged entrance and central abyss.

Let crews learn the currents in the outer belt before attempting the inner approach. Align foam, debris drift and vessel motion with the same current field. Provide a route back out and test it with the slowest supported vessel.

Let an immense shadow pass beneath the ship. Keep the central mystery intact until Books VIII and IX.

### MAP 21 — Sounding Line

PDF page 23.

Region: Abyssal Sea.

Primary mode: Deep-Sea Expedition.

Proposed dimensions: 1,200 × 1,200 m, with substantial vertical depth.

Target capacity: 1–8 players.

Begin aboard a research ship and build a continuous sense of descent. At the bottom, frame a luminous avenue between monumental statues, with the expedition craft small enough to establish scale.

Required features:

- Surface research vessel with cranes and diving equipment.
- Sunlight Zone with reefs, fish and shallow wrecks.
- Twilight Zone with bioluminescent wildlife and cliff faces.
- Abyssal Trench with ancient mechanical structures.
- Lost District with illuminated streets and explorable buildings.

Support divers and exploration vehicles. Make depth, oxygen, pressure limits and the return route readable in every layer. Test a full descent, artifact recovery and ascent, then repeat with an early turnaround. Give large marine creatures room to pass through the scene.

Reveal the outer districts of the drowned civilization gradually. Let the first recognizable street change the player’s understanding of what lies below.

### MAP 22 — Far Lantern

PDF page 24.

Region: Abyssal Sea.

Primary mode: Naval Survival.

Proposed dimensions: 2,000 × 2,000 m.

Target capacity: 8–32 players.

Place a solitary lightship in open ocean with no land visible. Its rotating golden beam should be the first thing players look for when a wave breaks over the deck.

Required features:

- Central lightship with traversable decks.
- Mechanical beacon tower and service rooms.
- Floating supply platforms.
- Separated convoy vessels and drifting wreckage.
- Outer storm boundary, distant lightning and lights beneath the sea.

Keep the beacon running, recover survivors and guide scattered ships home as the storm worsens. Make each sweep of the beam help crews locate one another. Track each rescued passenger once, including transfers between vessels.

End with a roll call. Show who came home and whose whereabouts remain unknown. Let the decision to make one more trip carry the weight of the Captain’s belief that no one should be forgotten.

## 6. Carry the atlas through to gameplay

Use the full concept sheet for each map, including the first five. Keep a checklist of named districts, secondary modes, regional connections, weather, palette and story beats. Treat the dimensions and capacities as design targets. Record any necessary departures and the playtest or measurement behind them.

Give the first five maps the same narrative and gameplay attention as the rest.

- **Oathstone Hall** — Let players hear two clans remember the same evacuation differently. Give each account a physical setting along the siege route.
- **White Rib Glacier** — Connect Survey Base, the White Ribs, Glass Canyon, the Buried Observatory and the Silent Heart. Let shelter, changing visibility and discoveries beneath the ice guide the expedition. Keep the nature of the ribs unresolved.
- **Long Night Station** — Let the temperature fall as power fails. Test whether players can restore heat when snow blocks an entrance. Leave the clocks running beside records of disrupted migrations.
- **Understep** — Connect Surface Station, Freight Shaft, Winter Market, Thermal Gardens and Lower City. Let players discover ordinary family life underground before they reach the lake.
- **Antler Cairns** — Make the old migration road legible through the arches, worn ground and herd movement. Keep the Crownback a living herbivore with its own reasons to move.

Use the atlas for visual direction and the World and Narrative Bible v1.0 for continuity. Check current scripts and consequences before changing what a player knows. Treat proposed scenes as design material. Keep future revelations behind their intended story conditions.

Frontline is the game. Ascendant is the world. Let Graft’s story stand on its own. The Captain earns the meaning of the seventh antler by listening to Graft. Preserve that distinction even when ancient monuments, creatures and symbols echo the same shape.

## 7. Build in three phases

Use the atlas production order below. The map numbers in Section 5 are permanent reference numbers, independent of build order.

1. **Expand existing gameplay.** Oathstone Hall → Vermilion Steps → Silt Gardens → Noon Meridian → Long Night Station → Reedlight Ferry → Amber Crucible → Cinder Crossing.
2. **Build shared environmental systems.** Hollow Cathedral → White Rib Glacier → Antler Cairns → Understep → Nine Lift Exchange → Ebbgate → Ledger Steps.
3. **Expand into the sky and ocean.** Smugglers’ Loft → Windlass Cay → Chainhaven → Lantern Fleet → Far Lantern → Great Whirlpool → Sounding Line.

Take Oathstone Hall through the full process first. Play from the frozen crossing to the ancestral chamber, compare the result with page 3 and measure the cost of the busiest courtyard. Use those findings to refine the workflow for the remaining maps.

Give the five flagship environments an additional visual review from a moving player’s perspective. Check the scale of White Rib Glacier, the depth of Nine Lift Exchange, the reflection reveal at Hollow Cathedral, the inter-island journey at Chainhaven and the descent at Sounding Line.

## 8. Integrate each location into Frontline

- Register each location through the existing map and mode systems. Reconcile existing regional entries before adding new identifiers. Preserve existing saves, unlocks and campaign routes.
- Keep the regional atlas a viewer. Launch playable maps through the appropriate game menus and provide a repeatable development route for testing future locations without advancing the live campaign.
- Implement each primary mode from entry through objective resolution, results, replay and exit. Test solo play wherever the listed minimum is one. Verify the listed secondary modes individually and document any missing dependencies.
- Size stairs, doors, decks, lifts, turning spaces and interiors against actual characters, cameras and supported vehicles. Walk the seams where terrain meets architecture.
- Keep collision, navigation, objective markers, sound and animation in agreement when an environment changes. Test what happens when a player or AI companion is already on a moving surface as it changes state.
- Where network play exists, verify that joining late, reconnecting and restarting restore the correct world state. Keep shared outcomes consistent across clients and quality presets.
- Distinguish supported player counts, simulated loads and verified multiplayer sessions in every report.

## 9. Preserve visual richness across rendering paths

Establish frame-time, memory and loading budgets from the project’s targets and baseline measurements. Record the device, renderer, resolution, preset, player load and test route so each comparison can be repeated.

Use modular meshes, instancing, material atlases, distance-based detail, visibility culling and simplified collision where profiling shows a benefit. Stream large environments in sections. Test rapid traversal, sudden camera turns and repeated map changes for stalls, visible gaps and retained resources.

Preserve the skyline, landmark silhouettes, route markers, occupied windows and regional colors on mobile. Reduce the cost of distant animation, shadow updates, transparent layers, reflections and particles first. Keep gameplay cues legible even when an effect is disabled.

A player must still be able to follow the sundial on Noon Meridian, see the impossible reflection at Hollow Cathedral and find the beacon at Far Lantern on the lowest supported preset.

## 10. Verify each map before marking it complete

Maintain one progress table with 22 rows. Track composition, art, primary mode, secondary modes, integration, visual comparisons, performance and outstanding issues separately. Link each claim to its evidence.

For every map, deliver the following.

1. **A reproducible route.** Record how to launch the map, reach its defining view, trigger its signature mechanic, finish the primary objective and return to the menu.
2. **Visual evidence.** Save the concept, first in-engine comparison and revised capture side by side. Record camera position, field of view, time, weather and simulation state. Include matched high and low views, a second angle away from the concept camera and a close view at player height.
3. **Gameplay checks.** Exercise normal completion, failure, recovery and replay. Check spawns, traversal, AI, collision, camera clipping and objective access before, during and after the most disruptive environmental change.
4. **Performance evidence.** Measure typical play and the busiest supported scenario. Report median and 95th-percentile frame times, load time, peak memory and available rendering statistics against the baseline. Identify unavailable counters. Label desktop emulation separately from measurements on physical mobile hardware.
5. **Regression results.** Run relevant automated checks and revisit existing maps that share modified systems. Verify old saves, campaign choices, controls and the WebGL2 fallback. Record the commands, outcomes and remaining failures.

Use actual engine captures for verification. Never substitute concept art, an offline render or a dedicated showcase scene for the playable map.

## 11. Execution and final handoff

Begin with the repository audit and baseline. Continue into implementation, playtesting and revision. Work through all three phases. Keep the project runnable between phases and preserve unrelated work.

If a dependency blocks one feature, document the precise limitation and continue independent work. If work spans sessions, leave a checkpoint with the last verified build, changed files, evidence locations, remaining tasks and the next concrete action.

Finish with a concise report listing playable maps, how to access them, systems added or reused, visual comparisons, measured performance and unresolved work. Mark untested devices and incomplete features explicitly.

The final test is to walk away from the reference viewpoint. Follow a side street, enter a workshop, ride a lift or look back from the far shore. The world should still make sense from there.
