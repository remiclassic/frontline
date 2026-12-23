# Device diagnostics and sustained multiplayer checks

## On a phone or tablet

Open the live menu, expand **Voice · push to talk**, then select **Device diagnostics**. This starts local counters even if voice is off. Starting diagnostics requests no microphone permission and writes no report to storage. Leave the panel running during play. Return to it, select **Freeze report** and copy the displayed text if needed. **Clear and close** discards it. Leaving the live session stops the counters.

Use two consenting testers and test Captains. Keep the same build, map, display brightness and graphics settings when comparing runs. Note the OS, browser, network, build, starting battery, charge state and whether a headset is connected. Keep credentials, personal identifiers and network addresses out of test notes.

1. Host on desktop and join from a phone over Wi-Fi. Verify movement, aim, firing, reload, rally and respawn. Rotate both ways. Confirm the map, squad menu, talk control and exit remain reachable without pinch zoom. Repeat desktop to desktop.
2. Begin with voice off. Start diagnostics before tapping Listen. The mic must remain off while listening. Enable a mic on the desktop. Hold Talk for several seconds. Verify first and last words and the correct proximity, squad and party routes. Check that server blocks and listener mutes take effect. Record voice transport, jitter, loss and interruptions.
3. Enable the phone mic explicitly. Interrupt a held push with a phone call, app switch or Bluetooth disconnect. Audio must stop. On return, check that speaking requires another push. Verify actual headset output by listening. A device-change count alone cannot prove Bluetooth routing.
4. With consent for cellular data, switch Wi-Fi to cellular and back. Check remote movement, session membership, voice state and mute persistence. Repeat between different residential networks. Separately try relay-only game connections when authorized. The displayed TURN line applies only to voice. Check the game connection separately.
5. Background for 15 and 60 seconds. Confirm safe rejoin or a clear disconnected state. Close the host and check survivor recovery, Captain identity, current objective, inventory and reconnect behavior. Do not assume an open socket means simulation recovery.
6. Compare 15 minutes each with voice off, listening and speaking periodically. Note system battery percentage before/after while unplugged, thermal warnings, manual heat perception and any FPS decline. The battery API may be unavailable. Browser frame callbacks are a responsiveness proxy. They do not measure GPU presentation or temperatures.

The local Chrome mobile emulation check covers touch UI, orientation, the diagnostic report, RTP counters, clearing and listening without capture. It cannot validate physical hardware, actual network changes, wireless audio, thermals or battery use.

## Synthetic battlefield matrix

From the repository root with a current generated simulation, run `node tools/sustained-matrix.mjs` for a preview. Add `--run` to execute sequential isolated loopback processes. The complete series takes at least 205 minutes. The runner creates a new folder under `tmp/bench-<timestamp>/` and records one JSONL file per seat count. A completion record requires the requested elapsed time, a clean process exit and snapshot drain. Incomplete files are partial evidence only.

| Seats | Minutes | Default | With --conquest |
| --- | ---: | --- | --- |
| 2 | 10 | Dust duel | Valley conquest |
| 4 | 15 | Dust duel | Valley conquest |
| 8 | 30 | Dust duel | Valley conquest |
| 16 | 30 | Dust duel | Dust duel |
| 32 | 30 | Dust duel | Dust duel |
| 64 | 30 | Dust duel | Dust duel |
| 100 | 60 | Dust duel | Dust duel |

Use `--seats=2,4,8` to select a subset. Add `--reconnect` to close a rotating local socket every 120 seconds, wait 750 ms and verify a fresh decoder receives its own seat in a new snapshot. This checks synthetic seat recovery and delta baseline resets. It bypasses authentication. The skipped-send counter includes intentional outages. A separate 16-seat Valley smoke observed one recovery in 790 ms including the 750 ms delay, with all 16 seats firing and a 3.07 ms p99 worker step over 13 seconds.

