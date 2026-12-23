# Offline completion matrix

Baseline 59454b9, 0.9.0-alpha. Each requirement below inherits its section’s source, gameplay, evidence and acceptance gates. A grouped partial assessment means individual bullets have no independent sign-off. Missing items are called out in the gap notes. **Manual verification is pending for every gameplay row**. References identify adjacent automated coverage, not proof of the entire requirement. Browser evidence refers to the named scripted checks only. See PHASE9B.md for changes after this audit.

## Scope and release gates

Phase 9 §§1–3 and 49–56 and Phase 9B §§1–3 and 36–40 govern all rows. Local, browser-native gameplay only. Editor development and online services are intentionally deferred. Preserve save data, keep local checkpoints and run npm run check plus both browser suites. Real device access and subjective play evaluation are blocked here. Release remains open until the manual checklist, every section below and these acceptance gates pass.

- [ ] Every supported game mode can finish.
- [ ] AI teams can complete ordinary matches independently.
- [ ] Castle Siege works on all three castles.
- [ ] Indoor AI can reach supported interior objectives.
- [ ] Existing vehicles are functional and enjoyable to operate.
- [ ] Medical systems complete their full gameplay loop.
- [ ] Vehicle recovery completes its supported gameplay loop.
- [ ] Construction and logistics meaningfully support battles.
- [ ] Commander abilities function within actual matches.
- [ ] Destruction updates collision and navigation correctly.
- [ ] Characters have coherent animations.
- [ ] The visual style is consistent across the game.
- [ ] Grand Campaign can be completed and resumed.
- [ ] Progression persists correctly.
- [ ] Photo Mode exports screenshots.
- [ ] Replay functionality matches its documented capabilities.
- [ ] Mobile controls remain usable.
- [ ] Accessibility settings work.
- [ ] Save recovery is reliable.
- [ ] Repeated matches do not cause uncontrolled resource growth.
- [ ] WebGPU works.
- [ ] WebGL 2 fallback works.
- [ ] Production build succeeds.
- [ ] No known critical release-blocking defects remain.

## Implementation and validation

### 4. ADVANCED INFANTRY GAMEPLAY

**Partially implemented.** Swimming and stance inputs use shared ground checks. Verify free look and invalid transition handling.

- Gameplay sources `src/player/PlayerController.ts`, `src/sim/Soldier.ts`, `src/sim/Match.ts`
- Automated reference `tests/infantry.test.ts`, `tests/sandbox.test.ts`
- Browser Paw tag, swimming, ladder and carry
- Acceptance requires the following capabilities to work together in play and survive restart. Walking · Sprinting · Strafing · Crouching · Prone movement · Leaning · Free look · Stamina · Swimming · Vaulting · Climbing · Ladder traversal · Stair traversal · Third-person movement · Shoulder switching · Camera collision · Equipment interactions · Movement over rubble · Indoor movement · Arcade · Tactical · Simulation-lite

**9B §5 · COMPLETE INFANTRY GAMEPLAY**

Movement · Stamina · Free look · Leaning · Crouching · Prone movement · Swimming · Climbing · Vaulting · First-person camera · Third-person camera · Shoulder switching · Inventory · Equipment pickup · Equipment dropping · Supply sharing · Loadouts · Specialist kits · Contextual interactions · Medical assistance

### 5. ADVANCED FICTIONAL COMBAT SIMULATION

**Partially implemented.** Abstract game handling and feedback exist. Individual retained magazines need gameplay verification.

- Gameplay sources `src/sim/Soldier.ts`, `src/player/PlayerController.ts`, `src/render/Effects.ts`
- Automated reference `tests/classes.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Optional projectile simulation instead of exclusively hitscan behavior · Simplified projectile travel · Stylized projectile trajectories · Material-dependent fictional surface interactions · Configurable penetration and deflection behavior · Improved suppression feedback · Distinct equipment handling characteristics · Improved weapon resting presentation · Equipment deployment animations · Individual magazine tracking · Partially used magazine retention · Configurable fire modes · Improved equipment inspection

**9B §6 · FINISH REMAINING FICTIONAL COMBAT SYSTEMS**

Configurable projectile-based gameplay · Simplified fictional projectile behavior · Individual magazine tracking · Partially used magazine retention · Equipment-specific handling · Suppression presentation · Equipment resting animations · Optical magnification · Picture-in-picture scopes · Low-cost optical fallbacks · Binoculars · Observation equipment · Equipment inspection · Distinct equipment animations

### 6. OPTICS AND OBSERVATION EQUIPMENT

**Partially implemented.** Field optic zoom runs on the main camera. No live secondary picture.

- Gameplay sources `src/player/PlayerController.ts`, `src/ui/UI.ts`
- Automated reference `tests/phase9.test.ts`
- Browser Scout field optic
- Acceptance requires the following capabilities to work together in play and survive restart. Picture-in-picture scopes where performance permits · Simplified optical fallback on lower quality settings · Configurable magnification levels · Original fictional reticle designs · Smooth optical transitions · Binoculars · Observation equipment · Reconnaissance spotting · Contextual map markers · Observation markers with expiration · Equipment-specific HUD information

### 7. COMPLETE THE INFANTRY CLASS SYSTEM

**Partially implemented.** Eight classes share existing kits. Extra specialist identities lack end-to-end roles.

- Gameplay sources `src/config.ts`, `src/sim/Soldier.ts`, `src/sim/Battlegroups.ts`
- Automated reference `tests/classes.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. A distinct purpose · Original visual identity · Class-compatible equipment · Meaningful team contribution · AI support · Appropriate training · Progression integration · Clear strengths and limitations

**9B §7 · COMPLETE SPECIALIST ROLES AND LOADOUTS**

Commander · Squad Leader · Rifleman · Medic · Engineer · Support · Marksman · Scout · Vehicle Specialist · Grenadier · Heavy Specialist · Demolition Specialist · Crewman · Pilot · Field Technician · Distinct gameplay responsibilities · Appropriate equipment · Original visual presentation · AI compatibility · Training information · Progression compatibility · Meaningful contribution to the team

### 8. EXPANDED WOODLAND CHARACTER ROSTER

**Partially implemented.** Eight animal rigs use shared collision. Review seating, hands and LOD transitions.

- Gameplay sources `src/render/creatures/Species.ts`, `src/render/creatures/CharacterRig.ts`, `src/render/creatures/Woodland.ts`
- Automated reference `tests/characters.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Fox Squad Leader · Badger Assault or Rifleman · Rabbit Medic · Otter Engineer · Stag Support · Owl Recon · Beaver Specialist · Squirrel Scout · Raccoon Pilot · Bear Heavy Specialist · Mole Field Technician · Wolf Commander · Custom-shaped animal anatomy · Expressive faces · Distinct silhouettes · Species-specific proportions · Layered clothing · Original equipment · Appropriate paws and feet · Recognizable tails, ears, feathers or antlers · Three gameplay LOD levels · Species-specific first-person arms · Compatible animations

### 9. LOADOUT AND EQUIPMENT DEPTH

**Partially implemented.** Pack shares consumables and remembers starting slot for one match. Full saved kit selection is missing.

- Gameplay sources `src/ui/UI.ts`, `src/sim/Match.ts`, `src/sim/Soldier.ts`
- Automated reference `tests/sandbox.test.ts`
- Browser Field pack
- Acceptance requires the following capabilities to work together in play and survive restart. Primary equipment selection · Secondary equipment selection · Utility equipment · Medical equipment · Observation equipment · Construction equipment · Support equipment · Cosmetic equipment variants · Class-specific sub-kits · Saved loadout presets · Recommended beginner loadouts · Equipment descriptions · Equipment preview models

### 10. COMMANDER GAMEPLAY COMPLETION

**Partially implemented.** Orders and posture affect bots. Check automatic takeover and assignment cancellation.

- Gameplay sources `src/sim/Commander.ts`, `src/ui/CommandUI.ts`
- Automated reference `tests/command.test.ts`
- Browser Commander muster
- Acceptance requires the following capabilities to work together in play and survive restart. Review all friendly squads · Review current assignments · Review objective progress · Monitor supply availability · Monitor vehicle availability · Monitor medical requirements · Monitor construction progress · Review reinforcement availability · Manage battlegroup resources · Assign objectives · Request support · Coordinate transportation · Coordinate recovery · Review reconnaissance information · Review environmental changes

**9B §16 · COMPLETE COMMANDER GAMEPLAY**

Commander overview · Squad assignments · Task monitoring · Objective information · Resource monitoring · Medical requests · Transportation requests · Recovery requests · Construction requests · Reinforcement requests · Supply deliveries · Observation balloons · Reconnaissance aircraft · Scout airship observation · Live observation views · Support cooldowns · Support resource costs · Support availability feedback

### 11. COMMANDER SUPPORT ABILITIES

**Partially implemented.** Muster and courier consume favour. Additional support calls are incomplete.

- Gameplay sources `src/sim/Commander.ts`, `src/sim/Match.ts`
- Automated reference `tests/phase9.test.ts`
- Browser Commander muster
- Acceptance requires the following capabilities to work together in play and survive restart. Clear availability requirements · Resource cost where applicable · Cooldown · Contextual feedback · Visual presentation · Audio presentation · AI compatibility · Game-mode compatibility · Counterbalancing gameplay limitations

### 12. LIVE RECONNAISSANCE VIEWS

**Partially implemented.** Command map exists. Full remote observation feeds are missing.

- Gameplay sources `src/ui/CommandUI.ts`, `src/ui/MapView.ts`
- Automated reference `tests/command.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Observation balloons · Reconnaissance aircraft · Scout airships · Observation towers · Compatible command vehicles · Pan and zoom · Restricted visibility · Temporary observation markers · Clear viewing limitations · Signal availability indicators · Return to commander map

