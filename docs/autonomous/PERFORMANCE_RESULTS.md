# PERFORMANCE RESULTS

Earlier reports of 30 Hz and 28.22 Mbps for 100 loopback clients are historical. Current pool smoke measured 372 MiB RSS at one sample while running two rooms. No claim of peak or hosted headroom.


## Local competitive socket benchmark

Reproduce after a fresh bundle with `node server/live/load.mjs --duel --gzip --delta` then add `--long`. Chrome rendering, wide-area latency, authentication, voice and hosting are excluded. The worker measures simulation and frame preparation including its outbound postMessage. The main thread measures step and sends. Memory includes the local socket clients. Five seconds per size plus one 60-second run. These runs preceded the final machinery/FX build.

| Seats | Worker samples | Simulation Hz | Worker p95 ms | Main p99 ms | Mbps | End RSS MiB | Sent |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 150 | 29.9 | 0.69 | 0.99 | 0.15 | 209 | 150 |
| 4 | 150 | 29.9 | 0.9 | 0.79 | 0.22 | 246 | 300 |
| 8 | 150 | 29.9 | 1.19 | 1.24 | 0.45 | 246 | 600 |
| 16 | 150 | 29.9 | 1.66 | 1.52 | 1.38 | 285 | 1200 |
| 32 | 150 | 30 | 2.14 | 1.86 | 3.36 | 277 | 2400 |
| 64 | 150 | 30 | 3.09 | 4.6 | 13.71 | 384 | 4800 |
| 100 | 150 | 29.9 | 4.23 | 5.12 | 29.33 | 434 | 7500 |
| 100 | 1800 | 30 | 2.01 | 5.3 | 31.7 | 302 | 90000 |

The 60-second run used 31.7 Mbps versus 28.22 previously reported. This is an increase, so avoid assuming the previous number when estimating costs. Public seat caps remain unchanged.


Optional nested poses, loopback 100 clients for 60s. 90,000 snapshots, 30 Hz, 22.62 Mbps (28.6% below 31.70), p95 worker 2.81ms, p99 step and send 7.39ms, RSS 420 MiB. Higher CPU and memory readings warrant repeat testing under controlled load. No hosted cap increase.


Fresh process, five seconds per run after privacy filtering. CPU and memory cover BOTH loopback clients and server. Sampling interval 100ms, baseline before creating room. Eight sockets 0.07 CPU cores, 64 → 230 MiB peak, 30Hz, 600 frames and 0.46 Mbps. 100 sockets 0.78 cores, 63 → 425 MiB peak, 30Hz, 7500 frames and 24.11 Mbps. These numbers cannot size a Fly machine directly. Earlier RSS observations are end samples. Worker timing measures elapsed time. Bandwidth excludes transport headers and inbound traffic. Reproduce via node server/live/load.mjs --duel --gzip --delta --nested --size=100.


Two eight-seat Conquest matches, 30s in the local Linux Docker image restricted to one CPU and 512 MiB total, with a separate client process inside the same cgroup. 4.07s startup at 98.98% then server CPU 15.15%, server peak RSS 220.93 MiB, 900 ticks on each map, 7200 sends and zero skipped. 3.33 Mbps application payload. Does not include auth, voice, Fly scheduling or remote networking.


See HOSTED_CAPACITY.md and hosted-trials.json. Seven private runs completed at 16, 32, 64 and 100 seats. All connected, fired and received every sent snapshot. Peak 100-seat egress fell to about 20 Mbps with 10 Hz snapshots. At the original rate p95 RTT spiked to 371 ms. The local two-browser 100-seat match finished in agreement at 9,000 ticks. Do not equate automated seats with 100 separate human testers.


December 17 — New 100-seat hosted [results](HOSTED_CAPACITY.md). Four short runs reached the 30 Hz tick target with 11.53–12.04 Mbps and 144–190 ms worst per-shard p99 update gaps. A separate isolated local synthetic-voice smoke included two rendering Chrome clients and 98 automated seats.
