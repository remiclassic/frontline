# Voice rotation test · December 17, 2026

Run `node server/live/voiceRotation.mjs` in a fresh Node process with the default four-speaker limit. Each tier lasts about 16 seconds. The game voice router and SFU controller run with synthetic game seats, one real loopback control WebSocket per seat, and an in-memory provider. No credentials, provider calls, voice charges, or production sessions are involved.

Each tier uses two cycles of proximity, squad, command and party calls. Scripted talkers transmit for 1.2 seconds followed by 0.8 seconds of silence. Groups rotate between pushes. Teams are balanced and every second pair leads a small squad to exercise command routing even at eight seats. The party fixture is a single coded room, so party reach can exceed real party sizes. Spatial checks cover directional metadata and gain. All tiers returned to zero subscriptions between pushes, with zero RPC errors and no dropped sockets.

| Seats | Simultaneous talkers | Peak streams | Mean streams | Estimated GB/hour | Combined CPU % of one core | First control acknowledgement range (ms) |
|---:|---:|---:|---:|---:|---:|---:|
| 8 | 2 | 6 | 2.4 | 0.104 | 0.39 | 17–63 |
| 16 | 2 | 14 | 5.18 | 0.224 | 0.77 | 18–66 |
| 32 | 4 | 60 | 18.89 | 0.816 | 1.45 | 16–69 |
| 64 | 8 | 248 | 67.2 | 2.903 | 1.26 | 17–69 |
| 100 | 12 | 400 | 105.74 | 4.568 | 2.23 | 7–61 |

The estimate integrates mock subscriptions over time using the existing 96 kbps per received stream budget assumption. The peak theoretical subscription envelope at 100 players and four streams per player is 17.28 decimal GB/hour at that rate. Estimates exclude TURN, untracked provider usage, retries and signaling. They are neither provider billing nor a hard cap.

CPU covers Node clients and server together. The acknowledgement is the earliest listener subscription response for each push. This does not measure audible speech delay, real spatial rendering, WebRTC media, browser CPU, provider negotiation, real microphone recovery or sustained large-scale provider load. Physical and external validation remain open.
