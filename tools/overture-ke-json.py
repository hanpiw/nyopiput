"""Mengubah potongan Overture Maps (parquet) menjadi JSON bergaya Overpass untuk build-map.mjs. <folder> <hasil.json>
Jalan, air, taman, pohon, dan tempat hanya dari OpenStreetMap. Bangunan juga memakai Google Open Buildings dan Microsoft ML Buildings."""
import sys, json, shapely, pyarrow.parquet as pq
src, dst = sys.argv[1:3]; out = []
rows = lambda n: pq.read_table(f'{src}/{n}.parquet').to_pylist()
osm = lambda r: all(s['dataset'] == 'OpenStreetMap' for s in r['sources'])
name = lambda r: (r.get('names') or {}).get('primary')
pts = lambda c: [{'lat': round(y, 7), 'lon': round(x, 7)} for x, y, *_ in c]
def put(tags, line, **k): out.append({'type': 'way', 'id': len(out), 'tags': {a: b for a, b in tags.items() if b}, 'geometry': pts(line), **k})
def polys(r):
    g = shapely.from_wkb(r['geometry']); return [p.exterior.coords for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def lines(r):
    g = shapely.from_wkb(r['geometry']); return [p.coords for p in getattr(g, 'geoms', [g]) if p.geom_type == 'LineString']
def place(r, n=None): c = shapely.from_wkb(r['geometry']).centroid; out.append({'type': 'node', 'id': len(out), 'lat': c.y, 'lon': c.x, 'tags': {'name': n or name(r), 'tempat': 'ya'}})
for r in rows('segment'):
    if not osm(r): continue
    if r['subtype'] == 'rail':
        for l in lines(r): put({'railway': 'rail'}, l)
        continue
    kind = {'steps': 'footway', 'cycleway': 'path'}.get(r['class'], r['class']) + ('_link' if r['subclass'] == 'link' else ''); one = None
    for a in r['access_restrictions'] or []:
        w = a.get('when') or {}
        if a['access_type'] == 'denied' and w.get('heading') and not any(w.get(k) for k in ('during', 'mode', 'using', 'recognized', 'vehicle')): one = 'yes' if w['heading'] == 'backward' else '-1'
    W = r['width_rules'] or []; span = [((w['between'] or [0, 1])[1] - (w['between'] or [0, 1])[0], w['value']) for w in W]; tot = sum(s for s, _ in span)
    for l in lines(r): put({'highway': kind, 'name': name(r), 'oneway': one, 'width': str(round(sum(s * v for s, v in span) / tot, 1)) if tot > .5 else None}, l)
BIG = {'hospital', 'university', 'hotel', 'train_station', 'museum', 'library', 'stadium', 'government', 'palace'}
for r in rows('building'):
    for l in polys(r): put({'building': 'roof' if r['class'] == 'roof' else 'yes', 'height': str(r['height']) if r['height'] else None, 'building:levels': str(r['num_floors']) if r['num_floors'] else None}, l)
    if name(r) and (r['class'] in BIG or name(r) in ('Botani Square', 'Istana Bogor')): place(r)
for r in rows('water'):
    for l in polys(r): put({'natural': 'water'}, l)
    for l in lines(r):
        if r['class'] in ('river', 'canal', 'stream'): put({'waterway': r['class']}, l)
PARK = {'park', 'garden', 'orchard', 'cemetery'}; GRASS = {'grass', 'pitch', 'farmland', 'meadow', 'recreation_ground', 'greenfield', 'golf_course', 'playground', 'village_green'}
for r in rows('land_use'):
    for l in polys(r) if r['class'] in PARK | GRASS else []: put({'leisure': 'park'} if r['class'] in PARK else {'landuse': 'grass'}, l)
    if name(r) and r['class'] in ('park', 'university', 'hospital', 'railway'): place(r)
for r in rows('land'):
    if r['class'] == 'tree': c = shapely.from_wkb(r['geometry']).centroid; out.append({'type': 'node', 'id': len(out), 'lat': c.y, 'lon': c.x, 'tags': {'natural': 'tree'}})
    elif r['subtype'] == 'forest':
        for l in polys(r): put({'natural': 'wood'}, l)
for r in rows('infrastructure'):
    t = dict(r['source_tags'] or [])
    if r['class'] in ('traffic_signals', 'crossing') and t.get('crossing') != 'unmarked': c = shapely.from_wkb(r['geometry']).centroid; out.append({'type': 'node', 'id': len(out), 'lat': c.y, 'lon': c.x, 'tags': {'highway': 'traffic_signals' if t.get('highway') == 'traffic_signals' else 'crossing'}})
    if name(r) and (r['class'] in ('bus_station', 'railway_station') or 'historic' in t or 'tourism' in t): place(r)
json.dump({'elements': out, 'osm3s': {'timestamp_osm_base': 'Overture Maps 2026-12-16'}}, open(dst, 'w')); print(len(out), 'elemen')
