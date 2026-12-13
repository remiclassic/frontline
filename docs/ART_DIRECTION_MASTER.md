# FRONTLINE: WOODLAND REALMS
## Official Master Art Bible, Visual Style Guide and Production Standards

**Document version:** 1.0
**Art direction:** Premium Stylized Woodland Warfare
**Project:** Frontline — Woodland Realms
**Studio:** Strategic Sloth
**Target platform:** Browser-native WebGPU with WebGL 2 fallback
**Status:** Mandatory production reference

---

# 01. CREATIVE VISION

Frontline: Woodland Realms is a stylized tactical battlefield game set in an original fantasy world inhabited by anthropomorphic woodland animals.

The world combines medieval kingdoms, handcrafted architecture, retro-industrial machinery, tactical equipment, beautiful natural environments and large-scale battlefield simulation.

The visual experience should feel like a beautifully illustrated woodland adventure brought to life as an interactive three-dimensional miniature world.

The game must communicate:

- Adventure.
- Brotherhood.
- Courage.
- Discovery.
- Camaraderie.
- Craftsmanship.
- Natural beauty.
- Strategic warfare.
- Memorable characters.
- A believable fictional universe.

The game should feel charming without being childish, tactical without being excessively realistic, and cinematic without becoming visually cluttered.

The target is commercially polished indie game quality.

It must never resemble a programming prototype.

---

# 02. ARTISTIC INFLUENCES

Use the following as broad creative influences, not as assets or designs to reproduce.

| Influence | Artistic contribution |
|---|---|
| Redwall | Woodland animals, medieval kingdoms and character personalities |
| Firewatch | Atmospheric landscapes, color composition and environmental depth |
| Trine | Beautiful fantasy environments and cinematic lighting |
| The Long Dark | Painterly materials and simplified natural forms |
| Northgard | Stylized medieval architecture and cohesive environments |
| Kingdoms and Castles | Architectural readability |
| Bad North | Miniature battlefield presentation |
| Battlefield | Cinematic battlefield atmosphere |
| Squad | Functional tactical presentation and military organization |
| Mount & Blade | Fortified settlements and medieval warfare atmosphere |
| Total War | Strategic kingdom presentation |

Do not directly copy proprietary characters, assets, maps, branding or interfaces.

The supplied Frontline concept images supersede all external influences.

---

# 03. DEFINITIVE ART REFERENCES

The original concept images supplied by the project owner are mandatory production references.

Maintain them in the project's art reference directory.

Reference hierarchy:

1. Woodland character roster concept.
2. Character turnaround and equipment concept.
3. Woodland military headquarters concept.
4. First-person woodland battlefield concept.
5. Additional project-owner-approved references.
6. This master art bible.
7. General external artistic influences.

Do not replace the established direction with randomly generated references.

Whenever a visual design decision is unclear, inspect the original supplied concepts.

The goal is faithful translation into real-time three-dimensional gameplay assets.

---

# 04. THE TEN VISUAL PILLARS

## 1. Intentional low-poly geometry

Every polygon must contribute to form, silhouette, material definition or animation.

## 2. Sculpted animal anatomy

Characters must resemble recognizable woodland species rather than human bodies with animal heads attached.

## 3. Handcrafted materials

Wood, leather, stone, cloth and painted metal should feel manufactured by inhabitants of the world.

## 4. Warm versus cool lighting

Warm directional sunlight contrasts with cool environmental shadows.

## 5. Natural environmental composition

Vegetation, architecture, terrain and props must feel intentionally arranged.

## 6. Strong silhouettes

Characters, vehicles, buildings and equipment must remain recognizable from a distance.

## 7. Controlled visual complexity

Detail should be concentrated around important visual features.

## 8. Cohesive fictional technology

Modern-inspired equipment and machinery must belong to the same retro-industrial fantasy universe.

## 9. Personality through design

Characters, factions and locations must communicate recognizable identities.

## 10. Performance-conscious beauty

Achieve quality through artistic decisions before increasing rendering complexity.

---

# 05. LOW-POLY GEOMETRY LANGUAGE

## Required geometry characteristics

- Clearly defined planes.
- Angular but believable anatomy.
- Deliberate silhouette construction.
- Controlled asymmetry.
- Selective beveled edges.
- Large readable forms.
- Medium-scale structural details.
- Small accent details.
- Natural geometric variation.
- Carefully shaped transitions.

Use custom geometry, lofted cross-sections, authored meshes and intentional vertex placement.

Use primitives as construction inputs, not as finished assets.

## Shape hierarchy

Apply the following approximate visual hierarchy:

- 70% primary forms.
- 25% secondary forms.
- 5% small detail.

Primary forms establish the silhouette.

Secondary forms communicate construction, anatomy and material changes.

Small details provide craftsmanship and personality.

Avoid distributing equal amounts of detail across every surface.

## Edge treatment

Use sharp edges for:

- Armor plates.
- Mechanical components.
- Stone blocks.
- Architectural trim.
- Metal fittings.

Use softer faceted transitions for:

- Animal anatomy.
- Fabric.
- Soil.
- Fur.
- Leather.
- Vegetation.

## Forbidden appearance

Avoid:

- Visible unmodified primitive geometry.
- Cube-shaped torsos.
- Cylinder-shaped limbs without anatomy.
- Spherical animal heads.
- Cone trees repeated across entire forests.
- Featureless rectangular buildings.
- Box vehicles.
- Excessively sharp random triangles.
- Uncontrolled triangulation noise.
- Smooth plastic surfaces.
- Generic asset-pack appearance.

Low-poly is an artistic language, not an excuse for incomplete modeling.

---

# 06. MASTER COLOR SYSTEM

Use these sRGB hexadecimal values as production starting points.

## Natural palette

| Token | Color |
|---|---|
| Forest deep | #3F5538 |
| Forest medium | #596640 |
| Moss | #77834B |
| Grass | #A7A45B |
| Dry grass | #B9A66C |
| Earth dark | #654A36 |
| Earth medium | #8E6845 |
| Soil light | #B79A70 |
| Stone dark | #666A66 |
| Stone medium | #929187 |
| Limestone | #C1B7A2 |

## Material palette

| Token | Color |
|---|---|
| Leather dark | #423127 |
| Leather medium | #62432F |
| Leather light | #946B48 |
| Timber dark | #68472D |
| Timber medium | #986B40 |
| Timber light | #BE9865 |
| Brass | #C49A50 |
| Bronze | #A57643 |
| Iron | #44494A |
| Steel | #747D80 |
| Canvas olive | #79764F |
| Canvas cream | #C9BD99 |
| Parchment | #E3D5B4 |

## Atmospheric palette

| Token | Color |
|---|---|
| Golden sunlight | #FFD49A |
| Warm highlight | #F5E0B5 |
| Cool ambient | #A4BAD5 |
| Blue sky | #80A9D2 |
| Distant mountains | #8493AA |
| Cool shadow | #515C75 |
| Atmospheric mist | #BBC5D3 |

## Character accents

| Character | Signature color |
|---|---|
| Fox | #A6382E |
| Badger | #635079 |
| Rabbit | #E4D6B9 |
| Otter | #446C91 |
| Stag | #C69A39 |
| Owl | #596640 |
| Beaver | #AB6038 |
| Squirrel | #8B7550 |

## Color application rules

Use approximately:

- 60% natural or neutral colors.
- 30% secondary material colors.
- 10% identity and accent colors.

Treat this as a composition guideline, not a rigid mathematical requirement.

Avoid pure black for shadows.

Avoid pure white for ordinary materials.

Avoid excessive saturation.

Reserve highly saturated colors for important visual identity, interaction feedback and readable gameplay information.

Create variation within material families instead of assigning every object one flat color.

---

# 07. MATERIAL PHILOSOPHY

Materials should feel handcrafted, matte, slightly weathered and tactile.

Use vertex colors, procedural material variation, texture atlases and carefully controlled shading.

Prefer broad painterly variation over photographic surface noise.

## Wood

Appearance:

