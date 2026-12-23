# Frontline GunFX

The browser renderer uses a Three.js adaptation of Hivemind GunFX. Keep the Unity archive outside the repository. To regenerate the optimized runtime data, install Pillow and the project dependencies and run the following from the repository root.

```powershell
python tools/import-gunfx.py "C:\path\to\your.unitypackage"
npm run build
npx vitest run tests/gunFX.test.ts tests/arsenal tests/combat tests/fieldCombat.test.ts tests/carriedWeapons.test.ts tests/viewmodel.test.ts tests/weaponSwap.test.ts
```

Use `viewmodel.html?clip=fire&item=rifle` to review the first-person layer. In Warcamp, use the practice range for a metal hit. Verify third-person and scoped views in a match. Check a tree, wooden wall, rock, window, metal prop, tent roof, water and snow map. Under reduced motion, the renderer skips casing motion, extra flash lighting and muzzle smoke.

## Extending coverage

- The arsenal family, base and variant select the flash sheet and casing. Hunt items retain their tint. Special emitters skip physical brass.
- `src/world/GunSurfaces.ts` resolves the event type before consulting collider data. Set the optional `collider.surface` when constructing a collider whose visible material is more specific than its collision category. Do not change the collision category for a visual adjustment.
- The 31 impact styles share particle, tint, mesh and decal families. Only tagged or recognized surfaces can trigger their corresponding style. Unclassified stone uses concrete. Terrain follows map features and weather. A decorative mesh without collision cannot provide a separate hit.
- `src/render/GunFX.ts` owns the bounded sprite, casing, debris and decal pools. Existing tracer ribbons, special attacks and hit indicators remain in Effects. The Unity prefabs and shaders do not run in the browser.
- The production release used the current published game as its base to keep concurrent work intact. Future releases should include these source changes when rebuilding.
