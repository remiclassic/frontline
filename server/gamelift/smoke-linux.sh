#!/bin/sh
# For a disposable, network-isolated AL2023 container only.
set -eu
cd /local/game
./node -e 'if(process.platform!=="linux"||process.arch!=="x64") process.exit(1)'
./node --check index.mjs
./node --input-type=module -e "await import('./generated/field.mjs');await import('./fleet.mjs');await import('./cloudflare.mjs');await import('./peers.mjs')"
if ./frontline-lifecycle 9999 qa 2>/tmp/negative; then exit 1; fi
grep 'invalid port' /tmp/negative
export TEST_ORIGINS=http://localhost BIND_HOST=127.0.0.1 PORT=7400
./node index.mjs &
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' EXIT
./node --input-type=module -e '
for(let n=0;n<120;n++){
 const result=await fetch("http://127.0.0.1:7400/health").then(r=>r.json()).catch(()=>null);
 if(result?.ok&&result.roomCap===8&&result.protocol===1){console.log("Linux health OK");process.exit(0)}
 await new Promise(r=>setTimeout(r,250))
}
process.exit(1)'
kill -TERM "$pid"
wait "$pid"
trap - EXIT