### 13. COMMUNICATIONS INFRASTRUCTURE

**Partially implemented.** Connected lookout income exists. No complete signal network.

- Gameplay sources `src/sim/Commander.ts`, `src/sim/Match.ts`
- Automated reference `tests/construction.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Communications posts · Radio structures · Observation stations · Command tents · Relay structures · Communications vehicles where appropriate · Faction-specific communications visuals · Access to certain support abilities · Improved team information sharing · Expanded command availability · Improved logistics coordination · Outpost functionality

### 14. COMPLETE FORWARD OPERATING BASE GAMEPLAY

**Partially implemented.** FOBs support supplies and spawning. Check inaccessible placements and repeated losses.

- Gameplay sources `src/sim/Match.ts`, `src/world/NavGrid.ts`
- Automated reference `tests/construction.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Base headquarters · Communications structures · Spawn shelters · Supply depots · Medical stations · Repair facilities · Observation towers · Reinforced shelters · Protective barriers · Camouflage shelters · Storage structures · Faction-specific decorations · Original fictional defensive structures · Construction previews · Resource requirements · Construction progress · Repair · Removal · Damage feedback · Structure health · Ownership · Spawn availability · Base accessibility · Navigation updates

**9B §17 · COMPLETE CONSTRUCTION AND LOGISTICS**

Headquarters · Forward bases · Spawn shelters · Communications structures · Observation stations · Supply depots · Medical stations · Repair stations · Reinforced shelters · Protective barriers · Camouflage structures · Faction-specific deployables · Construction resource management · Ammunition resources · Medical resources · Repair resources · Optional fuel · Construction previews · Placement feedback · Construction progress · Damage states · Repair · Resource consumption · Spawn availability · Communications availability · Navigation consistency

### 15. ADVANCED LOGISTICS ECONOMY

**Partially implemented.** Trucks unload supplies. Demand-aware multi-stop operations are incomplete.

- Gameplay sources `src/sim/Match.ts`, `src/sim/AI.ts`
- Automated reference `tests/construction.test.ts`
- Browser Parked truck
- Acceptance requires the following capabilities to work together in play and survive restart. Construction supplies · Ammunition supplies · Medical supplies · Repair supplies · Optional vehicle fuel · Mission-specific supplies · Supply depots · Supply transfers · Vehicle cargo · Air transport · Water transport · Rail transport where supported · Automated supply requests · Base resource warnings · Logistics priorities

### 16. SPAWN AND REINFORCEMENT SYSTEM

**Partially implemented.** Waves and blocked site notices exist. Verify interruption and wave fairness.

- Gameplay sources `src/sim/Match.ts`, `src/ui/UI.ts`
- Automated reference `tests/phase9.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Headquarters · Rally points · Forward operating bases · Spawn shelters · Friendly objectives · Campaign reinforcement locations · Clear spawn availability · Temporary spawn restrictions · Resource-dependent spawning · Configurable reinforcement delays · Spawn wave options · Spawn capacity · Damaged spawn infrastructure · Spawn-related map indicators

### 17. VEHICLE SYSTEM COMPLETION

**Partially implemented.** Seat, motion and component state share a chassis model. Inspect doors and controls per chassis.

- Gameplay sources `src/sim/Vehicle.ts`, `src/sim/Match.ts`, `src/player/PlayerController.ts`
- Automated reference `tests/vehicles.test.ts`, `tests/vehicledepth.test.ts`
- Browser Vehicle paint and training
- Acceptance requires the following capabilities to work together in play and survive restart. Ground vehicle handling · Tracked vehicle movement · Amphibious transitions · Watercraft · Helicopter flight · Biplane flight · Airship movement · Train operation · Recovery vehicles · Medical vehicles · Passenger transport · Vehicle cargo · Crew roles · Vehicle repair · Vehicle damage · Persistent wrecks · Vehicle towing · Vehicle recovery · Engine start and stop · Parking behavior · Manual vehicle pushing using simplified game rules · Vehicle assignment and ownership · Crew permissions · Improved seat switching · Contextual passenger controls · Improved cockpit and vehicle optics · Configurable vehicle equipment · Improved damage indicators

**9B §8 · COMPLETE VEHICLE GAMEPLAY**

Light transport · Armored personnel carriers · Logistics trucks · Tanks · ATVs · Medical transport · Helicopters · Patrol boats · Motorcycles and sidecars · Amphibious transport · Recovery vehicles · Biplanes · Armored trains · Airships · Driving · Steering · Acceleration · Braking · Suspension · Terrain response · Vehicle collision · Vehicle cameras · Passenger seating · Seat switching · Entry and exit · Working doors · Engine controls · Parking · Vehicle assignments · Crew permissions · Cargo · Supply loading · Supply unloading · Medical transportation · Vehicle towing · Vehicle pushing · Recovery · Repair · Damage states · Persistent wrecks · Vehicle audio · Vehicle animation · AI operation

**9B §9 · AUTONOMOUS VEHICLE OPERATIONS**

Request transportation · Locate available vehicles · Board vehicles · Transport passengers · Unload passengers · Deliver supplies · Perform medical transportation · Request repairs · Request recovery · Recover compatible disabled vehicles · Tow compatible vehicles · Return to appropriate facilities · Resume valid assignments · Empty vehicles repeatedly driving without purpose · AI endlessly attempting to enter unavailable seats · Vehicles becoming permanently stuck · Passengers remaining inside vehicles indefinitely · Invalid towing relationships · Unreachable transportation requests · Contradictory vehicle assignments

### 18. VEHICLE VARIANTS AND SPECIALIZATION

**Partially implemented.** Six optional replacements. Check compatible maps and return routes.

- Gameplay sources `src/sim/Vehicle.ts`, `src/render/Coachwork.ts`
- Automated reference `tests/sandbox.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Infantry fighting vehicle variants · Armored reconnaissance variants · Command vehicles · Heavy transport variants · Engineering vehicles · Amphibious landing craft · Additional logistics configurations · Medical configurations · Recovery configurations · Appearance · Passenger capacity · Cargo capacity · Mobility · Support functionality · Component condition · Resource requirements · Faction identity

### 19. ADVANCED VEHICLE CONDITION

**Partially implemented.** Component damage and wrecks have discrete states. Visual damage coverage varies.