The sustained process retains the same clients across worker turnover. It reports worker wall-time percentiles, simulation rate, peak and ending RSS, Node CPU as a percentage of one core, main-process GC, scheduled-step delay, decoded snapshots and outbound payload. Warmup and the end of each round can omit partial 30-tick timing batches. Active rate excludes between-round worker startup. Wall rate includes it. The independent child process simulates movement and firing, decompresses snapshots and verifies seat membership and match isolation. It does not render the game, predict local movement, prove full synchronization or exercise every interaction. The enlarged arena lacks the full campaign workload. Do not infer public capacity, hosted TLS throughput, bot/vehicle/destruction coverage or voice limits from it.

Use `node tools/summarize-sustained.mjs tmp/sustained-100.jsonl --all` or supply a matrix JSONL file to inspect elapsed intervals. A low wall rate and zero skipped sends can coincide when the worker itself lags. The original trial started at 09:04 local time on December 17 with the historical timer-driven broadcast and unrestricted input catch-up. Windows slowed system-wide near minute ten under concurrent work. The runner subsequently adopted the official worker-frame broadcast callback for large sustained runs and a bounded clock reset after stalls. The original trial continued unchanged. Repeat in isolation before drawing capacity conclusions.

### One-hour Dust result

On December 17 the original no-voice 100-seat run completed the requested duration and missed the 30 Hz target. It exercised 100 synthetic loopback clients on Windows with Node 24.12.0. Match workers turned over 11 times. All 100 clients fired, and clients decoded every transmitted snapshot.

| Metric | Recorded value |
| --- | ---: |
| Elapsed | 3600.02 s |
| Simulation ticks | 99,126 |
| Overall / active rate | 27.53 / 27.76 Hz |
| Last 30 minutes | 29.92 Hz |
| Worst recorded minute interval | 10.81 Hz |
| Worker wall time mean / p95 / p99 | 4.94 / 19.57 / 78.20 ms |
| Timing samples | 98,880 |
| Main-process scheduled lateness p99 / max | 56.42 / 59.70 s |
| Inputs | 5,400,100 |
| Game payload output | 8.63 Mbps |
| Sends / skips | 3,567,600 / 0 |
| Decoded including warmup | 3,569,600 |
| CPU, percent of one core | 15.37% |
| RSS at start of play / end / process peak | 171.32 / 263.91 / 319.59 MiB |
| Main-process garbage collection | 1072 events, 2350.69 ms |

The 18 consecutive minute intervals ending around minutes 10 through 27 fell below 29 Hz. The final half-hour recovered alongside reduced workstation contention. Main-process scheduled lateness measures accumulated clock debt in the historical harness. It is distinct from per-tick wall time and cannot be interpreted as player latency. A single process RSS increase cannot establish a leak. The test did not validate hosted 100-player capacity.

## Mixed game and voice runs

Preview with `node tools/sustained-matrix.mjs --voice=all --seats=16`. Append `--run` to execute. Each selected size runs sequentially with voice off, legacy relay, then simulated SFU. Use `--voice=legacy` or `--voice=mock-sfu` to run just one condition. The full three-condition series takes at least 615 minutes. Run forced reconnect cases separately. For a four-second smoke in a fresh PowerShell process, set `$env:SUSTAINED='1'`, `$env:LARGE_MATCH_CAP='100'`, `$env:CAPACITY_VOICE='mock-sfu'` and run `node server/live/capacity.mjs 4 16 duel dust`. These flags are local process settings. No public cap changes.

The official simulation and voice relay share one measured Node process, using the same synthetic players, gameplay WebSocket connections, match state, team checks, lives and positions. The relay grants local voice tickets to every seat. Synthetic social permissions allow communication. An independent client process connects one extra loopback voice socket per seat. Between two and 24 clients, approximately a quarter of the seats, continuously use the shout channel. A two-seat duel has no ally to receive the shout. The legacy clients send 320-byte test frames, while the simulated SFU clients publish mock tracks, send push signals and request only the speaker list authorized by the real relay. Provider track responses are synthesized in memory. No Cloudflare calls, audio codecs, TURN, provider bandwidth, central storage or actual WebRTC packets are exercised in this mixed fixture. Separate browser tests cover real audio transport.

