# Combat transition coverage

The phase lists below come from the local simulations. A missing cell means unobserved. It does not imply a forbidden transition. Counts include returns to idle, resets and paired actions. The [press sweep](validation/presses.json) separately tests the first, middle and final parts of seven source phases. The [baseline](validation/before-matrix.json) and [updated observations](validation/after-matrix.json) retain exact timings. All 41 review state traces and the recovery markers match across revisions.

## Observed phase changes

### Rabbit · 39 directed changes

| From / to | dodge | down | execution | fall | ground | guard | idle | recover | release | rise | stagger | windup |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| dodge |  |  |  |  |  | 8 | 6 |  |  |  | 2 | 3 |
| down |  |  |  |  |  |  | 8 |  |  |  |  |  |
| execution |  |  |  |  |  |  | 10 |  |  |  |  |  |
| fall |  |  |  |  | 14 |  |  |  |  |  |  |  |
| ground |  |  |  |  |  |  |  |  |  | 14 |  |  |
| guard | 2 |  | 1 | 7 |  |  | 81 |  |  |  | 3 | 25 |
| idle | 5 | 1 | 6 | 4 |  | 90 |  |  |  |  | 37 | 47 |
| recover | 9 |  |  |  |  | 13 | 39 |  |  |  |  | 28 |
| release |  |  | 4 | 3 |  |  |  | 89 |  |  | 8 |  |
| rise |  | 7 |  |  |  | 4 | 3 |  |  |  |  |  |
| stagger | 1 |  | 1 |  |  | 6 | 42 |  |  |  |  | 3 |
| windup |  |  |  |  |  |  |  |  | 104 |  | 5 |  |

### Otter · 31 directed changes

| From / to | dodge | down | execution | fall | feint | ground | guard | idle | recover | release | rise | stagger | windup |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| dodge |  |  |  |  |  |  |  | 10 |  |  |  |  | 2 |
| down |  |  |  |  |  |  |  | 1 |  |  |  |  |  |
| execution |  |  |  |  |  |  |  | 11 |  |  |  |  |  |
| fall |  |  |  |  |  | 5 |  |  |  |  |  |  |  |
| feint |  |  |  |  |  |  |  | 3 |  |  |  |  |  |
| ground |  |  |  |  |  |  |  |  |  |  | 5 |  |  |
| guard | 3 |  | 1 | 2 |  |  |  | 6 |  |  |  |  | 11 |
| idle | 9 | 1 | 3 | 1 |  |  | 25 |  |  |  |  | 26 | 103 |
| recover |  |  |  |  |  |  |  | 77 |  |  |  | 6 | 2 |
| release |  |  | 8 |  |  |  |  |  | 92 |  |  | 10 |  |
| rise |  |  |  |  |  |  |  | 5 |  |  |  |  |  |
| stagger |  |  |  | 2 |  |  |  | 42 |  |  |  |  |  |
| windup |  |  |  |  | 3 |  |  |  |  | 111 |  | 2 |  |

## Duel reviews

Each sheet samples six moments from five camera positions. The chosen moments favor first contact. The lab link plays the full sequence. Raw diagnostic ticks include the warmup offset after the duel starts. The gait flags track underlying support, even when a paired motion overrides it. See [per-tick peak locations and sustained violations](validation/after-drills.json). Values here are counts of review flags, not scores.

