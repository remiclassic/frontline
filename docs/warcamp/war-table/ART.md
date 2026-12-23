# Grand War Table artwork

The War Table overlays the live Warcamp. The portrait, scenery inside the buttons and map ornament are local WebP assets. The game renders button text, symbols, and controls separately.

The [arrival view](arrival.jpg) and [phone landscape view](landscape.jpg) show the default location. The [plaza view](plaza.jpg) shows the same menu reopened near the Mission Board at sunset.

The [current War Table](navigation.jpg) has seven fixed destinations and named page controls. Compare the selected Missions button on the [desktop sidebar](missions.jpg) and the [bottom bar in portrait](missions-phone.jpg). The [Company roster](company.jpg), [Inventory](inventory.jpg), [outfit preview](customize.jpg) and [headquarters map](stations.jpg) keep the same navigation order. The map uses camp road and station coordinates to draw the terrain, route and markers in SVG.

The [portrait outfit preview](customize-phone.jpg) shows a locked swatch and its unlock requirement. Touch users can browse camp panels upright. Exploration, full-screen activities and battles use landscape.

## Mission and inventory illustrations

The built-in imagegen tool created the artwork below. The game loads WebP copies and renders the objective, inventory totals and buttons separately.

### [Crown Courier](../../../public/warcamp/dispatch.webp)

```text
Create one original extra-wide landscape banner illustration, aspect ratio 2.5:1, full bleed. Artwork only, for a polished woodland fantasy adventure game. Strong readable silhouettes, chunky carved forms, hand-painted stylized game illustration with clear planes and warm honey-gold rim lighting, rich walnut and deep midnight blue shadows. Slightly elevated close-up, dramatic depth and a hint of floating golden dust. Keep the main subjects centered vertically on the RIGHT HALF, occupying x=48% to 92%, y=17% to 83%. Keep the left 40% very dark navy with minimal detail and natural shadow. Important details must remain readable in a shallow panoramic crop. No text, lettering, UI, typography, border, characters, watermark, hands, or weapons. On the right of a dark wooden dispatch desk in a lamplit alpine camp, a single large folded ivory parchment letter at a jaunty angle tied with red twine, sealed in glossy crimson wax bearing the simple embossed triangular face of a fox. A brass seal stamp tipped on its side lies to the lower right. One elegant golden oak leaf and the edge of a navy velvet cloak behind the letter complete the composition. The hero object is the light parchment and large red seal against dark wood. A warm glow from off-screen, fine gold and red accents.
```

### [Warehouse](../../../public/warcamp/supplies.webp)

```text
Create one original extra-wide landscape banner illustration, aspect ratio 2.5:1, full bleed. Artwork only, for a polished woodland fantasy adventure game. Strong readable silhouettes, chunky carved forms, hand-painted stylized game illustration with clear planes and warm honey-gold rim lighting, rich walnut and deep midnight blue shadows. Slightly elevated close-up, dramatic depth and a hint of floating golden dust. Keep the main subjects centered vertically on the RIGHT HALF, occupying x=48% to 92%, y=17% to 83%. Keep the left 40% very dark navy with minimal detail and natural shadow. Important details must remain readable in a shallow panoramic crop. No text, lettering, UI, typography, border, characters, watermark, hands, or weapons. In a cozy quartermaster's storehouse, one open medium-sized dark oak travel chest with burnished brass corner fittings and a gold clasp sits at the right of the frame, seen from a three-quarter angle. Inside are vivid folded teal wool, a rolled red blanket bound with leather, a tied bundle of medicinal leaves and a small stoppered amber tonic bottle. A single drawstring coin purse and a few scattered gold coins rest beside it on the right. Emphasize the stylish tactile travel supplies silhouetted in warm afternoon sunlight against the softly shaded backdrop of a timber stall.
```

## Marshal Rowan in the camp

The [close-up](rowan.jpg), [full figure](rowan-full.jpg) and [conversation](rowan-talk.jpg) show the lion rendered in the game. His [3D model](../../../src/warcamp/Rowan.ts) uses the tall Support skeleton for movement. The [head and mane](../../../src/warcamp/RowanHead.ts), [uniform](../../../src/warcamp/RowanUniform.ts), tail and distant silhouette belong to the Grand War Table host alone.

