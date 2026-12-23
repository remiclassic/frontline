#!/bin/sh
set -eu
cd /local/game
export PATH="/local/game:$PATH"
exec ./frontline-lifecycle "$@"

