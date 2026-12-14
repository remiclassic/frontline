# Music and sound

[Listen to the 78-second stereo preview](audio/Warcamp-to-Battle.mp3). The preview uses a scripted walk and battle through the game's Web Audio mixer at the default volume settings.

| Seconds | What to listen for |
| --- | --- |
| 0–14 | Walking across stone, dirt and grass toward the fire. Harp and strings carry the daytime melody. |
| 14–22 | The camp settles into a sparse night arrangement. |
| 22–30 | The deployment march brings in drums. |
| 30–43 | A low patrol theme gives way to a pulse as fighting draws closer. |
| 43–64 | Horns, short cello strokes and drums build into the full ensemble. |
| 64–78 | A victory cadence ends and the wind remains. |

## In the game

Click or press a key to enable browser audio. **Settings → Audio → Footsteps** adjusts your steps, landings and nearby walkers. It defaults to 67% and follows the overall Weapons and effects slider. It leaves vehicles and machinery alone. Music, Ambience, Interface and Radio chatter have their own controls. The score dips during audible radio calls.

[Listen to the 42-second effects preview](audio/Footsteps-and-Effects.mp3). The first 18 seconds cover stone, dirt, grass, wood, gravel, sand, snow, mud and water in two-second intervals. Sprinting, landings and a passing walker follow. At 24 seconds the preview moves through the interface, door, glass, gear, engine, radio and battle. The preview isolates effects at their in-game levels, so the battle is louder than the walk.

The Grand War Table, atlas, deployment, daytime walks and night walks each have their own arrangements. Listen near the hearth and then at the fishing spot. Turn around to hear the sound move across the stereo field. Walk the avenue through puddles and over pavers to hear the same contacts used for footprints and splashes.

Patrol, nearby fighting, combat and peak pressure share an eighth-note clock at 122 BPM. The arrangement can change on the next unscheduled step without repeating the opening. Three 12-bar passages rotate in battle. Three separate 8-bar themes rotate at camp. After direct contact ends, the drums recede in stages. Riding alone keeps the patrol arrangement. A nearby contested point, a hunt, or final extraction can bring the ensemble back. Victory, defeat and draw play once each.

## Recordings and local tools

The boots mix recordings released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The edits use different left and right takes, trimmed and filtered to keep each surface audible without sharp peaks.

- [Fantozzi's Footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) by Fantozzi, edited by qubodup
- [Different steps on wood, stone, leaves, gravel and mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) by TinyWorlds from pdsounds.org recordings
- [42 Snow and Gravel Footsteps](https://opengameart.org/content/42-snow-and-gravel-footsteps) by Corsica_S, edited by Iwan Gabovitch
- [6 Short water splashes](https://opengameart.org/content/6-short-water-splashes) by ezwa, edited by Iwan Gabovitch

To rebuild the included `src/audio/steps.mp3`, extract the four archives under one directory, then run `python tools/footsteps.py path/to/recordings` with NumPy, SciPy and FFmpeg. The game decodes one mono bank on first use. It can use local effects while the file loads or if the download fails.

The game plays original arrangements with excerpts from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e), [CC0 1.0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE). Sam Gossner and Simon Dalzell recorded the instruments. Elan Hickler of Soundemote edited the samples. The local bank combines trimmed, filtered, level-matched mono excerpts. Playback needs no third-party service.

- The playable score is in `src/audio/Arrangements.ts`. `MusicDirector.ts` reads the scene and fight state. `WoodlandScore.ts` schedules the notes and mixes the players in a stereo hall.
- Run `node tools/audio-preview.mjs` with Chrome, Playwright Core and FFmpeg to regenerate the full mix and check the levels through each transition. Add `--effects` for the isolated effects preview.
- The instrument bank is included in the repository. To rebuild it from the source recordings, run `python tools/orchestra.py path/to/VSCO-2-CE` with NumPy, SciPy and FFmpeg. This writes `src/audio/orchestra.mp3` and its matching slice locations in `src/audio/orchestra.json`.