- Warm brown tones.
- Directional grain suggestions.
- Angular chips.
- Darker recessed edges.
- Variation between individual boards.

Use wood for:

- Architecture.
- Crates.
- Furniture.
- Vehicle storage.
- Equipment handles.
- Watchtowers.
- Bridges.

Do not use identical flat brown material everywhere.

## Leather

Appearance:

- Dark warm brown.
- Soft matte finish.
- Slightly worn edges.
- Subtle seams.
- Visible thickness.
- Natural color variation.

Use leather for:

- Armor.
- Belts.
- Gloves.
- Boots.
- Backpacks.
- Harnesses.
- Equipment pouches.

## Cloth

Appearance:

- Matte surface.
- Broad geometric folds.
- Darker recessed areas.
- Visible overlapping layers.
- Subtle variation.
- Controlled edge wear.

Use cloth for:

- Capes.
- Tunics.
- Scarves.
- Uniforms.
- Tents.
- Banners.

Avoid paper-thin clothing and perfectly flat rectangular capes.

## Metal

Appearance:

- Painted or darkened metal.
- Muted highlights.
- Visible panel construction.
- Controlled edge wear.
- Occasional brass details.

Avoid excessive chrome, mirror reflections and polished futuristic surfaces.

## Stone

Appearance:

- Warm gray, cool gray or regional sandstone.
- Large deliberate planes.
- Selective chipped corners.
- Variation between blocks.
- Slightly darker joints.

Avoid excessive high-frequency stone textures.

## Snow

Appearance:

- Warm ivory highlights.
- Cool blue shadows.
- Subtle surface undulation.
- Accumulation around rocks, trees and architecture.

Avoid flat pure-white ground extending across the entire environment.

---

# 08. CHARACTER ART DIRECTION

Characters are the primary intellectual property of Woodland Realms.

Their quality must receive the highest artistic attention.

Every animal must be immediately recognizable through:

- Head silhouette.
- Body proportions.
- Ears.
- Muzzle or beak.
- Fur or feathers.
- Tail.
- Clothing.
- Equipment.
- Posture.
- Movement personality.

The animal anatomy must influence the entire character.

Do not reuse one identical human body for every species.

## Proportion guidelines

Use approximately 5.5 to 6.5 head lengths for upright character height, excluding long ears or antlers.

Adjust individual species for their intended silhouette.

General characteristics:

- Slightly enlarged heads.
- Expressive eyes.
- Readable hands and paws.
- Upright bipedal posture.
- Believable shoulder and hip structure.
- Relatively long legs.
- Distinct animal neck transitions.
- Layered clothing.
- Slightly exaggerated equipment.

Characters should feel like premium collectible figurines brought to life.

Avoid excessively large mascot heads or toddler-like proportions.

---

# 09. SIGNATURE CHARACTER ROSTER

## Hawthorn — Fox Squad Leader

**Personality:** Confident, intelligent, charismatic and protective.

**Silhouette:**

- Tall pointed ears.
- Long angular muzzle.
- Defined cheek fur.
- Athletic upright posture.
- Large expressive fox tail.
- Long crimson cape.

**Materials:**

- Orange fur.
- Ivory muzzle.
- Dark paws.
- Crimson cloth.
- Brown leather.
- Brass fittings.

**Signature equipment:**

- Binoculars.
- Heraldic chest emblem.
- Layered shoulder armor.
- Utility belt.
- Backpack.
- Original stylized tactical equipment.

Hawthorn is the visual benchmark for the entire character roster.

## Bramble — Badger Assault

**Personality:** Dependable, stubborn, courageous and grounded.

**Silhouette:**

- Broad shoulders.
- Strong torso.
- Short rounded ears.
- Distinctive facial stripes.
- Heavy posture.

**Materials:**

- Charcoal fur.
- Ivory facial markings.
- Dark purple cloth.
- Olive accents.
- Heavy brown leather.

**Signature equipment:**

- Reinforced shoulder pieces.
- Large equipment pouches.
- Heavy gloves.
- Rugged boots.

## Clover — Rabbit Medic

**Personality:** Compassionate, energetic, optimistic and resourceful.

**Silhouette:**

- Tall expressive ears.
- Rounded angular rabbit muzzle.
- Lighter athletic build.
- Medical satchel.
- Cream-colored layered clothing.

**Materials:**

- Tan fur.
- Ivory chest.
- Cream canvas.
- Burgundy accents.
- Warm leather.

Use an original fictional medical emblem rather than reproducing protected humanitarian insignia.

## Rivet — Otter Engineer

**Personality:** Inventive, curious, enthusiastic and practical.

**Silhouette:**

- Rounded muzzle.
- Small rounded ears.
- Long flexible tail.
- Compact athletic proportions.
- Goggles.
- Utility harness.

**Materials:**

- Warm brown fur.
- Cream muzzle.
- Muted blue cloth.
- Brass.
- Dark leather.

**Signature equipment:**

- Mechanical tools.
- Rope.
- Utility pouches.
- Work gloves.
- Equipment harness.

## Oak — Stag Support

**Personality:** Calm, patient, powerful and protective.

**Silhouette:**

- Tall body.
- Long deer muzzle.
- Sculpted branching antlers.
- Broad shoulders.
- Heavy backpack.

**Materials:**

- Warm brown fur.
- Tan facial accents.
- Golden ochre cloth.
- Dark leather.
- Bronze fittings.

Antlers must be recognizable but should not create severe vehicle or interior clipping.

## Wisp — Owl Recon

**Personality:** Observant, quiet, thoughtful and mysterious.

**Silhouette:**

- Large expressive eyes.
- Distinct facial disc.
- Small recognizable beak.
- Hooded cloak.
- Layered feather shapes.

**Materials:**

- Cream and brown feathers.
- Olive-green cloth.
- Dark leather.
- Muted brass.

The hood and feather silhouette should communicate the woodland scout identity.

## Timber — Beaver Specialist

**Personality:** Industrious, rugged, cheerful and persistent.

**Silhouette:**

- Broad rounded torso.
- Strong forearms.
- Distinctive beaver teeth.
- Flat paddle tail.
- Goggles and utility harness.

**Materials:**

- Rich brown fur.
- Rust-orange accents.
- Dark leather.
- Canvas.
- Brass and iron.

## Acorn — Squirrel Scout

**Personality:** Adventurous, quick-witted, curious and playful.

**Silhouette:**

- Smaller athletic frame.
- Large curved tail.
- Recognizable squirrel face.
- Compact backpack.
- Short cloak.

**Materials:**

- Warm reddish-brown fur.
- Cream chest.
- Olive or warm tan cloth.
- Lightweight leather.

Do not add more species until these eight achieve the required visual quality.

---

# 10. ANIMAL FACE CONSTRUCTION

Faces must receive more artistic attention than decorative equipment.

Each face should include appropriate:

- Brow planes.
- Eye sockets.
- Eyelids.
- Cheek planes.
- Jaw structure.
- Muzzle.
- Nose or beak.
- Fur or feather transitions.
- Ear attachments.
- Neck transitions.

Eyes must sit naturally inside the head geometry.

Do not create floating spherical eyes.

Avoid:

- Human faces inside animal masks.
- Excessively large cartoon pupils.
- Featureless black eyes.
- Long random spikes for fur.
- Accidental angry expressions.
- Detached or floating heads.
- Neckless character anatomy.

Use custom geometry to define natural expressions.

The default expression should communicate alertness and personality.

Character faces must read from front, side and three-quarter angles.

---

# 11. CLOTHING AND ARMOR

All clothing belongs to a medieval-inspired tactical civilization.

Use:

- Layered tunics.
- Capes.
- Shoulder mantles.
- Scarves.
- Leather jerkins.
- Reinforced gloves.
- Belts.
- Straps.
- Pouches.
- Backpacks.
- Brass buckles.
- Reinforced boots.
- Knee protection.
- Original heraldic symbols.

Every clothing layer should have visible thickness.

Use broad angular folds to suggest cloth weight.

Ensure straps visually connect to the equipment they support.

Avoid floating accessories.

Avoid modern camouflage patterns.