- Gameplay sources `src/sim/Vehicle.ts`, `src/render/Views.ts`, `src/sim/Match.ts`
- Automated reference `tests/vehicledepth.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Overall condition · Mobility condition · Equipment condition · Communications condition · Passenger capacity availability · Repair requirements · Disabled states · Recoverable states · Destroyed states · Damaged panels · Smoke · Sparks · Reduced movement presentation · Damaged wheels or tracks · Broken decorative components · Persistent wreck appearance

### 20. FACTION DIFFERENTIATION

**Partially implemented.** Six identities share core movement. Validate pairing and contrast.

- Gameplay sources `src/sim/Factions.ts`, `src/render/creatures/Culture.ts`
- Automated reference `tests/factions.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Golden Crown · Ironwood Pact · Frostborn · Sunstone League · Tidewatch Alliance · Blackthorn Order · Heraldry · Architecture · Uniforms · Clothing materials · Equipment appearance · Vehicle designs · Headquarters appearance · Environmental decoration · Radio personalities · Character portraits · Interface accents · Campaign presentation · Original faction lore · Available sub-kits · Vehicle availability · Battlegroup configurations · Logistics capacity · Construction options · Support abilities · Resource priorities

**9B §18 · COMPLETE FACTION DIFFERENTIATION**

Heraldry · Colors · Banners · Clothing · Equipment appearance · Vehicle finishes · Headquarters appearance · Architecture · Character dialogue · Original lore · Battlegroup composition · Available roles · Equipment sub-kits · Vehicle availability · Logistics capacity · Construction options · Support availability · Reinforcement resources

### 21. BATTLEGROUP COMPLETION

**Partially implemented.** Force templates affect seats and supply. Test full rotations with compatible faction pairs.

- Gameplay sources `src/sim/Battlegroups.ts`, `src/sim/Commander.ts`
- Automated reference `tests/factions.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Light infantry · Mechanized infantry · Armored forces · Air mobility · Reconnaissance · Logistics · Engineering · Medical support · Castle defense · Castle assault · Combined arms · Available infantry roles · Squad composition · Vehicle availability · Starting resources · Support abilities · Reinforcement rules · Compatible maps · Compatible game modes · Recommended battle sizes · Strengths · Limitations

**9B §19 · COMPLETE BATTLEGROUPS**

Infantry composition · Vehicle availability · Resource availability · Logistics requirements · Commander support · Reinforcement behavior · Compatible battlefield layers · Compatible game modes

### 22. COMPLETE TACTICAL MAP EXPERIENCE

**Partially implemented.** Orders and markers share terrain data. Check inaccessible route updates.

- Gameplay sources `src/ui/MapView.ts`, `src/ui/CommandUI.ts`
- Automated reference `tests/command.test.ts`
- Browser Territory control
- Acceptance requires the following capabilities to work together in play and survive restart. Zooming · Panning · Coordinate grids · Elevation information · Building floor information · Objective ownership · Friendly squad information · Vehicle information · Construction information · Medical requests · Recovery requests · Logistics routes · Communications availability · Destroyed infrastructure · Unavailable bridges · Gates and drawbridges · Environmental hazards · Reconnaissance markers · Temporary annotations · Order status

### 23. MISSING GAME MODES

**Partially implemented.** Fifteen distinct entries including open-ended Sandbox. Verify autonomous outcomes and mode gaps.

- Gameplay sources `src/sim/Modes.ts`, `src/sim/Match.ts`
- Automated reference `tests/modes.test.ts`, `tests/modes2.test.ts`
- Browser Three new modes, RAAS and Territory
- Acceptance requires the following capabilities to work together in play and survive restart. Seeded objective placement · Search progress · Reconnaissance participation · Objective discovery · Clear mission feedback · AI compatibility · Balanced match progression · Sequential or parallel objectives · Attacking and defending roles · Structure condition · Objective availability · Configurable match duration · Clear victory conditions · AI participation · Destruction-aware navigation · Compact objective areas · Shorter matches · Limited vehicle availability · Simplified logistics · Faster deployment · Accessible gameplay · Mission briefings · Optional objectives · Reconnaissance missions · Rescue missions · Medical support missions · Vehicle transportation missions · Environmental exploration · Castle missions · Survival challenges · Recovery missions · Branching outcomes

**9B §20 · COMPLETE EVERY OFFLINE GAME MODE**

Initialization · Deployment · Objective logic · AI participation · Match timer · Reinforcement rules · Tickets where applicable · Victory conditions · Defeat conditions · Draw conditions · Match results · Progression rewards · Cleanup · Advance and Secure · Random Advance and Secure · Invasion · Territory Control · Conquest · King of the Hill · Team Deathmatch · Frontlines · Convoy · Survival · Sandbox · Castle Siege · Hidden Supplies · Objective Destruction · Skirmish · Special Operations

### 24. CASTLE SIEGE COMPLETION

**Partially implemented.** Three siege maps use sequential objectives. Verify each stage after gate loss.

- Gameplay sources `src/sim/Modes.ts`, `src/world/Dynamic.ts`, `src/world/Indoor.ts`
- Automated reference `tests/phase8b.test.ts`
- Browser Siege drill, gate, stair and ladder
- Acceptance requires the following capabilities to work together in play and survive restart. Oakheart Keep · Frostwatch Citadel · Sunstone Fortress · Functional entrances · Working gates · Working drawbridges · Accessible courtyards · Accessible towers · Wall walkways · Multi-floor interiors · Staircases · Underground passages where appropriate · Supply facilities · Medical facilities · Destructible sections · Dynamic navigation · Functional AI · Heraldic banners · Lanterns · Interior furniture · Castle architecture · Environmental audio · Character interactions · Dynamic weather · Persistent damage

**9B §10 · COMPLETE ENVIRONMENTAL DESTRUCTION**

Houses · Cottages · Barns · Workshops · Warehouses · Headquarters tents · Watchtowers · Castle walls · Castle towers · Gatehouses · Bridges · Wooden platforms · Fences · Doors · Windows · Shutters · Trees · Environmental props · Modular damage states · Pre-fractured geometry · Authored damaged variants · Partial collapse · Pooled debris · Simplified physics · Persistent rubble · Localized navigation changes · Localized collision changes

**9B §11 · COLLISION AND NAVIGATION CONSISTENCY**

Visible geometry · Collision geometry · Navigation · Interaction state · Damage state · Tactical map information · Invisible walls · Walkable intact structures · Invalid collapsed floors · Floating environmental objects · Destroyed bridges remaining navigable · Closed gates remaining navigable · Open gates incorrectly blocking movement · Vehicle wreck collision errors · AI becoming permanently trapped · Players becoming permanently trapped

**9B §21 · COMPLETE CASTLE SIEGE**

Oakheart Keep · Frostwatch Citadel · Sunstone Fortress · Gatehouses · Gates · Drawbridges · Courtyards · Keeps · Towers · Guard rooms · Staircases · Wall walkways · Upper floors · Supply areas · Medical areas · Accessible underground spaces where supported · Interior furniture · Environmental lighting · Destructible structural sections

### 25. LARGER BATTLEFIELD ARCHITECTURE

**Partially implemented.** Existing map extents are finite. Large streaming regions remain unverified.

- Gameplay sources `src/world/Layout.ts`, `src/world/NavGrid.ts`, `src/sim/Scale.ts`
- Automated reference `tests/mapsize.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. 400 × 400 metres · 600 × 600 metres · 1 × 1 kilometre · 2 × 2 kilometres · Experimental 4 × 4 kilometres · Terrain chunking · Spatial partitioning · Visibility culling · Distance-based detail · Navigation regions · Asset streaming · Lazy initialization · Distant simulation · Environmental LOD · Resource cleanup · Map coordinate precision

**9B §29 · BATTLEFIELD SCALE AND PERFORMANCE**

400 × 400 metres · 600 × 600 metres · 1 × 1 kilometre · 2 × 2 kilometres · Experimental 4 × 4 kilometres · Terrain chunking · Spatial partitioning · Visibility culling · Navigation regions · Distance-based simulation · Environmental LOD · Lazy initialization · Asset loading · Resource cleanup

### 26. LARGE-SCALE BATTLE OPTIMIZATION

