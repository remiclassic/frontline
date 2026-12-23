# 0.8.1-alpha · Castle Siege

Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts`. Six nominal 6v6 rounds, idle player slot on team 0, 180 seconds maximum, events off. Both teams use the existing bots. [Round data](phase8b/siege.json) records capture seconds, gates, tasks and tickets. This baseline precedes manual gate control.

|Map|Seed 93|Seed 124|
|---|---|---|
|Oakheart|2 banners|1 banner|
|Frostwatch|4 banners at 23, 56, 134 and 162 seconds|2 banners|
|Sunstone|1 banner|3 banners|

Defenders held five rounds. The attackers won Frostwatch at seed 93. The short limit, missing human attacker and sample size preclude tuning from win rate alone. Repeat with longer rounds and both player sides. Review progress after the first gate on Sunstone and Oakheart.

Tests exercise gallery ascent, treatment and exit, bridge links and resets, damage persistence during manual winding, locked objectives, blocked closure and automatic reopening on all three layouts. Browser checks use actual movement on Oakheart and keyboard interaction on Sunstone. [Gate in motion](phase8b/bridge.png) shows an intermediate WebGL 2 frame from the first pass. The notice was subsequently changed to describe motion. Human testing should check both jambs from the courtyard and village, including touch input and crowded approaches.

## Follow-up after ladder and approach changes

[Current results](phase8b/siege-current.json) come from the command above. Six short 6v6 rounds now all ended with the defenders holding. The 12 longer 12v12 rounds pair each map and seed with the idle player on each side. The nominal side count includes that slot. Limit eight minutes. Attackers won 7 of 12, including 3 of 4 Oakheart, 2 of 4 Frostwatch and 2 of 4 Sunstone. Attackers won 6 of 6 with the idle player defending and 1 of 6 with the idle player attacking. The navigation recovery counter reached 16 on Frostwatch seed 124 with the idle player defending. These counts include recoverable stalls.

Both match length and team size differ between series. The asymmetry is large enough to avoid changing rules on this evidence. A better next comparison would assign an active autonomous leader to both sides. For a manual check, play Frostwatch at 12 per side and watch the courtyard transition, the two narrow landings and the high keep.

## Full-roster comparison

The same script now runs 42 rounds. Filter `full: false` for the 18 idle-slot trials above. The extra 24 assign an AIBrain to the player slot, turn off its player flag, hand squad planning to the commander and equalize bot difficulty multipliers. The reference player team still influences roster creation and some decisions. The original team and seed fields allow comparisons. No human drove these sessions.

|Active bots per side and time cap|Oakheart attack wins|Frostwatch attack wins|Sunstone attack wins|
|---|---:|---:|---:|
|6, three minutes|1/4|0/4|2/4|
|12, eight minutes|3/4|1/4|2/4|

Both outcomes occurred in longer games on each map. The full-roster comparison reduces the idle-slot bias and still leaves Frostwatch worth a longer review. Four rounds per cell are too few to infer a reliable win probability. The script records local navigation recoveries, revives and vehicle utilization. This sample predates the parked cargo delivery revision.

Repeated all 42 rounds after the driver delivery changes on c250c1b. The result file matched the pre-delivery sample with no Git diff.

## 9B · Full AI rotation
Oakheart, Frostwatch and Sunstone each had one attacking victory and one timed defense in two 12v12 trials. Three gate transitions were recorded in each. Frostwatch 93 triggered 16 navigation recoveries. See [raw outcomes](phase9b/matches.json). Two trials per layout cannot establish fairness or coverage of every room.

## 0.9.5-alpha retest
Pre-optimization 12v12 samples, seeds 93 and 124 respectively, finished at 117 and 480 seconds on Oakheart, 480 and 312 on Frostwatch, 480 and 155 on Sunstone. All six had three gate transitions. The maximum recovery count was 12 in Frostwatch 93. Following the vehicle route optimization, Frostwatch 124 ran to 480 seconds with a defending win. Both Frostwatch trials therefore ended in defense. The five other winners and all gate counts stayed the same. Investigate Frostwatch access with additional seeds. A touch campaign exposed a [deployment inside a hull](phase9b/spawn-before.png). The [retest](phase9b/frostwatch.png) plus 240 automated deployments cover a bounded search around parked hulls. Fully packed zones may still exhaust the search.

## Expanded trials
Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts`. [54 rounds](phase9b/siege.json) all ended. The fully AI-controlled 12v12 eight-minute subset used seeds 93, 124, 203 and 411 with both team selections. Attacking wins were 5/8 Oakheart, 3/8 Frostwatch and 6/8 Sunstone. Peak navigation recoveries in those subsets were 7, 25 and 2 respectively. Frostwatch 93, team 0 reached only two captures. Short trials and trials with the player slot idle are excluded from these win counts.

## Final retest after wait-state correction
The linked siege.json now holds the final 54 trials. In the same fully AI-controlled 12v12 subset the attacking side won 5/8 Oakheart, 4/8 Frostwatch and 6/8 Sunstone. Peak recovery counts were 7, 2 and 2. Frostwatch 93 team 0 triggered one recovery and captured three points at 23, 50 and 307 seconds. Earlier evidence is retained in commit 54903fa. Counts alone do not show how long a blocked agent waited.

The separate offline.sim.ts rotation uses different battle configurations. Its final six trials had one win per side on each map and all gates transitioned. Frostwatch 93 finished at 302 seconds with one recovery in this configuration.
