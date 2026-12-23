# Voice transport browser check

On December 17, 2026, two isolated headless Chrome contexts used synthetic accounts, a loopback voice server and one generated 440 Hz tone. Only the SFU trial sent audio to Cloudflare Realtime. The second client listened without enabling its microphone. A Web Audio analyser verified audio before the muted hardware output. No game rendering, physical microphone, speaker or production account was involved.

| Measure | Voice off | PCM relay | Cloudflare SFU |
| --- | ---: | ---: | ---: |
| First push to detected tone, ms | — | 375 | 988 |
| Sample duration, ms | 12008 | 12007 | 12007 |
| Node CPU, ms | 203 | 344 | 202 |
| Chrome CPU, ms | 132 | 1244 | 1849 |
| Node RSS, MiB start → end | 122.61 → 100.11 | 126.11 → 104.50 | 132.30 → 109.85 |
| Combined JS heap, MiB start → end | 5.34 → 5.38 | 7.12 → 6.76 | 7.38 → 6.54 |
| Server WebSocket bytes in / out | 0 / 0 | 98412 / 164946 | 408 / 11090 |
| Browser WebRTC bytes sent / received | 0 / 0 | 0 / 0 | 114556 / 79329 |

Each trial started fresh. Timing began on F9 after both voice clients were ready. The initial delay includes speaker authorization, subscription and playout startup. After a one-second warmup, the harness sampled process counters over twelve seconds. Chrome CPU includes processes present in both samples. Node includes the test harness. WebSocket totals cover both local connections, and WebRTC totals aggregate both clients. Cloudflare API traffic is excluded. The listener publishes a silent track for negotiation, which can consume bandwidth.

The SFU reduced traffic on the local server and used more browser CPU in this single sample. The PCM path stayed on the same machine while the SFU path crossed the internet. These measurements cannot establish typical latency, hosting cost, mobile performance or player capacity.

## Repeat

Use a Windows staging workstation with Chrome, project dependencies, resolvable playwright-core and the approved locally protected staging credentials. The following commands contact Cloudflare and consume staging grants.

```powershell
pwsh -NoProfile -File tools/sfu-browser.ps1
pwsh -NoProfile -File tools/sfu-browser.ps1 -Benchmark
```

The separate smoke run passed first audio, continued audio after 3.3 seconds of held push-to-talk, server block, resubscription and mute/release checks. For offline baseline trials only, run `node tools/sfu-browser.mjs silent` and `node tools/sfu-browser.mjs legacy`.
