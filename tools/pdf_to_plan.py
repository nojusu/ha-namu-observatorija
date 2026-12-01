"""Extract walls, windows, doors and rooms from an ArchiCAD floor-plan PDF (1:100)."""
import json, re, sys, math
import numpy as np, pymupdf as fitz, cv2
from skimage.segmentation import watershed
from scipy import ndimage as ndi
from shapely.geometry import Polygon, MultiPolygon, LineString, Point
from shapely.ops import unary_union

PDF, PAGE = sys.argv[1], 0
PT2CM = 2.54 / 72 * 100            # 1 pt on paper at 1:100 = 3.528 cm
BBOX = (170, 95, 800, 760)         # building drawing area, pt
d = fitz.open(PDF); pg = d[PAGE]; dr = pg.get_drawings()
words = pg.get_text('words')

def pts_of(x):
    out = []
    for it in x['items']:
        if it[0] == 'l': out += [it[1], it[2]]
        elif it[0] == 're': r = it[1]; out += [fitz.Point(r.x0, r.y0), fitz.Point(r.x1, r.y0), fitz.Point(r.x1, r.y1), fitz.Point(r.x0, r.y1)]
        elif it[0] == 'qu': q = it[1]; out += [q.ul, q.ur, q.lr, q.ll]
        elif it[0] == 'c': out += [it[1], it[4]]
    return out
inside = lambda r: r.x0 >= BBOX[0] and r.y0 >= BBOX[1] and r.x1 <= BBOX[2] and r.y1 <= BBOX[3]
from shapely.geometry import box as _box
label_boxes = [_box(w[0] - 2, w[1] - 2, w[2] + 2, w[3] + 2) for w in words if re.fullmatch(r'0\d|1[0-4]|[±\-]0,\d+', w[4])]
word_pts = [((w[0] + w[2]) / 2, (w[1] + w[3]) / 2) for w in words]

# ---- walls: white fills that hold no text
polys = []
for x in dr:
    if x['type'] != 'f' or x['fill'] != (1.0, 1.0, 1.0) or not inside(x['rect']): continue
    p = pts_of(x)
    if len(p) < 3: continue
    P = Polygon([(a.x, a.y) for a in p]).buffer(0)
    if P.is_empty or P.area < 2: continue
    if any(P.contains(Point(*w)) for w in word_pts): continue
    if P.area < 400 and any(P.intersects(b) for b in label_boxes): continue
    polys.append(P)
walls_pt = unary_union([p.buffer(0.15) for p in polys]).buffer(-0.15)

# ---- windows: orange strokes; doors: arcs (curves) of thin black strokes
win_lines = []
for x in dr:
    if x['type'] == 's' and x['color'] and tuple(round(c, 2) for c in x['color']) == (1.0, 0.4, 0.0) and inside(x['rect']):
        for it in x['items']:
            if it[0] == 'l':
                ln = LineString([(it[1].x, it[1].y), (it[2].x, it[2].y)])
                if walls_pt.distance(ln.centroid) < 25 / PT2CM: win_lines.append(ln)
door_arcs = []
door_curves = []
for x in dr:
    if x['type'] == 's' and inside(x['rect']):
        for it in x['items']:
            if it[0] == 'c':
                door_arcs.append((it[1], it[4]))
                a, b = it[1], it[4]
                chord = math.hypot(a.x - b.x, a.y - b.y) * PT2CM
                if 50 < chord < 160 and (walls_pt.distance(Point(a.x, a.y)) * PT2CM < 40 or walls_pt.distance(Point(b.x, b.y)) * PT2CM < 40):
                    door_curves.append([it[1], it[2], it[3], it[4]])

# ---- raster for rooms
S = 2.0  # px per pt
RB = (BBOX[0] - 80, BBOX[1] - 80, BBOX[2] + 80, BBOX[3] + 80)   # padded raster box
W, H = int((RB[2] - RB[0]) * S), int((RB[3] - RB[1]) * S)
mask = np.zeros((H, W), np.uint8)
def to_px(xy): return [(int(round((x - RB[0]) * S)), int(round((y - RB[1]) * S))) for x, y in xy]
geoms = walls_pt.geoms if hasattr(walls_pt, 'geoms') else [walls_pt]
for g in geoms:
    cv2.fillPoly(mask, [np.array(to_px(g.exterior.coords), np.int32)], 1)
    for h in g.interiors: cv2.fillPoly(mask, [np.array(to_px(h.coords), np.int32)], 0)
mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
seg = mask.copy()
for l in win_lines:
    a, b = to_px(l.coords)
    cv2.line(seg, a, b, 1, 2)


