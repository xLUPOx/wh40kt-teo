#!/bin/bash
# Mac: doppio clic. La prima volta il Mac puo' chiedere conferma: clic destro, Apri.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "  Per giocare serve Node.js, gratis: si apre adesso la pagina per scaricarlo."; echo "  Installa la versione LTS, poi apri di nuovo questo file."; echo
  open "https://nodejs.org/it/download" 2>/dev/null; read -r -p "  Premi Invio per chiudere. "; exit 1
fi
node server/controlla.mjs && node server/server.mjs
read -r -p "  Premi Invio per chiudere. "
