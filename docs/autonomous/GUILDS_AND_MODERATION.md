# Local guilds, Warcamp and moderation

These features are local trials. No live accounts, paid services or production database changes were used for the checks below.

## Guild hall

Start the integrated game preview with `LOCAL_GUILDS=1` and `CAMP_LIMIT=2` for the three-Captain scenario. The guild service only starts when the backend binds to `127.0.0.1`. Without `GUILD_FILE`, guilds reset on restart. An optional private JSON path enables atomic saves for one server process with stable account IDs. Keep this file outside the website and repository. It contains membership, account IDs, names, applications, invitations, event attendance, announcements and history. The isolated browser fixture generates fresh identities at launch, so use its default ephemeral mode. The unit tests use stable identities to check restart recovery.

Open Live, then Guild hall. A founder chooses an emblem, banner, name, unique tag, description and recruitment setting. Guilds hold up to 64 accounts. Invite a nearby Captain or approve an online applicant from another camp. Invitations expire after a day and applications after seven days. Joining clears other pending applications and invitations. A leader can delegate permissions, promote and remove members, or hand leadership to another member before leaving. A sole leader may disband the guild.

Under Announcement, the leader or an officer with the announce permission can publish a plain-text notice of up to 120 characters. The pinned notice shows the posting Captain and local publication time. Clear announcement asks for confirmation and removes the notice for the entire guild. Publication and removal persist when `GUILD_FILE` is configured. The activity log keeps the action without retaining the removed text. The leader may revoke officer access. Members cannot be granted announcement permissions.

The guild panel also supports member chat, event scheduling, attendance and an activity history. Chat retains 30 recent messages in memory and uses plain text. Blocked contacts are filtered. The existing Company panel accepts reports about live peers in the same camp. Reporting offline or cross-instance guild messages, content moderation and durable chat retention are outside this trial.

Form a guild party from public Warcamp. Members can join subject to the existing block and party-capacity checks. Parties remain tied to live sessions. Public camp selection shows friends, guildmates and available seats after reservations. For an approved community host, assign its directory entry's `guild` field to the immutable UUID displayed in the Guild server section. An authorized member can associate the listed server and other members can request admission through the existing community gateway. This does not grant host administration, waive password checks or reserve seats. Server associations were tested with a controlled directory fixture.

The permanent guild ID is the extension point for future halls, progression and warfare. No economy, rewards, item grants or warfare systems are attached. Before public rollout, move the single-writer store to shared account-backed persistence, review text safety and retention, and test multi-region membership and event delivery.

## Local report review

The local gateway requires a private path in `MODERATION_FILE` and a stable random secret of at least 32 characters in `MODERATION_KEY`. Supply these through the operator environment. Keep the database, journals and key outside public content, source control and logs. Node 24 provides the SQLite module. Only trusted local operators with access to this environment should run the CLI. There is no admin network endpoint.

After a player submits a report through Company, use the same environment in a separate terminal. The following commands illustrate **alternative** decisions on individual cases.

```sh
node server/live/moderation.mjs list
node server/live/moderation.mjs dismiss CASE_ID
node server/live/moderation.mjs warn CASE_ID
node server/live/moderation.mjs silence CASE_ID 30
node server/live/moderation.mjs suspend CASE_ID 120
node server/live/moderation.mjs restore CASE_ID
node server/live/moderation.mjs history
```

The queue stores keyed account aliases, category, timestamps and decisions. It excludes raw user IDs, display names, chat content and voice samples. A report alone never imposes an action. A warning appears once per connection for 24 hours. Silence prevents outgoing voice, tactical calls, guild posts and new social requests. A suspension closes active game connections and denies admission with code 4004. Temporary restrictions last 1–43,200 minutes. Restore lifts the selected case while retaining its history. Other active cases remain effective. The gateway polls for changes every second. Operator review, retention limits, appeal handling and multi-server distribution need separate production design.

## Reproducible checks

- Run `node --test server/live/guilds.test.mjs server/live/moderation.test.mjs server/live/social.test.mjs server/live/camps.test.mjs server/live/voice*.test.mjs`. All 39 checks passed locally, including announcement permissions and saved-party recovery.
- Run `node server/live/moderationSmoke.mjs`. Three authenticated fixture clients exercised separate-process CLI review, live silence, restoration, suspension, rejected reconnect and successful readmission on an ephemeral loopback port.
- With the two-seat-cap fixture described above, run `node tools/marathon-preview.mjs`, then `node server/live/guildBrowser.mjs` in another terminal with Chrome and `playwright-core` available. Three separate Chrome contexts exercised two Warcamps, recruitment across camps, an accepted invitation, announcement publication and clearing, shared chat, leadership transfer, a camp move and one private guild party.
