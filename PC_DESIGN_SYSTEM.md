# Interface Reforged • Desktop design system

## Foundation

Use the game's own illustrated fields, woodland heraldry, illustrated weapon atlas and the Captain's 3D fitting room. The world remains visible in exploration and fitting. Cover the field for deliberate planning and account management. Reserve bright gold for one next action. Avoid a row of equal-weight destinations across the world.

| Token or family | Role |
|---|---|
| --pc-ink #101923 and --pc-panel | Enamel backplate and angled gradient |
| --pc-gold #f3c774 and --pc-rule | Action and fine brass divider |
| Ivory #fff4da on midnight #101923 | High contrast foreground for reading |
| --royal-heading | War Table title, destination name and major headings |
| --font | Menu text, controls, combat and numeric data |
| --friend, --enemy, --squad, --amber | Team palettes supplied by Access, shared with map drawing |
| --monitor-scale, --desktop-menu, --hud-zoom | Separate monitor density, menu scaling and fitted combat scaling |

Use 4, 8, 12, 16 and 24 px steps at unit scale. Compact keys use 2–4 px gaps. Actions have a 4 px radius and an inset focus line. Use tabular values for changing counts. Give selected controls an inset edge, pressed semantics and a text or shape cue. Keep status words for downed, injured, vehicle and supply warnings. The shared skin lives in src/ui/pc.css. The original feature styles still own specialty states.

## Components

| Reuse | Contract |
|---|---|
| DesktopCamp and desktopCamp.css | Build from real War Table actions and station destinations. Select a mission before launching. Search spans categories. Enter moves into the list. Escape clears a query or backs out. |
| WarTableIcons, ArsenalArt and Portraits | Use existing authored SVG paths, atlas cells and class portraits. Preserve a text fallback for unknown gear. |
| LockerGear and LockerCommon | Keep filters and bulk costs outside the scrolling item grid. Distinguish equipped and inspecting by name and show signed changes by attribute. Retain destructive confirmations. |
| DesktopHUD | One native modal, tab navigation, preset buttons, selectable positions, range inputs, cancel rollback and explicit save. Only frontline.pc-hud.v1 persists this layout. No account write. |
| Access, Reticle and AbilityHUD | Color, density, immediate weapon feedback, class-specific actions and timed tips. The editor scales the reticle artwork independently of projection. |
| Atlas | Resolve selected and hovered label priority before other sites. Hide colliding labels while retaining the site and destination index. |

## Presentation and input

- Explore with a small identity display and a direct Deploy action. P goes to Play and Q opens destinations. Hide duplicate social and tracking chips while the full-screen destination browser owns the view.
- In combat keep the central ray clear. Score and time sit above the compass. The map, squad, weapon and abilities have separate anchors. Keep damage and targeting independent from the decorative layer.
- Deployment, score, tactical map, command, pause, Locker and results own their respective controls. Hide tips under these surfaces. The engine handles locking and unlocking the mouse, native dialogs own modal focus, and gameplay keyboard processing defers to text inputs.
- Mounted, downed, death and spectator states continue using the match owner's visibility and targeting rules. Loading, dialogue, cinematics and connection recovery retain their original feature owners. No new global overlay stack replaces those owners in this build.
- The monitor fit limits oversized preferences on small displays. Never scale the renderer or projected markers as a side effect of menu density. Touch retains the existing mobile system.
- Use 100 ms hover and 160 ms comparison entry transitions. Respect the calm setting. Never delay a shot, selection or damage response for a transition.

## Limits

This is the contract for the migrated surfaces. Other components retain local typography, radii, animations and error states. The editor preview represents anchors schematically. Simultaneous extreme offsets can overlap. Contrast across all dynamic scenes, operating system zoom, gamepad-only navigation and narration still need an accessibility review.
