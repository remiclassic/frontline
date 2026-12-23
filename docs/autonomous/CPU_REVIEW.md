# Mixed voice and combat CPU review

December 17, 2026. The public deployment stays on the existing shared 1x machine in Ashburn with eight players per room. No resize or capacity purchase was made.

## Price comparison

[Fly pricing](https://fly.io/docs/about/pricing/) for iad, USD, 30 days started continuously. [CPU allocation](https://docs.fly.io/machines/cpu-performance) is shared across the machine. The comparison excludes network transfer, storage and other account charges.

| Machine | Memory | Sustained CPU budget in core equivalents | Monthly | Difference from existing |
|---|---:|---:|---:|---:|
| shared-cpu-1x | 512 MB | 0.0625 | $3.69 | — |
| shared-cpu-4x | 2 GB | 0.25 | $14.78 | +$11.09 |
| shared-cpu-8x | 2 GB | 0.50 | $17.55 | +$13.86 |
| performance-1x | 2 GB | 1.00 | $33.00 | +$29.31 |

The smallest useful paid experiment is shared 8x with 2 GB. The shared 4x baseline is below the first-minute demand on Dust. The 8x machine still has a shared scheduling window. Test performance 1x if scheduling pauses persist. A one-hour running trial is roughly $0.024 or $0.046 respectively, before network costs. Actual incremental monthly cost depends on stopped time. At the North America internet rate of $0.02/GB, 12 Mbps over one hour is 5.4 GB or about $0.11 for game traffic alone. Each additional 1 Mbps sustained adds about $0.009 per hour. Do not treat metered test byte allowances as billable outbound bytes.

## What changed locally

- Large matches copy a single typed buffer of control samples to the worker each tick. Small parties and ordinary matches retain the original transport.
- The voice relay avoids spatial gain and rotation math for permission-only decisions and still checks each recipient at delivery time.
- Movement updates and broadcast processing reuse repeated work. A 300-snapshot isolated benchmark kept the combined packet size at 41,820,200 bytes.

Four local 30-second loopback trials used the same 100-seat Dust gameplay and voice drivers with a shortened round clock. In order, baseline CPU was 28.04%, candidate 26.58%, candidate 21.85%, baseline 28.99%. Each trial delivered all 30,000 game snapshots. Sent and received voice counts matched in each run (49,485, 42,154, 41,228 and 48,015). Movement, proximity and combat outcomes changed the eligible audience. These measurements are indicative only. They do not establish a hosted speedup, a sustained pass, or a precise cost per player.

## Hosted decision

The [previous mixed trials](HOSTED_CAPACITY.md) stopped for lag. The evidence suggests burst depletion, without a direct throttle measurement. Before any paid test obtain approval and a fresh test traffic allocation. Reauthenticate the CLI interactively. Keep public rooms at eight. Record actual Fly CPU balance and throttle counters across consecutive full-length private matches, measure simulation pace, p99 gaps and fan-out with voice, and verify final score agreement and privacy. Confirm rollback to the original machine configuration before ending the trial. Do not expand public admission based on local results.


Local final verification passed 262 server tests. In a five-minute Valley match two real Chrome clients and 98 pilots agreed on tick 9000 and 129–84. The pilot harness rotated 24 concurrent synthetic talkers. Both Chrome listeners decoded audio (24,460 and 10,614 buffers) with allied-only routing checks. No production deployment or plan change.
