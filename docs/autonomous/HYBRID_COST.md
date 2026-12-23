# Hybrid hosting estimates · US East

USD per 30 days with constant concurrency. Columns show the fraction of battlefield seats operated by communities. These estimates are a planning scenario, not a capacity promise. No paid scaling is enabled.

| Concurrent players | Official only | 25% community | 50% community | 75% community | 90% community |
|---:|---:|---:|---:|---:|---:|
| 10 | $50 | $47 | $44 | $41 | $39 |
| 50 | $105 | $90 | $75 | $60 | $50 |
| 100 | $177 | $146 | $116 | $86 | $68 |
| 500 | $850 | $666 | $482 | $298 | $208 |
| 1000 | $1700 | $1332 | $965 | $597 | $383 |
| 10000 | $16999 | $13322 | $9646 | $5970 | $3764 |

## Assumptions

- 80% of players are in battle. Each 100 official battle seats or fraction thereof budgets one performance 1x at $33. This density is experimental. The actual public limit is eight. Region and party fragmentation would raise cost.
- Every 50 concurrent accounts or fraction thereof budgets a shared 1x at $3.69 for central services, regardless of server choice. This is a placeholder, not a measured Warcamp capacity. Allow 20 kbps of central traffic per player.
- Each official battle seat budgets 0.120 Mbps for gameplay from the highest of four [short private runs](hosted-trials-v53.json), plus one continuous 368-byte voice stream at 25 packets per second. Add 20% protocol overhead. Each additional continuous speaker adds about $0.56 per official seat per month.
- One continuous Mbps equals 324 GB per 30 days. Assume $0.02 per GB internet egress and no free allowances. Community operators pay their own gameplay and voice costs. Excludes database, email, storage, moderation, taxes and regional premiums. See [Fly pricing](https://fly.io/docs/about/pricing/).
- Regenerate with node tools/hybrid-cost.mjs. Prices and assumptions are editable in that script.
