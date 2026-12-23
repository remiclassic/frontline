# Phase 8B · Vehicles

The registry still contains eight vehicle types with six optional derivatives. No new chassis. Ground suspension samples four corners once each. Yaw precedes slope tilt. Space brakes without crossing zero. Ctrl descends independently of the camera switch.

## Recovery

Choose Bison Recovery in Custom Battle. Stop within 13 m of an unoccupied friendly ground vehicle with a clear connection. R attaches or releases. On touch, open More and choose Tow. Park to restore hull, mobility and equipment. Changing driver releases the line. In a damaged compatible vehicle, R requests a crew, then empty every seat. The request permits an eligible HQ recruit to use a reserved Bison. Dispatch depends on crew availability.

The seeded Valley integration starts 101 m from HQ and drives toward a disabled truck at 85 m. It verifies a connection, movement toward HQ, restored mobility and request clearance. Other tests cover stationary repairs, loss, seat switching and braking. [Touch capture](phase8b/recovery.png) shows the connection status at 806×336 on WebGL 2. Driver comfort, tight turn clearance and every chassis on each map still need manual evaluation. This is a slack follower with normal ground collision. The cable itself has no independent collision.

## Haven

The new [Haven evacuation drill](phase8b/haven.png) starts beside a patient facing a parked medical vehicle. The automated browser check uses J, E, forward movement and E again, then observes recovery and discharge. Touch buttons are labeled Drag, Carry and Load by state. Test seat availability and unloading while moving with a real controller and a real phone.

## Parked delivery

Drivers can park within 30 m of a friendly outpost and use B or More → Unload. Dismounted delivery remains available. Only deficits transfer. The driver and the AI errand specify their truck, preventing a nearer parked truck from losing cargo. Cargo can contain just one resource. The test covers moving, passenger, duplicate, excess stock and another closer truck. A separate browser check creates a training outpost, enters a truck and presses B to confirm stock conservation. Convoy reset now preserves the mission durability multiplier and zero stock.

## Phase 9

Recovery dispatch and boarding now check proximity and clearance. Tactical map overlays surface crew and recovery information. The browser suite exercises vehicle paint tracking and recovery. The [simulation profiles](phase9/simulation.json) include crewed vehicles, recovery and medical workloads. These are short scripted checks. Manually verify obstructed entry, slopes, passenger transitions, towing, wreck cleanup and vehicle audio on real hardware.

## Phase 9B · Crew and delivery safeguards
The last grounded Survival driver can leave a stopped vehicle. Idle return now respects towing and task ownership. Dispatch checks outstanding deliveries and truck assignments. The movement rig uses distinct sidecar and rider poses. Automated coverage includes tests/offline9b.test.ts, construction.test.ts, modes.test.ts and poses.test.ts. Passenger clearance, recovery on slopes and controller handling still need human play.
