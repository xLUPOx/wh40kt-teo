#!/bin/bash
# Linux: ./avvia.sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Per giocare serve Node.js 18 o più nuovo: https://nodejs.org/it/download"; echo; exit 1
fi
node server/controlla.mjs && exec node server/server.mjs