LABELS = {}
for w in words:
    t = w[4]
    if re.fullmatch(r'0\d|1[0-3]', t) and BBOX[0] < w[0] < BBOX[2] and BBOX[1] < w[1] < BBOX[3]:
        LABELS[t] = ((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)
names = {}
rows = {}
for w in words:
    if w[0] > 1050 and w[1] < 300:
        rows.setdefault(round(w[1]), []).append(w)
for _, ws in sorted(rows.items()):
    ws.sort(key=lambda w: w[0]); t = [w[4] for w in ws]
    if len(t) >= 3 and re.fullmatch(r'\d\d', t[0]) and re.fullmatch(r'\d+,\d\d', t[-1]):
        names[t[0]] = (' '.join(t[1:-1]), float(t[-1].replace(',', '.')))

order = sorted(LABELS)
for k in order:
    x, y = to_px([LABELS[k]])[0]
    cv2.circle(seg, (x, y), 14, 0, -1)
free = seg == 0
dist = ndi.distance_transform_edt(free)
k = int(float(__import__('os').environ.get('CLOSE_CM', 350)) / PT2CM * S)
foot = cv2.morphologyEx(seg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
foot = ndi.binary_fill_holes(foot)
markers = np.zeros_like(mask, np.int32)
for i, kk in enumerate(order, 1):
    x, y = to_px([LABELS[kk]])[0]
    cv2.circle(markers, (x, y), 4, i, -1)
out_seed = (~foot) & free
for kk in order:
    x, y = to_px([LABELS[kk]])[0]
    cv2.circle(out_seed.view(np.uint8), (x, y), 40, 0, -1)
markers[out_seed & (markers == 0)] = len(order) + 1
print('labels outside footprint:', [kk for kk in order if not foot[to_px([LABELS[kk]])[0][1], to_px([LABELS[kk]])[0][0]]])
cv2.imwrite('foot.png', foot.astype(np.uint8) * 255)
T = 60 / PT2CM * S
lab = watershed(-np.minimum(dist, T), markers, mask=free)
# pass 2: re-flood inside the footprint without the outside seed so wide openings (garage door) stay with their room
m2 = np.where((lab <= len(order)) & foot, lab, 0).astype(np.int32)
lab2 = watershed(-np.minimum(dist, T), m2, mask=free & foot)

rooms = []
for i, k in enumerate(order, 1):
    reg = ((lab == i) & foot).astype(np.uint8)
    plan_area = names.get(k, (k, 0))[1]
    px_m2 = (PT2CM / 100 / S) ** 2
    if plan_area and reg.sum() * px_m2 < 0.85 * plan_area:
        r2 = (lab2 == i).astype(np.uint8)
        cs2, _ = cv2.findContours(r2, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        hull = cv2.convexHull(max(cs2, key=cv2.contourArea))
        hm = np.zeros_like(r2); cv2.fillPoly(hm, [hull], 1)
        reg = (hm.astype(bool) & free).astype(np.uint8)
        print('room', k, 'used hull fallback')
    reg = cv2.morphologyEx(reg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cs, _ = cv2.findContours(reg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, 2.0, True)
    pts = [((p[0][0] / S + RB[0]), (p[0][1] / S + RB[1])) for p in c]
    poly = Polygon(pts)
    rooms.append({'id': k, 'name': names.get(k, (k, 0))[0], 'area_plan': names.get(k, (k, 0))[1], 'pts': pts, 'area_calc': poly.area * (PT2CM / 100) ** 2})

# ---- convert to cm, origin at building top-left
minx, miny = walls_pt.bounds[0], walls_pt.bounds[1]
cm = lambda x, y: [round((x - minx) * PT2CM, 1), round((y - miny) * PT2CM, 1)]
out = {
    'scale_note': '1:100, ArchiCAD PDF', 'units': 'cm',
    'size': cm(walls_pt.bounds[2], walls_pt.bounds[3]),
    'walls': [], 'windows': [], 'doors': [], 'rooms': [],
}
for g in geoms:
    g = g.simplify(0.6, preserve_topology=True)
    out['walls'].append({'outer': [cm(*p) for p in list(g.exterior.coords)[:-1]], 'holes': [[cm(*p) for p in list(h.coords)[:-1]] for h in g.interiors]})
for l in win_lines:
    if l.length * PT2CM > 20:
        out['windows'].append([cm(*l.coords[0]), cm(*l.coords[1])])
for c in door_curves:
    out['doors'].append([cm(p.x, p.y) for p in c])
for r in rooms:
    out['rooms'].append({'id': r['id'], 'name': r['name'], 'area': r['area_plan'], 'area_calc': round(r['area_calc'], 2), 'label': cm(*LABELS[r['id']]), 'poly': [cm(*p) for p in r['pts']]})
json.dump(out, open('house.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for r in out['rooms']: print(r['id'], r['name'], r['area'], r['area_calc'], len(r['poly']))
print('walls', len(out['walls']), 'windows', len(out['windows']), 'doors', len(out['doors']), 'size', out['size'])