Voice WebSocket byte totals cover the measurement window excluding warmup, including framing. Gameplay output reports application payload separately. Voice delivery counts include the two-second warmup. On December 17, all three conditions completed at 8 and 16 seats. In each 16-seat Dust smoke, 4.01 seconds yielded 120 simulation ticks, 960 game sends with zero pressure skips and 16 firing seats. All voice sockets stayed connected with no reported errors.

| 16-seat condition | Talkers | Voice WS bytes received / sent | Delivery including warmup |
| --- | ---: | ---: | --- |
| Off | 0 | 0 / 0 | — |
| Legacy | 4 | 112,832 / 906,518 | 3556 frames |
| Mock SFU | 4 | 528 / 81,652 | 16 publications, 28 subscriptions |

These short runs verify the fixture. They cannot establish performance improvements or sustained limits.

## Voice checks without a provider

Use Chrome and resolvable playwright-core. `node tools/sfu-browser.mjs local-smoke` uses synthetic tones and an extra local Chrome page that receives and forwards audio. The fixture strips STUN servers for local sessions. No provider is used. Its extra page and audio graph contribute to browser CPU and delay. Never treat those figures as Cloudflare results.

For a 10-minute two-client run, use `node tools/sfu-browser.mjs local 600`, then repeat with `legacy` and `silent`. Each voice trial holds a tone up to 35 seconds per push, checks for received audio, releases and measures repeated pushes. The elapsed window includes release intervals. Setup measures Listen to transport-ready per client. Push timing covers F9 to analyser detection on the other client. It excludes real microphone capture and speaker hardware. RTP counters are snapshots from available inbound streams. The provider-backed smoke commands in SFU_BROWSER.md require separate authorization.

The December 17 local relay trial lasted 629.214 seconds across 18 synthetic pushes. Setup took 2636 and 247 ms. First audio took 1326 ms. Subsequent pushes ranged from 165 to 1267 ms with a 429 ms median. The two receiving and sending pages reported 30,446 received RTP packets and zero lost. Stream jitter snapshots ranged from 0 to 14 ms. This does not prove a glitch-free stream or that a first syllable survives negotiation. Signaling WebSockets received 218,709 bytes and sent 646,072 bytes. The clients separately reported 6,306,772 WebRTC bytes sent and 4,537,568 received. Browser CPU, including the mock relay, was 220,723 ms. Node CPU was 3329 ms. The workstation ran other jobs, and timing varied substantially.

The loopback PCM trial lasted 615.565 seconds across 18 pushes. Setup took 280 and 77 ms. First audio took 305 ms. Subsequent pushes ranged from 86 to 215 ms with a 110 ms median. WebSockets received 4,940,740 bytes and sent 8,303,638 bytes. Browser CPU was 88,963 ms and Node CPU was 14,718 ms. This trial had no relay page or WebRTC transport.

The voice-off baseline lasted 600.170 seconds. There was no WebSocket or WebRTC traffic. Browser CPU was 1369 ms and Node CPU was 1124 ms. These pages contained the voice UI without a rendered battlefield.


## Four-seat combat and voice comparison · December 17

Three concurrent 900-second Green Valley Conquest simulations on one workstation used four automated seats each. Voice variants used two synthetic talkers. All averaged 29.97 Hz with zero skipped sends. The mock SFU tested current routing and subscription logic without Cloudflare media or billing.

| Voice path | CPU % of one core | Process peak MiB | Voice WS bytes in | Voice WS bytes out |
|---|---:|---:|---:|---:|
| Off | 6.33 | 281.82 | 0 | 0 |
| Legacy | 6.58 | 267.73 | 12,680,016 | 23,726,924 |
| Mock SFU | 6.64 | 303.45 | 68,056 | 1,708,955 |

Mock SFU reduced combined game-server voice WebSocket bytes by 95.1% versus legacy. It showed no CPU or peak memory savings. Differences of 0.06 CPU percentage points are too small to interpret from one shared-host trial. Peak process memory was 35.72 MiB higher. Provider traffic, real microphones, internet transit and rendering are outside this test. Neither the earlier 12-second provider trial nor these mock results measure a full 100-seat battle with live SFU media. The four-way sustained matrix with separate provider builds remains open.
