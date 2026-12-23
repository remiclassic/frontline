# Foxglove Walk and the Golden Fox Inn

From the Warcamp arrival square, follow the central avenue past the campfire and take the west gate. The lantern sign points left. Walk past the gym, turn right at the second sign and follow the path past the flower cart and fountain. The front arcade opens straight into the dining room.

| Destination | Directions |
| --- | --- |
| Restaurant and terrace | Enter between the green and ivory awnings. The counter is ahead, the hearth is to the right and the merchant is along the right wall. |
| Second floor | Take the left staircase, turn right on the landing and continue up the return flight. Follow the red runner to 201, the free Recruit’s Quarters, or 202, the Orchard Apartment. |
| Third floor | Climb the next pair of flights to the green runner. Both the Officer’s Residence in 301 and the Crown Suite in 302 have private balconies beyond the rear windows. |
| Foxglove Garden | Continue to the roof and follow the railing to the pergola, bench and mountain lookout. |

For decoration and ownership, see [Player housing](PLAYER_HOUSING.md). For table service and visitors, see [Restaurants and social systems](RESTAURANTS_AND_SOCIAL_SYSTEMS.md).

## How the space works

The inn is one continuous structure in the Warcamp scene. The roof garden occupies the west wing beside the pitched slate roof. The restaurant has six tables including two on the terrace. The apartments have individual sliding doors. The street entrance is an open arcade. The apartments are open-plan spaces with windows on the mill side, leaving the side walls clear for display.

- [InnPlan](../src/warcamp/housing/InnPlan.ts) is the shared floor plan for architecture, furniture placement, interactions and residents. The ground floor origin is at world coordinates `(-61, 4.24, 22)`. Positive Z faces the courtyard. The storey height is 3.6 metres.
- [InnStructure](../src/warcamp/housing/InnStructure.ts) builds the stairs in pairs of ten treads with a level turning space. Each step rises 0.18 metres over 0.4 metres. The standard Warcamp walker and camera query the same collision grid on every floor.
- [InnDining](../src/warcamp/housing/InnDining.ts) places the kitchen, dining furniture, shop display, fountain, cart and street signs. The seating positions are shared with the social simulation.
- [InnRooms](../src/warcamp/housing/InnRooms.ts) keeps the walls, doors and floor in separate batches so that the decorating camera can hide the near walls. Finishes update just the plaster and board colours, preserving the trim.
- [InnArt](../src/warcamp/housing/InnArt.ts) bakes nearby lamp contributions into vertex attributes. Sky brightness and the day cycle change the contribution without adding a light per lantern. Signs share a single canvas atlas.
- [Inn](../src/warcamp/housing/Inn.ts) switches to simplified residential geometry beyond 38 metres. The editor shows only the selected suite and restores the full structure on exit. Disposal releases the scene objects, textures, meshes, materials and colliders.

## Scope and checks

This first district contains one residential building, four apartments, a communal roof and one restaurant. It does not include a separate estate, additional blocks, partitioned bedrooms or a full merchant street. The roof sign and garden identify the last accessible stop. Walkers can reach the garden without a jump or a scene transition.

[The traversal tests](../tests/innStructure.test.ts) exercise the route from a fresh arrival, first- and third-person ascent and descent, sprinting, camera clearance, physical doors, balcony access, cutaway restoration, distance culling and disposal. Run `npx vitest run tests/innStructure.test.ts tests/socialInn.test.ts tests/warcampWorld.test.ts` from the repository root.
