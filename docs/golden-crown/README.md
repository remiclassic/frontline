# Golden Crown • survey and circulation

The foregate rises from 4 to 7.75. The glazed reception hall runs from −22 to −33, with a table centred at −29.35. Leave the table, bookcases and gate towers in place. Set the inner doors between the cases at −33. The roof lantern stands at −28.4, the gallery windows at ±11 and the curtain wings at ±16. Extend the plan north behind these structures. Use the existing indoor rendering pass at the door to isolate the cellars from terrain.

Each row below runs west to east. The north hall opens off the head of the stair. Each pair of side rooms connects through a central arch and both inner rooms face the return aisle. A covered passage runs from −33 to −40, clear of the gate spires. A flight climbs north from −44 to −52. Walk south along either aisle to climb again. The lowest flight has a closed underside and the last landing has no upward flight. The outermost towers face the live valley above the wings.

| Deck | North hall | North row | South row |
| --- | --- | --- | --- |
| B2 | Royal crypt | Hidden vault / catacombs / seals / escape tunnel | Ossuary / vigil / shrine / buried chapel |
| B1 | Cistern | Cells / watch / stores / cellar | Evidence / questioning / passages / pumps |
| Ground | Banquet | Pantry / kitchen / armory / smith | Service beds / washroom / barracks / supplies |
| Council | Throne | Archives / library / war council / commander | Treasury / heroes / diplomacy / officers |
| Residence | Conservatory | Robes / royal bed / study / chapel | Guests / attendants / dining / loggia |
| Guard | Signal court | Archers / west walk / east walk / watch | Equipment / sentry / guard / beacons |
| Summit | Overlook | Bell / gallery / gallery / flag | West view / command / observation / east view |

The public court and muster ground remain on the Warcamp approach. The cellars share the footprint of the wards overhead. A sentry follows the east aisle between flights.

## Touring the fort

[Room gallery](index.html) · [Annotated plan](floor-plan.svg)

Walk around either side of the relief table. Use the double doors, then follow the runner to the central stair. To reach the cellars, pass the stairs on either side, turn around at the north hall and walk down. Return to the south doors on Ground to leave. The gallery shows the view toward the focal point in each space. Its camera positions are separate from the walking test.

* The council table opens operations at the front edge and the world map at the east end. Marshal Vale offers the mission board.
* The guard station, questioning desk and evidence chest lead to the clerk. The desk and the guard station can be visited in either order.
* At the catacomb altar, answer three high notes. Repeat in the crypt to open the way behind the catacomb bookshelf. The vault awards legendary chest armour once per locker. The moon and sun seals open the eastern passage separately.
* Read the pantry recipe, fill a kettle in the scullery or cistern and gather mint in the conservatory. Return to the kitchen worktop. Seasonal suppers use the local calendar.
* Treasury access requires three reputation with any one faction. The smithy offers workshop access and one field repair kit. Existing equipment uses the game's upgrade and supply rules.

## Reproducing the checks

Run `npm run typecheck` and `npm test -- warcamp goldenKeep keepQuests`. The route test walks the collision grid with the locks released. Separate checks cover locked thresholds, quest prerequisites, duplicate rewards and save reloads.

With Chrome and Playwright Core installed, `node tools/golden-keep.mjs` walks in from the exterior using the Walker, climbs in third person, descends in first person, exits, re-enters and writes the WebGL 2 room views and SVG. Use `--gpu` for the default renderer without replacing the views. The log reports the actual backend. Add `--touch` for the small landscape viewport and touch interaction check.
