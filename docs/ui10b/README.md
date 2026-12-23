# Interface and atlas review

Run `node tools/ui10b.mjs after` against the developer server on 5173. Append touch to the tag for Chromium touch emulation. Tags beginning with before use the frozen aad64fb server on port 5193. Captures use the running WebGL 2 game.

| Screen | Desktop | Landscape touch emulation |
|---|---|---|
| menu | [Before](before/menu.jpg) · [After](after/menu.jpg) | [Before](beforetouch/menu667.jpg) · [After](aftertouch/menu667.jpg) |
| atlas | [Before](before/atlas.jpg) · [After](after/atlas.jpg) | [Before](beforetouch/atlas667.jpg) · [After](aftertouch/atlas667.jpg) |
| deployment | [Before](before/deployment.jpg) · [After](after/deployment.jpg) | [Before](beforetouch/deployment667.jpg) · [After](aftertouch/deployment667.jpg) |
| command | [Before](before/command.jpg) · [After](after/command.jpg) | [Before](beforetouch/command667.jpg) · [After](aftertouch/command667.jpg) |
| custom | [Before](before/custom.jpg) · [After](after/custom.jpg) | [Before](beforetouch/custom667.jpg) · [After](aftertouch/custom667.jpg) |

The [original short-window command view](before/command844.jpg) squeezed the map between fixed-width panels and a long hint. The [revised view](after/command844.jpg) allocates a fixed proportion to each side, keeps the header in bounds and supports horizontal scrolling for filters. The short-window menu now shows its main actions without scrolling. Tall side panels and secondary content remain scrollable. Touch and mouse share the selected-state and focus styling.

The atlas still draws roads from the game graph. It uses current ownership to tint districts and heraldry. The chosen district has a lit border, while a disputed district gains diagonal hatching. The active objective and force remain together. Rerendered campaign selections restore native focus. The interface script checks the rectangles of nine buttons and their horizontal text fit at 844 × 390, 667 × 320 and 390 × 844.

All nine atlas buttons fit without overlap in the measured DOM rectangles. Touch portrait displays the existing [orientation prompt](aftertouch/atlas390.jpg), so the portrait measurements concern the underlying layout only. TypeScript and 17 focused command and realm tests passed.

These are scripted screen checks. The browser clicks controls on the emulated device. No physical phone, controller, screen reader or exhaustive traversal of every optional screen was verified in this pass.
