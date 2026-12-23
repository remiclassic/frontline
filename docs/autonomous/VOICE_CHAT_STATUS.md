# Spatial voice status

Fly v53 passed two-client private party and proximity audio checks using synthetic sources. Local mixed tests combined 100 game and 100 voice sockets with two rendering Chrome listeners, 98 test pilots and 24 rotating talkers. Hosted 100-seat voice load, real microphones, physical mobile devices and Bluetooth remain unverified. Historical tests below document earlier behavior.

## How to try it

Open the shared Warcamp menu and expand Voice. Voice starts off. Listen opens playback only. Enable mic requests browser permission with echo cancellation, noise suppression and automatic gain control. Hold F9 or press and hold Talk to transmit. Releasing Talk, a focus loss or a channel change mutes transmission. When the voice socket closes, the client stops the capture track, discards pending permission grants and reconnects in listen-only mode. Enable mic again to speak. When the server and client both opt into voice heartbeat checks, a missing heartbeat for 16 seconds also releases capture and schedules reconnection. On legacy relays the browser may take longer to detect a silent network outage. Release mic stops the capture track. Off closes both capture and playback. V, B, G and F8 already have gameplay bindings.

Friends only is the default audience. Both players must permit one another. Select Warcamp / allies to meet new people. Private party only requires a private room. The HUD shows the sender and channel and offers a quick mute. Player volume zero also mutes that player for this live seat. Use Company to block the account across sessions. Blocks, unavailable contact data and opposing teams take precedence over every channel. No audio is saved or transcribed by the game. A receiving player could still record their own output.

| Channel | Server rule |
| --- | --- |
| Whisper, local, shout | Within 3, 20 or 50 world units respectively. Linear attenuation with a full-volume near zone, listener-relative HRTF direction and low-pass filtering across height gaps above 3 units or a vehicle boundary. |
| Party | Same private room and same side in combat. Saved membership alone grants no listening rights. |
| Squad | Same live field team and squad from the worker pose. Requires the extended first-person pose. |
| Command | Same team, both in the leader class. |
| Intercom | Same team and same living vehicle. Membership comes from body indexes after the 20 fixed fields in the worker vehicle tuple. |

A listener can hear up to four simultaneous talkers. No enemy or spectator channel. Field characters must have an alive pose and positive health. Lobby movement comes from existing bounded player updates. This cannot guarantee proximity against a dishonest client moving its own Captain in camp.

## Architecture and operations

Deploy voice.mjs with the existing live process, before the matching client. The game origin allowlist applies to /voice. The admitted game connection issues a single-use, ten-second ticket for a separate encrypted WebSocket to the same Fly app. Recheck the live session, socket, exact room object, phase, block state and team on each routed packet. Room and listener preference revisions prevent old audio from playing after a privacy change. Worker frames age out after 500 ms without a new pose array once observed by voice. Each game socket change invalidates its old voice authorization. A voice-only disconnect reconnects muted. A full game disconnect resets voice to off.

The relay terminates TLS at hosting infrastructure and can read audio. It is not end-to-end encrypted. The capture worklet averages input down to 8 kHz, logarithmically compands samples into 320-byte frames every 40 ms and sends binary frames only while held. Server output is base64 JSON. Expect 8 kB/s of audio upstream per speaker and about 14–17 kB/s downstream per delivered stream before transport overhead. Voice adds bandwidth costs. No new paid service was enabled. Queue caps drop delayed frames. A separate socket avoids voice errors closing gameplay but CPU and network resources are shared. Multiple machines would require session-affine routing or shared signaling for the voice ticket.

WebRTC with an Opus selective forwarding unit is the preferred candidate for larger rooms. It offers packet loss handling and bandwidth adaptation. It needs authenticated server-managed subscription changes, ICE connectivity and a TURN fallback, deployment and cost review. A peer mesh was ruled out for privacy and scaling. The current small-room relay reuses authenticated sessions and keeps proximity decisions at the server. It has no WebRTC, TURN, Opus, congestion adaptation or measured under-200-ms guarantee.

## Evidence

