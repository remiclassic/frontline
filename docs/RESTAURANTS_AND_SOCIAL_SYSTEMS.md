# The Golden Fox kitchen and company

## A first visit

Walk through the front of the inn to the tables or counter. You can also dine on the terrace. Use the on-screen prompt, press **E** or use the camp’s gamepad interaction. Four tables offer paired seats. Two more tables near the counter are for residents.

- **Sit for free** takes the nearest available seat. Look around to orbit. Move to stand up.
- **Kitchen** and **Tea & treats** offer 14 dishes and drinks. Choosing a dish spends the displayed number of Warcamp crowns and serves it at the table. One special changes with the service. The kitchen checks the current hour again before taking payment.
- **Invite** opens the company roll. Recruiting is free and follows the existing duty capacity. Invite someone before ordering to share a meal. Each crown spent together earns a point of bond, with one extra point for **Two travellers** or **Foragers’ feast**. Bond stops at 100.
- **Innkeeper** lets you ask Bay for news. Follow a lead to hunting contracts, the mission board or Wild Frontiers. **Company record** opens your companion’s existing personal mission requirements.
- **Cook & pack** uses the four Cook recipes from the guild. Gather ingredients, cook to earn profession XP and pack one provision for a hunt or expedition. The workshop and the inn share ingredients, provisions and the packed slot. Ordinary table orders have social effects. Traditional battles do not track hunger.

## Visiting a residence

Use **Invite company** in an owned apartment. Choose a guest and answer the knock. They take an available seat or stand near the entrance if there is no free chair. Ask about their past, your patrols or the room. A guest can notice a displayed hunting trophy or wall finish. Walk close to them to continue talking. **Say goodbye** ends the visit.

Stories share the company’s once-per-battle limit across the inn, apartments and the regular company screen. After a victory, a guest who served on the latest patrol can bring one crown to the apartment when sharing their story. The story counter and gift save in one transaction. Leaving the area, opening the decoration camera or five minutes of active visiting ends the visit. A saved company keeps its recruitment, mission history, crowns and bond across sessions. Seats, visitors and eating animations are temporary.

## Residents and rendering

| Camp time | Service | Occupied dining seats |
| --- | --- | ---: |
| 05–11 | Morning | 2 |
| 11–17 | Afternoon | 3 |
| 17–22 | Evening | 4 |
| 22–05 | Night | 1 |

The cook, innkeeper and furnishings merchant keep the venue usable at all hours. A steward visits tables from morning through evening on medium quality and above. A porter carries supplies from the courtyard to the third-floor hall in the morning, the roof garden in the afternoon and the second-floor hall in the evening. Night deliveries go to the third floor with longer breaks between trips. The destination changes only at the street so changing the clock cannot skip a flight of stairs.

Staff and diners use the existing woodland rigs. Food and drink attach to a paw through the seated arm solver. Reduced motion keeps the serving steady. The visitor uses their company class, badge and current wardrobe.

Actors are created on approach, at most two per frame. Distance limits, update intervals, floor visibility and the cutaway reduce animation work. The crowd reuses its actors until Warcamp disposal. Serving props and visitors release their scene objects on departure. Residents follow authored routes and attendance schedules. They do not plan arbitrary paths through player decorations. The knock is an invitation prompt, and guests appear at their assigned places when admitted.

## Validation

Run `node node_modules/vitest/vitest.mjs run tests/socialInn.test.ts` from the repository. It checks transactions, stale tabs, shared story rewards, cooking, all three delivery routes against the inn colliders, an offscreen climb during a time change, drinks for all eight species, table interactions, guests and teardown. The integrated walkthrough is in `tools/housing.mjs`.