**Partially implemented.** Budgeted updates and LOD exist. Large teams remain experimental.

- Gameplay sources `src/sim/AI.ts`, `src/render/ActorBatch.ts`, `src/render/Culler.ts`
- Automated reference `tests/scale.test.ts`
- Browser 20 and 50 per side smoke
- Acceptance requires the following capabilities to work together in play and survive restart. 6 vs. 6 · 12 vs. 12 · 20 vs. 20 · 32 vs. 32 · 50 vs. 50 · AI scheduling · Pathfinding · Squad coordination · Animation LOD · Character rendering · Vehicle rendering · Terrain rendering · Destruction · Physics · Dynamic navigation · Shadow rendering · Environmental effects

### 27. ADVANCED AI COMPLETION

**Partially implemented.** Reservations cover rescue and recovery. Check persistent stalls and conflicting orders.

- Gameplay sources `src/sim/AI.ts`, `src/sim/Assignments.ts`, `src/sim/Commander.ts`
- Automated reference `tests/ai.test.ts`, `tests/ai2.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. AI commanders · Squad leaders · Infantry · Medics · Engineers · Logistics crews · Vehicle crews · Recovery crews · Aircraft pilots · Boat operators · Castle navigation · Indoor navigation · Multi-floor navigation · Dynamic route changes · Construction behavior · Medical transport · Reconnaissance · Resource management · Environmental interactions · Morale · Companions

**9B §12 · COMPLETE ADVANCED AI**

AI commanders · AI squad leaders · Infantry · Medics · Engineers · Logistics crews · Vehicle crews · Recovery crews · Aircraft operators · Boat operators · Companion characters · Receive assignments · Understand current objectives · Select valid destinations · Complete assigned tasks · Cancel invalid tasks · Request assistance · Recognize inaccessible destinations · Reassign responsibilities · Recover from temporary failures · Navigate changing environments · Resume appropriate duties · Task completion · Task failure · Stuck duration · Reassignment frequency · Objective participation · Vehicle utilization · Medical participation · Logistics participation · Construction participation

**9B §13 · COMPLETE INDOOR AND MULTI-FLOOR AI**

Building entrances · Interior rooms · Doorways · Ground floors · Upper floors · Staircases · Ladders · Balconies · Accessible rooftops · Castle towers · Castle walkways · Gatehouses · Underground corridors · Floor-aware navigation · Vertical connections · Connection availability · Dynamic obstacles · Doorway occupancy · Stairway occupancy · Route invalidation · Localized path updates · Stuck-agent recovery

**9B §14 · COMPLETE AI SQUAD BEHAVIOR**

Follow leadership assignments · Maintain reasonable cohesion · Regroup · Board vehicles · Unload vehicles · Enter buildings · Navigate narrow environments · Share supplies · Assist casualties · Respond to changing objectives · Adapt to unavailable routes · Return to normal responsibilities after temporary tasks

**9B §15 · COMPLETE MEDICAL GAMEPLAY**

Injury states · Bandaging · Healing · Reviving · Casualty dragging · Casualty carrying · Assistance requests · Medical supply sharing · Medical vehicle loading · Medical vehicle unloading · Medical station treatment · Returning recovered characters to gameplay

### 28. AUTONOMOUS BATTLEFIELD DIRECTOR

**Partially implemented.** Events can interrupt normal play. Verify frequency and completion under stress.

- Gameplay sources `src/core/Events.ts`, `src/sim/Match.ts`
- Automated reference `tests/sim.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Match progression · Player activity · Squad activity · Objective participation · Vehicle utilization · Medical requests · Supply requirements · Environmental damage · AI failures · Repetitive gameplay · Campaign conditions · Medical assistance requests · Transportation requests · Vehicle recovery requests · Supply shortages · Environmental changes · Reinforcement events · Companion interactions · Optional mission objectives

### 29. PERSISTENT WOODLAND WORLD

**Partially implemented.** Nine regions use paired rivals. No independent economies for all six factions.

- Gameplay sources `src/core/Realm.ts`, `src/ui/RealmUI.ts`
- Automated reference `tests/realm.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Faction territories · Castles · Settlements · Forest regions · Mountains · Coastal regions · Supply routes · Rivers · Important locations · Contested territories · Territory ownership · Faction resources · Army availability · Battlegroup availability · Regional conditions · Persistent campaign progression · Branching battle outcomes · Faction reputation · Strategic decisions · Campaign events

### 30. GRAND CAMPAIGN GAMEPLAY

**Partially implemented.** Battle settlement updates slots. Test all endings and stale writes in browser.

- Gameplay sources `src/core/Realm.ts`, `src/Game.ts`
- Automated reference `tests/realm.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Strategic map selection · Regional objectives · Campaign turns · AI-controlled faction decisions · Persistent territory ownership · Resource production using abstract game values · Army recovery · Reinforcements · Battlegroup management · Companion participation · Castle defense · Castle capture · Regional events · Campaign victory conditions · Play battles as infantry · Play battles as commander · Spectate autonomous battles · Resolve selected battles through simplified simulation · Continue a saved campaign

**9B §22 · POLISH GRAND CAMPAIGN**

Faction selection · Territory ownership · Campaign turns · AI faction decisions · Resource availability · Regional objectives · Battle selection · Army availability · Reinforcements · Castle battles · Victory outcomes · Defeat outcomes · Campaign events · Persistent companions · Reputation · Campaign saves · Campaign loading · Campaign completion

### 31. CHARACTER PERSONALITY AND CAMPAIGN RELATIONSHIPS

**Partially implemented.** Operation and kingdom bonds use roster slots. Check voice repetition and role continuity.

- Gameplay sources `src/core/Companions.ts`, `src/sim/Soldier.ts`
- Automated reference `tests/phase8b.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Character biographies · Individual personalities · Campaign history · Individual statistics · Friendship indicators · Teamwork indicators · Character achievements · Contextual conversations · Reactions to campaign outcomes · Reactions to environmental conditions · Gratitude · Encouragement · Friendly rivalry · Victory celebrations

**9B §23 · POLISH COMPANIONS AND CHARACTER RELATIONSHIPS**

Personalities · Character biographies · Contextual dialogue · Friendly interactions · Gratitude · Encouragement · Squad acknowledgements · Campaign memories · Reputation reactions · Teamwork history · Victory celebrations

### 32. COMPLETE OFFLINE PROGRESSION

**Partially implemented.** Achievements and faction reputation persist. Verify rewards after restarts.

- Gameplay sources `src/core/Career.ts`, `src/Game.ts`
- Automated reference `tests/career.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Career ranks · Class mastery · Character-specific mastery · Faction reputation · Campaign achievements · Match medals · Gameplay achievements · Cosmetic unlocks · Character outfits · Equipment finishes · Vehicle liveries · Heraldic banners · Character portraits · Match history · Campaign history · Lifetime statistics · Objective participation · Squad leadership · Medical support · Logistics · Construction · Vehicle transportation · Vehicle recovery · Reconnaissance · Campaign participation · Teamwork

**9B §24 · POLISH PROGRESSION AND PLAYLISTS**

Career progression · Class mastery · Character mastery where supported · Faction reputation · Campaign progression · Achievements · Medals · Cosmetic rewards · Match history · Favorite maps · Favorite modes · Offline playlists · Match rotation · Persistent settings

### 33. MATCH ROTATION AND OFFLINE PLAYLISTS

**Partially implemented.** Six presets advance via results. Persistent custom queues are missing.

- Gameplay sources `src/core/Rotation.ts`, `src/Game.ts`
- Automated reference `tests/rotation.test.ts`
- Browser Quick Play
- Acceptance requires the following capabilities to work together in play and survive restart. Quick Play · Random Battle · Infantry Playlist · Vehicle Playlist · Castle Siege Playlist · Special Operations Playlist · Campaign Playlist · Favorite maps · Favorite modes · Custom playlists · Automatic map rotation · Automatic faction rotation · Optional battlegroup rotation · Configurable difficulty progression

### 34. TRAINING AND FIELD GUIDE