Avoid futuristic armor.

Avoid generic human military uniforms.

Maintain signature character colors independently from faction identity.

---

# 12. CHARACTER ANIMATION LANGUAGE

Movement should communicate believable weight and animal personality.

## Primary animation

Polish:

- Idle.
- Walking.
- Running.
- Sprinting.
- Turning.
- Crouching.
- Prone movement.
- Climbing.
- Swimming.
- Vaulting.
- Equipment use.
- Medical interactions.
- Carrying.
- Vehicle seating.
- Gestures.
- Victory poses.

## Secondary animation

Use lightweight procedural movement for:

- Fox ears.
- Rabbit ears.
- Squirrel tails.
- Beaver tails.
- Otter tails.
- Fox tails.
- Owl feather movement.
- Capes.
- Scarves.
- Equipment straps.
- Breathing.
- Blinking.

Apply subtle follow-through and overlapping movement.

Avoid perfectly synchronized limb movements.

Do not overanimate every character simultaneously.

Secondary motion should support the primary action.

Maintain consistent gameplay collision and hitboxes.

---

# 13. FIRST-PERSON ART DIRECTION

The player must feel that they inhabit an animal character.

Every supported species requires appropriate first-person presentation.

Include:

- Species-specific hands or paws.
- Fur or feather geometry.
- Distinct sleeves.
- Clothing cuffs.
- Leather gloves.
- Bracers.
- Material variation.
- Natural equipment grip.

First-person equipment must feel intentionally framed.

Avoid equipment that obscures excessive screen space.

Maintain clear aiming visibility.

Improve:

- Idle poses.
- Movement.
- Equipment switching.
- Reload animations.
- Medical interactions.
- Construction interactions.
- Swimming.
- Climbing.
- Vehicle operation.

Do not simply use the same generic human hands for every animal.

---

# 14. WEAPON AND EQUIPMENT VISUAL LANGUAGE

All equipment belongs to an original fictional retro-industrial universe.

Visual construction should combine:

- Darkened iron.
- Painted metal.
- Warm wood.
- Brass.
- Leather.
- Canvas.
- Original engravings.
- Faction markings.

Use clear shapes and believable visual assembly.

Prioritize:

- Recognizable silhouettes.
- Material separation.
- Hand alignment.
- Attractive first-person presentation.
- Consistent proportions.
- Original fictional designs.

Apply the same language to:

- Existing fictional weapons.
- Observation equipment.
- Binoculars.
- Medical equipment.
- Mechanical tools.
- Construction equipment.
- Supply cases.
- Communications equipment.
- Backpacks.

Do not copy identifiable real-world weapon models or engineering specifications.

This is an artistic production standard, not a request to change combat mechanics.

---

# 15. VEHICLE ART DIRECTION

Vehicles should feel like machinery developed by woodland civilizations with medieval craftsmanship and retro-industrial technology.

The vehicle aesthetic is practical, mechanical, rugged and charming.

## Shared visual characteristics

- Faceted coachwork.
- Riveted panels.
- Painted armor.
- Canvas coverings.
- Wooden storage.
- Brass fittings.
- Mechanical joints.
- Angular windows.
- Readable wheels.
- Original headlights.
- Visible structural construction.
- Faction banners.
- Stenciled fictional markings.
- Material wear.

Avoid generic gray boxes with cylinders attached.

Every vehicle must have a recognizable silhouette.

## Existing vehicle families

### Light transport

Compact, agile and open.

Canvas, leather seating and simple painted bodywork.

### Armored transport

Wide protective bodywork, angular panels and reinforced visual construction.

### Logistics truck

Tall cargo silhouette, wooden crates, canvas coverings and accessible storage areas.

### Battle tank

Heavy angular silhouette, carefully shaped tracks, original fictional mechanical details and weathered painted metal.

### ATV and motorcycle

Lightweight frames, pronounced wheels, leather seating and compact utility storage.

### Medical transport

Recognizable medical markings, enclosed treatment compartment, cream canvas and appropriate interior details.

### Helicopter

Retro-industrial fictional rotorcraft with mechanical construction, original cockpit design and recognizable transport capacity.

### Patrol boat

Angular hull, wooden or painted-metal surfaces and original nautical details.

### Amphibious transport

Distinct hull shape, protected mechanical details and readable land-water identity.

### Recovery vehicle

Heavy utility silhouette, visible fictional recovery equipment, reinforced bodywork and mechanical tools.

### Biplane

Woodland-inspired retro aircraft with canvas wings, warm wooden accents and original markings.

### Armored train

Large steam-industrial fantasy silhouette, riveted panels, iron wheels, wooden carriage interiors and faction heraldry.

### Airship

Large recognizable silhouette with canvas envelope, structural supports, wooden or painted-metal gondola and original banners.

Do not increase the vehicle inventory solely for visual variety.

Polish existing categories first.

---

# 16. VEHICLE INTERIORS

Vehicle interiors must feel functional and inhabited.

Use:

- Leather seats.
- Wooden floorboards where appropriate.
- Metal structural supports.
- Original instrument panels.
- Canvas lining.
- Storage compartments.
- Equipment racks.
- Mechanical controls.
- Interior lighting.

Maintain clear seating areas for woodland characters.

Account for ears, tails, antlers and clothing.

Avoid severe clipping.

Interior detail should be concentrated around visible player-facing areas.

Use simplified hidden geometry and visibility management.

---

# 17. WORLD ARCHITECTURE

Buildings must communicate regional culture, purpose and craftsmanship.

The architectural language combines:

- Medieval timber framing.
- Stone foundations.
- Sloped roofs.
- Wooden shutters.
- Canvas coverings.
- Iron fittings.
- Original fantasy heraldry.
- Retro-industrial additions.

Avoid modern concrete military architecture unless adapted to the established fictional universe.

## Residential buildings

Use:

- Varied roof heights.
- Visible timber beams.
- Stone foundations.
- Small windows.
- Wooden doors.
- Roof overhangs.
- Chimneys.
- Exterior storage.
- Agricultural props.

## Workshops

Use:

- Open work areas.
- Workbenches.
- Mechanical equipment.
- Tool racks.
- Covered storage.
- Timber framing.

## Agricultural buildings

Use:

- Barns.
- Fences.
- Hay storage.
- Wooden carts.
- Water barrels.
- Farmhouse yards.
- Sheds.

## Industrial buildings

Use:

- Stone and brick structures.
- Heavy timber supports.
- Painted metal.
- Mechanical machinery.
- Pipes.
- Chimneys.
- Loading areas.

Industrial architecture should remain compatible with the woodland fantasy universe.

---

# 18. MILITARY HEADQUARTERS

The supplied headquarters concept is the primary reference for all base-building art.

Every major headquarters should feel like a carefully arranged woodland encampment.

Include:

- Large command tents.
- Smaller medical tents.
- Workshops.
- Timber watchtowers.
- Communications structures.
- Map tables.
- Lanterns.
- Supply crates.
- Storage containers.
- Sandbags.
- Wooden walkways.
- Faction banners.
- Vehicle shelters.
- Barrels.
- Equipment racks.
- Canvas awnings.

## Environmental composition

Bases must have:

- A recognizable central landmark.
- Clear circulation routes.
- Distinct functional areas.
- Natural decoration clusters.
- Visible faction identity.
- Believable storage arrangements.
- Attractive lighting.

Do not scatter random crates uniformly across the ground.

Group props according to their fictional purpose.

## Canvas tents

Tents require:

- Shaped roof geometry.
- Broad fabric folds.
- Visible structural supports.
- Overlapping entrance flaps.
- Guy ropes.
- Material thickness.
- Interior depth.
- Warm lantern lighting where appropriate.

A tent must not look like a single stretched triangle.

---

# 19. CASTLE ART DIRECTION

Castles are signature landmarks and playable spaces.

They must look beautiful, substantial and believable within the fictional world.

Required architectural elements:

- Stone walls.
- Battlements.
- Towers.
- Gatehouses.
- Keeps.
- Courtyards.
- Drawbridges.
- Arches.
- Staircases.
- Wall walkways.
- Guard rooms.
- Interior halls.
- Heraldic banners.
- Lanterns.
- Wooden doors.
- Furniture.