- Run node --test server/live/voice.test.mjs server/live/social.test.mjs. Coverage includes listener rotation, all three ranges, altitude, room isolation, team and party checks, muted or blocked users, seats and destroyed vehicles, class and squad changes, dead players and missing worker data.
- Run node tools/voice-browser.mjs with playwright-core available via Node module resolution and Chrome installed. Two isolated headless Chrome contexts use an oscillator and the real AudioWorklet, voice relay, HRTF playback and Web Audio analyser. Fixture game sessions replace account login. The test passed silence before and after F9, permission denial, simulated track-ended notification, voice disconnect during transmission, muted reconnect, late microphone permission after disconnect and quick mute. One local run measured median analyser RMS of 0.330 at 1 m and 0.099 at 15 m on the local channel. Output was silent at 21 m and in a different room, then recovered on return. These synthetic levels measure attenuation, not speech quality or end-to-end latency. No physical input is requested.

## Remaining

Validate integrated hosted gameplay, independent human speakers, mobile touch placement and audio interruptions, Bluetooth, latency, prolonged load, malicious reconnects and recovery after a server migration. Add geometry-aware occlusion and reverb, true camera-relative head transforms, device pickers and microphone checks, optional activation and sensitivity, accessible remapping, priority mixing, quality indicators, guild authorization, reporting workflows and persistent per-account mute preferences. Current filtering approximates floors and vehicle boundaries. Voice never reaches unrelated rooms, including friends on different maps.

## Preset tactical calls and reporting

F7 or Calls opens eight preset messages. Use 0 to cycle team, squad and private party, then 1–8 to send. The numbers are reserved by this menu only while it is open. The receiver can mute the displayed sender's calls for this session. The server validates the live room, phase, roster, account blocks and a two-second cooldown. Field calls use worker-confirmed living teammates, with squad and private-party restrictions where selected. Public Warcamp team calls reach that camp. No user text or coordinates are relayed.

Company offers a report action for another Captain currently together in camp. A deliberate submission writes a category, time and two pseudonymous account references to the existing server log. No text, speech or recordings are accepted. The server permits one report per minute and suppresses duplicate reports for a target seat within the reporting account's cached history. Operators can set a dedicated MODERATION_KEY for cross-restart correlation. Without one, a random key is scoped to the live process. Reports never send messages to the subject or issue automatic sanctions. This is an initial abuse signal, without a durable review queue, user appeal process or in-match reporting interface.

Run node tools/social-browser.mjs with the same Chrome and playwright-core setup to exercise keyboard handling, closed-menu number passthrough, modal isolation, consented report payload and overlay removal in a local fixture. The routing and reporting checks run in server/live/social.test.mjs.


## Reconnect and delayed audio

The two-context Chrome test uses the actual in-memory social block handler during synthetic speech. It verifies queue cancellation, rejection of a delayed packet after revocation, silence across listener reconnects while blocked or muted, and restored audio after unblocking. This fixture does not exercise database persistence.

Every listener socket has a monotonically increasing packet sequence. A 50 ms relay check revalidates recently audible speakers and sends a speaker-specific reset when routing permission is lost. The client stops scheduled sources for that speaker and rejects lower sequence numbers or stale preference revisions. This cannot retract audio already played, sent to a third-party recorder or in transit ahead of the reset. Updated clients restore browser-local mutes before opening the audio route. Older relays support only same-seat mutes within the live client. Use an account block to cover other devices. Update the voice relay first for queued playback cancellation. Version 2 tickets require sequenced frames. The previous unversioned relay can still play audio if it echoes the current listener preference revision, with no queued-audio revocation. Once sequencing starts, the client rejects unsequenced frames. Missing listener revisions shut down voice. Clients without voice never request a ticket. Voice servers send reset controls only to clients advertising version 2. A server without a voice endpoint receives at most three unanswered ticket requests per manual attempt. The Chrome compatibility fixture tests these client branches with mock packets.


## Camp position limits

Camp movement is a cosmetic client update. The relay treats its reported pose as an estimate. The game server stamps incoming poses with receipt time. For whisper, local and shout, both participants must provide finite in-bounds coordinates, height and heading with a sample no older than 1.5 seconds. Entry or recovery from a stale sample requires 500 ms of fresh pose updates. The relay allows 12 world units per second plus a replenishing three-unit burst allowance against a normal sprint of 7.7. Large jumps pause proximity audio for about 1.25 to 4 seconds, including legitimate travel. Repeated jumps extend the pause. The filter never changes avatar movement and does not gate authorized party radio by distance.

