# Playable visual assets · 9C

This index locates existing production families. See the [visual scorecard](VISUAL_SCORECARD.md) for the subset inspected.

|Family|Implementation|Current scope|
|---|---|---|
|Woodland squad|[Species](../../src/render/creatures/Species.ts), [Fox](../../src/render/creatures/Fox.ts), [CharacterRig](../../src/render/creatures/CharacterRig.ts)|Hawthorn the fox, Bramble the badger, Clover the rabbit, Rivet the otter, Oak the stag, Wisp the owl, Acorn the squirrel and Timber the beaver. Timber currently maps to crewman.|
|Culture and clothing|[Culture](../../src/render/creatures/Culture.ts), [Factions](../../src/sim/Factions.ts)|Six faction appearances, signature cloth palettes and insignia.|
|First person|[FirstPerson](../../src/render/creatures/FirstPerson.ts), [ViewModel](../../src/render/ViewModel.ts)|Character arms and held-item poses.|
|Vehicles|[Vehicle](../../src/sim/Vehicle.ts), [Views](../../src/render/Views.ts), [Coachwork](../../src/render/Coachwork.ts)|Eight base types and six transport variants. Interior, seating and damage presentation need per-family reviews.|
|Buildings and castles|[WorldBuilder](../../src/world/WorldBuilder.ts), [Dynamic](../../src/world/Dynamic.ts), [DynProps](../../src/render/DynProps.ts)|Map geometry, interactive sections and debris. Oakheart, Frostwatch and Sunstone share modular construction.|
|Land and water|[Woodland](../../src/render/creatures/Woodland.ts), [Terrain](../../src/world/Terrain.ts), [Look](../../src/render/Look.ts)|Pines, rocks, grasses, elevation, surface shading, sky, fog and water.|
|Player presentation|[UI](../../src/ui/UI.ts), [CommandUI](../../src/ui/CommandUI.ts), [WatchView](../../src/ui/WatchView.ts)|Field kits, command controls and aerial observation use existing runtime UI.|
