# Valley lighting comparison

Run `node docs/weather10b/capture.mjs review webgl medium` from the project root with Chrome installed. The script starts a local Vite review server, uses the same seeded town view and saves actual canvas frames. Each state uses neutral map multipliers to isolate the time and weather treatment. Midday is a high-sun reference with the afternoon sky. The four existing player presets remain unchanged in number.

Each WebGL 2 medium pair matched its draw and triangle counts at 900 × 504. Shadow cadence varies across frames. These static pictures cannot establish frame pacing, GPU duration or performance on physical phones.

| State | Before | After | Calls | Triangles |
|---|---|---|---:|---:|
| Morning | [View](before/morning.png) | [View](after/morning.png) | 157 | 395402 |
| Midday reference | [View](before/midday.png) | [View](after/midday.png) | 121 | 301691 |
| Golden afternoon | [View](before/golden.png) | [View](after/golden.png) | 159 | 406044 |
| Sunset | [View](before/sunset.png) | [View](after/sunset.png) | 121 | 301691 |
| Overcast | [View](before/overcast.png) | [View](after/overcast.png) | 159 | 406044 |
| Night | [View](before/night.png) | [View](after/night.png) | 121 | 301691 |
| Rain | [View](before/rain.png) | [View](after/rain.png) | 160 | 414444 |
| Fog | [View](before/mist.png) | [View](after/mist.png) | 121 | 301691 |

At sunset, shadowed walls and grassy areas retain more local colour. Night has finer stars and quieter blue mountains. Cloud shaping and water glints reuse the existing sampled textures. Horizon and foam transitions now use ordered smoothstep bounds for portability. The environment cache includes exposure and fog to avoid stale settings on a map switch.

Dust is tied to ground movement and speed, with amphibious wakes and less distant spray. Brief nearby capture, recovery from injury and construction cues share the existing particle pool. This fixed village comparison does not exercise event cues, water or interiors. There was no additional dynamic lantern or contact shadow pass.
