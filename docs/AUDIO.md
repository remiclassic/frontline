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

## Signature celebrations

[Listen to all eight animals in 30 seconds](audio/Celebrations.mp3). The reel features Brush Flourish, Thunder Drum, Heart Hop, River Ripple, Valley Call, Peekaboo, Acorn Shuffle and Master Builder. Listen for a spectator clapping on the left during Acorn Shuffle and another cheering on the right during Master Builder. One gain adjustment raises the entire preview so you can hear the quieter details.

In Warcamp, select a move under Celebrations to hear it once, or use Replay. The wheel and AI performances use the same timings. Nearby reactions follow the spectator's position. The sound fades out at 16 metres, and the Weapons and effects slider controls the mix. Only the lead performer gets a sound pass on the VIP stage.

Each of the 24 moves has a short sequence in `src/audio/CelebrationSounds.ts`. The clips combine the footstep and instrument recordings credited below with these [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings from Freesound.

| Sound | Recordings |
| --- | --- |
| Hands and taps | [351776 · Hard3eat](https://freesound.org/people/Hard3eat/sounds/351776/), [452709 · parkersenk](https://freesound.org/people/parkersenk/sounds/452709/), [734612 · Vrymaa](https://freesound.org/people/Vrymaa/sounds/734612/) |
| Cheers | [557125 · melisandepope](https://freesound.org/people/melisandepope/sounds/557125/), [801291 · Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/801291/) |
| Fox laugh, owl hoots and breeze | [527361 · Traade](https://freesound.org/people/Traade/sounds/527361/), [558396 · Gerent](https://freesound.org/people/Gerent/sounds/558396/), [871240 · SyntaxSeed](https://freesound.org/people/SyntaxSeed/sounds/871240/) |
| Rabbit thumps, water, hooves and acorns | [386007 · kessir](https://freesound.org/people/kessir/sounds/386007/), [50623 · vibe_crc](https://freesound.org/people/vibe_crc/sounds/50623/), [571312 · maciejadach](https://freesound.org/people/maciejadach/sounds/571312/), [443394 · narrative_svad](https://freesound.org/people/narrative_svad/sounds/443394/) |

Save the high-quality MP3 previews by numeric ID in one directory. With NumPy, SciPy and FFmpeg installed, run `python tools/celebrations.py path/to/recordings` to rebuild the bank and sample offsets from those takes and the local orchestra and footsteps. Run `node tools/celebration-preview.mjs` with Chrome, Playwright Core and FFmpeg to render the reel. After building the game, run `node tools/ai-celebrations.mjs --webgl --audio` to check Web Audio playback in Warcamp and in a match.

## Vehicle sound

[Listen to the 42-second stereo driving preview](audio/Vehicles.mp3). It runs the game mixer at the default effects level with music and ambience muted. Headphones make the final pass easier to follow.

| Seconds | What to listen for |
| --- | --- |
| 0–10 | The Lynx starts, accelerates through two shifts, changes to cockpit view at 3.2 seconds, then turns, brakes and reverses onto dirt. The horn and door close the sequence. |
| 10–19 | The Bastion starts with a diesel crank, picks up track noise and releases its brakes. The Pipit follows on loose ground. |
| 19–29 | The Kestrel lifts into a hover and flies forward. The Otter moves from sand into water at 26 seconds. |
| 29–34 | The Ironwood Express accelerates and stops. Listen for the paired clicks at rail joints. |
| 34–42 | A Lynx approaches from the left, passes the listener at 37 seconds and recedes to the right. |

Try **Warcamp → Motor Pool → Start course** or **Training → Vehicles**. In a match, **C** changes the camera, **H** sounds the horn and **0** stops or starts a stationary vehicle when you're driving. Vehicle audio follows **Settings → Audio → Weapons and effects**.

Throttle changes the engine load. The pitch follows the wheels through three simulated ratios on road vehicles. These shifts only affect sound. Loose ground, wet ground, water, hard turns and braking change the contact sounds. The mixer keeps the player's motor and up to three nearby vehicles, with distance, direction and relative speed affecting what reaches the listener. Local synthesis supplies the engine pulse, track contacts, rotor beat and airflow while the recording bank loads or if decoding fails.

### Vehicle recordings

The edited excerpts below come from [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings on Freesound. Playback uses only bundled assets.

| Layer | Recordings |
| --- | --- |
| Light engines | [50898 · RutgerMuller](https://freesound.org/people/RutgerMuller/sounds/50898/), [865228 · microman502](https://freesound.org/people/microman502/sounds/865228/), [865222 · Mihacappy](https://freesound.org/people/Mihacappy/sounds/865222/) |
| Heavy engines and air brakes | [435656 · YellowJacketStudios](https://freesound.org/people/YellowJacketStudios/sounds/435656/), [405085 · kyles](https://freesound.org/people/kyles/sounds/405085/), [504865 · rabbydaw](https://freesound.org/people/rabbydaw/sounds/504865/) |
| Motorcycle | [148868 · martian](https://freesound.org/people/martian/sounds/148868/) |
| Road, gravel and tire scrub | [685233 · felix.blume](https://freesound.org/people/felix.blume/sounds/685233/), [390798 · mhad](https://freesound.org/people/mhad/sounds/390798/), [104026 · RutgerMuller](https://freesound.org/people/RutgerMuller/sounds/104026/) |
| Helicopter and plane | [348991 · bzamecnik](https://freesound.org/people/bzamecnik/sounds/348991/), [403316 · straget](https://freesound.org/people/straget/sounds/403316/) |
| Marine engine and wake | [690161 · nomadas](https://freesound.org/people/nomadas/sounds/690161/), [371169 · borralbi](https://freesound.org/people/borralbi/sounds/371169/) |
| Steam train | [470646 · ralph.whitehead](https://freesound.org/people/ralph.whitehead/sounds/470646/) |

To rebuild the bank, place the high-quality MP3 previews in one directory under their numeric IDs (for example, `865228.mp3`). Run `python tools/vehicles.py path/to/recordings` with NumPy, SciPy and FFmpeg. It writes `src/audio/vehicles.mp3` and `src/audio/vehicles.json`. Run `node tools/vehicle-preview.mjs` with Chrome, Playwright Core and FFmpeg to check levels, pass direction and fade-out and regenerate the preview.

## Footstep and music recordings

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
