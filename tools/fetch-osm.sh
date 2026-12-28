#!/bin/sh
# Mengunduh data OSM se-Jawa dari Geofabrik lalu memotong wilayah game.
set -e
cd "$(dirname "$0")/.."
[ -f raw/java.osm.pbf ] || { curl -sSL --fail --retry 3 -o raw/java.part https://download.geofabrik.de/asia/indonesia/java-latest.osm.pbf; mv raw/java.part raw/java.osm.pbf; }
osmium extract -b 106.791,-6.626,106.825,-6.590 -s smart --overwrite -o raw/bogor.osm.pbf raw/java.osm.pbf
python3 tools/osm-to-json.py raw/bogor.osm.pbf raw/bogor.json