**Partially implemented.** Searchable drills and manual exist. Check all input methods and coverage.

- Gameplay sources `src/core/Training.ts`, `src/ui/UI.ts`
- Automated reference `tests/training.test.ts`
- Browser Training facility
- Acceptance requires the following capabilities to work together in play and survive restart. Infantry controls · Movement · Camera controls · Classes · Specialist roles · Equipment · Optics · Medical systems · Construction · Logistics · Vehicles · Aircraft · Watercraft · Trains · Commander abilities · Reconnaissance · Tactical maps · Castle Siege · Destruction · Campaigns · Accessibility · Mobile controls

### 35. PHOTO MODE

**Partially implemented.** Free camera and PNG export exist. Depth of field and object collision remain open.

- Gameplay sources `src/ui/PhotoMode.ts`, `src/Game.ts`
- Automated reference `tests/phase9.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Free camera · Camera rotation · Zoom · Field of view · Camera speed · Depth of field where supported · Exposure adjustment · Time-of-day preview · HUD hiding · Character visibility options · Screenshot capture · Woodland characters · Squads · Vehicles · Castles · Battlefields · Campaign locations · Weather · Environmental destruction

**9B §25 · COMPLETE PHOTO MODE AND REPLAY**

Free camera movement · Camera rotation · Zoom · Field of view · Camera speed · HUD hiding · Screenshot composition · PNG export · Camera collision where appropriate · Return to gameplay · Playback · Pause · Available camera modes · Recorded event accuracy · Timeline navigation where supported · Resource cleanup · Storage limits · Compatibility with match results

### 36. OFFLINE BATTLE REPLAYS

**Partially implemented.** Recent position history only. No saved playback or full simulation.

- Gameplay sources `src/ui/Highlights.ts`, `src/ui/UI.ts`
- Automated reference `tests/highlights.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Replay playback · Pause · Playback speed · Timeline seeking where technically practical · Free camera · Soldier camera · Vehicle camera · Commander overview · HUD hiding · Match summary

### 37. COMPLETE VISUAL QUALITY PASS

**Partially implemented.** Batched scenery and character views. Inspect capture quality across biomes.

- Gameplay sources `src/render/Renderer.ts`, `src/world/WorldBuilder.ts`, `src/render/Views.ts`
- Automated reference `tests/artReview.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Characters · Faces · Fur · Feathers · Clothing · Armor · Capes · Equipment · First-person arms · Weapons · Vehicles · Headquarters · Tents · Buildings · Castle architecture · Interiors · Trees · Vegetation · Terrain · Mountains · Roads · Water · Clouds · Weather · Lighting · Shadows · Atmospheric depth · Destruction · Visual effects

**9B §26 · PREMIUM LOW-POLY GRAPHICS PASS**

Animal anatomy · Character faces · Character silhouettes · Layered clothing · Armor · Capes · Equipment · First-person arms · Vehicles · Vehicle interiors · Headquarters · Canvas tents · Buildings · Castles · Interior spaces · Trees · Vegetation · Terrain · Mountains · Water · Roads · Clouds · Weather · Lighting · Shadows · Atmospheric depth · Destruction effects · Premium stylized low-poly geometry · Warm cinematic sunlight · Cool atmospheric shadows · Handcrafted visual composition · Recognizable woodland species · Medieval fantasy clothing · Retro-industrial machinery · Original heraldic identities · Primitive-looking characters · Generic rectangular buildings · Box-like vehicles · Empty landscapes · Flat lighting · Overly realistic military assets · Inconsistent artistic styles

### 38. ANIMATION QUALITY PASS

**Partially implemented.** Procedural gait and gestures exist. Inspect airborne and seated transitions.

- Gameplay sources `src/render/creatures/CharacterRig.ts`, `src/render/Views.ts`, `src/render/creatures/FirstPerson.ts`
- Automated reference `tests/characters.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Walking · Running · Sprinting · Crouching · Prone movement · Turning · Climbing · Swimming · Vaulting · Aiming · Reloading · Equipment interactions · Medical treatment · Casualty carrying · Vehicle entry · Vehicle exit · Passenger poses · Construction · Gestures · Character conversations · Victory poses · Incapacitation · Ears · Tails · Capes · Clothing · Scarves · Feathers · Equipment straps

**9B §4 · COMPLETE CHARACTER ANIMATION**

Idle animations · Breathing · Walking · Running · Sprinting · Turning · Strafing · Crouching · Prone movement · Jumping · Landing · Swimming · Climbing · Vaulting · Ladder traversal · Stair traversal · Aiming · Reloading · Equipment switching · Medical treatment · Casualty carrying · Casualty dragging · Vehicle entry · Vehicle exit · Passenger seating · Construction · Gestures · Conversations · Victory celebrations · Incapacitation · Foot sliding · Floating characters · Abrupt transitions · Unnatural joint angles · Incorrect hand placement · Equipment clipping · Cape clipping · Tail clipping · Severe vehicle seating clipping · Stiff mannequin-like poses · Ears · Tails · Antlers through natural head movement · Feathers · Capes · Scarves · Clothing · Equipment straps

### 39. COMPLETE AUDIO EXPERIENCE

**Partially implemented.** Procedural cues and volume buses exist. Listening and repetition checks remain.

- Gameplay sources `src/audio/Audio.ts`, `src/Game.ts`, `src/ui/Access.ts`
- Automated reference `tests/access.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Character footsteps · Surface-dependent footsteps · Indoor acoustics · Environmental ambience · Weather · Water · Equipment · Vehicles · Aircraft · Trains · Boats · Construction · Destruction · Castle gates · Drawbridges · Medical interactions · Recovery interactions · Character dialogue · Commander notifications · Objective notifications · Campaign music · Menu ambience · Victory and defeat music

**9B §27 · COMPLETE AUDIO PRESENTATION**

Character footsteps · Surface variation · Indoor acoustics · Equipment audio · Swimming · Vehicle engines · Aircraft · Airships · Trains · Boats · Medical interactions · Vehicle recovery · Construction · Destruction · Environmental fires · Castle gates · Drawbridges · Companion dialogue · Commander notifications · Objective notifications · Environmental ambience · Menu music · Campaign music · Victory and defeat presentation

### 40. COMPLETE GAME UX/UI PASS

**Partially implemented.** Shared modal system. Test small-screen layouts, focus and scrolling.

- Gameplay sources `src/ui/UI.ts`, `src/ui/OpsUI.ts`, `src/ui/RealmUI.ts`
- Automated reference `tests/touch.test.ts`
- Browser Menu, deployment
- Acceptance requires the following capabilities to work together in play and survive restart. Main menu · Quick Play · Custom Battle · Faction selection · Character selection · Class selection · Loadout selection · Battlegroup selection · Deployment · Infantry HUD · Third-person HUD · Vehicle HUD · Inventory · Squad management · Tactical map · Commander interface · Construction interface · Logistics interface · Medical interface · Recovery interface · Castle Siege interface · Campaign map · Campaign progression · Character relationships · Career · Achievements · Customization · Match results · Training · Field guide · Settings · Accessibility · Photo mode · Replay playback · Original heraldry · Actual rendered character portraits · Actual vehicle previews · Actual map previews · Warm neutral colors · Subtle fantasy decoration · Refined typography · Clear icons · Consistent spacing · Accessible contrast · Responsive layouts

**9B §28 · PLAYER-FACING UX/UI COMPLETION**

Main menu · Quick Play · Custom Battle · Character selection · Class selection · Faction selection · Battlegroup selection · Loadouts · Deployment · Infantry HUD · Vehicle HUD · Inventory · Commander interface · Tactical map · Construction · Logistics · Medical interactions · Recovery interactions · Castle Siege · Grand Campaign · Companion information · Progression · Match results · Field manual · Training · Settings · Photo Mode · Replay playback

### 41. DESKTOP AND MOBILE EXPERIENCE

**Partially implemented.** Landscape touch controls use viewport insets. Test on physical devices.

- Gameplay sources `src/ui/Touch.ts`, `src/core/Input.ts`, `src/ui/mobile.css`
- Automated reference `tests/touch.test.ts`
- Browser Touch emulation
- Acceptance requires the following capabilities to work together in play and survive restart. Keyboard and mouse · Controller · Mobile touch controls · Infantry movement · Camera controls · Equipment · Inventory · Swimming · Climbing · Medical interactions · Vehicles · Aircraft · Commander mode · Construction · Castle interactions · Campaign navigation

**9B §32 · MOBILE COMPLETION**

Touch movement · Camera movement · Infantry actions · Equipment slots · Inventory · Medical interactions · Vehicle driving · Aircraft controls · Swimming · Climbing · Castle interactions · Commander mode · Tactical map · Grand Campaign · Settings · Overlapping buttons · Unreadable information · Inaccessible interactions · Unexpected touch cancellation · Accidental inputs · Controls shifting during active touches

### 42. ACCESSIBILITY AND SETTINGS

**Partially implemented.** Accessibility settings and bindings exist. Controller-only coverage remains incomplete.

- Gameplay sources `src/ui/Access.ts`, `src/core/Settings.ts`, `src/core/Input.ts`
- Automated reference `tests/access.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Full key rebinding · Controller configuration · Touch configuration · Mouse sensitivity · Camera sensitivity · Field of view · HUD scaling · Interface scaling · Colorblind palettes · High-contrast options · Reduced motion · Camera shake adjustment · Head-bob adjustment · Hold-versus-toggle options · Subtitle configuration · Directional captions · Audio configuration · Camera distance · Aim accessibility options · Contextual interaction timing · Graphics presets · Dynamic resolution

