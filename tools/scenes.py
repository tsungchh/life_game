"""
把 OSM 街道 / 建築轉成「側面街景」場景。

每個場景 = 一段街區（兩個路口之間）的其中一側。站在馬路上，面向那一側的建築。
畫面 x 座標（公尺）由左到右；每棟沿街建築記錄它在畫面上的 [x0, x1] 和高度。

座標系：與 map_data.js 相同（公尺，y 往南為正，Lorimer St 垂直）。
"""
import math

SIDEWALK = 3.5
CAR = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street'}
RES = 0.5          # 臨街寬度的取樣解析度 (m)
MIN_BLOCK = 25     # 太短的街區不做成場景


def join_chains(segs):
    segs = [list(map(tuple, s)) for s in segs]
    chains = []
    while segs:
        c = segs.pop(0)
        changed = True
        while changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == c[-1]: c += s[1:]
                elif s[-1] == c[-1]: c += s[::-1][1:]
                elif s[-1] == c[0]: c = s[:-1] + c
                elif s[0] == c[0]: c = s[::-1][:-1] + c
                else: continue
                segs.pop(i); changed = True; break
        chains.append(c)
    return chains


class Chain:
    def __init__(self, name, pts, w):
        dx, dy = pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1]
        if (abs(dx) >= abs(dy) and dx < 0) or (abs(dy) > abs(dx) and dy < 0):
            pts = pts[::-1]                      # 統一方向：往東或往南
        self.name, self.pts, self.w = name, pts, w
        self.cum = [0.0]
        for i in range(1, len(pts)):
            self.cum.append(self.cum[-1] + math.dist(pts[i - 1], pts[i]))
        self.len = self.cum[-1]

    def at(self, s):
        s = max(0, min(self.len, s))
        for i in range(1, len(self.pts)):
            if self.cum[i] >= s or i == len(self.pts) - 1:
                seg = (self.cum[i] - self.cum[i - 1]) or 1
                k = (s - self.cum[i - 1]) / seg
                (x1, y1), (x2, y2) = self.pts[i - 1], self.pts[i]
                return (x1 + (x2 - x1) * k, y1 + (y2 - y1) * k), ((x2 - x1) / seg, (y2 - y1) / seg)

    def project(self, p, s_lo, s_hi):
        """回傳 (s, d)：沿線距離與帶號側向距離（左側為正）。只看 [s_lo, s_hi] 附近的線段。"""
        best = None
        for i in range(1, len(self.pts)):
            if self.cum[i] < s_lo - 30 or self.cum[i - 1] > s_hi + 30:
                continue
            (x1, y1), (x2, y2) = self.pts[i - 1], self.pts[i]
            dx, dy = x2 - x1, y2 - y1
            l2 = dx * dx + dy * dy or 1
            t = max(0, min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / l2))
            qx, qy = x1 + t * dx, y1 + t * dy
            dist = math.hypot(p[0] - qx, p[1] - qy)
            if best is None or dist < best[0]:
                l = math.sqrt(l2)
                # 左法向量 n = (dy, -dx)/l （東向道路 → 指向北）
                d = ((p[0] - x1) * dy - (p[1] - y1) * dx) / l
                s = self.cum[i - 1] + t * l
                if t in (0, 1):  # 端點外的點：延伸方向
                    s = self.cum[i - 1] + ((p[0] - x1) * dx + (p[1] - y1) * dy) / l
                best = (dist, s, d)
        return (best[1], best[2]) if best else (None, None)


def in_poly(x, y, pts):
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]; xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-9) + xi:
            inside = not inside
        j = i
    return inside


