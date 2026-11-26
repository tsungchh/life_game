"""下載店家 / 地標名稱（OSM POI），存成 tools/osm_poi.json，給 build 時貼到建築正面當招牌。"""
import json, os, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'osm_poi.json')
S, W, N, E = 40.7040, -73.9620, 40.7260, -73.9380
QUERY = f"""
[out:json][timeout:60];
(
  node["name"]["shop"]({S},{W},{N},{E});
  node["name"]["amenity"]({S},{W},{N},{E});
  node["name"]["craft"]({S},{W},{N},{E});
  node["name"]["office"]({S},{W},{N},{E});
  way["name"]["amenity"="place_of_worship"]({S},{W},{N},{E});
);
out center;
"""
MIRRORS = ['https://overpass-api.de/api/interpreter',
           'https://overpass.private.coffee/api/interpreter',
           'https://overpass.kumi.systems/api/interpreter']

data = urllib.parse.urlencode({'data': QUERY}).encode()
wait = 15
for attempt in range(7):
    for url in MIRRORS:
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': 'life-game-map-builder/1.0',
                                                                    'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = json.load(r)
            json.dump(raw, open(OUT, 'w', encoding='utf-8'))
            print(f'saved {len(raw["elements"])} POIs to {OUT}')
            sys.exit(0)
        except Exception as ex:
            print(f'  {url} failed: {ex}', flush=True)
    print(f'  retry in {wait}s...', flush=True)
    time.sleep(wait)
    wait *= 2
sys.exit('POI download failed')
