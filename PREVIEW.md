# Frontline R07 · local training preview
Run from this folder in PowerShell with Node 24 and the existing node_modules junction to Shooter Game.
    node node_modules/vite/bin/vite.js --config vite.config.mjs --configLoader native
Open http://127.0.0.1:52707/play.html?map=valley&webgl&lite&front
F9 cycles front, profile, rear and normal. Use normal for play. V switches perspective.
Remove &lite for normal quality. Remove &front to start in chase view.
Append &bare to omit goggles or &hat=cap, &hat=boonie, &hat=beret or &hat=visor for wardrobe overrides. Use &native for the standard procedural head. &fox selects Rifleman.
The automatic input test at http://127.0.0.1:52707/play.html?map=valley&webgl&lite&qa runs in training, overlays rendered frames and finishes on the native head. Reload the normal link to play. Labels show motion, crouch, ADS, ammo and reload time.
R07 applies only to the local Engineer field rig. Custom Captain faces, rare headwear and speech are outside the validated fit. Inspection views can intersect scenery. This is an offline test copy. Do not deploy or use with accounts. Stop the foreground server with Ctrl+C. The dependency junction points to the original game. Never clean or install dependencies here.
