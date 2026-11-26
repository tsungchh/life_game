"""
從 OpenStreetMap (Overpass API) 下載 Williamsburg 圖資，轉成遊戲用的 map_data.js。

用法:
    python tools/fetch_osm.py           # 有快取就用快取
    python tools/fetch_osm.py --refresh # 重新下載

輸出座標單位是公尺，地圖已旋轉成 Lorimer St 垂直、北方朝上。
圖資 © OpenStreetMap contributors (ODbL)。
"""
import json, math, os, sys, time, urllib.parse, urllib.request
from itertools import combinations

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'osm_raw.json')
OUT = os.path.join(HERE, '..', 'map_data.js')
SCENES_OUT = os.path.join(HERE, '..', 'scenes_data.js')
POI = os.path.join(HERE, 'osm_poi.json')
sys.path.insert(0, HERE)

# 下載範圍比遊戲範圍大一點，旋轉後再裁切
BBOX = (40.7040, -73.9620, 40.7260, -73.9380)  # south, west, north, east
LAT0, LON0 = 40.7141, -73.9503                  # Lorimer St / Metropolitan Ave 附近

QUERY = f"""
[out:json][timeout:90];
(
  way["highway"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["building"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["leisure"~"^(park|playground|garden|pitch|dog_park)$"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  relation["leisure"="park"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  way["landuse"~"^(grass|recreation_ground)$"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
  node["railway"="subway_entrance"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
);
out geom;
"""

ROAD_W = {  # 車道寬度 (m)
    'primary': 15, 'secondary': 14, 'tertiary': 12, 'residential': 10, 'unclassified': 10,
    'living_street': 8, 'pedestrian': 8, 'service': 5,
}
PATH_TYPES = {'footway', 'path', 'cycleway'}


def fetch():
    if os.path.exists(RAW) and '--refresh' not in sys.argv:
        return json.load(open(RAW, encoding='utf-8'))
    print('Downloading from Overpass API...')
    data = urllib.parse.urlencode({'data': QUERY}).encode()
    mirrors = ['https://overpass-api.de/api/interpreter',
               'https://overpass.private.coffee/api/interpreter',
               'https://overpass.kumi.systems/api/interpreter']
    raw = None
    wait = 15
    for attempt in range(7):  # 伺服器滿載時用指數退避重試
        for url in mirrors:
            try:
                req = urllib.request.Request(url, data=data, headers={'User-Agent': 'life-game-map-builder/1.0',
                                                                        'Accept': 'application/json'})
                with urllib.request.urlopen(req, timeout=180) as r:
                    raw = json.load(r)
                break
            except Exception as ex:  # 換下一個鏡像
                print(f'  {url} failed: {ex}', flush=True)
        if raw is not None:
            break
        print(f'  retry in {wait}s...', flush=True)
        time.sleep(wait)
        wait *= 2
    if raw is None:
        sys.exit('所有 Overpass 伺服器都失敗，請稍後再試')
    json.dump(raw, open(RAW, 'w', encoding='utf-8'))
    return raw


def proj(lat, lon):
    x = (lon - LON0) * math.cos(math.radians(LAT0)) * 111320
    y = -(lat - LAT0) * 110540
    return x, y


def short(name):
    if not name:
        return name
    return (name.replace(' Street', ' St').replace(' Avenue', ' Ave').replace(' Place', ' Pl')
                .replace(' Boulevard', ' Blvd').replace(' Road', ' Rd'))


def join_rings(segs):
    """把 multipolygon 的 outer 線段接成封閉環。"""
    segs = [list(s) for s in segs if len(s) > 1]
    rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]: ring += s[1:]
                elif s[-1] == ring[-1]: ring += s[::-1][1:]
                elif s[-1] == ring[0]: ring = s[:-1] + ring
                elif s[0] == ring[0]: ring = s[::-1][:-1] + ring
                else: continue
                segs.pop(i); changed = True; break
        rings.append(ring)
    return rings


