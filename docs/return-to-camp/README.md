# Return to the Warcamp

These captures come from the running game in Chrome. Use **J** to meet the company in the Warcamp.
Recruit Clover, ask about her journal and deploy together. Reach ten bond after a shared battle
to read her letter and take on **The Missing Page**.

![The seven companions and their roles at the Warcamp](company.jpg)

## At the command post

Press **P** during a battle. Select a squad and use **Queue** to add destinations.
Choose **Play** beside Clover to take control of her. The previous soldier returns to AI control.

![Paused tactical map showing Clover, the route controls and available support](post.jpg)

## Pearl Sound

In **Campaigns**, open **Tidewatch**. The flagship's boarding party will follow you onto the
Cormorant. Stop near the buoy until the dock crew finishes. Step right onto the pier and
walk through the lanterns to reach the inside of the fort. You can redeploy at Pearl Landing.

![The passage under the fort from the western landing](passage.jpg)

On the second voyage, take the Cloudberry east and signal the fleet above the fort.
You can step out onto the observation deck in flight. Return to the helm and descend to
help your company hold the island.

![Cloudberry and her crew signal the fleet at sunset](signal.jpg)

## After the battle

Select **Watch 3D replay** on the results screen. Follow a soldier or vehicle, jump to an
event, or use the free camera. Save a PNG before leaving the results screen.

![The replay follows Clover after a change of control](film.jpg)

## In the kingdom

Open **Grand Campaign → Settlements**. Each territory has its own produce, roads and
construction projects. Rebuild damaged infrastructure with timber. Select **Visit market**
to walk through a liberated town and meet its residents.

![The settlement view after linking a trade route](settlements.jpg)

## Repeating the checks

Run `npm run build` and `npm test` from the project root. The browser checks use Chrome and
the optional Playwright setup used by the other development tools. They use fresh browser profiles.

- `node tools/return-journey.mjs --production --voyage` checks recruitment, construction, tactical pause,
  switching, both replays, PNG download, the personal mission unlock and both Tidewatch endings.
  The first Quick Play battle ends early by spending the opposing tickets. Opposing AI is passive
  in Tidewatch so the unattended player can follow the route. The script uses the actual boarding,
  movement, construction, capture, signal and hold rules. Add `--webgl` to use the fallback renderer.
- `node tools/hearth.mjs` checks the wardrobe, persistent company and fishing.
- `node tools/kingdom.mjs` checks the atlas, markets, regional damage and reconstruction.

These checks exercise progression and controls. They do not measure the difficulty of a full campaign.