## Game interface

The [loading screen](loading.jpg) introduces Rowan and the fox. The [camp map](camp-map.jpg), [campaigns](campaigns.jpg), [playlists](playlists.jpg), [service record](record.jpg), [phone settings](settings-phone.jpg), [deployment](deployment.jpg) and [pause menu](pause.jpg) show the same visual treatment in the game. The loading preview holds the progress indicator at 63% to show the layout.

The two additional illustrations below were made with the built-in imagegen tool. The game uses local WebP copies and draws the type, crest, buttons, and progress bar separately.

### [Valley overlook](../../../public/warcamp/valley.webp)

```text
Use case: stylized-concept
Asset type: full-bleed 2:1 wide cinematic loading-screen landscape for Woodland Realms, with no UI or lettering.
Use the supplied campaign panorama as the art style and world reference, and the two portraits as wardrobe and character references. Paint an original dramatic golden-hour view down a lush alpine valley. On a rocky overlook at the lower left, two small heroic anthropomorphic characters seen from behind look into the distance. A tall mature lion marshal with a thick chestnut mane, round ears, gold-rimmed navy shoulder plates and a short crimson cape stands next to his shorter orange fox companion with black ear tips, a long white-tipped bushy tail and a red gold-edged cape. Keep both figures comfortably inside the left quarter, near x=20%, feet in frame. On the distant RIGHT side around x=80%, a grand warm creamy stone castle with red banners and tiny glowing windows crowns a green hill above a river winding through pine forests. A quiet misty open central valley and layered blue peaks against apricot clouds. Deep ink-blue foreground shadows with a sunlit edge on manes, rich amber and copper light on the castle. Painterly stylized fantasy game key art, bold angular shapes and brushwork, charming, polished, majestic. Important: leave the middle third compositionally restful and relatively dark so a title can later overlay the center. No text, no logos, no letters, no frame or UI. No weapons.
```

### [Field journal](../../../public/warcamp/ledger.webp)

```text
Use case: stylized-concept
Asset type: 3:1 extra-wide illustrated header background for a royal fantasy game menu. Only artwork, no text or UI.
A close-up cinematic still life at a medieval woodland commander's writing desk. On the rightmost third, a closed midnight-blue leather-bound field journal at a slight diagonal with ornate gilded brass corners and a simple embossed gold laurel sprig, a long elegant ivory feather resting across it, a curled parchment with a red wax seal and a brass inkwell. All main details in a horizontal band at mid-height toward the right. In the far top right background a warm candle glow. The left two thirds of the picture are very dark unadorned softly shadowed desk, essentially deep navy-black negative space for type to be added later. Dramatic gold rim light on the right, rich indigo shadows. Premium stylized fantasy game art, hand-painted with bold faceted planes and readable forms, matching a painted storybook alpine world, finely rendered materials with no photographic texture, elegant rather than busy. Full bleed. No legible text anywhere, no symbols besides the laurel motif, no people, no interface, no borders.
```

## Menu artwork

The five images below were generated with the built-in imagegen tool. The supplied Warcamp screenshot was the reference for the character, both landscapes, and the pine. The map was generated from text alone. The prompts are reproduced below.

## [Marshal Rowan](../../../public/warcamp/rowan.webp)

```text
Use case: stylized-concept
Asset type: square transparent character portrait for a medieval fantasy game menu
Use the attached screenshot only as the visual reference for the LION portrait at the upper left, and make the single standalone portrait asset at high resolution. Marshal Rowan, a heroic, dignified anthropomorphic lion general, mature, stern kind eyes, strong angular handsome feline face with broad cream muzzle, rounded ears, wind-swept chunky sculpted chestnut-brown mane with golden rim lighting. Looking slightly up and to the viewer's RIGHT in three-quarter view. Big dark midnight-blue steel pauldrons edged in antique gold, red sash, golden collar and diamond clasp low on chest. High-end stylized heroic 3D game art with hand-painted planes, warm highlights from top right and bold readable shapes. Head and shoulders bust only, fills a square with the mane, whole ears and shoulders visible. Simple iconic silhouette readable at tiny size. Transparent background, NO frame, no text, no lettering, no UI, no other subjects.
```