def main():
    raw = fetch()
    els = raw['elements']
    print(f'{len(els)} OSM elements')

    roads, paths, buildings, parks, entrances = [], [], [], [], []
    for e in els:
        tags = e.get('tags', {})
        if e['type'] == 'node':
            entrances.append({'name': tags.get('name', ''), 'p': proj(e['lat'], e['lon'])})
            continue
        if e['type'] == 'relation':
            outers = [[(g['lat'], g['lon']) for g in m['geometry']]
                      for m in e.get('members', []) if m.get('role') == 'outer' and 'geometry' in m]
            for ring in join_rings(outers):
                parks.append({'name': tags.get('name', ''), 'pts': [proj(*p) for p in ring]})
            continue
        pts = [proj(g['lat'], g['lon']) for g in e.get('geometry', [])]
        if len(pts) < 2:
            continue
        hw = tags.get('highway')
        if hw in ROAD_W:
            roads.append({'name': short(tags.get('name', '')), 'type': hw, 'w': ROAD_W[hw], 'pts': pts})
        elif hw in PATH_TYPES and tags.get('footway') not in ('sidewalk', 'crossing') and tags.get('footway') != 'traffic_island':
            paths.append({'pts': pts})
        elif 'building' in tags:
            # 地底建築（地鐵站）和遮雨棚不算擋路的建築
            if tags.get('location') == 'underground' or tags.get('layer', '0').startswith('-') or tags['building'] == 'roof':
                continue
            try:
                h = float(str(tags.get('height', '0')).split()[0])
            except ValueError:
                h = 0
            buildings.append({'pts': pts, 'name': tags.get('name', ''), 'lv': tags.get('building:levels', ''),
                              'h': round(h, 1), 'kind': tags.get('amenity') or tags.get('building')})
        elif 'leisure' in tags or 'landuse' in tags:
            parks.append({'name': tags.get('name', ''), 'pts': pts})

    # --- 旋轉：讓 Lorimer St 垂直 ---
    lor = [p for r in roads if r['name'] == 'Lorimer St' for p in r['pts']]
    mx = sum(p[0] for p in lor) / len(lor); my = sum(p[1] for p in lor) / len(lor)
    sxx = sum((p[0] - mx) ** 2 for p in lor); syy = sum((p[1] - my) ** 2 for p in lor)
    sxy = sum((p[0] - mx) * (p[1] - my) for p in lor)
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy)       # 主方向
    rot = math.pi / 2 - ang                            # 轉到垂直
    if math.cos(rot) < 0: rot += math.pi               # 保持北方朝上
    ca, sa = math.cos(rot), math.sin(rot)
    print(f'Lorimer bearing correction: {math.degrees(rot):.1f} deg')

    def R(p):
        return (p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca)
    for coll in (roads, paths, buildings, parks):
        for f in coll: f['pts'] = [R(p) for p in f['pts']]
    for en in entrances: en['p'] = R(en['p'])

    # --- 路口：共用節點的具名道路 ---
    pts_by_name = {}
    for r in roads:
        if r['name'] and r['type'] != 'service':
            pts_by_name.setdefault(r['name'], set()).update((round(p[0], 2), round(p[1], 2)) for p in r['pts'])
    inter = {}
    for a, b in combinations(sorted(pts_by_name), 2):
        common = pts_by_name[a] & pts_by_name[b]
        if common:
            cx = sum(p[0] for p in common) / len(common); cy = sum(p[1] for p in common) / len(common)
            inter[f'{a}|{b}'] = (cx, cy)

    def X(a, b):
        return inter.get(f'{min(a, b)}|{max(a, b)}')

    need = {'top': X('Bayard St', 'Lorimer St'), 'bottom': X('Grand St', 'Lorimer St'),
            'left': X('Metropolitan Ave', 'Union Ave'), 'right': X('Graham Ave', 'Metropolitan Ave')}
    print('anchors:', {k: (round(v[0]), round(v[1])) if v else None for k, v in need.items()})
    missing = [k for k, v in need.items() if v is None]
    if missing:
        sys.exit(f'找不到路口: {missing}')
    x0 = need['left'][0] - 260; x1 = need['right'][0] + 140
    y0 = need['top'][1] - 300;  y1 = need['bottom'][1] + 220

    def inside(pts, m=40):
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        return max(xs) > x0 - m and min(xs) < x1 + m and max(ys) > y0 - m and min(ys) < y1 + m

    def T(pts):
        return [[round(p[0] - x0, 1), round(p[1] - y0, 1)] for p in pts]

    out = {
        'attribution': '© OpenStreetMap contributors',
        'width': round(x1 - x0), 'height': round(y1 - y0),
        'roads': [{**r, 'pts': T(r['pts'])} for r in roads if inside(r['pts'])],
        'paths': [{'pts': T(p['pts'])} for p in paths if inside(p['pts'])],
        'buildings': [{**b, 'pts': T(b['pts'])} for b in buildings if inside(b['pts'])],
        'parks': [{**p, 'pts': T(p['pts'])} for p in parks if inside(p['pts'])],
        'entrances': [{'name': e['name'], 'p': T([e['p']])[0]} for e in entrances if inside([e['p']])],
        'intersections': {k: T([v])[0] for k, v in inter.items() if inside([v], 0)},
    }
    for k in ('roads', 'paths', 'buildings', 'parks', 'entrances', 'intersections'):
        print(f'  {k}: {len(out[k])}')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 由 tools/fetch_osm.py 產生，請勿手動修改。圖資 © OpenStreetMap contributors (ODbL)\n')
        f.write('window.MAP_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'wrote {OUT} ({os.path.getsize(OUT) // 1024} KB), {out["width"]} x {out["height"]} m')

    # --- 店家名稱（選用）---
    pois = []
    if os.path.exists(POI):
        for e in json.load(open(POI, encoding='utf-8'))['elements']:
            tags = e.get('tags', {})
            lat, lon = (e['lat'], e['lon']) if 'lat' in e else (e['center']['lat'], e['center']['lon'])
            p = T([R(proj(lat, lon))])[0]
            kind = tags.get('shop') or tags.get('amenity') or tags.get('craft') or tags.get('office') or ''
            pois.append({'name': tags['name'], 'kind': kind, 'p': p})
        print(f'  pois: {len(pois)}')
    else:
        print('  (no osm_poi.json — run tools/fetch_poi.py for shop names)')

    # --- 側面街景場景 ---
    import scenes
    sc = scenes.build(out, pois)
    with open(SCENES_OUT, 'w', encoding='utf-8') as f:
        f.write('// 由 tools/fetch_osm.py 產生：每段街區兩側的沿街建築。圖資 © OpenStreetMap contributors (ODbL)\n')
        f.write('window.SCENES = ' + json.dumps(sc, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'wrote {SCENES_OUT} ({os.path.getsize(SCENES_OUT) // 1024} KB), {len(sc)} scenes')


if __name__ == '__main__':
    main()
