# 0.8.1-alpha · Castle Siege

Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts`. Six nominal 6v6 rounds, idle player slot on team 0, 180 seconds maximum, events off. Both teams use the existing bots. [Round data](phase8b/siege.json) records capture seconds, gates, tasks and tickets. This baseline precedes manual gate control.

|Map|Seed 93|Seed 124|
|---|---|---|
|Oakheart|2 banners|1 banner|
|Frostwatch|4 banners at 23, 56, 134 and 162 seconds|2 banners|
|Sunstone|1 banner|3 banners|

Defenders held five rounds. The attackers won Frostwatch at seed 93. The short limit, missing human attacker and sample size preclude tuning from win rate alone. Repeat with longer rounds and both player sides. Review progress after the first gate on Sunstone and Oakheart.

Tests exercise gallery ascent, treatment and exit, bridge links and resets, damage persistence during manual winding, locked objectives, blocked closure and automatic reopening on all three layouts. Browser checks use actual movement on Oakheart and keyboard interaction on Sunstone. [Gate in motion](phase8b/bridge.png) shows an intermediate WebGL 2 frame from the first pass. The notice was subsequently changed to describe motion. Human testing should check both jambs from the courtyard and village, including touch input and crowded approaches.