## [Map scroll](../../../public/warcamp/scroll.webp)

```text
Use case: stylized-concept
Asset type: decorative transparent cutout for a fantasy strategy game UI
Primary request: a single antique treasure map on ochre parchment with two slender dark warm wooden scroll rods to the left and right. It is partially unrolled so there is lots of visible map. Rich sepia brown ink illustration of clusters of tiny mountains, forests, rivers, one little ink castle with red flag near upper right, and dotted red trail. No words or letters. Antique-looking, elegantly shaded, curled parchment casting distinct shadows, warm orange rim-light. Hand-painted chunky stylized 3D game art with simple shapes and a clean silhouette. Landscape composition, nearly straight overhead view with just a slight perspective, parchment horizontally oriented, showing the whole object. Transparent background. No other objects, no human hands, no labels, no frame, no UI.
```

## [Quick Play](../../../public/warcamp/march.webp)

```text
Use case: stylized-concept
Asset type: very wide battle mode banner artwork for a medieval fantasy game menu. Use the screenshot as style reference solely for the small scenic painting inside the Quick Play button.
Render only a colorful, cinematic, painterly landscape of a rugged borderland battlefield at golden hour, full bleed, 3:1 extra wide panoramic aspect ratio. On the RIGHT of the painting two massive weathered square grey stone guard towers on rocky cliffs connected by an arched gate, dark crimson pennants blowing. A few very tiny silhouetted mounted scouts at the bottom. On the left, distant alpine peaks, scattered pine trees and a trail leading across a sunlit green-gold valley. Luminous clouds against lavender blue sky, warm rim light catching the towers from the left, dramatic deep shadows on the right. Hand-painted stylized concept art with bold clear planar brush strokes. Keep tower tops and red pennants inside the frame. Castle should be clearly readable when reduced to thumbnail size. NO UI, text, letters, frames or borders.
```

## [Grand Campaign](../../../public/warcamp/campaign.webp)

```text
Use case: stylized-concept
Asset type: wide 3:1 landscape splash illustration for the Grand Campaign tile in a woodland fantasy game's war camp menu. The reference image is only for the painting style and the subject of the small castle tile at bottom left. Render ONLY the beautiful painted landscape, extending to all 4 edges. No UI, framing, letters or lettering.
Wide sunlit green mountain valley, lavishly painted stylized fantasy concept art. An ivory stone medieval citadel with square crenellated towers, warm terracotta roofs and fluttering crimson pennants rises on a hill slightly right of center, heroically silhouetted against luminous cream clouds and blue sky. The base of the castle amid alpine meadow, distant cool violet mountain peaks, dark pine trees on the left. Warm late afternoon sunlight from left, saturated rich colors, clean broad angular brush shapes, clear light and shadow, sense of depth. Keep the whole castle and flag group legible within the central horizontal band for an extra-wide crop. No text, no decorative borders, no interface, no people.
```

## [Evergreen](../../../public/warcamp/pine.webp)

```text
Use case: stylized-concept
Asset type: a transparent menu ornament for a fantasy game.
Make one single isolated beautiful dark alpine evergreen tree miniature. Reference is solely for the small tree which projects off the left edge of the bottom-left Grand Campaign banner. Generate the art for just this tree on transparent background. Chunky stylized low poly, hand-painted broad sharp layered tiers of deep dark forest green branches with blue shadow planes on the left, warm olive-green and amber light on top and right, small brown base. Silhouette like a natural triangular pine fir, slightly windswept irregularity, tip straight up, bold, roughly 2:3 proportion. A very thin bright warm golden rim follows the outer contour. No backdrop, no frame, no banner, no landscape, no terrain, no other elements, no labels. Keep entire tree visible from tip to base.
```
