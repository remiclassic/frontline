# Titan’s Reach · Free the hand

Encounter design for the 15-minute guided assault. Custom Breakthrough, Clash and the campaign retain their own rules.

**The Colossus saves you on the road to B. At the falls, you get to return the favor.**

## Before the change

In six headless runs, a motionless rider won every time and never dropped below 100 HP. The Colossus had a part reach zero in every run. It recovered without the rider. Even the sanctuary hold can complete from the deck because [the ring checks horizontal distance](../src/sim/SanctuaryAssault.ts).

| Guided assault | Idle wins | Median finish | Fastest to slowest |
| --- | ---: | ---: | ---: |
| Current rules | 6 / 6 | 7m 32s | 6m 13s to 9m 45s |
| Automatic rallies disabled in the simulation | 6 / 6 | 8m 27s | 7m 26s to 10m 22s |

The [match harness](../tests/harness.ts) ran at 60 Hz on normal difficulty with seeds 31, 34 and 37 at both 12 and 18 per side. Place the Squad Leader in A, request Ramp on capture, choose Scout at each upgrade and otherwise leave the player idle. For the second set, prevent the next rally from being scheduled after each capture. These runs test what the rules permit. The proposed encounters still need human playtesting.

## Give the ride a destination

Borrow the [dam emergency from The Ninth Bell](ninth-bell/README.md). A crew lashes a great brass wheel to the deck in sight of the boarding ramp. A voice comes in over the water.

> “That wheel opens the spillway. Get it to the dam before the river reaches the rooftops.”

Use the existing 15-minute clock. Show the high-water mark at the falls and let the crew report the rising river during quieter stretches. The seven flags still direct the squad, but the player can see what they’re delivering every time they climb aboard.

## The first two encounters

**B · Shattered Trenches.** The Colossus raises its arm and shields the squad. Give the rider a few seconds to watch the soldiers run beneath it. Then a winch on the trench tower catches that arm in a chain. The links clang tight, the arm dips and the soldiers scramble back into cover. One calls, *“Free his arm! We’re stuck out here!”*

Follow the chain to a bright, rattling lock. Any starting class can hit it from the palm, deck or ground. At either forward deck tower, the player can also spend the ward pulse to snap the chain on that side. On release the giant sweeps its arm back over the road and the same soldiers rush forward. If the player misses the first opening, the squad takes the longer trench route. Keep the lock breakable so a late save still helps. Once B falls, the advancing infantry overrun that winch.

**C · Great Divide.** Let the bridge deploy. The volunteer who joined at B calls from the boarding party. Two winches engage a few seconds apart, one on the shielding arm and one on the palm about to lift the squad. Show both winding up before the first choice. The towers share an 18-second cooldown. A rider can guarantee one save and try to earn the other by breaking the second lock themselves.

| What the player frees | What they see happen |
| --- | --- |
| Both arms | The palm carries the volunteers across under cover. They plant a banner and open the far-bank spawn immediately. |
| Only the palm | The volunteers get across exposed. Help them survive long enough to raise the banner. |
| Only the shielding arm | The giant covers a slower crossing on foot. Reinforcements still start on the near bank. |
| Neither | The winches drag the Colossus to one knee. The squad takes cover. Free either arm to resume the crossing while the river keeps rising. |

Start with a 12-second window to save both arms. If both are still pinned, the wheel starts sliding toward the edge of the tilted cargo rack. Give the player a further 30 seconds to free either arm before the wheel goes over the falls and the assault is lost. Test that a player can recover after one death. Make the slipping wheel and straining straps visible from the ground.

Resolve the danger while the palm is low. Always finish a lift already in motion. Keep the deck ride stable. An infantry player can also reach a release lever at the near end of each chain. Give the lock a distinct silhouette, sound and directional marker visible from either route.

## Preserve the consequence

Let the crew repair ordinary damage. Repairs cannot undo an attached chain. A delayed rally can reveal the lock and cover the player, but it must leave the player's ward available and the far-bank spawn up to the volunteers. Once the choice resolves, let the player enjoy the crossing.

If this works, give the city a quieter stretch. Save the next major threat for the Iron Gate, where the Colossus needs its arm to break through. At the sanctuary, turn the existing 25-second hold into the time it takes the giant to fit the wheel. A final chain catches its wrist mid-turn. The gears stop until the player frees it from above or below. Preserve completed work. When the wheel seats, the spillway opens and a voice from the valley reports the water falling.

## Verification and playtest

Run `npx vitest run --config tools/vitest.balance.config.ts tools/reach.sim.ts` for the idle and active deck routes. Set `REACH_ROUTES=shield,palm` to exercise the one-arm alternatives. The browser check `node tools/reach.mjs` stages the encounters and tests the ward control. Add `--touch` for touch emulation or `--gpu` for the default renderer.

Watch the second encounter without coaching. Does the player turn toward the sound before a prompt appears? Can they explain what happened to the volunteers because of their choice? Do they want to get back on the hand?

Run the same route with an idle rider, a new player and an experienced rider. The idle rider should get pinned at C. A new player should recover from a missed warning without restarting. An experienced rider should be able to save both arms and see the banner go up early. Check all three roles, both team sizes, and the view from the palm as well as the deck.
