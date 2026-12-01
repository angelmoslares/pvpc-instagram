#!/bin/sh
# Genera el reel RPG de un día con el mismo código que usa la publicación diaria:
#   sh pvpc-rpg/build.sh 2026-11-11        → out/2026-11-11_reel.mp4
# Vista previa en el navegador: python -m http.server -d pvpc-rpg, abrir index.html (o ?sheet=1);
# antes: python pvpc-rpg/tools/content.py data/pvpc_<fecha>.csv pvpc-rpg/content.json
set -e
cd "$(dirname "$0")/.."
${PYTHON:-python} -m src.render_rpg ${1:+--fecha "$1"}
