#!/bin/bash
# I suoni di carte, dadi e pezzi: "Casino Audio" 1.1 di Kenney (kenney.nl), licenza CC0. Si prendono dal pacchetto npm che li ridistribuisce uguali,
# si tolgono i silenzi, si portano allo stesso volume e a un canale, in MP3 (Safari non legge tutti gli OGG). Uso: bash strumenti/prendi_suoni.sh
set -e; cd "$(dirname "$0")/.."; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd "$T" && npm pack @boardgame-studio/plugin-tabletop-sounds@0.1.0-next.55 --silent > /dev/null && tar xzf ./*.tgz); A="$T/package/assets"; mkdir -p web/suoni; rm -f web/suoni/*.mp3
# nome nuovo = file di Kenney
for c in posa1=card-place-1 posa2=card-place-2 posa3=card-place-4 pesca1=card-slide-1 pesca2=card-slide-2 pesca3=card-slide-4 pesca4=card-slide-6 mescola=card-shuffle ventaglio=card-fan-1 spinta=card-shove-3 scuoti1=dice-shake-1 scuoti2=dice-shake-3 tanti1=dice-throw-1 tanti2=dice-throw-2 tanti3=dice-throw-3 uno1=die-throw-1 uno2=die-throw-2 uno3=die-throw-4 pezzo1=chip-lay-1 pezzo2=chip-lay-2 pezzo3=chip-lay-3 segna1=chips-collide-1 segna2=chips-collide-4 pila=chips-stack-1 gira=chips-handle-3; do
  n=${c%%=*}; f=${c#*=}; ffmpeg -v error -y -i "$A/$f.ogg" -af "silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.004,areverse,silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.03,areverse,loudnorm=I=-19:TP=-2:LRA=7" -ac 1 -ar 44100 -b:a 80k "web/suoni/$n.mp3"; done
ls -la web/suoni | awk '{s+=$5} END {print NR-3 " suoni, " s/1024 " KB"}'
