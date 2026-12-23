# Local battle stress results

Each row uses one separate Node server process and simulated WebSocket clients. Several workloads overlap on one Windows workstation. These trials measure game traffic with voice disabled. They exclude rendering, mobile thermals, network transit and provider overhead. A completed duration is not a capacity pass.

| Seats | Seconds | Duration complete | Mean Hz | Lowest minute Hz | Minutes below 29 Hz | Step p95 / p99 ms | Scheduler lag p99 ms |
|---:|---:|:---:|---:|---:|---:|---:|---:|
| 2 | 600 | Yes | 30.00 | 29.98 | 0 | 1.13 / 1.48 | 14.98 |
| 4 | 900 | Yes | 29.97 | 29.60 | 0 | 1.09 / 1.46 | 14.26 |
| 8 | 1800 | Yes | 29.97 | 29.57 | 0 | 1.15 / 1.54 | 14.72 |
| 16 | 1800 | Yes | 29.94 | 29.57 | 0 | 0.86 / 1.27 | 14.91 |
| 32 | 1800 | Yes | 29.94 | 29.57 | 0 | 1.21 / 1.61 | 14.83 |
| 64 | 1800 | Yes | 29.94 | 29.60 | 0 | 1.82 / 2.28 | 14.83 |
| 100 | 3600 | Yes | 27.53 | 10.81 | 18 | 19.57 / 78.20 | 56418.33 |

| Seats | CPU % of one core | Peak RSS MiB | RSS change MiB | Main GC ms | Outbound Mbps | Round changes | Skipped sends | Rejoined / dropped | Worst rejoin ms | Longest frame gap ms |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 6.32 | 267.05 | -81.77 | 90.51 | 0.63 | 0 | 24 | 2/2 | 804.00 | 81.00 |
| 4 | 6.07 | 263.31 | 22.98 | 118.75 | 1.25 | 1 | 24 | 2/2 | 808.00 | 899.00 |
| 8 | 6.32 | 301.76 | 59.19 | 223.69 | 2.63 | 2 | 107 | 9/9 | 821.00 | 927.00 |
| 16 | 5.62 | 230.63 | -1.90 | 186.09 | 0.63 | 5 | 162 | 14/14 | 827.00 | 803.00 |
| 32 | 7.64 | 261.50 | 24.56 | 245.23 | 1.65 | 5 | 157 | 14/14 | 845.00 | 836.00 |
| 64 | 11.70 | 316.23 | 83.32 | 336.17 | 5.29 | 5 | 161 | 14/14 | 844.00 | 807.00 |
| 100 | 15.37 | 319.59 | 92.59 | 2350.69 | 8.63 | 11 | 0 | — | — | — |

Mean tick rate includes round transitions. The 29 Hz column identifies slow minute intervals against a 30 Hz target. Worker step cost excludes scheduling gaps. Skipped sends and late simulation frames are different measurements. The process RSS includes the game worker. RSS change uses the round-start sample. Scheduler lag measures accumulated lateness relative to the harness clock, including catch-up. It does not measure player latency. Short-term growth alone cannot establish a leak.

The 2, 4 and 8 seat runs use Green Valley conquest. Larger runs use Dust duels. The 100-seat run started earlier, overlapped a severe workstation stall, and used the previous timer-driven harness. Later sizes reset the scheduling clock after a stall. Reconnect tests intentionally drop a client on a two-minute schedule while the round is below tick 8,500 and reconnect with a fresh decoder. The 100-seat series had no injected drops. No result certifies hosted or human capacity.