Avoid enormous featureless rectangular walls.

Use:

- Stone-block variation.
- Structural thickness.
- Recessed windows.
- Architectural silhouettes.
- Roof overhangs.
- Cornices.
- Timber additions.
- Selective vegetation growth.
- Natural weathering.

## Oakheart Keep

**Identity:** Warm woodland fortress.

Materials:

- Warm limestone.
- Dark timber.
- Crimson banners.
- Moss.
- Green vegetation.
- Golden lanterns.

## Frostwatch Citadel

**Identity:** Dramatic northern mountain fortress.

Materials:

- Cool gray stone.
- Dark weathered timber.
- Snow accumulation.
- Frost.
- Blue-gray banners.
- Warm interior lighting.

## Sunstone Fortress

**Identity:** Warm southern sandstone stronghold.

Materials:

- Golden sandstone.
- Warm plaster.
- Ochre cloth.
- Bronze.
- Dry vegetation.
- Colorful regional banners.

Every castle must possess its own silhouette, palette and environmental atmosphere.

---

# 20. INTERIOR ART DIRECTION

Interiors must feel occupied rather than empty shells.

Use purposefully arranged:

- Tables.
- Chairs.
- Benches.
- Beds.
- Shelves.
- Cabinets.
- Crates.
- Barrels.
- Maps.
- Lanterns.
- Fireplaces.
- Tools.
- Equipment racks.
- Banners.
- Storage.

Apply distinct interior themes:

- Residential.
- Military.
- Medical.
- Workshop.
- Storage.
- Castle hall.
- Command room.
- Guard room.

Use warm interior lighting contrasted with cooler window light.

Create depth using:

- Doorways.
- Recesses.
- Beams.
- Furniture.
- Architectural framing.

Preserve functional collision and navigation.

Do not sacrifice playable space for decorative clutter.

---

# 21. TERRAIN ART DIRECTION

Terrain should resemble a beautiful handcrafted miniature landscape.

Avoid completely flat ground.

Include controlled variation in:

- Elevation.
- Soil color.
- Grass coverage.
- Rock formations.
- Paths.
- Ground vegetation.
- Natural erosion shapes.
- Forest boundaries.
- Riverbanks.
- Shorelines.
- Snow accumulation.

Create believable transitions between:

- Grass and dirt.
- Dirt and roads.
- Forest and clearing.
- Rock and soil.
- Snow and exposed earth.
- Water and shoreline.

Avoid abrupt material boundaries unless naturally appropriate.

Use terrain color variation at multiple scales.

Large-scale variation establishes regions.

Medium-scale variation creates natural ground structure.

Small-scale variation adds richness near the player.

---

# 22. ENVIRONMENTAL COMPOSITION

Every environment must be designed in layers.

## Foreground

Provide readable nearby detail:

- Rocks.
- Grass clusters.
- Fallen branches.
- Ground vegetation.
- Small props.
- Material variation.

## Midground

Establish gameplay landmarks:

- Buildings.
- Trees.
- Vehicles.
- Roads.
- Bridges.
- Castles.
- Headquarters.

## Background

Establish world scale:

- Mountain ranges.
- Distant forests.
- Hills.
- Atmospheric silhouettes.
- Distant settlements.
- Clouds.

Use natural visual framing.

Create occasional elevated views and recognizable landmarks.

Avoid visual noise across the entire scene.

Preserve gameplay readability.

A beautiful environment should remain attractive even when no characters or vehicles are present.

---

# 23. VEGETATION LIBRARY

Create a reusable, cohesive vegetation family.

Required categories:

- Pine trees.
- Fir trees.
- Oak trees.
- Birch trees.
- Regional deciduous trees.
- Tropical trees.
- Dead trees.
- Bushes.
- Ferns.
- Grass.
- Reeds.
- Wildflowers.
- Ground cover.
- Stumps.
- Fallen branches.

## Tree standards

Trees must have:

- Believable trunks.
- Recognizable branch structures.
- Deliberately shaped foliage.
- Multiple silhouette variants.
- Height variation.
- Width variation.
- Color variation.
- Appropriate LODs.

Conical forms are acceptable as underlying construction for certain pine species, but repeated identical stacked cones are not acceptable finished trees.

Use asymmetry and natural variation.

## Vegetation placement

Arrange vegetation in clusters.

Use:

- Forest edges.
- Dense woodland interiors.
- Open clearings.
- Isolated landmark trees.
- Low vegetation around rocks.
- Natural understory.

Avoid uniform grid placement.

Avoid random full-spectrum vegetation colors.

Use coordinated palettes within each biome.

---

# 24. BIOME STYLE GUIDES

## Green Valley — Temperate Woodland

Dominant colors:

- Moss green.
- Golden grass.
- Warm brown.
- Limestone gray.

Visual elements:

- Rolling hills.
- Broadleaf trees.
- Pines.
- Farmhouses.
- Woodland roads.
- Golden sunlight.

## Frostline and Frostwatch — Northern Winter

Dominant colors:

- Ivory snow.
- Cool blue-gray.
- Dark evergreen.
- Warm timber.
- Amber light.

Visual elements:

- Snow-covered trees.
- Exposed rocks.
- Frost-covered architecture.
- Snowdrifts.
- Distant mountains.
- Warm windows.

Snow must have visible depth and variation.

Avoid the flat white landscape appearance of the current prototype.

## Dust Basin — Arid Environment

Dominant colors:

- Sandstone.
- Ochre.
- Dry olive.
- Terracotta.
- Muted turquoise.

Visual elements:

- Layered cliffs.
- Dusty roads.
- Dry shrubs.
- Warm stone structures.
- Strong sunlight.
- Atmospheric dust.

## Iron District — Industrial Region

Dominant colors:

- Charcoal.
- Rust.
- Dark timber.
- Muted olive.
- Bronze.

Visual elements:

- Workshops.
- Rail infrastructure.
- Industrial machinery.
- Stone warehouses.
- Painted metal structures.

## Broken Coast — Maritime Region

Dominant colors:

- Coastal blue.
- Sea green.
- Warm stone.
- Weathered timber.
- Canvas cream.

Visual elements:

- Harbors.
- Cliffs.
- Docks.
- Boats.
- Coastal settlements.
- Sea mist.

## Alpine Divide — Mountain Region

Dominant colors:

- Cool stone.
- Evergreen.
- Golden grass.
- Pale blue.
- Warm wood.

Visual elements:

- Dramatic mountains.
- Pine forests.
- Mountain passes.
- Stone bridges.
- Alpine settlements.

## Mediterranean Coast

Dominant colors:

- Warm ivory.
- Terracotta.
- Olive green.
- Deep blue.
- Golden sunlight.

## Emerald Jungle

Dominant colors:

- Deep forest green.
- Emerald.
- Warm soil.
- Muted yellow-green.
- Humid blue atmospheric tones.

Use broadleaf vegetation and layered tropical silhouettes.

## Capital District

Dominant colors:

- Warm stone.
- Dark timber.
- Heraldic accents.
- Copper.
- Muted slate.

Use distinctive urban architecture, squares, walls and civic landmarks.

## Reactor Zone

Adapt industrial content to the established retro-industrial fantasy universe.

Avoid futuristic science-fiction architecture.

Preserve existing map identities and gameplay layouts.

---

# 25. LIGHTING ART DIRECTION

Lighting is a primary artistic tool.

Default lighting should produce:

- Warm illuminated surfaces.
- Cool shadows.
- Clear three-dimensional forms.
- Natural atmospheric depth.
- Readable character faces.
- Attractive material separation.

Use:

- Directional sunlight.
- Environmental ambient lighting.
- Appropriate shadow softness.
- Contact shadows.
- Atmospheric fog.
- Controlled exposure.
- Consistent tone mapping.
- Subtle ambient occlusion where supported.

## Golden daylight

Suggested starting conditions:

