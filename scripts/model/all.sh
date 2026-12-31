#!/bin/sh
# Rebuilds the whole model: sh scripts/model/all.sh [samples]   (about 12 minutes on 4 cores)
set -e
cd "$(dirname "$0")"
PY=${BLENDER_PYTHON:-/opt/blender-venv/bin/python}
N=${1:-96}
python3 pack.py yoma detail
$PY build.py model
$PY build.py bake day "$N"
$PY build.py bake night "$N"
$PY build.py ao 64
$PY build.py export
python3 pack.py light ao
node compress.mjs "${TOWN_WORK:-/mnt/project-files/near-future/blender/}town-raw.glb" ../../site/workshop/model/town.glb
