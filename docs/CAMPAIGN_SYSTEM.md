# Grand Campaign

Open Campaigns → Grand Campaign, choose one of three local slots and a faction. Pick a highlighted region and a force. Play battle opens normal deployment with your side locked. Auto asks for confirmation and rolls the displayed odds without generating personal statistics. Restart kingdom asks twice and starts over with the same faction.

Hold Oakheart, Frostwatch and Sunstone simultaneously. Losing all territory ends the run. The rival pressures your most exposed border after a lost advance or on every third turn starting at turn two if advancing. A draw preserves ownership. Campaigns use a paired rival, a fixed starting border and nine connected maps. Castle battles use Siege, Iron District uses Crownfall and the coast uses Hidden Supplies. Other regions use Conquest.

Combined Arms is free. Other groups cost three stores at resolution. Gain one store per turn plus one each for the coast and industrial district, capped at twelve. Army strength recovers with land held and affects reinforcements and auto odds. Siege defenders already have unlimited tickets. Recurring companions use the run ID and turn when enabled. Standalone battles remain independent.

Slots use frontline.realm.1.0 through .2 and participate in local JSON backup. Settlement compares the original slot to current storage before writing. This catches stale results but does not lock concurrent browser tabs. Quitting before results abandons the tactical battle. Mid-match saves, diplomacy, simultaneous rival economies and strategic replay are unavailable.

Automated tests cover all six factions, both endings, defense, draws, stale writes and import rollback. Chrome touch emulation tested slot creation, selection, auto, reload to turn two and deployment. A full human campaign is still pending.

![Campaign in landscape](phase9/kingdom.png)
