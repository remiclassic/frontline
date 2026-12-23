# Ascendant world travel

[Open the live map](https://remiclassic.github.io/frontline/play.html?world) or use Shift + M in Frontline. The Grand War Table opens the same relief. Select Places to return from a location card to the directory.

## Choosing a destination

Search for the location, region, activity, industry or trade good. Choose **New environments** for the 22 atlas additions. The directory includes all 55 battlefields and arenas, the three hunt grounds and Frostfall. Play now starts the displayed activity. Six expedition locations also offer Solo. Frostfall resumes an existing run or starts the Watch contract. Use Customize there to choose a different contract. Hunt grounds allow free visits regardless of hunter XP. Hunt commission eligibility still uses the hunt ledger.

The activity selector changes the game rules. Search filters narrow the list and the labels on the map. Surprise me chooses from that list. On a controller, use the D-pad to move through controls, left and right on a selector to change its value, the primary button to choose and the secondary button to go back. In the world view drag to orbit and Shift-drag to pan. Reduced motion suppresses animated travel.

## Progress and saves

A visit records a launch. A completed match and a win count separately. Sandbox exploration counts as a visit. Three wins earn location mastery, and winning at two distinct locations in a region earns a regional title. These are local distinctions. The map shows a marker after a visit, a streamer after a completion, gilding for a win and a second fork for mastery.

Quest cards read the underlying journal, operation, trail, notebook and other local saves. Track one available lead at a time. Locked entries explain the prerequisite. The separate Play now button remains available. Regular map matches leave Grand Campaign ownership unchanged. Under Resources, each western province shows its industry, trade good and output for existing campaign slots.

Location records start when this feature is installed. They do not infer past visits from the campaign. Location statistics, favourites and the tracked quest are stored in the current browser profile. Export saves before changing browsers.

## Verification

Use `npm run build` then `node tools/world-travel.mjs` with Chrome installed. The smoke test uses a fresh profile. It inspects all destination cards, loads previews, checks filters and selection, tracks a quest, saves a favourite, and deploys through representative game modes. Set `ALL_FIELDS=1` to exercise every launch in Chrome or set `WORLD_IDS` to a comma-separated subset. Skyfall includes a timed ride before the match clock begins.

The automated checks include `tests/atlasDirect.test.ts` for the 55 field presets, `tests/worldMap.test.ts` for geography and cameras, `tests/worldProgress.test.ts` for local records and `tests/worldQuests.test.ts` for eligibility and tracking. These checks do not cover every branch of a full campaign, physical devices or multiplayer.