- Sun elevation: approximately 30–50 degrees.
- Warm sunlight.
- Cool environmental fill.
- Moderate shadow contrast.
- Atmospheric background separation.

## Morning

- Pale golden sunlight.
- Cool air.
- Soft distant fog.
- Long shadows.

## Midday

- Cleaner blue sky.
- Shorter shadows.
- Neutral warm highlights.
- Strong visibility.

## Sunset

- Rich amber highlights.
- Long shadows.
- Cooler distant mountains.
- Warm illuminated clouds.

## Overcast

- Soft diffuse lighting.
- Reduced contrast.
- Muted natural colors.
- Clear forms without strong direct shadows.

## Night

- Cool environmental light.
- Visible silhouettes.
- Warm windows and lanterns.
- Restrained highlights.

Do not make night gameplay unreadably dark.

All numerical lighting values must be calibrated against the actual renderer and exposure pipeline.

Do not blindly apply arbitrary light intensities.

---

# 26. SKY AND ATMOSPHERIC DEPTH

Sky presentation must complement the illustrated world.

Use:

- Soft blue gradients.
- Stylized cloud silhouettes.
- Layered atmospheric colors.
- Warm horizon tones.
- Cooler upper-sky colors.

Distant landscapes should gradually become:

- Lighter.
- Cooler.
- Less saturated.
- Lower contrast.
- Less detailed.

Avoid harshly visible terrain boundaries.

Avoid generic spherical cloud clusters.

Use deliberate cloud shapes and compositions.

Fog should communicate depth rather than conceal unfinished environments.

---

# 27. WATER

Water should be stylized, beautiful and readable.

Include:

- Broad color variation.
- Gentle surface movement.
- Simplified reflections.
- Stylized wave shapes.
- Shoreline foam.
- Riverbank transitions.
- Water wakes.
- Splash effects.

Water should visually belong to the low-poly world.

Avoid excessive photorealistic reflections.

Avoid flat opaque blue planes.

Adjust water appearance by biome:

- Forest rivers: muted green-blue.
- Alpine lakes: clear cool blue.
- Coastal waters: turquoise and deep blue.
- Industrial waters: subdued gray-green.

Use scalable shaders with appropriate WebGL 2 and mobile fallbacks.

---

# 28. WEATHER

Weather must create distinct moods while preserving readability.

Support visual treatments for:

- Clear weather.
- Overcast.
- Rain.
- Snow.
- Fog.
- Wind.
- Dust.
- Storm conditions where already supported.

Use lightweight environmental effects.

Rain should affect atmosphere and material presentation subtly.

Snow should accumulate visually on appropriate surfaces where supported.

Wind should influence:

- Grass.
- Foliage.
- Banners.
- Capes.
- Canvas.

Avoid excessive particles that obscure gameplay.

---

# 29. DESTRUCTION ART DIRECTION

Destroyed environments must remain visually consistent with intact environments.

Use authored visual states.

## Intact

Complete, recognizable structure.

## Damaged

Localized visual damage, missing details and damaged surface sections.

## Heavily damaged

Visible structural deterioration, damaged panels and appropriate debris.

## Partially collapsed

Recognizable remaining structure with authored broken geometry.

## Destroyed

Persistent rubble reflecting the original object's materials and construction.

Wooden debris should look different from stone debris.

Metal debris should look different from canvas debris.

Avoid identical generic rubble piles.

Use pooled stylized effects.

Maintain synchronized visual, collision and navigation states.

Keep damage and combat effects non-graphic.

---

# 30. VISUAL EFFECTS

All effects must match the stylized low-poly aesthetic.

Use:

- Broad readable shapes.
- Deliberate silhouettes.
- Controlled particle counts.
- Appropriate material colors.
- Clear animation timing.
- Short-lived secondary particles.
- Distance-based detail.

Review:

- Dust.
- Smoke.
- Sparks.
- Environmental fire.
- Water splashes.
- Surface impacts.
- Debris.
- Vehicle exhaust.
- Construction effects.
- Medical feedback.
- Objective effects.

Avoid:

- Photographic explosions pasted into stylized environments.
- Excessive bloom.
- Large persistent particle clouds.
- Unnecessary screen shake.
- Uncontrolled particle accumulation.
- Graphic injury presentation.

Visual effects must improve feedback without obscuring gameplay.

---

# 31. FACTION VISUAL IDENTITIES

Maintain six original woodland factions.

Faction identity is separate from animal species.

## Golden Crown

**Character:** Noble, traditional, organized.

- Primary: Crimson #A6382E.
- Secondary: Gold #C49A50.
- Neutral: Warm ivory.
- Architecture: Timber and warm limestone.
- Heraldry: Crown-inspired original symbols.

## Ironwood Pact

**Character:** Practical, rugged, industrious.

- Primary: Olive #596640.
- Secondary: Iron #44494A.
- Neutral: Earth brown.
- Architecture: Heavy timber and mechanical workshops.
- Heraldry: Original woodland and craftsmanship motifs.

## Frostborn

**Character:** Resilient, disciplined, northern.

- Primary: Steel blue #54758C.
- Secondary: Silver #B6C1C5.
- Neutral: Charcoal.
- Architecture: Dark timber and cool stone.
- Heraldry: Original northern geometric motifs.

## Sunstone League

**Character:** Resourceful, proud, southern.

- Primary: Ochre #C69A39.
- Secondary: Bronze #A57643.
- Neutral: Sandstone.
- Architecture: Warm stone and canvas.
- Heraldry: Original sun-inspired motifs.

## Tidewatch Alliance

**Character:** Maritime, adventurous, adaptable.

- Primary: Teal #3D7775.
- Secondary: Brass #C49A50.
- Neutral: Weathered timber.
- Architecture: Coastal structures and harbors.
- Heraldry: Original maritime motifs.

## Blackthorn Order

**Character:** Reserved, mysterious, disciplined.

- Primary: Purple #635079.
- Secondary: Silver #AEB1B5.
- Neutral: Dark charcoal.
- Architecture: Dark stone and richly colored cloth.
- Heraldry: Original thorn-inspired motifs.

Every faction should possess recognizable:

- Banners.
- Insignia.
- Equipment finishes.
- Vehicle liveries.
- Headquarters decoration.
- Interface accents.
- Original cultural details.

Use shape, symbols and accessible indicators alongside color for team identification.

Do not rely exclusively on uniform recoloring.

Preserve existing internal faction identifiers.

---

# 32. HERALDRY AND GRAPHIC SYMBOLS

Create original heraldic graphics.

Use:

- Shield shapes.
- Simplified animal silhouettes.
- Crown motifs.
- Geometric borders.
- Original nature-inspired symbols.
- Distinct faction icons.

Heraldry should remain readable at:

- Large banner scale.
- Character shoulder patches.
- Vehicle markings.
- Tactical map sizes.
- Small interface icons.

Avoid excessive internal detail.

Design symbols that remain identifiable in monochrome.

Do not reproduce extremist imagery or real military unit insignia.

---

# 33. PLAYER-FACING UX/UI DESIGN SYSTEM

The interface should feel like a refined tactical field journal belonging to the woodland universe.

Use modern interaction design principles beneath a restrained fantasy visual layer.

The interface must be:

- Clear.
- Structured.
- Readable.
- Accessible.
- Responsive.
- Consistent.
- Attractive.
- Efficient.

Do not allow decoration to interfere with gameplay.

## UI colors

| Token | Value |
|---|---|
| Background deep | #1C211F |
| Background primary | #252B26 |
| Surface primary | #30372F |
| Surface elevated | #3D463B |
| Border subtle | #51594D |
| Border decorative | #8F7950 |
| Text primary | #F1E8D5 |
| Text secondary | #BEB9A8 |
| Text muted | #94998F |
| Primary action | #D1A754 |
| Primary hover | #E1BB70 |
| Selected | #B99248 |
| Success | #72966B |
| Warning | #D0A04A |
| Danger | #BC5D4F |
| Information | #7899B4 |

Faction colors may override selected decorative accents but must not override accessibility semantics.

## Typography

Use two complementary type families.

### Display typography

