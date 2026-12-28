"""Mengubah berkas .osm atau .osm.pbf menjadi JSON bergaya Overpass (out geom)."""
import json, sys, osmium
src, dst = sys.argv[1:3]
KEYS = {"highway", "building", "waterway", "natural", "leisure", "landuse", "railway", "tourism", "historic", "shop", "amenity"}
nodes, ways, out, need = {}, {}, [], []
for o in osmium.FileProcessor(src):
    tags = {t.k: t.v for t in o.tags}
    keep = bool(KEYS & tags.keys())
    if o.is_node():
        nodes[o.id] = (round(o.lat, 7), round(o.lon, 7))
        if keep and "name" in tags:
            out.append({"type": "node", "id": o.id, "lat": o.lat, "lon": o.lon, "tags": tags})
    elif o.is_way():
        g = [{"lat": nodes[n.ref][0], "lon": nodes[n.ref][1]} for n in o.nodes if n.ref in nodes]
        ways[o.id] = g
        if keep and len(g) > 1:
            out.append({"type": "way", "id": o.id, "tags": tags, "geometry": g})
    elif o.is_relation() and keep and tags.get("type") == "multipolygon":
        need.append((o.id, tags, [(m.ref, m.role) for m in o.members if m.type == "w"]))
for i, tags, mem in need:
    m = [{"type": "way", "role": r, "geometry": ways[w]} for w, r in mem if w in ways]
    if m:
        out.append({"type": "relation", "id": i, "tags": tags, "members": m})
for e in out:
    g = e.get("geometry") or [p for m in e.get("members", []) for p in m["geometry"]]
    if g:
        la, lo = [p["lat"] for p in g], [p["lon"] for p in g]
        e["bounds"] = {"minlat": min(la), "maxlat": max(la), "minlon": min(lo), "maxlon": max(lo)}
json.dump({"elements": out}, open(dst, "w"))
print(len(out), "elemen")
