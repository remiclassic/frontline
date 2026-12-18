# Frontline community host

Run independent team deathmatch for 2–8 Captains on your own hardware. Choose from 35 maps and host opt-in voice locally. The server uses the same battlefield simulation as the game. You need Node 24 or Docker, DNS and a secure public address. You do not need an AWS account. Register your hostname from shared Warcamp. Registration proves DNS control. Only a separate review can grant a verified badge. Independent matches award no permanent loot or XP.

## Quick start

Download both registration files to a private folder outside the server package. Install Node.js 24 and extract the full package. On Windows, open **Play Server.cmd**. On Linux, run `node setup.mjs`. Enter the path of the folder when prompted. Keep the window open during matches.

Run `node setup.mjs --verify` to check the extracted files without a registration or network connection. For updates, extract into a new empty folder and check the download against the published checksum. Stop the old process before launching its replacement with the same registration folder. Keep the previous package until the new one appears in Warcamp.

To check files without starting a game, run `node setup.mjs "/path/to/registration" --check`. This stays offline. You still need a public domain, a valid certificate and a reverse proxy forwarding WebSocket connections at /community to your host port. Never paste the contents of operator.key into chat or a support request.

## Operator setup

1. Download the release. In My dedicated servers choose Register server. Enter your hostname and select guild ownership if applicable. Publish the displayed TXT record in DNS and verify within 15 minutes. Save host.json and operator.key within two minutes. Remove the TXT record after verification. Renew by repeating verification before the 30-day expiry. Renewal replaces the previous key immediately. After a guild leadership transfer the new leader must renew. Remove a compromised registration in the dashboard. Keep these two files outside the release directory and container build context. Never accept an account token, database credential or central signing key. Keep the machine clock synchronized.
2. Compare your archive against the trusted SHA256SUMS with Get-FileHash or sha256sum. Extract it and enter the release folder. The WebSocket library ships inside the package. Docker requires the Node 24 Alpine base image. For Windows or Linux install Node 24 and run `node community/host.mjs --check PATH_TO_HOST_JSON`. This checks the simulation and game configuration offline and prints supported map IDs. It does not test the network, operator credential or directory approval.
3. Edit host.json with a UTF-8 editor. Keep mode `duel`, protocol 1 and capacity 2–8. Set reserved below capacity. For self-service registration choose public, listed with a code, hidden with a code or guild members only. The directory generates a new access code for each locked or hidden registration and renewal. Reserved slots require administrator assignment. Share your server ID and code privately. Captains can then choose Join a private server under Community battlefields. Five failed attempts pause password entry for a minute on that account and server. The operator sees only pseudonymous subjects. Use a lowercase region of 3–10 letters. Keep name under 57 characters, description under 201 and rules under 241. Set origins to the exact browser game origins with scheme and port. Do not add a trailing slash.
4. Run one host process per registration. Use a supervisor such as systemd with Restart=on-failure or the Docker restart policy. SIGINT and SIGTERM close voice, disconnect clients and remove the listing. JSON logs show seat aliases, administration, tick, headcount and resident memory. Avoid logging key files or WebSocket traffic.

Windows PowerShell example

```powershell
.\start.cmd C:\frontline-config
```

Linux example

```sh
./start.sh /etc/frontline
```

Docker example from the extracted release root. Mount only the operator files and grant read access to container user 1000.

```sh
docker build -f community/Dockerfile -t frontline-community .
docker run -d --restart unless-stopped --name frontline-community -p 127.0.0.1:8190:8190 -v /etc/frontline:/config:ro frontline-community
```

The default bind is 127.0.0.1 on port 8190. PORT and BIND_HOST override host.json. Check `http://127.0.0.1:8190/health` locally. Publish only through a TLS reverse proxy with a trusted certificate. Forward /community and /voice as WebSocket upgrades and /health as HTTP. Preserve the Origin header. Set an idle timeout above 60 seconds. Public and LAN browser clients require a resolvable host and trusted HTTPS/WSS endpoint. Community voice is server-relayed WebSocket audio. It needs no WebRTC or UDP ports. It starts disabled, and the operator can observe relayed audio. The central service sees registration and presence, while gameplay and voice travel directly to the host.

## Match settings and browser access

Set map to the starting map and rotation to an ordered array of unique IDs including that map. Omit rotation to repeat one map. Set roundBreakSeconds to 5–120 and minPlayers to 2 through capacity. The default ai value "fill" balances odd teams with one bot. With "off" the countdown waits for even player counts and both minimum and capacity must be even. Replacements after mid-match disconnects follow game rules. The rules text is a player notice. Use tag for up to eight uppercase letters, digits or hyphens and color for a six-digit hex accent such as #ad874d. Ask the directory operator to approve custom settings before changing a verified listing.

Create an A or AAAA record pointing at the proxy, allow TCP 80 and 443, and keep 8190 private. A minimal Caddyfile for the example endpoint is

```
games.example.org {
  @game path /community /voice /health
  reverse_proxy @game 127.0.0.1:8190
  respond 404
}
```

Confirm /health over public HTTPS returns your server ID. Once registration succeeds, open the game, join shared Warcamp and refresh Community battlefields. Choose the server, enter its code if locked, select Join and confirm the destination. Use Favorite or Recent to find it again on this browser. Unlocked servers support waiting for a seat. Account tokens stay on the official connection. Community matches never grant official progression. If a listing disappears check the operator key, system clock, endpoint, rule approval and HTTPS connectivity to the directory. With no successful heartbeat for 24 seconds the host shuts down. Restart it after correcting the issue.

## Administration

Read opaque subject IDs from the joined logs. The optional roles dictionary in host.json maps a subject ID to owner, admin or moderator. The local console outranks them. Send one JSON line per command on stdin. A role-bearing game connection can send the same fields with t set to admin. A moderator can silence voice, remove, ban or unban a lower-ranked subject and announce a message. Administrators can also restart. Map changes require an empty room, a new instance ID and fresh registration. A ban duration is in minutes. Zero lasts until explicitly removed. Set moderationFile in host.json to a writable SQLite path outside the web root, for example /data/moderation.sqlite on a persistent Docker volume. This persists bans, voice mutes and the restriction audit log across restarts. Without a file, restrictions last only for this process. Keep this database private. There is no community text chat.

```json
{"action":"announce","value":"Next round starts shortly"}
{"action":"ban","target":"REPLACE_WITH_SUBJECT","value":30}
{"action":"mute","target":"REPLACE_WITH_SUBJECT"}
{"action":"restart"}
{"action":"map","value":"dust"}
```