### 43. FULL PERFORMANCE OPTIMIZATION

**Partially implemented.** Quality and profiling controls exist. Profile disposal and repeated sessions.

- Gameplay sources `src/render/Renderer.ts`, `src/render/Culler.ts`, `src/Game.ts`
- Automated reference `tests/bench.test.ts`
- Browser Repeated matches
- Acceptance requires the following capabilities to work together in play and survive restart. CPU frame time · GPU frame time · Draw calls · Triangle counts · Shader costs · Animation costs · AI costs · Navigation costs · Physics costs · Destruction costs · Memory · GPU resources · JavaScript heap · Loading time · Resource cleanup · Geometry batching · Instancing · Shared materials · Character LOD · Vehicle LOD · Vegetation LOD · Terrain LOD · Animation LOD · Interior visibility management · Spatial partitioning · Shader optimization · Particle pooling · Dynamic resolution · Shadow budgets · Adaptive quality · Lazy loading · Efficient resource disposal

**9B §30 · RENDERING OPTIMIZATION**

CPU frame time · GPU frame time · Draw calls · Triangle counts · Materials · Shader costs · Animation costs · AI costs · Navigation costs · Physics costs · Destruction costs · JavaScript heap · GPU resource usage · Loading times · Resource cleanup · Expensive vegetation · Character animation overhead · Vehicle rendering · Castle interiors · Shadow rendering · Secondary optical views · Destruction effects · Repeated match transitions · Campaign transitions · Replay loading · Photo Mode

### 44. PERFORMANCE TARGETS

**Partially implemented.** Headless samples do not establish visible frame pacing. Measure on representative devices.

