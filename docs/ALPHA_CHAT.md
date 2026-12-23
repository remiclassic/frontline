# Frontline multiplayer chat · Alpha 1.1

Enter opens chat during play. Slash starts a command. Tab cycles channels, Escape cancels and Shift + Enter opens quick calls. In the Live panel choose All messages. Select a sender for private replies, text mute, invitations, account blocking or a report. Open Settings to change privacy and appearance. The browser stores display preferences on that device.

World is opt-in. Recruitment (/lfg) is cross-camp. Nearby (/say) and Shout use the latest accepted camp position at 20 and 60 game metres. Party is the default for a private camp. Browser practice has a room-wide channel (/all). Community team, squad, leader and vehicle text is visible to the community host. Never enter credentials into any chat. Only the central service receives whispers and guild messages. The active GameLift binary predates tactical text support.

Whispers default to friends. Both parties must allow camp whispers for strangers in the same room. Select a sender or type /w "Captain name" message. Use /r for the last received whisper. Clearing your conversation hides your history only. Offline delivery requires a known conversation handle and a verifiable friendship. Unavailable contacts fail closed.

The social host stores whispers and guild messages locally for up to 14 days plus the hourly cleanup interval, capped at the latest 20,000 records on cleanup. Access is checked when retrieving history. Reports save the selected body, account identifiers, reason and timestamp for up to 30 days plus cleanup. Public, party, proximity and tactical messages have no persistent transcript. Reports are an exception. The client retains up to 240 messages, renders 40 initially and clears camp messages on room changes. Profile names, pseudonymous IDs, preferences, mute lists and moderation records persist separately. Storage is local to the Warcamp host, not part of Captain saves.

Operator review uses tools/chat-review.mjs with OS-level access to the private database. Run with the database path and reports or audit. For a reported message ID, use remove ID reason, silence ID reason minutes (or permanent), or restore ID reason. Removing stored messages does not recall already delivered copies. This tool has no web route. Never publish its output.

Run node --test server/live/correspondence.test.mjs tools/chat-review.test.mjs for local permission checks.