def compass(fx, fy):
    a = math.degrees(math.atan2(fx, -fy)) % 360   # 0 = 北
    return 'NESW'[int((a + 45) // 90) % 4]


def build(data, pois):
    roads = [r for r in data['roads'] if r['type'] in CAR and r['name']]
    width_of = {}
    for r in roads:
        width_of[r['name']] = max(width_of.get(r['name'], 0), r['w'])
    W, H = data['width'], data['height']

    # 道路鏈
    chains = []
    for name in sorted({r['name'] for r in roads}):
        for c in join_chains([r['pts'] for r in roads if r['name'] == name]):
            ch = Chain(name, c, width_of[name])
            if ch.len > 40:
                chains.append(ch)

    # 節點 → 經過的街名
    node_streets = {}
    for ch in chains:
        for p in ch.pts:
            node_streets.setdefault(p, set()).add(ch.name)

    # 每條鏈上的路口
    for ch in chains:
        raw = []
        for i, p in enumerate(ch.pts):
            others = node_streets.get(p, set()) - {ch.name}
            for o in others:
                raw.append((ch.cum[i], o))
        raw.sort()
        merged = []   # [s, [names]]
        for s, o in raw:
            if merged and s - merged[-1][0] < 8:
                if o not in merged[-1][1]:
                    merged[-1][1].append(o)
            else:
                merged.append([s, [o]])
        ch.inters = merged

    # 建築預處理
    blds = []
    for b in data['buildings']:
        xs = [p[0] for p in b['pts']]; ys = [p[1] for p in b['pts']]
        h = b.get('h') or 0
        if not h and b.get('lv'):
            try: h = float(b['lv']) * 3.2
            except ValueError: h = 0
        blds.append({'pts': b['pts'], 'cx': sum(xs) / len(xs), 'cy': sum(ys) / len(ys),
                     'bb': (min(xs), min(ys), max(xs), max(ys)), 'h': h,
                     'kind': b.get('kind') or '', 'name': b.get('name') or ''})
    # POI → 建築
    for poi in pois:
        px, py = poi['p']
        best, bd = None, 12
        for b in blds:
            if b['bb'][0] - 12 < px < b['bb'][2] + 12 and b['bb'][1] - 12 < py < b['bb'][3] + 12:
                if in_poly(px, py, b['pts']):
                    best, bd = b, 0; break
                d = math.hypot(b['cx'] - px, b['cy'] - py)
                if d < bd:
                    best, bd = b, d
        if best is not None and not best.get('poi'):
            best['poi'] = poi

    parks = [p['pts'] for p in data['parks'] if len(p['pts']) > 2]

    def in_park(x, y):
        return any(in_poly(x, y, pts) for pts in parks)

    # 場景
    scenes, key = [], {}
    for ci, ch in enumerate(chains):
        for k in range(len(ch.inters) - 1):
            (sa, na), (sb, nb) = ch.inters[k], ch.inters[k + 1]
            if sb - sa < MIN_BLOCK:
                continue
            pa, _ = ch.at(sa); pb, _ = ch.at(sb)
            if not (0 <= pa[0] <= W and 0 <= pa[1] <= H and 0 <= pb[0] <= W and 0 <= pb[1] <= H):
                continue
            hw = ch.w / 2
            cutA = max(width_of.get(n, 10) for n in na) / 2 + SIDEWALK
            cutB = max(width_of.get(n, 10) for n in nb) / 2 + SIDEWALK
            dx, dy = pb[0] - pa[0], pb[1] - pa[1]
            dl = math.hypot(dx, dy) or 1
            dx, dy = dx / dl, dy / dl
            nx, ny = dy, -dx
            bx0, by0 = min(pa[0], pb[0]) - 45, min(pa[1], pb[1]) - 45
            bx1, by1 = max(pa[0], pb[0]) + 45, max(pa[1], pb[1]) + 45
            cand = [b for b in blds if bx0 < b['cx'] < bx1 and by0 < b['cy'] < by1]
            proj = []
            for b in cand:
                sd = [ch.project(p, sa, sb) for p in b['pts']]
                if any(s is None for s, _ in sd):
                    continue
                proj.append((b, [s for s, _ in sd], [d for _, d in sd]))

            for side in (1, -1):
                n_cells = int((sb - sa) / RES)
                owner = [None] * n_cells
                fronting = []
                for b, ss, ds in proj:
                    if not all(d * side > 0 for d in ds):
                        continue
                    mind = min(abs(d) for d in ds)
                    if mind > hw + SIDEWALK + 6:
                        continue
                    fronting.append((mind, b, min(ss), max(ss)))
                fronting.sort(key=lambda t: t[0])
                for _, b, s0, s1 in fronting:
                    i0 = max(int((max(s0, sa + cutA) - sa) / RES), 0)
                    i1 = min(int((min(s1, sb - cutB) - sa) / RES), n_cells)
                    for i in range(i0, i1):
                        if owner[i] is None:
                            owner[i] = b
                ia, ib = int(cutA / RES), n_cells - int(cutB / RES)
                runs = []
                i = ia
                while i < ib:
                    j = i
                    while j < ib and owner[j] is owner[i]:
                        j += 1
                    runs.append([owner[i], sa + i * RES, sa + j * RES])
                    i = j
                # 太窄的空隙併入前一棟
                cleaned = []
                for r in runs:
                    if r[0] is None and r[2] - r[1] < 1.5 and cleaned:
                        cleaned[-1][2] = r[2]
                    elif cleaned and r[0] is not None and cleaned[-1][0] is r[0]:
                        cleaned[-1][2] = r[2]
                    else:
                        cleaned.append(r)

                fx, fy = nx * side, ny * side                 # 面向
                rx, ry = -fy, fx                              # 畫面右方
                left_is_a = (rx * dx + ry * dy) > 0
                L = sb - sa

                def to_x(s):
                    return round(s - sa if left_is_a else sb - s, 1)

                fronts = []
                for b, s0, s1 in cleaned:
                    x0, x1 = sorted((to_x(s0), to_x(s1)))
                    if b is None:
                        (mx, my), _ = ch.at((s0 + s1) / 2)
                        off = hw + SIDEWALK + 12
                        kind = 'park' if in_park(mx + nx * side * off, my + ny * side * off) else 'yard'
                        fronts.append({'x0': x0, 'x1': x1, 'gap': kind})
                    else:
                        f = {'x0': x0, 'x1': x1, 'h': round(b['h'], 1), 'k': b['kind']}
                        nm = (b.get('poi') or {}).get('name') or b['name']
                        if nm: f['n'] = nm
                        if b.get('poi'): f['p'] = b['poi']['kind']
                        fronts.append(f)
                fronts.sort(key=lambda f: f['x0'])

                # 世界座標取樣（人行道上），給小地圖用
                wp = []
                steps = max(2, int(L / 10))
                for t in range(steps + 1):
                    s = sa + L * t / steps
                    (px, py), (tx, ty) = ch.at(s)
                    off = hw + 2
                    wp.append([to_x(s), round(px + ty * off * side, 1), round(py - tx * off * side, 1)])
                wp.sort()

                sid = len(scenes)
                key[(ci, k, side)] = sid
                scenes.append({
                    'id': sid, 'street': ch.name, 'w': ch.w, 'len': round(L, 1),
                    'face': compass(fx, fy),
                    'left': nb if not left_is_a else na, 'right': na if not left_is_a else nb,
                    'leftW': (cutB if not left_is_a else cutA) - SIDEWALK,
                    'rightW': (cutA if not left_is_a else cutB) - SIDEWALK,
                    'fronts': fronts, 'wp': wp,
                    '_c': ci, '_k': k, '_side': side, '_left_is_a': left_is_a,
                    '_f': (fx, fy), '_pa': pa, '_pb': pb,
                })

    # 連通：直走 / 轉彎 / 過馬路
    def end_info(sc, which):
        """which = 'left'|'right' → (路口座標, 該端是 A 還是 B)"""
        is_a = (which == 'left') == sc['_left_is_a']
        return (sc['_pa'] if is_a else sc['_pb']), is_a

    for sc in scenes:
        ci, k, side = sc['_c'], sc['_k'], sc['_side']
        nav = {}
        opp = key.get((ci, k, -side))
        if opp is not None:
            nav['cross'] = opp
        fx, fy = sc['_f']
        for which in ('left', 'right'):
            X, is_a = end_info(sc, which)
            nk = k - 1 if is_a else k + 1
            nxt = key.get((ci, nk, side))
            if nxt is not None:
                nav[which] = {'to': nxt, 'at': which == 'left' and 'right' or 'left'}
            # 從路口往目前街區內部的方向
            other = sc['_pb'] if is_a else sc['_pa']
            ux, uy = other[0] - X[0], other[1] - X[1]
            ul = math.hypot(ux, uy) or 1; ux, uy = ux / ul, uy / ul
            for turn, (gx, gy) in (('up', (fx, fy)), ('down', (-fx, -fy))):
                best, bdot = None, 0.6
                for t in scenes:
                    if t['_c'] == ci:
                        continue
                    for tw in ('left', 'right'):
                        TX, t_is_a = end_info(t, tw)
                        if math.dist(TX, X) > 10:
                            continue
                        oth = t['_pb'] if t_is_a else t['_pa']
                        vx, vy = oth[0] - TX[0], oth[1] - TX[1]
                        vl = math.hypot(vx, vy) or 1
                        dot = (vx * gx + vy * gy) / vl
                        if dot <= bdot:
                            continue
                        # 目標街道的哪一側：和目前所在的角落同一側
                        tdx, tdy = t['_pb'][0] - t['_pa'][0], t['_pb'][1] - t['_pa'][1]
                        tl = math.hypot(tdx, tdy) or 1
                        tnx, tny = tdy / tl, -tdx / tl
                        want = 1 if (ux * tnx + uy * tny) > 0 else -1
                        if t['_side'] != want:
                            continue
                        best, bdot = {'to': t['id'], 'at': tw}, dot
                if best:
                    nav[turn + which[0].upper() + which[1:]] = best
        sc['nav'] = nav

    for sc in scenes:
        for kk in [k for k in sc if k.startswith('_')]:
            del sc[kk]
    return scenes