- Gameplay sources `src/core/Bench.ts`, `src/render/Renderer.ts`
- Automated reference `tests/bench.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. 12 vs. 12: target 120 FPS at 1080p on suitable discrete graphics · 20 vs. 20: target 90 FPS · 32 vs. 32: target 60 FPS · 50 vs. 50: target 60 FPS · Provide a practical low or medium quality configuration · Target a stable 30–60 FPS where supported · Reduce expensive rendering effects before compromising gameplay responsiveness · Target a stable 30 FPS on supported devices · Investigate 60 FPS where hardware permits · Use adaptive rendering and appropriate simulation limits

**9B §31 · REAL PERFORMANCE VALIDATION**

6 vs. 6 · 12 vs. 12 · 20 vs. 20 · 32 vs. 32 · 50 vs. 50 · Normal infantry battles · Vehicle-heavy battles · Populated settlements · Castle Siege · Active destruction · Indoor AI · Medical transportation · Vehicle recovery · Large-scale combined arms · Hardware · Browser · Rendering backend · Actual pixel resolution · Device-pixel ratio · Graphics preset · Battle size · Map · Test duration

### 45. COMPLETE GAMEPLAY BALANCING

**Partially implemented.** Seeds allow comparison. Balance claims require larger samples and human feedback.

- Gameplay sources `src/sim/Modes.ts`, `src/sim/Commander.ts`, `src/core/Realm.ts`
- Automated reference `tests/modes.test.ts`
- Browser specific verification pending
- Acceptance requires the following capabilities to work together in play and survive restart. Every supported battlefield · Every game mode · Every faction · Every battlegroup · Every difficulty · Every recommended battle size · Castle Siege · Campaign battles · Faction win rates · Match duration · Objective progression · Class usefulness · Vehicle utilization · Commander effectiveness · Resource consumption · Construction participation · Medical participation · Logistics participation · Recovery participation · AI failures · Spawn behavior · Stuck agents · Campaign progression · Difficulty balance

### 46. SAVE DATA AND OFFLINE RELIABILITY

**Partially implemented.** Local backups and repair paths exist. Validate corrupt slots, storage pressure and migration.

- Gameplay sources `src/core/SaveData.ts`, `src/core/Career.ts`, `src/core/Training.ts`, `src/core/Realm.ts`
- Automated reference `tests/saves.test.ts`, `tests/realm.test.ts`
- Browser Backup round trip
- Acceptance requires the following capabilities to work together in play and survive restart. Settings · Career progression · Character customization · Loadouts · Campaign progress · Companion progress · Achievements · Match history · Favorite content · Playlists · Replay recordings · Save versioning · Safe migration · Corrupted-data recovery · Local backup export · Local backup import · Individual campaign slots · Save deletion with appropriate confirmation · Storage capacity warnings

**9B §33 · SAVE RELIABILITY**

Career saves · Campaign saves · Companion saves · Faction reputation · Loadouts · Customization · Settings · Match history · Playlists · Replay storage · Save creation · Save loading · Save migration · Corrupted-data recovery · Interrupted saves · Storage limitations · Backup export · Backup import where supported · Reset behavior

### 47. COMPLETE OFFLINE RELEASE EXPERIENCE

**Partially implemented.** Static web build works locally. No verified installed offline cache.

- Gameplay sources `src/main.ts`, `src/core/Compat.ts`, `src/ui/UI.ts`
- Automated reference `tests/compat.test.ts`
- Browser Renderer startup
- Acceptance requires the following capabilities to work together in play and survive restart. Professional landing page · Actual gameplay screenshots · Character roster presentation · Feature descriptions · Hardware compatibility information · Clear Play Now action · Quick loading · Loading progress · Useful error messages · Version information · Credits · Appropriate privacy information · Control instructions · Known compatibility limitations

### 48. COMPREHENSIVE CROSS-SYSTEM TESTING

**Partially implemented.** Browser smoke tests and simulation fixtures cover selected flows. Expand cross-system playtests.

- Gameplay sources `src/dev/SelfTest.ts`, `src/Game.ts`
- Automated reference `tests/regression.test.ts`
- Browser Both renderer suites
- Acceptance requires the following capabilities to work together in play and survive restart. Full infantry matches · Full vehicle-heavy matches · Full Castle Siege matches · Every supported game mode · Every class · Every vehicle category · Commander abilities · Observation equipment · Reconnaissance · Construction · Communications infrastructure · Logistics · Medical assistance · Vehicle recovery · Inventory · Loadouts · Structural destruction · Dynamic navigation · Multi-floor AI · Campaign transitions · Companion persistence · Progression · Map rotation · Photo mode · Replay playback · Save migration · Corrupted saves · Repeated match cleanup · Desktop controls · Mobile controls · Accessibility · WebGPU · WebGL 2

**9B §34 · FULL AUTONOMOUS PLAYTESTING**

Infantry movement · Medical gameplay · Vehicle gameplay · Logistics · Construction · Commander support · Environmental destruction · Indoor navigation · Castle Siege · New game modes · Campaign progression · Match completion rates · Objective progression · AI task success rates · Stuck-agent frequency · Vehicle utilization · Medical participation · Logistics participation · Average match duration · Resource consumption · Runtime errors · Memory growth · Performance measurements

**9B §35 · REGRESSION TESTING**

TypeScript validation · Automated tests · Browser integration tests · Production build · Offline gameplay checks · Save migration tests · Campaign tests · Cross-system gameplay tests · Repeated-match cleanup tests

## Evidence updates

§§17, 21, 23, 24, 27 and 48 · Automatically verified for match termination in the [seeded rotation](PHASE9B.md), excluding open Sandbox. Survival final-driver release also browser verified on WebGL 2. AI path quality and vehicle return trips remain partial.

## Animation evidence

§§8 and 38 · Automatically verified for eight finite rig transforms, sideways gait, vault and landing weights including a LOD change. Browser verified in selected staged poses. Full motion and seating review remains pending.

## 0.9.5-alpha evidence by feature

|Feature and classification|Gameplay code and integration|Automated or browser evidence|Open acceptance work|
|---|---|---|---|
|Protected scenery and stacked crates · Automatically verified|Match, WorldBuilder, DynProps. Colliders and visual states change per object.|offline9b.test, SelfTest|Traverse every architectural family and inspect overlapping debris.|
|Parked hull clearance · Browser verified|Match.spawn uses a bounded search after resolving world collision.|240 placements and Frostwatch touch screenshot|Exhausted search and moving vehicles in packed bases.|
|Supply dispatch · Automatically verified|Commander, CommandUI. Reserve available trucks and reject duplicate trips.|construction.test|Observe complete trips after destination loss or interrupted routes.|
|Tow return guard · Automatically verified|Match idle checks respect towing and active reservations.|offline9b.test|Long towing and docking at different gradients.|
|Vehicle route invalidation · Automatically verified|NavGrid reports new closures separately from open lanes.|offline9b.test and sandbox.sim|Trace every bridge and obstruction during active travel.|
|Grand Campaign · Browser verified for accelerated victory|Realm, RealmUI, Game, Audio. Archive invalid data, guard settlement and confirm spending.|realm.test, campaign-smoke.mjs and stale-turn browser trial|Unaccelerated defeat, human evaluation, concurrent-tab races and listening.|
|Camera and PNG · Browser verified for export|PhotoMode and Input. Speed selector, static collider probe, zoom and return to play.|Production Chrome with local network disabled after load|Physical downloads, tight interior corners and camera collision with moving bodies.|
|Tactical replay · Browser verified for navigation|Highlights. Paused seek, local team score first and a white occupied vehicle.|highlights.test, touch seek screenshot|Review long timelines and changes of team. Map snapshots only.|
|Landscape kingdom controls · Browser verified at 640 × 320|RealmUI and style.css keep atlas and actions side by side.|compact.png|Physical device, controller and enlarged text testing.|
|Frame pacing · Browser verified for Oakheart starting view|tools/pacing.mjs and Review|phase9b/medium.json|Long sessions, late battle visibility and mobile thermals.|

No row has human sign-off. See [remaining work](NEXT_ITERATION.md) and [measurements](PERFORMANCE.md).

## 0.9.8-alpha · individual evidence

These observations supersede the earlier grouped rows only for the behavior named. All browser checks are scripted Chrome runs using isolated profiles. Manual acceptance remains pending for every row. Source paths are relative to src and test names are relative to tests. See the [navigation](NAV9C.md), [dispatch](TASKS9C.md), [field kits and vehicle](KITS9C.md), [damage](ENVIRONMENT9C.md) and [campaign](CAMPAIGN9C.md) notes for fixture details.

|Feature|Status and implementation|Automated check|Browser observation|Remaining work|
|---|---|---|---|---|
|Closed route|Automatically verified. sim/AI.ts regroups unassigned movers at reachable friendly points and retries on revision.|navigation9c.test.ts, siege.sim.ts|Pending|Reduce long waits without bypassing closed routes.|
|Thin geometry|Automatically verified. world/LocalPassage.ts uses bounded local collision checks.|navigation9c.test.ts|Pending|Uneven terrain near wall ends.|
|Multiple floors|Automatically verified. world/Indoor.ts and sim/AI.ts lease entrances and staircases independently.|Two followers climb at all castles. phase8b.test.ts covers ladders.|Pending|Walkways, underground travel and peak queues.|
|Crowded spawn|Automatically verified. sim/Match.ts checks predicted hulls and falls back to HQ. Game.ts stays in deployment on failure.|navigation9c.test.ts|Ordinary deployment after command|Moving queues under sustained traffic.|
|Task ownership|Automatically verified. sim/Assignments.ts prevents conflicting jobs, tracks elapsed time and separate retry deadlines.|tasks9c.test.ts and offline.sim.ts|Pending|Eligibility and access estimates during reroutes.|
|Medical vehicle|Partially implemented. Commander and AI dispatch a compatible van and use Match treatment.|Van fixture in tasks9c.test.ts|Pending|No natural completion in first 35-session sample. Verify remote casualty handoff.|
|Recovery crew|Partially implemented. AI selects service site or HQ, releases interrupted jobs.|tasks9c.test.ts, phase8b.test.ts|Pending|Broken crossings and extreme grades.|
|Logistics|Automatically verified for two stops. sim/AI.ts rechecks stock, diverts and returns. Commander.ts releases cancelled orders.|tasks9c.test.ts|Pending|Test long-distance requests under demand.|
|Class packages|Browser verified. core/Kits.ts and sim/Soldier.ts validate 24 packages at deployment.|kits9c.test.ts|[Four dressings persisted](phase9c/kit.png)|Curated choices only. AI uses recommended kits.|
|Stance handoff|Automatically verified. player/PlayerController.ts clears invalid stances at seat, ladder and water transitions.|kits9c.test.ts|Scripted vehicle entry|Check every shoreline and camera transition.|
|Observation glass|Browser verified. render/Renderer.ts presents magnified field binoculars plus normal surroundings only while active at high desktop quality.|Runtime active and released state probes|[WebGPU](phase9c/glass-final.png), [WebGL 2](phase9c/glassgl.png)|Single-view fallback on lower presets and touch. Profile sustained cost and other equipment separately.|
|Team dispatch|Automatically verified. sim/Commander.ts spends favour for available crews. ui/CommandUI.ts reports cooldown, crew and availability.|tasks9c.test.ts|Command screen and handback|Observe simultaneous requests and team changes.|
|Balloon|Browser verified. sim/Watch.ts supplies a timed station at map focus. ui/WatchView.ts uses the active game camera and restores projection on exit.|watch9c.test.ts|[Touch chart, live view, mark, zoom, return](phase9c/watch.png)|Controller-only navigation.|
|Scout aircraft|Automatically verified. Watch advances a timed orbit around map focus.|watch9c.test.ts|Pending|Camera positions only, no independent airframe.|
|Airship|Automatically verified. Watch needs a connected shelter or tower. Outpost loss ends the view.|watch9c.test.ts|Pending|Test signal loss during motion.|
|Lookout and relays|Partially implemented. Watch and Commander link towers and shelters above half health to nearby friendly outposts.|watch9c.test.ts|Pending|No separate relay construction family or multi-hop radio simulation.|
|Parking|Browser verified. sim/VehicleActions.ts unifies stop and restart with parked state.|vehicleActions9c.test.ts covers 14 families|[Touch](phase9c/parking.png)|Physical handling review.|
|Pushing|Automatically verified. VehicleActions checks crew, proximity, ownership and cooldown.|vehicleActions9c.test.ts|Pending|Limited to light vehicles.|
|Passenger stop|Automatically verified. Match applies a temporary stop to eligible AI drivers.|vehicleActions9c.test.ts|Pending|No passenger routing.|
|Workshop breach|Browser verified. WorldBuilder, Dynamic and DynProps update the panel, steps and collision.|destruction9c.test.ts|[Before](phase9c/workshop-before.png), [after](phase9c/workshop-after.png)|Steep approaches and other buildings.|
|Watchtower damage|Automatically verified. WorldBuilder and Dynamic use staged geometry. MapView exposes nearby breach markers.|destruction9c.test.ts|Pending|Platform collapse unsupported.|
|Wreck disposal|Automatically verified. Match.disposeBattleObjects removes temporary collisions at quit and restart.|sim.test.ts and destruction9c.test.ts|24 restart cycles|Longer battle stress.|
|Game modes|Automatically verified for termination. sim/Modes.ts covers Hidden Supplies, Crownfall objective destruction and Skirmish. Sandbox stays open.|offline.sim.ts|Browser suite exercises three featured modes|Every outcome per faction and map remains unverified.|
|Special Operations|Browser verified for launch. core/Operations.ts and sim/Scenario.ts add branching Lantern Road with rescue, transport and recovery missions.|lantern9c.test.ts|[First Light](phase9c/firstlight.png)|Manual campaign branch playthrough.|
|Faction compatibility|Automatically verified. sim/Battlegroups.ts rejects invalid inherited names.|factions9c.test.ts checks 6 × 13 pairings|Pending|No comprehensive balance sign-off.|
|Campaign resources|Browser verified. core/Realm.ts and ui/RealmUI.ts handle recruitment and rival economy.|campaign9c.test.ts and campaign.sim.ts|[Recruitment](phase9c/realm.png)|No unforced campaign defeat observed.|
|Companion continuity|Automatically verified. Campaign reloads preserve the named companion record.|campaign.sim.ts|Pending|Extended conversations and relationships.|
|Map and mode favourites|Browser verified. core/Rotation.ts validates stored preferences, ui/Playlists.ts pins selections.|rotation.test.ts|[Starred choices](phase9c/playlist.png)|Bundled maps only.|
|Custom rotation|Browser verified. Game.ts persists a 24-round maximum queue and next-round cursor.|rotation.test.ts|Reload restored two rounds. Next battle advanced after Skirmish.|One editable list. Mid-match state is not saved.|
|Replay length|Browser verified. ui/Highlights.ts samples 30, 90 or 180 seconds. Career.ts retains up to 30 summaries.|highlights.test.ts|360 samples at 180 seconds, [paused seek](phase9c/replay.png)|Half-second granularity, map only.|
|Ownership markers|Automatically verified. Highlights compares successive control samples and links timestamps to seek.|highlights.test.ts|Pending real capture marker|May miss changes between samples.|
|Recovery and imports|Automatically verified. core/SaveData.ts archives invalid records and compares each write before rollback.|saves.test.ts, realm.test.ts|Malformed kingdom archived in a fresh profile|Cross-tab changes can still interrupt writes. No multi-key transaction.|

### Final Phase 9C rerun

|Feature|Status and implementation|Automated check|Browser observation|Remaining work|
|---|---|---|---|---|
|Route changes|Verified for newly blocked vehicle cells in NavGrid and AI|routeChanges9c.test.ts and 54 timed siege runs|No manual sign-off|[Residual doorway waits](NAV9C.md)|
|Medical dispatch|Partial in ordinary rotation|[One cancellation](TASKS9C.md)|[Controlled treatment and release in 8.84 s](phase9c/dispatch.png)|Repeat natural transfers and recovery|
|Concurrent kingdom slots|Verified stale-turn rejection in RealmUI|realm.test.ts|A second tab refused to launch the stale turn and showed the updated army|Simultaneous writes across multiple keys|
|Touch interruption|Partial in Touch.ts|Injected hidden flag and visibility event|Paused and released touch lock, Resume restored playing and lock|Real tab switch produced no visibility event in automated Chrome. Check on hardware.|
|Match termination|Verified scored rules in [rotation](phase9c/matches.json)|33/33 plus 2 open sandboxes, 54/54 timed castle trials|Scripted Skirmish to replay and next round|Human balance and prolonged play|

## 0.10.0-alpha · Phase 10

These observations supersede earlier entries for the specific behaviors tested. Each row still requires human review. See the [visual contact sheets and in-game shots](PHASE10.md) and [performance samples](PERFORMANCE.md).

|Requirement|Implementation|Evidence and limits|
|---|---|---|
|Eight animal rigs|render/creatures, SoldierRig and FirstPerson update faces, layered costumes, stance and sleeves on existing gameplay bodies.|[Studio comparisons and limits](characters10/README.md). Moving seat clearance needs inspection.|
|Green Valley and other regions|WorldBuilder, CampDetails, Terrain, Conifer and Ranges supply canopies, props, timbering, pine geometry and snow variation.|[Map comparisons](environment10/README.md). HQ medical counter is decorative. No new walkable tent interior.|
|Fourteen vehicle families|Coachwork and Views bake shaped shells, paint, fittings and markings into existing models.|[Lineup](phase10/after/fleet.jpg). Silhouettes per family, no new physics. Detailed interiors and damage silhouettes remain uneven.|
|Lighting and weather|Look and Renderer use warm directional light, cool aerial depth, moving cloud shade on scenery and broken water highlights.|Two browser backends, repeated quality switches, [river](phase10/after/river.jpg). Physical mobile GPU not tested.|
|Campaign atlas|Atlas.ts and RealmUI use nine existing region indices and campaign neighbours.|visual10.test.ts, ui10.mjs at three small viewports, turns10.mjs through turn five. Verify physical controls.|
|Selection, deployment and command|UI.ts and style.css use locally rendered game portraits, a transport selector, matching headers and HUD trim.|[Fleet menu](phase10/after/fleet-menu.jpg), [command](phase10/after/command.jpg) and [deployment](phase10/after/deployment.jpg). Controller review open.|
|Rear roof bay|Dynamic, WorldBuilder and DynProps bind an instanced pitched roof segment to its supporting rear section and restore the collider on reset.|visual10.test.ts, sim.test.ts, roof10.mjs. Only eligible pitched buildings. No universal collapse, flat roof or gallery coverage.|
|Medical clearance and transfers|Match, AI, Commander and Assignments handle approach, boarding, treatment, field fallback and discharge.|manual10.test.ts, dispatch10.test.ts, browser10.mjs. Six ordinary transport completions. [Separate recovery-equipped sample](reliability10/README.md) includes seven moving revivals and three station arrivals. Stalls remain.|
|Autonomous recovery|Reserve eligible vehicles, return to service, release lost connections and enforce retry cooldown.|Six completed tows from 29 reservations in the special sample. One blocked hookup, six still active and 16 cancelled.|
|Logistics and navigation|Supply return, progress tracking, waypoint detours, ascent and descent handling.|Five no-progress failures remain. [Timed sieges](phase10/after/siege.json) all ended. Full underground and walkway coverage unverified.|
|Stability|Shadow target ownership corrected, quality transitions, repeated starts, photo export, saves and replays exercised.|[48 cycles](phase10/after/soak.json), [four campaign rounds](phase10/after/turns.json), [replay](phase10/after/replay.png). Multi-hour stability open.|

## Woodland Realms 0.10.5-alpha

| Area | Evidence | Open work |
| --- | --- | --- |
| Characters and first person | [Eight portraits and motion clips](characters10b/README.md) | Carry start, outfit combinations and occluded riders |
| Settlements, damage and castles | [Thirteen environment pairs](environment10b/README.md) and [sky studies](weather10b/README.md) | Compare silhouette and approach readability on small displays |
| Existing fleet | [Fourteen family review](fleet10b/README.md) | Shared gauge cluster and limited cab geometry |
| Campaign and touch | [Atlas and screen tests](ui10b/README.md) | Physical touch, browser interruption and controller-only use |
| Music and companion feedback | [Signal checks](phase10b/score.json) and automated dialogue tests | Human listening and accessibility review |
| AI and dispatch | [Final comparisons](reliability10b/README.md) | Outdoor stalls and fewer completed medical and recovery jobs on the original seeds |
| Stability and performance | [Measurements](phase10b/metrics.md) and [conditions](PHASE10B.md) | Retained heap, crowded WebGPU submissions and thermal behavior |

The candidate uses the existing offline saves. It does not require a new sign-in, network service or external music source.
