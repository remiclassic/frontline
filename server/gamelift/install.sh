#!/bin/sh
set -eu
cd /local/game
for file in node frontline-lifecycle start.sh; do
  if [ ! -x "$file" ]; then
    chmod 755 "$file" || sudo -n chmod 755 "/local/game/$file"
  fi
done
./node --check index.mjs