A refined historical serif such as Cinzel, or an appropriately licensed equivalent.

Use for:

- Game titles.
- Faction names.
- Campaign headings.
- Major screen titles.
- Important ceremonial moments.

### Functional typography

A highly readable sans-serif such as Inter or Source Sans 3.

Use for:

- HUD.
- Body text.
- Statistics.
- Controls.
- Tactical maps.
- Settings.
- Tooltips.

Do not use decorative medieval typography for small gameplay information.

## Typography scale

Desktop starting values:

- Hero: 48–64 px.
- Screen title: 28–36 px.
- Section title: 20–24 px.
- Card title: 16–18 px.
- Body: 14–16 px.
- Secondary information: 12–14 px.
- HUD labels: 12–16 px.

Scale appropriately for mobile and accessibility preferences.

## Spacing system

Use a consistent 4 px base grid.

Approved spacing tokens:

- 4 px.
- 8 px.
- 12 px.
- 16 px.
- 24 px.
- 32 px.
- 48 px.
- 64 px.

Avoid arbitrary spacing values across components.

## Component geometry

- Restrained corner radii.
- Thin decorative borders.
- Subtle bevels where appropriate.
- Clear selected states.
- Strong focus indicators.
- Consistent internal padding.

Avoid excessive gold borders around every component.

Reserve ornamentation for important areas.

## Interaction states

Every interactive component must support appropriate:

- Default.
- Hover.
- Pressed.
- Selected.
- Disabled.
- Keyboard focus.
- Loading.
- Error.
- Success states.

## Accessibility

Target WCAG AA contrast for ordinary interface text.

Use readable icon labels where necessary.

Provide visible keyboard focus.

Preserve existing colorblind, motion and scaling settings.

---

# 34. MAIN MENU PRESENTATION

The main menu should immediately establish the game's visual identity.

Use:

- A real-time woodland environment.
- Actual game characters.
- Cinematic but subtle camera movement.
- Warm lighting.
- Original game branding.
- Clear navigation.
- Restrained animation.
- Atmospheric audio.

Suggested primary navigation:

- Quick Play.
- Custom Battle.
- Grand Campaign.
- Special Operations.
- Training.
- Career.
- Settings.

Avoid a generic grid of flat buttons over a blank background.

The first screen should communicate the world before the player enters gameplay.

Do not modify excluded development tools.

---

# 35. CHARACTER SELECTION PRESENTATION

Use actual real-time character models.

Display:

- Large character preview.
- Character name.
- Species.
- Class.
- Signature colors.
- Equipment.
- Role description.
- Relevant gameplay statistics.
- Customization options.

Use rotating character previews where practical.

Allow players to appreciate:

- Facial expression.
- Clothing.
- Silhouette.
- Animation.
- Equipment details.

Character cards should use actual rendered portraits.

Do not use generated concept portraits that misrepresent the implemented models.

---

# 36. VEHICLE SELECTION PRESENTATION

Use actual vehicle models and clear presentation.

Display:

- Large preview.
- Vehicle name.
- Category.
- Faction identity.
- Passenger capacity.
- Cargo functionality.
- Relevant fictional gameplay statistics.
- Role description.
- Livery options.

Maintain consistent camera framing and lighting across vehicle previews.

Avoid inconsistent image sizes and angles.

---

# 37. TACTICAL HUD

The HUD must prioritize gameplay information.

Primary elements:

- Health.
- Equipment state.
- Compass.
- Objective status.
- Squad information.
- Contextual interactions.
- Vehicle information where applicable.

Use muted dark surfaces with clear text.

Use faction accents sparingly.

Avoid oversized decorative frames.

## HUD principles

- Important information near relevant screen areas.
- Minimal central obstruction.
- Stable component placement.
- Clear hierarchy.
- Context-sensitive visibility.
- Accessible colors.
- Readable typography.
- Consistent iconography.

The visual treatment must feel connected to the game world without resembling a medieval role-playing inventory screen during every interaction.

---

# 38. MOBILE UI

Mobile controls must feel deliberately designed.

Avoid simply shrinking desktop interfaces.

Use:

- Comfortable touch targets.
- Contextual actions.
- Thumb-accessible controls.
- Landscape-safe layouts.
- Device safe-area support.
- Clear control labels.
- Adjustable opacity.
- Configurable control size where supported.

Target touch areas of at least approximately 44–48 CSS pixels for ordinary controls.

Prevent controls from moving while actively pressed.

Avoid overlapping inventory, vehicle controls and contextual prompts.

The mobile HUD should remain visually restrained.

---

# 39. GRAND CAMPAIGN ART DIRECTION

The strategic campaign deserves a dedicated visual identity.

Replace the prototype-like presentation with an original illustrated woodland world map while preserving the existing nine-territory campaign structure.

The map should resemble a beautifully designed historical fantasy atlas.

Include:

- Illustrated mountain ranges.
- Forest silhouettes.
- Rivers.
- Coastlines.
- Castles.
- Settlements.
- Regional names.
- Territory boundaries.
- Faction heraldry.
- Connecting routes.
- Subtle paper texture.

Use:

- Warm parchment.
- Muted greens.
- Soft blues.
- Brown terrain details.
- Controlled faction-color overlays.
- Carefully styled territory markers.

Territory ownership must remain readable.

Use borders, insignia and patterns alongside color.

Create visual distinction for:

- Friendly territory.
- Rival territory.
- Contested territory.
- Selected territory.
- Available destination.
- Castle.
- Supply region.
- Current campaign objective.

Do not simply arrange rectangular buttons in a three-by-three grid.

The map should communicate a believable fictional geography.

Do not change underlying campaign rules unnecessarily.

---

# 40. TACTICAL MAP STYLE

The tactical map is primarily a functional gameplay tool.

Use:

- Simplified terrain representation.
- Roads.
- Rivers.
- Building footprints.
- Elevation information.
- Objective markers.
- Squad icons.
- Vehicle icons.
- Base markers.
- Reconnaissance markers.
- Environmental state indicators.

Maintain high visual contrast between important information and the terrain.

Avoid dense decorative parchment textures beneath tactical data.

The strategic campaign map may be more ornamental.

The tactical map must prioritize precise information and interaction.

---

# 41. ICONOGRAPHY

Create a consistent original icon family.

Use:

- Clear silhouettes.
- Consistent stroke widths.
- Simple shapes.
- Limited internal detail.
- Consistent optical sizing.

Icon families should include:

- Classes.
- Vehicles.
- Medical.
- Logistics.
- Construction.
- Commander.
- Objectives.
- Equipment.
- Factions.
- Campaign.
- Settings.
- Accessibility.

Use recognizable fictional heraldic motifs where appropriate.

Functional icons must remain readable at small sizes.

Avoid mixing realistic, flat, cartoon and line-art icon styles.

---

# 42. SOUND AND MUSICAL IDENTITY

Audio should reinforce the fictional woodland world.

Musical direction:

- Orchestral folk-inspired themes.
- Warm strings.
- Woodwinds.
- Restrained percussion.
- Heroic brass.
- Reflective ambient textures.

Avoid generic modern military soundtrack clichés.

Environmental audio:

- Forest wind.
- Birds.
- Water.
- Wooden structures.
- Canvas movement.
- Lantern ambience.
- Distant machinery.
- Interior room tone.
- Regional weather.

Character voices should communicate personality without becoming exaggerated cartoon caricatures.

Use original or appropriately licensed audio.

Avoid repetitive dialogue.

---

# 43. CAMERA AND CINEMATOGRAPHY

Use deliberate framing throughout presentation screens.

## Character portraits

- Camera approximately at eye level.
- Neutral or subtle three-quarter angle.
- Readable facial expression.
- Controlled background.
- Warm key light.
- Cool fill.

## Full-body character previews

- Entire silhouette visible.
- Consistent ground alignment.
- Enough surrounding space.
- Equipment clearly visible.
- No perspective distortion.

## Vehicle previews

- Three-quarter angle.
- Clear silhouette.
- Consistent framing.
- Recognizable scale.

## Environment screenshots

