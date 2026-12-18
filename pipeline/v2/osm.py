"""Phase 2.4: read course shapes from OpenStreetMap (pipeline/cache/osm.xml) into UTM 17N GeoJSON.
Run from the repo root:  python3 pipeline/v2/osm.py   ->  pipeline/cache/osm_course.geojson
Keeps features inside Augusta National's boundary (plus a margin for Rae's Creek and the bridges).
Data © OpenStreetMap contributors, ODbL."""
import json, pathlib, xml.etree.ElementTree as ET
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, Point, mapping
from shapely.ops import unary_union, polygonize

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'
utm = Transformer.from_crs('EPSG:4326', 'EPSG:26917', always_xy=True)
KEEP = {'golf': None, 'natural': {'water', 'wood', 'tree', 'tree_row', 'scrub'}, 'waterway': None, 'man_made': {'bridge'}, 'bridge': None, 'leisure': {'golf_course'}, 'landuse': {'grass'}}

def load():
    t = ET.parse(cache / 'osm.xml').getroot(); N = {}
    for n in t.iter('node'):
        x, y = utm.transform(float(n.get('lon')), float(n.get('lat'))); N[n.get('id')] = (x, y, {k.get('k'): k.get('v') for k in n.iter('tag')})
    W = {}
    for w in t.iter('way'):
        W[w.get('id')] = ([N[r.get('ref')][:2] for r in w.iter('nd') if r.get('ref') in N], {k.get('k'): k.get('v') for k in w.iter('tag')})
    R = []
    for r in t.iter('relation'):
        R.append(([(m.get('type'), m.get('ref'), m.get('role')) for m in r.iter('member')], {k.get('k'): k.get('v') for k in r.iter('tag')}, r.get('id')))
    return N, W, R

def wanted(tg): return any(k in tg and (v is None or tg[k] in v) for k, v in KEEP.items())

def main():
    N, W, R = load(); feats = []
    def add(geom, tg, osm_id):
        if geom.is_empty: return
        feats.append({'type': 'Feature', 'geometry': mapping(geom), 'properties': tg | {'osm_id': osm_id}})
    for i, (pts, tg) in W.items():
        if not wanted(tg) or len(pts) < 2: continue
        closed = len(pts) > 3 and pts[0] == pts[-1]
        area = closed and not ('waterway' in tg or tg.get('golf') in ('hole', 'cartpath', 'path') or tg.get('natural') == 'tree_row')
        add(Polygon(pts).buffer(0) if area else LineString(pts), tg, 'w' + i)
    for mem, tg, i in R:  # multipolygons, e.g. fairways mapped with holes in them
        if tg.get('type') != 'multipolygon' or not wanted(tg): continue
        outer = [LineString(W[r][0]) for t, r, role in mem if t == 'way' and r in W and role in ('outer', '') and len(W[r][0]) > 1]
        inner = [LineString(W[r][0]) for t, r, role in mem if t == 'way' and r in W and role == 'inner' and len(W[r][0]) > 1]
        o = unary_union(list(polygonize(unary_union(outer)))); h = unary_union(list(polygonize(unary_union(inner)))) if inner else None
        add(o.difference(h) if h else o, tg, 'r' + i)
    for i, (x, y, tg) in N.items():
        if tg.get('golf') == 'pin' or tg.get('natural') == 'tree': add(Point(x, y), tg, 'n' + i)
    club = [f for f in feats if f['properties'].get('name') == 'Augusta National Golf Club' and f['properties'].get('leisure') == 'golf_course']
    assert club, 'Augusta National boundary not in the OSM extract'
    from shapely.geometry import shape
    edge = shape(club[0]['geometry']).buffer(60)
    keep = [f for f in feats if shape(f['geometry']).intersects(edge) and f['properties'].get('name') != 'Augusta Country Club']
    for f in keep: f['properties']['inside'] = shape(f['geometry']).representative_point().within(shape(club[0]['geometry']))
    json.dump({'type': 'FeatureCollection', 'crs': 'EPSG:26917', 'features': keep}, open(cache / 'osm_course.geojson', 'w'))
    print(len(keep), 'features kept of', len(feats))

if __name__ == '__main__': main()