| Lab | Key poses | Cues | Flags and frame counts |
|---|---|---|---|
| [bash](http://127.0.0.1:5298/ironwild.html?duel&combo=bash&view=Side) | [Five angles](poses/bash.jpg) | swing 4, bash 1, hit 2, finish 1 | jointRadians 1 |
| [bind](http://127.0.0.1:5298/ironwild.html?duel&combo=bind&view=Side) | [Five angles](poses/bind.jpg) | swing 1, block 1 | — |
| [block](http://127.0.0.1:5298/ironwild.html?duel&combo=block&view=Side) | [Five angles](poses/block.jpg) | swing 4, block 1, hit 2, finish 1 | — |
| [brace](http://127.0.0.1:5298/ironwild.html?duel&combo=brace&view=Side) | [Five angles](poses/brace.jpg) | swing 3, block 1, hit 2 | jointRadians 1 |
| [break](http://127.0.0.1:5298/ironwild.html?duel&combo=break&view=Side) | [Five angles](poses/break.jpg) | swing 2, break 2 | — |
| [catchcut](http://127.0.0.1:5298/ironwild.html?duel&combo=catchcut&view=Side) | [Five angles](poses/catchcut.jpg) | swing 2, block 1, hit 1 | — |
| [chain](http://127.0.0.1:5298/ironwild.html?duel&combo=chain&view=Side) | [Five angles](poses/chain.jpg) | swing 3, hit 2, finish 1 | — |
| [chop](http://127.0.0.1:5298/ironwild.html?duel&combo=chop&view=Side) | [Five angles](poses/chop.jpg) | swing 1, hit 1 | — |
| [circle](http://127.0.0.1:5298/ironwild.html?duel&combo=circle&view=Side) | [Five angles](poses/circle.jpg) | swing 3, block 1, hit 2 | — |
| [combo](http://127.0.0.1:5298/ironwild.html?duel&combo=combo&view=Side) | [Five angles](poses/combo.jpg) | swing 4, hit 3, finish 1 | — |
| [cut](http://127.0.0.1:5298/ironwild.html?duel&combo=cut&view=Side) | [Five angles](poses/cut.jpg) | swing 1, hit 1 | — |
| [exchange](http://127.0.0.1:5298/ironwild.html?duel&combo=exchange&view=Side) | [Five angles](poses/exchange.jpg) | swing 16, hit 6, block 2, parry 4, finish 1, land 1, drive 1 | jointRadians 1, sole1 13, sole0 12 |
| [fall](http://127.0.0.1:5298/ironwild.html?duel&combo=fall&view=Side) | [Five angles](poses/fall.jpg) | swing 3, hit 2, block 1 | — |
| [hitdodge](http://127.0.0.1:5298/ironwild.html?duel&combo=hitdodge&view=Side) | [Five angles](poses/hitdodge.jpg) | swing 2, hit 1, block 1 | — |
| [hitguard](http://127.0.0.1:5298/ironwild.html?duel&combo=hitguard&view=Side) | [Five angles](poses/hitguard.jpg) | swing 2, hit 1, block 1 | — |
| [hitreturn](http://127.0.0.1:5298/ironwild.html?duel&combo=hitreturn&view=Side) | [Five angles](poses/hitreturn.jpg) | swing 3, hit 3 | — |
| [left](http://127.0.0.1:5298/ironwild.html?duel&combo=left&view=Side) | [Five angles](poses/left.jpg) | swing 3, hit 2 | — |
| [leftcut](http://127.0.0.1:5298/ironwild.html?duel&combo=leftcut&view=Side) | [Five angles](poses/leftcut.jpg) | swing 2, hit 1 | — |
| [otter1](http://127.0.0.1:5298/ironwild.html?duel&combo=otter1&view=Side) | [Five angles](poses/otter1.jpg) | swing 2, finish 1, land 1 | sole0 6, sole1 41 |
| [otter2](http://127.0.0.1:5298/ironwild.html?duel&combo=otter2&view=Side) | [Five angles](poses/otter2.jpg) | swing 2, finish 1, land 1 | sole0 24 |
| [otter3](http://127.0.0.1:5298/ironwild.html?duel&combo=otter3&view=Side) | [Five angles](poses/otter3.jpg) | swing 3, finish 1, land 1, drive 1 | sole0 14, sole1 7 |
| [otterko](http://127.0.0.1:5298/ironwild.html?duel&combo=otterko&view=Side) | [Five angles](poses/otterko.jpg) | swing 3, hit 2, finish 1 | — |
| [parry](http://127.0.0.1:5298/ironwild.html?duel&combo=parry&view=Side) | [Five angles](poses/parry.jpg) | swing 4, parry 1, hit 2, finish 1 | — |
| [point](http://127.0.0.1:5298/ironwild.html?duel&combo=point&view=Side) | [Five angles](poses/point.jpg) | swing 1, hit 1 | — |
| [rabbit1](http://127.0.0.1:5298/ironwild.html?duel&combo=rabbit1&view=Side) | [Five angles](poses/rabbit1.jpg) | swing 2, finish 1, land 1 | sole0 20, jointRadians 1 |
| [rabbit2](http://127.0.0.1:5298/ironwild.html?duel&combo=rabbit2&view=Side) | [Five angles](poses/rabbit2.jpg) | swing 2, finish 1, land 1 | sole0 7 |
| [rabbit3](http://127.0.0.1:5298/ironwild.html?duel&combo=rabbit3&view=Side) | [Five angles](poses/rabbit3.jpg) | swing 3, finish 1, land 1, drive 1 | sole0 14 |
| [rabbitko](http://127.0.0.1:5298/ironwild.html?duel&combo=rabbitko&view=Side) | [Five angles](poses/rabbitko.jpg) | swing 1, hit 1 | — |
| [recoil](http://127.0.0.1:5298/ironwild.html?duel&combo=recoil&view=Side) | [Five angles](poses/recoil.jpg) | swing 2, parry 1, hit 1 | — |
| [reverse](http://127.0.0.1:5298/ironwild.html?duel&combo=reverse&view=Side) | [Five angles](poses/reverse.jpg) | swing 1, hit 1 | — |
| [right](http://127.0.0.1:5298/ironwild.html?duel&combo=right&view=Side) | [Five angles](poses/right.jpg) | swing 3, hit 2 | hiltTravel 1 |
| [rightcut](http://127.0.0.1:5298/ironwild.html?duel&combo=rightcut&view=Side) | [Five angles](poses/rightcut.jpg) | swing 2, hit 1 | — |
| [riposte](http://127.0.0.1:5298/ironwild.html?duel&combo=riposte&view=Side) | [Five angles](poses/riposte.jpg) | swing 2, parry 1, hit 1 | — |
| [riseevade](http://127.0.0.1:5298/ironwild.html?duel&combo=riseevade&view=Side) | [Five angles](poses/riseevade.jpg) | swing 2, bash 1, hit 1 | — |
| [riseguard](http://127.0.0.1:5298/ironwild.html?duel&combo=riseguard&view=Side) | [Five angles](poses/riseguard.jpg) | swing 3, break 1, block 1, hit 1 | jointRadians 1 |
| [run](http://127.0.0.1:5298/ironwild.html?duel&combo=run&view=Side) | [Five angles](poses/run.jpg) | swing 3, block 1, hit 2 | — |
| [shatter](http://127.0.0.1:5298/ironwild.html?duel&combo=shatter&view=Side) | [Five angles](poses/shatter.jpg) | swing 2, break 1, hit 1 | — |
| [slip](http://127.0.0.1:5298/ironwild.html?duel&combo=slip&view=Side) | [Five angles](poses/slip.jpg) | swing 1 | — |
| [stepout](http://127.0.0.1:5298/ironwild.html?duel&combo=stepout&view=Side) | [Five angles](poses/stepout.jpg) | swing 1 | — |
| [turn](http://127.0.0.1:5298/ironwild.html?duel&combo=turn&view=Side) | [Five angles](poses/turn.jpg) | swing 1, parry 1 | — |
| [wound](http://127.0.0.1:5298/ironwild.html?duel&combo=wound&view=Side) | [Five angles](poses/wound.jpg) | swing 2, hit 2 | — |

## Field timelines

The V2 and V3 rabbit run the same finite programs at 60 Hz. Comparisons cover controller position, last shot time, magazine count, reload clock and selected slot. The error is the larger of the two worst palm-to-IK-target distances. See the [actual state changes](validation/field.json). This checks one default weapon per program. Free control is exercised separately by switch, re-nock and interruption tests.

| Lab | Frames | Clock mismatches | Peak error in mm | Cue order |
|---|---:|---:|---:|---|
| [A · Rifle patrol](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=A%20%C2%B7%20Rifle%20patrol) | 785 | 0 | 0.000 | relaxed → walk → jog → sprint → stop → aim → burst → aim → reload → low ready → walk |
| [B · Tactical movement](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=B%20%C2%B7%20Tactical%20movement) | 684 | 0 | 0.000 | aim → left aim → left burst → right aim → right burst → back aim → crouch aim → crouch reload → stand → sprint |
| [C · Reactive combat](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=C%20%C2%B7%20Reactive%20combat) | 568 | 0 | 0.000 | run → stop → pivot 180 → aim → burst → dodge → alert → reload → run |
| [D · Bow combat](http://127.0.0.1:5298/ironwild.html?v=3&weapon=bow&sequence=D%20%C2%B7%20Bow%20combat) | 614 | 0 | 0.000 | jog → walk draw → left draw → draw → release → right jog → back draw → crouch draw → crouch release |
| [E · Mixed combat](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=E%20%C2%B7%20Mixed%20combat) | 676 | 0 | 0.000 | sprint → sabre → sabre combo → sabre dodge → equip → aim → burst → reload → combat |
| [Sword study](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Sword%20study) | 253 | 0 | 0.000 | sabre → sabre combo → sabre |
| [Movement study](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Movement%20study) | 609 | 0 | 0.000 | run → left aim → left burst → right aim → right burst → crouch right aim → crouch burst → crouch reload → stand → run |
| [Reload study](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Reload%20study) | 479 | 0 | 0.000 | aim → burst → walk reload → crouch aim → crouch empty reload → stand |
| [Pivots and stops](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Pivots%20and%20stops) | 420 | 0 | 0.000 | turn → pivot 90 → run → stop → pivot 180 → left run → right run → stop |
| [Sprint ↔ aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Sprint%20%E2%86%94%20aim) | 371 | 0 | 0.000 | sprint → aim → sprint → aim |
| [Crouch cycle](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Crouch%20cycle) | 639 | 0 | 0.000 | stand → crouch → crouch walk → crouch back → crouch left aim → crouch right burst → crouch reload → crouch turn → stand |
| [Bow on the move](http://127.0.0.1:5298/ironwild.html?v=3&weapon=bow&sequence=Bow%20on%20the%20move) | 426 | 0 | 0.000 | walk → walk draw → right draw → crouch left draw → crouch release → walk |
| [Switch weapons](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Switch%20weapons) | 276 | 0 | 0.000 | aim → switch → equip → aim |
| [Idle and carry](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=Idle%20and%20carry) | 600 | 0 | 0.000 | relaxed → alert → combat → low ready → high ready → aim → lower |
| [relaxed](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=relaxed) | 324 | 0 | 0.000 | alert → relaxed → low ready |
| [alert](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=alert) | 324 | 0 | 0.000 | alert → alert → low ready |
| [combat](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=combat) | 324 | 0 | 0.000 | alert → combat → low ready |
| [low ready](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=low%20ready) | 324 | 0 | 0.000 | alert → low ready → low ready |
| [high ready](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=high%20ready) | 324 | 0 | 0.000 | alert → high ready → low ready |
| [walk](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=walk) | 324 | 0 | 0.000 | alert → walk → low ready |
| [jog](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=jog) | 324 | 0 | 0.000 | alert → jog → low ready |
| [run](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=run) | 324 | 0 | 0.000 | alert → run → low ready |
| [sprint](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=sprint) | 324 | 0 | 0.000 | alert → sprint → low ready |
| [crouch](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch) | 324 | 0 | 0.000 | alert → crouch → low ready |
| [crouch walk](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch%20walk) | 324 | 0 | 0.000 | alert → crouch walk → low ready |
| [crouch turn](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch%20turn) | 324 | 0 | 0.000 | alert → crouch turn → low ready |
| [turn](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=turn) | 324 | 0 | 0.000 | alert → turn → low ready |
| [pivot 90](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=pivot%2090) | 324 | 0 | 0.000 | alert → pivot 90 → low ready |
| [pivot 180](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=pivot%20180) | 324 | 0 | 0.000 | alert → pivot 180 → low ready |
| [aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=aim) | 324 | 0 | 0.000 | alert → aim → low ready |
| [walk aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=walk%20aim) | 324 | 0 | 0.000 | alert → walk aim → low ready |
| [left aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=left%20aim) | 324 | 0 | 0.000 | alert → left aim → low ready |
| [back aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=back%20aim) | 324 | 0 | 0.000 | alert → back aim → low ready |
| [single](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=single) | 201 | 0 | 0.000 | aim → single → low ready |
| [burst](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=burst) | 201 | 0 | 0.000 | aim → burst → low ready |
| [auto](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=auto) | 201 | 0 | 0.000 | aim → auto → low ready |
| [crouch aim](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch%20aim) | 324 | 0 | 0.000 | alert → crouch aim → low ready |
| [crouch burst](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch%20burst) | 201 | 0 | 0.000 | aim → crouch burst → low ready |
| [reload](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=reload) | 324 | 0 | 0.000 | alert → reload → low ready |
| [empty reload](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=empty%20reload) | 324 | 0 | 0.000 | alert → empty reload → low ready |
| [walk reload](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=walk%20reload) | 324 | 0 | 0.000 | alert → walk reload → low ready |
| [left reload](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=left%20reload) | 324 | 0 | 0.000 | alert → left reload → low ready |
| [crouch reload](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=crouch%20reload) | 324 | 0 | 0.000 | alert → crouch reload → low ready |
| [dodge](http://127.0.0.1:5298/ironwild.html?v=3&weapon=rifle&sequence=dodge) | 324 | 0 | 0.000 | alert → dodge → low ready |
| [draw](http://127.0.0.1:5298/ironwild.html?v=3&weapon=bow&sequence=draw) | 324 | 0 | 0.000 | alert → draw → low ready |
| [walk draw](http://127.0.0.1:5298/ironwild.html?v=3&weapon=bow&sequence=walk%20draw) | 324 | 0 | 0.000 | alert → walk draw → low ready |
| [crouch draw](http://127.0.0.1:5298/ironwild.html?v=3&weapon=bow&sequence=crouch%20draw) | 324 | 0 | 0.000 | alert → crouch draw → low ready |
