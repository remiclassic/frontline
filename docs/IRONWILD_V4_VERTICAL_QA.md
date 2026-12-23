# V4 dedicated Windward traversal course

This optional transport mode uses the playable Warcamp, GateWatch server,
local rabbit, Walker controls, CampActor rigs, Ironwing and Windward masonry.
It has no cloud endpoint or reward path.

## Local setup

Start the development client on http://127.0.0.1:35183. Stop any other local
GateWatch host using port 35184. From the repository root in a separate PowerShell
window run

```powershell
New-Item -ItemType Directory -Force tmp | Out-Null
$env:WARCAMP_VERTICAL_QA='1'
node --input-type=module -e 'import {serve} from "./server/live/regionLab.mjs";serve("tmp/windward.json")'
```

Use two separate browser profiles or contexts, each with its own session storage.
Open this in each

<http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&traverse&verticalQA&notouch&webgl>

Normal GateWatch and vertical clients reject mismatched rooms. The vertical host
uses a separate checkpoint ending in `.vertical` and its own session ticket.
Stop the host with Ctrl+C and run `Remove-Item Env:WARCAMP_VERTICAL_QA` in
that shell before restarting the regular lab. The browser-host fallback cannot
join the vertical course. Changing the checkpoint name starts a clean course.

## Two-player walkthrough

1. Walk south from spawn through the gate along x near 0. Leave the observer near
   z 82 facing south. Walk the climber to z 85 and strafe west to x near -4.
   Use ordinary walking pace. The server caps ground travel at 4.6 m/s.
2. Walk up to the north face at z 89.46 and press Jump. Hold forward through
   the short mantle. At the taller wall, press Jump again and hold forward.
   Release forward at the rim to hang. Press Jump to pull up.
3. Face north, jump toward camp and press Jump again while descending to unfold
   Ironwing. Press Jump again to fold and land within the course. Check the other
   player's view for matching elevation, hand contact, wing deployment and folding.
4. For diagnostics, inspect `__game.camp.fieldLab.region.gate.authority` on
   the climber and each entry's `flight` in the observer's `gate.peers` map.
   Check that `gate.corrections` stays at zero during the run. Peer interest
   is limited to 48 m. Disconnect while hanging and reconnect to check restoration
   on the last supported ledge and retained stamina.
5. Run `node --test server/live/verticalQA.test.mjs server/live/regionLab.test.mjs`
   for deterministic host checks, socket tests and existing regional tests.
   Run `npm test -- tests/trailTraversal.test.ts` for Walker and remote pose
   checks. These use a simulated socket at 20, 30 and 60 frames per second.
   They do not measure frame rate or verify rendering on any device.

## Authority and limits

GateWatch sends sequenced steering targets, a button intent, bounded view angles
and a training-wing toggle. A 30 Hz host resolves the original survey plus the two
authored north faces, mantle curves, grip reach, falling, deployment, glide sink,
fatigue and grounded recovery. The host never accepts client height, attachment,
pose, stamina or loot. Inputs expire after 12 simulation ticks. Nearby observers
receive the host pose at up to 10 Hz. Prediction uses the regular Walker and can
diverge from this coarse survey. Persistent large divergence is corrected on
ground. Recovery on reconnect deliberately drops in-flight and grip state.

Only the approach lane and Windward faces are certified, with x from -15 to 15
and z from 25 to 103. The course uses dry-weather rates and bounded horizontal
steering. It does not certify sprinting, species powers, other climbing faces,
wind or rain parity, swimming, equipment ownership, economic interactions,
competitive rooms, public multiplayer, or production host migration. The
checked-in survey is coarse and must be refreshed when permanent terrain moves.
The two north-face dimensions in `server/live/verticalQA.mjs` follow
`src/living/HighRoutes.ts`. Revalidate them after changes to that masonry.
