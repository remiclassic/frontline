# Music and sound

[Listen to the 78-second stereo preview](audio/Warcamp-to-Battle.mp3). The preview uses a scripted walk and battle through the game's Web Audio mixer at the default volume settings.

| Seconds | What to listen for |
| --- | --- |
| 0–14 | Walking across stone, gravel and grass toward the fire. Harp and strings carry the daytime melody. |
| 14–22 | The camp settles into a sparse night arrangement. |
| 22–30 | The deployment march brings in drums. |
| 30–43 | A low patrol theme gives way to a pulse as fighting draws closer. |
| 43–64 | Horns, short cello strokes and drums build into the full ensemble. |
| 64–78 | A victory cadence ends and the wind remains. |

## In the game

Click or press a key to enable browser audio. The Music, Ambience, Interface, Radio chatter and effects sliders work independently in Settings. The score dips during audible radio calls.

The Grand War Table, atlas, deployment, daytime walks and night walks each have their own arrangements. Listen near the hearth and then at the fishing spot. Turn around to hear the sound move across the stereo field. Walk the avenue through puddles and over pavers to hear the same contacts used for footprints and splashes.

Patrol, nearby fighting, combat and peak pressure share an eighth-note clock at 122 BPM. The arrangement can change on the next unscheduled step without repeating the opening. Three 12-bar passages rotate in battle. Three separate 8-bar themes rotate at camp. After direct contact ends, the drums recede in stages. Riding alone keeps the patrol arrangement. A nearby contested point, a hunt, or final extraction can bring the ensemble back. Victory, defeat and draw play once each.

## Recordings and local tools

The game plays original arrangements with excerpts from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e), [CC0 1.0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE). Sam Gossner and Simon Dalzell recorded the instruments. Elan Hickler of Soundemote edited the samples. The local bank combines trimmed, filtered, level-matched mono excerpts. Playback needs no third-party service.

- The playable score is in `src/audio/Arrangements.ts`. `MusicDirector.ts` reads the scene and fight state. `WoodlandScore.ts` schedules the notes and mixes the players in a stereo hall.
- Run `node tools/audio-preview.mjs` with Chrome, Playwright Core and FFmpeg to regenerate the preview and check the levels through each transition.
- The instrument bank is included in the repository. To rebuild it from the source recordings, run `python tools/orchestra.py path/to/VSCO-2-CE` with NumPy, SciPy and FFmpeg. This writes `src/audio/orchestra.mp3` and its matching slice locations in `src/audio/orchestra.json`.
