# Private alpha issue queue

Updated 17 December 2026. Private alpha 7a006f19b1d34680 is live. Two authenticated Chrome contexts passed story and Blackwake host migration, including emulated touch. Story voice used a synthetic microphone.

## P0 — Prevent interruption or data loss

- **OPS-01 · Capacity** — Authorized maintenance ended. Admission open, eight public seats. See [GameLift samples](alpha-gamelift-20261217.json). One c6i.large sustained 100 loopback clients for ten minutes on Dust, with two restarts. Investigate RSS rising from 228 to 362 MiB and a 1,119 ms frame gap. Repeat with remote TLS clients, real admission and voice before expansion. No evidence yet for other maps at 100.
- **SAVE-01 · Human recovery check** — On two devices, interrupt a guest, resume the checkpoint, change hosts and compare the personal save, guest branch and official inventory. Automatic rehydration, replica replay and promotion are covered. Full cross-device sessions still need observation.

## P1 — Playability

- **VOICE-01 · Initial syllable** — Prior first push sometimes produced no receiver. Current two-client Chrome test received packets after 1,042 ms on first push, 712 ms after mic reconnect and 1,214 ms after battlefield return. Compare the first spoken word with the receiver output under real network jitter. A packet count cannot establish syllable preservation. Brief transport loss now stops transmission immediately, cancels stale playback and allows recovery for four seconds. Prolonged loss retries with microphone off.
- **JOIN-01 · Slow cold entry** — Previous concurrent QA runs took over 16 seconds to enter. Current authenticated joins took 2,378 and 2,973 ms. Both menus were interactive within 3,190 ms. Recheck under a cold cache and slow mobile GPU. Automatic retries now wait for network recovery in social mode.
- **HOST-01 · Independent public registration** — Repeat setup, certificate validation, public listing, party and guild access, combat, key rotation, shutdown and revocation using an outside operator's authorized domain. Loopback TLS and isolated DNS passed. Run setup.mjs --verify before changing registration files.
- **PHONE-01 · Device and audio route** — Only emulation is available. The live diagnostic sample reported one FPS. Reproduce on a foreground phone before inferring a thermal or rendering fault. Device test now starts a new sampling interval when opened or brought to the foreground.

## P2 — Visual continuity and reporting

- **VIEW-01 · Mounted and combat poses** — Remote body and seat movement, heading, pitch, aim and gait now sample on render frames. Verify high-latency turns, crouch, vaults, seats, reloads, carrying, downed characters and attachments against the local view. Local hybrid test passed with two rendered clients and 98 synthetic seats. No human visual acceptance yet.
- **VIEW-02 · Speaking faces** — Warcamp uses a procedural jaw and head cue while the voice indicator is active. Verify close and distant rigs and reduced motion. No phoneme tracking or recordings.
- **METRICS-01 · Empty rates** — The candidate displays n/a for unknown rates. Check live display after a future server update. The latest live sample had two QA accounts, one emulated phone report and no feedback categories.

## Reproduction and release boundaries

Run node tools/alpha/adventures-check.mjs to update the matrix. Each record retains separate browser and human fields. Run node --test server/gamelift/maintenance.test.mjs server/gamelift/hostedBenchmark.test.mjs for the mocked control checks. The administration code is not routed through public HTTP or game messages.

Private alpha Pages revision 2babc805 touched only alpha/. Keep the invitation key out of Git. The stable release and the installed server binaries are unchanged. Investigate intermittent 13.5 s startup before opening the Warcamp socket.