This limits instant eavesdropping via abrupt movement. It does not prove a player's location, validate walls or prevent a forged but plausible trajectory. Keep private conversation on the friends-only or private-party audience. The next stronger protection would be server-simulated Warcamp traversal with explicit validated travel destinations. The unit tests cover normal sprint, stale, invalid, sudden and sustained movement. The Chrome fixture moves at walking or sprint speed, then jumps from outside local range to one metre away and checks silence before recovery.
Warcamp stops publishing outdoor poses in hidden, indoor or modal states. Proximity therefore pauses if no fresh outdoor sample arrives. Return to the shared outdoor camp to resume. A future interior channel needs its own authoritative room identity.

## Seven-channel Chrome verification

Two isolated local Chrome contexts with synthetic audio and server-side pose fixtures exercise each channel. The test checks whisper at 1 m versus 15 m, local at 1 m, 15 m and 21 m, shout at 15 m, a private party across 65 m, squad radio, command between leaders and vehicle intercom. Negative checks include public-party routing, opposite teams, different squads, non-leader access and leaving the vehicle. These use the actual client, relay and analyser with fixture game state. They do not exercise physical microphones or real hosted matches.

Press F9, or focus Talk and hold Space or Enter. The button exposes pressed state and is disabled without an enabled microphone. A continuous hold is limited to 60 seconds. Reconnecting the game resets voice to the friends-only audience. The worklet drops audio delayed on the main thread by over 120 ms. Playback starts with a 25 ms scheduling allowance and caps the queued start time at 120 ms. Local F9-to-tone timings include synthetic capture plus an analyser polled every 20 ms. They cannot establish network latency or speech quality in a hosted session.

## Large-room relay

Rooms with eight or fewer seats retain direct packet forwarding. Above eight seats, the relay builds a reverse subscription list every 50 ms. It considers only connected, opted-in speakers with a recent non-silent frame. Each listener keeps up to four speakers. On each pass it validates existing slots and scans up to 12 additional candidates in round-robin order. Under sustained competition it rotates the selection every second. Rotation is fair for a stable set of speakers, but can omit the start of a transmission or skip a short utterance in a crowded room. A selected packet still passes live permission, scope, team, room and range checks before each delivery. The selector does not raise any game capacity setting.

- `node --test server/live/voice.test.mjs server/live/voice-load.test.mjs` covers stable scheduling of 100 continuously active speakers and a separate loopback test with 100 synthetic WebSocket clients. One 2.75-second synthetic sending interval produced 5,800 incoming frames, 22,052 deliveries, a peak of four speakers per listener and at least 12 different speakers per listener. Muted, blocked and out-of-range deliveries were rejected. This used fixture game sessions in one process. It did not simulate battlefield physics, rendering or internet conditions.
- `node tools/voice-browser.mjs` passed with two Chrome clients in a 100-seat roster containing 98 nonparticipating seats, then returned to a two-seat room. The same run covered all seven channels. The first local F9-to-analyser reading was 226 ms, above the 200 ms goal. A 100-browser voice match and hosted latency remain unverified.

## Voice launch profiling

Run `node tools/voice-browser.mjs --profile --fixed-buffer` and then `node tools/voice-browser.mjs --profile` under the same conditions. The first mode disables learning in the fixture only. Each mode makes 16 short F9 presses in two isolated Chrome contexts, with a generated oscillator and a 5 ms analyser poll. This test waits 650 ms so the separate 500 ms camp position gate has completed. The standard test still starts after only 350 ms and can include the remaining gate delay.

Chrome with a fixed 25 ms queue measured a median of 94 ms and nearest-rank p95 of 101 ms. The adaptive run measured a median of 74 ms and p95 of 91 ms. Both runs detected zero silent analyser polls out of 603 over a separate three-second sustained tone. These are local observations with warmed positions. The synthetic audio source's leading silence varied by roughly 10 ms between runs, so the full difference cannot be attributed to the queue. The analyser captures a rolling sample window and cannot exclude every brief glitch. No hosted latency or real microphone quality claim is inferred.