- Foreground framing.
- Clear midground subject.
- Atmospheric background.
- Natural horizon.
- Attractive lighting.

Avoid extreme wide-angle distortion.

Do not use cinematic post-processing to conceal poor geometry.

---

# 44. USER INTERFACE MOTION

Animation should be subtle and purposeful.

Suggested timings:

| Interaction | Duration |
|---|---|
| Button feedback | 80–120 ms |
| Hover transition | 120–180 ms |
| Panel transition | 180–250 ms |
| Modal appearance | 200–300 ms |
| Major screen transition | 250–400 ms |

Use smooth acceleration and deceleration.

Avoid excessive bouncing.

Avoid elaborate animations that slow down repeated gameplay actions.

Respect reduced-motion settings.

---

# 45. TECHNICAL ART REQUIREMENTS

Preserve the existing Three.js, TypeScript and browser-native architecture.

Maintain:

- WebGPU.
- WebGL 2 fallback.
- Character batching.
- Geometry instancing.
- Shared materials.
- Existing animation architecture.
- Existing collision architecture.
- Existing gameplay simulation.
- Existing save compatibility.

Do not assume runtime primitives are the only permitted asset-production technique.

Use custom procedural mesh construction or original authored glTF/GLB assets where appropriate.

Preserve rendering quality across both backends.

## Material requirements

- Consistent color management.
- Correct sRGB conversion.
- Appropriate linear lighting.
- Consistent tone mapping.
- Shared materials where possible.
- Controlled metallic surfaces.
- Predominantly matte finishes.
- Limited shader complexity.

Use compatible material features across both renderers.

Provide fallbacks for expensive effects.

---

# 46. PROPOSED GEOMETRY BUDGETS

The following are initial engineering budgets, not mandatory fixed limits.

Validate against actual rendering measurements and scene composition.

| Asset | Near LOD triangle target |
|---|---:|
| Standard character | 3,500–8,000 |
| Hero preview character | 8,000–18,000 |
| First-person arms | 2,000–5,000 |
| First-person equipment | 1,500–5,000 |
| Small prop | 40–400 |
| Medium prop | 200–1,500 |
| Tree | 250–1,200 |
| Small building | 1,000–5,000 |
| Detailed building | 4,000–15,000 |
| Light vehicle | 3,000–8,000 |
| Heavy vehicle | 6,000–15,000 |
| Aircraft | 5,000–15,000 |
| Modular castle section | 500–5,000 |

Existing optimized assets may use substantially fewer triangles.

Do not increase triangle counts simply to meet a target.

Geometry must produce measurable visual improvement.

For gameplay scenes containing large numbers of soldiers, maintain aggressive LOD and batching.

---

# 47. LEVEL OF DETAIL

All major asset families require appropriate LOD strategies.

## LOD 0

Highest gameplay detail near the player.

## LOD 1

Preserve recognizable silhouette and major material boundaries.

Remove small decorative geometry.

## LOD 2

Simplified distant silhouette.

Remove small attachments and secondary details.

## LOD 3

Very distant simplified representation or impostor where appropriate.

Suggested initial reduction ratios:

- LOD 0: 100%.
- LOD 1: 35–50%.
- LOD 2: 8–20%.
- LOD 3: 1–5% where practical.

Adjust thresholds according to screen-space size, hardware and actual benchmarks.

Avoid obvious silhouette changes during LOD transitions.

Prioritize distant vegetation optimization.

Use lower-cost animation updates for distant characters.

Do not sacrifice nearby character quality to compensate for inefficient distant scenery.

---

# 48. GRAPHICS QUALITY PRESETS

## Ultra

For capable discrete graphics hardware.

- Highest supported asset detail.
- Longer visibility.
- Improved shadows.
- Richer vegetation.
- Supported secondary camera effects.
- Enhanced atmospheric presentation.

## High

Preferred visual quality on suitable gaming hardware.

Preserve the intended art direction.

## Medium

Balanced visual quality.

Reduce distant detail and expensive effects.

## Low

Prioritize responsiveness.

Maintain readable silhouettes and cohesive colors.

## Mobile

Use:

- Reduced rendering scale.
- Shorter high-detail distances.
- Simplified shadows.
- Reduced vegetation density.
- Reduced particle counts.
- Lower animation update frequency.
- Simplified optical rendering.

Every preset must retain the same artistic identity.

Low settings should look simplified, not like a completely different game.

---

# 49. ASSET ORGANIZATION

Follow existing repository conventions wherever possible.

Suggested logical asset families:

- Characters.
- Clothing.
- Equipment.
- Vehicles.
- Architecture.
- Castles.
- Headquarters.
- Interiors.
- Vegetation.
- Terrain.
- Props.
- Materials.
- Effects.
- Heraldry.
- Interface.
- Audio.

Use descriptive naming.

Examples:

- `character_fox_hawthorn_lod0`
- `vehicle_logistics_woodland_lod1`
- `architecture_oakheart_tower_round`
- `prop_supply_crate_wood_a`
- `vegetation_pine_alpine_b`
- `material_leather_warm_dark`
- `icon_class_medic`
- `banner_golden_crown`

Reuse asset families and materials.

Avoid duplicate geometry and inconsistent naming.

Do not reorganize the entire existing repository merely to match naming examples.

---

# 50. ARTISTIC ACCEPTANCE SCORECARD

Score every major asset and representative environment against the supplied reference images.

| Category | Weight |
|---|---:|
| Reference fidelity | 20% |
| Silhouette and proportions | 15% |
| Geometry craftsmanship | 15% |
| Material and color quality | 10% |
| Lighting and atmosphere | 15% |
| Visual consistency | 10% |
| Gameplay readability | 10% |
| Animation presentation | 5% |

Use a 0–10 score for each category.

## Score definitions

- 0–2: Placeholder.
- 3–4: Basic prototype.
- 5–6: Functional but unfinished.
- 7: Consistent production-quality foundation.
- 8: Strong polished indie quality.
- 9: Exceptional artistic execution.
- 10: Definitive reference-quality execution.

These are subjective internal assessments.

A score is not objective proof of artistic quality.

Do not inflate scores because an asset exists or passes automated tests.

Use real screenshots as evidence.

Assess performance separately as a mandatory engineering gate.

---

# 51. REQUIRED VISUAL TEST SCENES

Use existing showcase and gameplay infrastructure to establish repeatable visual checks.

Required scenes:

## Character studio

- Front view.
- Side view.
- Rear view.
- Three-quarter view.
- Face close-up.
- Full roster lineup.
- Animation states.
- First-person arms.
- LOD comparison.

## Woodland headquarters

Include:

- Main command tent.
- Medical tent.
- Watchtower.
- Communications structure.
- Supply area.
- Vehicle.
- Character squad.
- Golden daylight.

This scene must closely reflect the supplied headquarters concept.

## Woodland battlefield

Include:

- Terrain.
- Vegetation.
- Architecture.
- Multiple characters.
- Vehicles.
- Atmospheric background.

## Winter battlefield

Include:

- Snow variation.
- Snow-covered trees.
- Rock formations.
- Architecture.
- Warm and cool lighting contrast.

## Castle courtyard

Include:

- Stone walls.
- Towers.
- Banners.
- Characters.
- Interior entrances.
- Functional architectural details.

## Vehicle review

Include:

- Every core vehicle family.
- Multiple viewing angles.
- Interior view where available.
- Damage variants.
- LOD comparisons.

These are internal visual QA scenes, not new player-facing creation tools.

---

# 52. AUTONOMOUS ART PRODUCTION WORKFLOW

Every future artistic development task must follow this workflow.

## A. Inspect

Open the actual game.

Inspect the current asset or environment.

Capture baseline screenshots.

## B. Reference

Compare the asset against the original concept images and this art bible.

Identify specific visual discrepancies.

## C. Prioritize

Determine which improvement will produce the greatest visible quality gain.

## D. Implement

Modify actual game geometry, materials, textures, animations or rendering.

Do not merely describe the proposed improvement.

## E. Render

Capture new screenshots from matching camera positions.

Inspect actual gameplay views.

