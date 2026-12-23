# SESSION HANDOFF

Use git log codex/multiplayer-marathon. The initial source checkpoint is 9359a6e. Do not reset the working tree. Rebuild with node server/live/build.mjs before server tests. Run npm.cmd run typecheck, then client and worker tests. Never put QA fixtures in the Pages build.


The latest version is Fly v53 and Pages 712b79e. For the evidence and rollout limits read OVERNIGHT_REPORT.md first. The four new short probes passed. All 12 traffic reservations are used. Keep the public cap at eight. For a repeat QA check use the existing isolated QA accounts, the matching local tmp/release54 bundle, and tools/hosted-multiplayer.mjs. Keep credentials out of logs and command histories.

## Earlier handoffs

Former checkpoint ae5fc58. Check tmp/last-server20.log and tmp/final-client20.log. TypeScript and isolated production compilation passed. Restart the test preview to load latest server changes before human verification. Do not include test identities in release artifacts.


Fly v51 deployed with local Docker to the same machine 8d991d9b0d04d8. Health passed with two workers, eight seats, protocol 1 and voice/pose 2. Two Chrome contexts opened the hosted game and voice sockets and were rejected without valid credentials. No authenticated hosted gameplay verified for this revision. GitHub Pages remains on aee33df. The tested client candidate is tmp/release51-final. No changes to billing plans, machine count, paid builders or real purchases. Existing hosting and bandwidth rates still apply.


December 17 — Current Pages 3475773 and Fly v52 passed public QA. Keep eight public. Run node tools/review-capacity.mjs against the recorded trials before comparing future measurements. See OVERNIGHT_REPORT.md for rollback and verification details.