The initial scheduling allowance remains 25 ms. After six stable 40 ms intervals for a given sender, the next burst can begin at 15 ms. Packet variation of 9 ms or more during sustained speech, or a gap over two seconds, resets the estimate. Speaker revocation, room or preference changes and reconnect clear timing history. Existing queued samples retain their original schedule. No transport changes are required.

## Loaded-host rotation regression

The earlier wall-clock test sent only 33 rounds in 2.75 seconds under heavy contention. Some listeners saw only four distinct senders. The relay now starts its one-second turn after filling four slots instead of expiring the turn midway through a sparse search. A deterministic test walks past 84 distant speakers in bounded scans and checks exactly when the first full mix rotates.

The loopback test first requires every client to receive at least four frames. It then clears the per-listener distinct-speaker history and sends exactly 70 additional rounds. The test never waits for the distinct-speaker assertion to succeed. The minimum remains eight eligible speakers, with a four-way concurrent maximum, no unauthorized frames and the same aggregate limits. On a loaded host the regular run saw at least 13 speakers per client in 84 total rounds (6,425 ms including warm-up and drain). With `VOICE_LOAD_SLOW=1` and a 90 ms send interval the minimum was 15 across 77 total rounds (7,980 ms). These runs measure correctness under slower scheduling, not achievement of the full 25 Hz send rate.

## Browser mutes and large-room traffic

A voice connection opting into alias lookup waits for the browser to apply mutes before the relay forwards audio in either direction. The relay authenticates the listener through the existing game ticket and intersects requested seat IDs with active, unblocked peers in the same room. Each opaque storage key is an HMAC specific to one ordered account pair. Blocked accounts receive no new aliases for each other. A fresh lookup after an unblock restores the local preference before audio resumes. The client remembers zero volume in local storage, never an account ID, Captain name or audio. Clearing site data, unavailable storage, a different browser, or rotating the signing key can lose these preferences. A stable VOICE_MUTE_KEY takes precedence over COOP_WRITER. With neither set, a process-local key lasts only until restart. Company blocks use the existing account contact store.

Rooms above eight players can use compact packets with 320 sample bytes and a UTF-8 metadata tuple. Legacy clients still receive JSON. Each sender has a three-packet burst allowance replenished at 25 packets per second. The mixed-version local load test with 100 sockets measured mean voice payloads of 368 bytes for compact and 554 bytes for JSON, excluding transport overhead and controls. The relay kept each listener to four concurrent speakers. A separate two-Chrome synthetic test coalesced 98 consecutive roster joins into two alias lookups, checked all seven channels, reloaded with changed seat IDs while muted and received zero audio frames until explicit unmute. These checks used local fixture positions and a synthetic tone.

## First audio in an established camp

The relay now validates ordinary camp movement as it arrives, including before voice opt-in. It keeps just the most recent sample per seat in memory and clears it outside camp. A new arrival, a room change or a stale movement sample still requires 500 ms of fresh poses. Enabling voice after walking in camp no longer restarts that window. There is no voice ticket, audio context or microphone access on mounting the panel. Friends only remains the default audience.

Local synthetic Chrome runs measured 79 ms for the current client and 100 ms for the staged v52 voice client from F9 to first analyser detection. Sixteen current-client launches with 5 ms polling measured 77.5 ms median and 89 ms nearest-rank p95. No silent polls occurred in 602 measurements of a continuous three-second tone. These are local estimates with an established game position, before physical audio output. The target remains unverified for new arrivals, remote connections and physical devices.

Run node tools/voice-browser.mjs --release52 with the staged v52 build available to exercise the published voice class and capture worklet in isolation. This checks the older JSON transport against the local relay. It does not launch the full published game.


## Microphone input controls

The live panel offers microphone selection after explicit access, a 25–200% input gain slider and an eight-second local level test. The meter temporarily disconnects capture from the encoder and blocks push-to-talk. Neither device IDs nor audio are stored. Switching accounts clears session controls and requires a fresh microphone grant in the game. Synthetic Chrome tests checked no network audio during the meter test, muted blur, switching inputs, listener isolation, reconnects, legacy relay warnings and restored mute preferences. Local two-profile first tone measured 100 ms in the final control test. Physical microphones, Bluetooth changes and real phones remain untested.