## F. Evaluate

Compare:

- Silhouette.
- Proportions.
- Material quality.
- Lighting.
- Reference fidelity.
- Overall artistic cohesion.

## G. Validate

Verify:

- Gameplay functionality.
- Animation compatibility.
- Collision.
- Navigation.
- WebGPU.
- WebGL 2.
- Mobile compatibility.
- Performance.
- Resource cleanup.

## H. Refine

Resolve remaining problems.

Reject changes that introduce a worse visual result or significant unexplained performance regression.

## I. Record

Document the actual improvement with before-and-after screenshots.

## J. Repeat

Move to the next highest-impact visual weakness.

Do not stop merely because one asset has been created.

---

# 53. MANDATORY INITIAL ART PRIORITIES

Based on the current 0.9.5-alpha screenshot and known development state, prioritize:

1. Overall lighting and atmospheric depth.
2. Hawthorn's character anatomy and clothing.
3. Complete character roster consistency.
4. First-person arms and equipment.
5. Vegetation geometry and variation.
6. Terrain color and shape variation.
7. Woodland headquarters vertical slice.
8. Snow biome visual overhaul.
9. Architectural quality.
10. Castle architecture and interiors.
11. Vehicle geometry.
12. Environmental prop libraries.
13. Shadows and material separation.
14. Water and weather.
15. Character animations.
16. Grand Campaign map presentation.
17. Main menu.
18. Character selection.
19. Gameplay HUD.
20. Remaining player-facing interfaces.
21. Audio presentation.
22. Final rendering optimization.

Prioritize visible improvements to actual gameplay rather than hidden infrastructure.

Do not undertake unrelated gameplay feature expansion during an artistic production pass.

---

# 54. ARTISTIC ANTI-PATTERNS

The following are unacceptable finished production results:

- Human bodies with generic animal heads.
- Floating or detached eyes.
- Cube-shaped clothing.
- Paper-thin capes.
- Featureless animal faces.
- Identical character proportions.
- Random material colors.
- Uniform cone forests.
- Flat white snow landscapes.
- Flat unvaried terrain.
- Featureless box buildings.
- Oversized rectangular castle walls.
- Empty building interiors.
- Vehicles made of obvious primitives.
- Randomly scattered environmental props.
- Uncontrolled high-frequency textures.
- Photorealistic assets mixed into stylized scenes.
- Plastic-looking materials.
- Neon lighting.
- Excessive bloom.
- Crushed black shadows.
- Washed-out environments.
- Generic futuristic interfaces.
- Inconsistent typography.
- Excessive decorative UI borders.
- AI-generated concept imagery presented as actual gameplay.

Reject these results even if the underlying implementation functions correctly.

---

# 55. PERFORMANCE AND VALIDATION POLICY

Preserve the existing 495-test baseline and 39 browser checks per renderer unless the current repository establishes a newer baseline.

Artistic development must not break gameplay.

Benchmark:

- CPU simulation update time.
- CPU rendering overhead.
- GPU frame time.
- Actual visible frame pacing.
- Draw calls.
- Triangle counts.
- Material counts.
- Animation cost.
- Memory use.
- Resource cleanup.

Test:

- 12 vs. 12.
- 20 vs. 20.
- Experimental 50 vs. 50.
- Populated headquarters.
- Castle Siege.
- Winter environments.
- Vehicle-heavy scenes.
- Destruction-heavy scenes.

Preserve the existing simulation performance improvements.

The reported 50v50 simulation p95 of approximately 1.566 ms is a simulation baseline, not a rendering frame-time guarantee.

Compare equivalent benchmark conditions.

Do not fabricate performance measurements.

Do not claim physical-device testing unless performed.

---

# 56. REQUIRED ART DOCUMENTATION

Maintain:

- `docs/ART_DIRECTION_MASTER.md`
- `docs/art/VISUAL_SCORECARD.md`
- `docs/art/ASSET_INVENTORY.md`
- `docs/art/MATERIAL_LIBRARY.md`
- `docs/art/PERFORMANCE_LOG.md`
- `docs/art/VISUAL_IMPROVEMENT_LOG.md`

Save actual visual comparisons under:

`docs/art/iterations/`

For each iteration, record:

- Asset or scene.
- Identified problem.
- Original screenshot.
- Reference comparison.
- Implemented improvement.
- Revised screenshot.
- Artistic assessment.
- Performance impact.
- Remaining weaknesses.

Keep documentation concise enough that it does not replace production work.

---

# 57. GLOBAL SCOPE RESTRICTIONS

This style guide governs the playable game.

Do not use this assignment to develop:

- Multiplayer.
- Networking.
- Backend infrastructure.
- Online accounts.
- Battlefield editors.
- Scenario editors.
- Creation tools.
- Editor-specific interfaces.

Leave excluded systems untouched.

Preserve existing gameplay and data compatibility.

Do not push or deploy remotely without authorization.

Use original or appropriately licensed assets.

Preserve unrelated user work.

---

# 58. FINAL VISUAL ACCEPTANCE CRITERIA

The game achieves its artistic direction when:

- Every animal species has a recognizable silhouette.
- Character faces look deliberately sculpted.
- Clothing appears layered and handcrafted.
- The complete roster feels like one fictional universe.
- First-person hands represent the selected species.
- Vehicles look intentionally designed.
- Buildings communicate architecture and purpose.
- Headquarters resemble believable woodland encampments.
- Castles look beautiful and substantial.
- Interior spaces feel inhabited.
- Vegetation feels natural and varied.
- Terrain looks handcrafted rather than flat.
- Lighting creates warm and cool atmospheric depth.
- Every biome has a distinct identity.
- Destruction remains visually coherent.
- Factions are recognizable.
- The Grand Campaign resembles an original illustrated atlas.
- Interfaces are polished and consistent.
- Mobile presentation remains usable.
- Screenshots look commercially presentable.
- Gameplay performance remains appropriate for supported hardware.

The original concept images remain the definitive benchmark.

Do not lower the artistic acceptance criteria simply because implementation is difficult.

---

# FINAL ART DIRECTOR DIRECTIVE

Frontline: Woodland Realms is not supposed to look like a simple low-poly browser prototype.

It is supposed to look like a beautiful, professionally art-directed woodland battlefield game.

Every character must feel designed.

Every face must express personality.

Every building must communicate purpose.

Every vehicle must possess identity.

Every material must feel deliberate.

Every forest must feel natural.

Every landscape must possess depth.

Every castle must feel substantial.

Every interface must feel refined.

Every screenshot must belong to the same original universe.

Prioritize artistic quality through silhouette, proportion, color, material definition, lighting and composition.

Do not use increased polygon counts as a substitute for artistic judgment.

Do not use automated test results as a substitute for visual review.

Do not use generated concept images as a substitute for actual implementation.

Inspect the actual game.

Compare it against the approved references.

Identify its weakest visual elements.

Improve them.

Render the results.

Critique the work.

Refine it.

Preserve performance.

Repeat.

This art bible is the authoritative visual production standard for all future Frontline development.

## Phase 10B field review

Compare the [gallery](phase10b/gallery.html) at play distance first. The roster, movement, seat and weather frames are produced by the game. A studio pose can reveal an eyelid or cuff intersection. Use the patrol, casualty and driver clips to check whether the fix holds up when the camera moves.

- Keep ear shapes and facial markings readable against the skyline. Preserve the distinct paws, feather edges, tails and collar silhouettes in motion.
- Anchor the woodland camp around the command tent, work areas and a clear walking lane. Keep branches and flowers away from that lane. Vary the outline of each fortress before increasing prop density.
- Judge seat framing with the full HUD visible. Keep the road visible above the instruments. Check the dashboard on narrow screens before increasing its size.
- Keep snow edges readable in cool shade. Compare rain, dusk and night against the same road and skyline. Use the [eight lighting studies](weather10b/README.md) for this review.
- The [original score](phase10b/score.wav) leaves space between patrol phrases. Review it with dialogue and voice notifications enabled as well as in isolation.

Human art, motion and listening approval remain open.
