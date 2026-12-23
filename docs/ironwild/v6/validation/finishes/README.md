# V9 paired execution review

[Before frames](before.jpg) · [After frames](after.jpg) · [Before measurements](before.json) · [After measurements](after.json) · [120 automated checks](all.log)

Rows show the three rabbit victories followed by the three otter victories. Columns sample entry, anticipation, paired event, early and late reaction and exit. The third move's paired event is the throw. Its subsequent blade contact has its own clock. Captures use the live lab models and replay inputs in Chrome WebGL2 at a fixed 60 Hz simulation step. Each stat array records the peak, capture time in source frames and the raw 60 Hz replay tick. Prefix a identifies attacker and v identifies victim. Depth is positive below the floor. Spin is the rabbit's local step in radians while holding the item. Travel and contact distances are metres.

The rabbit’s kite point sank 34.77 cm into sand in the third throw. The arm now folds upward when the kite approaches the sand. Remaining clearance comes from rotating the actual low facet around the fixed handle. The same check protects the held sabre and the last frames before equipment release. Captured chest reversals carry the previous grip orientation into the next tick. The maximum one-tick shield rotation fell from 2.529 to 0.276 radians. Peak sabre rotation fell from 1.443 to 0.301 radians. The six kite reviews show no below-ground weapon or shield vertices. Both kite and buckler have regressions for all six paired clips.

Rolling the boot toward level within ankle limits reduced the deepest below-ground boot vertex from 7.62 cm to 4.83 cm. The remaining penetration during the receiving fall and abrupt chest turns are open issues. The second rabbit victory still has a 30 cm single-tick hilt movement during the early turn. Individual finger contacts and full-body intersections need further visual review.

Reproduce from the project root with the lab running on port 5298. The before probe substitutes the two original modules in a private browser page.

~~~powershell
node tools/ironwild-v9-finishes.mjs before
node tools/ironwild-v9-finishes.mjs after
node tmp/iwdeps/node_modules/vitest/vitest.mjs run --config tmp/iwdeps/vitest.config.ts ironwildJointContinuity ironwildDuel ironwildEdgeV9 --maxWorkers=2
~~~
