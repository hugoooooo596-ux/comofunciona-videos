"""Quiebralunas: mandoble matademonios original en vóxel.
Genera sword-data.js (visor), quiebralunas.vox (MagicaVoxel) y quiebralunas.glb (Blender / Roblox Studio).
Ejes: +Y hacia la punta, filo en -X, lomo en +X, grosor en Z. Uso: python3 generar.py"""
import base64, io, json, math, random, struct
from collections import defaultdict
import numpy as np
from PIL import Image

# ---------- CONFIG ----------
ESCALA = 0.04          # unidades (studs) por vóxel en el GLB: unos 8,5 de largo
ORIGEN_MANO = 14       # altura (en vóxeles) donde agarra la mano = origen del GLB
random.seed(7); rng = np.random.default_rng(7)

PAL = {  # rampas de oscuro a claro
 'hueso':  ['#a8957f', '#cdbb9d', '#e6d8bb', '#f8f0da'],
 'acero':  ['#2b2a57', '#37376d', '#454784', '#5a5e9e'],
 'lomo':   ['#1b1d3d', '#242750', '#2e3262', '#3b4076'],
 'oro':    ['#7d5a26', '#ab7d31', '#d3a244', '#f0cb6e'],
 'tela':   ['#5b2350', '#77306a', '#944083', '#ad559a'],
 'cuero':  ['#3a2440', '#4a2e50', '#5b3a61', '#6d4873'],
 'ojo':    ['#5c37a8', '#8a5be0', '#b78cff', '#e2ceff'],   # brilla
 'fuego':  ['#f0a93a', '#ffc95a', '#ffe08a', '#fff4cf'],   # brilla
 'pupila': ['#1c1030'],
}
COLS, IDX = [], {}
for k, r in PAL.items():
    for i, c in enumerate(r): IDX[k, i] = len(COLS); COLS.append(c)
BRILLA = {IDX[k, i] for k in ('ojo', 'fuego') for i in range(4)}
PIEZAS = ['Hoja', 'Luna', 'Guarda', 'Ojo', 'Empunadura', 'Pomo', 'Cadena', 'Tela']
V = {}                                                     # (x,y,z) -> (color, pieza)

grid = rng.random((40, 80, 12))
def ruido(x, y, z, s=5):                                   # manchas suaves de material
    return grid[int((x+90)//s) % 40, int((y+90)//s) % 80, int((z+30)//s) % 12]
def put(x, y, z, mat, pieza, tono=None):
    n = len(PAL[mat])
    if tono is None:
        tono = 1 + (ruido(x, y, z) > .5) + (random.random() < .07) - (random.random() < .07)
    V[int(x), int(y), int(z)] = (IDX[mat, max(0, min(n-1, int(tono)))], PIEZAS.index(pieza))
def esfera(cx, cy, cz, r, mat, pieza, f=None):
    R = math.ceil(r)
    for x in range(-R, R+1):
        for y in range(-R, R+1):
            for z in range(-R, R+1):
                if x*x+y*y+z*z <= r*r+.6: put(cx+x, cy+y, cz+z, mat, pieza, f(x, y, z) if f else None)

# ---------- HOJA: silueta 2D y luego grosor según distancia al borde ----------
Y0, YM = 46, 142
def interp(y, pts): return float(np.interp(y, [p[0] for p in pts], [p[1] for p in pts]))
def dentro(x, y):
    curva = 2.5*math.sin((y-Y0)/96*math.pi)
    izq = interp(y, [(46,8),(52,8),(56,6),(62,7),(70,11),(105,12.5),(125,16),(142,20)]) + curva
    der = interp(y, [(46,8),(58,8),(64,7),(125,8.5),(142,12)]) - curva*.5
    cuerpo = Y0 <= y <= YM and -izq <= x <= der
    if 66 <= y <= 128:                                     # vértebras del lomo, en gancho hacia arriba
        k = (y-66) % 13
        cuerpo |= 0 < x <= der + (0 if k > 9 else 1 + k*.62)
    fuera = (x/21)**2 + ((y-142)/34)**2 <= 1               # luna creciente de la punta
    hueco = ((x-9)/14)**2 + ((y-155)/25)**2 <= 1
    return (cuerpo or (fuera and y > 124)) and not hueco
mask = {(x, y) for x in range(-34, 35) for y in range(40, 190) if dentro(x, y)}
mask = {p for p in mask if sum((p[0]+a, p[1]+b) in mask for a in (-1,0,1) for b in (-1,0,1)) > 3}   # sin vóxeles sueltos
for mx, my, r in [(-14, 88, 1.8), (-15, 113, 2.3), (-20, 136, 1.7), (-12, 72, 1.4)]:   # mellas de batalla
    b = min(x for x, y in mask if y == my)
    mask -= {(x, y) for x, y in mask if (x-b)**2 + (y-my)**2 <= r*r}
borde = [p for p in mask if any((p[0]+a, p[1]+b) not in mask for a, b in ((1,0),(-1,0),(0,1),(0,-1)))]
B = np.array(borde)
D = {p: math.sqrt(((B-np.array(p))**2).sum(1).min()) for p in mask}

RUNAS = ["00100 01110 10101 00100 00100 01010 10001", "11111 00001 01110 10000 01110 00100 00100",
         "10001 01010 00100 11111 00100 01110 00000", "01110 10001 10101 10001 01110 00100 01110",
         "00100 00110 00101 10100 01100 00100 01110", "11011 01010 01010 00100 01010 01010 11011"]
runa = set()
for i, g in enumerate(RUNAS):
    for r, fila in enumerate(g.split()):
        runa |= {(c-3, 62+i*11+6-r) for c, b in enumerate(fila) if b == '1'}
grieta = set()                                             # grieta de luz que sube hacia la luna
x, y = -1.0, 126.0
while y < 168 and (round(x), round(y)) in mask:
    grieta |= {(round(x), round(y))}
    if random.random() < .22:
        a, b, d = x, y, random.choice([-1, 1])
        for _ in range(random.randint(3, 6)): a += d*.9; b += .7; grieta.add((round(a), round(b)))
    izq = min(p[0] for p in mask if p[1] == round(y)); x += (izq*.62 - x)*.09 + random.uniform(-.9, .9); y += .8

for (x, y), d in D.items():
    filo = x < -2 or y > 150
    h = min(3, int(d/1.7))
    if h == 3 and 60 < y < 128 and -5 <= x <= 3: h = 2     # vaceo central
    for z in range(-h, h+1):
        cara = abs(z) == h
        if filo and d < 5.2: put(x, y, z, 'hueso', 'Hoja', (3 if d < 1.5 else 2 if d < 3.6 else 1) - (random.random() < .1))
        elif filo and d < 6.3: put(x, y, z, 'oro', 'Hoja', 1 + (y % 5 == 0))
        elif not filo and x > interp(y, [(46, 6), (142, 6)]):
            put(x, y, z, 'hueso' if x > 9 and 66 < y < 128 else 'lomo', 'Hoja')
        else: put(x, y, z, 'acero', 'Hoja', 1 + (ruido(x, y, z) > .5) + (d > 9) - (random.random() < .1))
        if cara and h and ((x, y) in runa or ((x, y) in grieta and d > 1.6)): put(x, y, z, 'fuego', 'Hoja', 2)
for y in range(46, 58):                                    # ricasso con placas y remaches de oro
    for x in range(-9, 10):
        for z in range(-4, 5):
            if abs(x) <= 9-(y-46)*.35 and abs(z) == 4 and y < 56-abs(x)*.55:
                put(x, y, z, 'oro', 'Hoja', 2 if (y > 54-abs(x)*.55) else 1)
for sx in (-6, 6):
    for z in (-5, 5): put(sx, 48, z, 'hueso', 'Hoja', 3)

# ---------- LUNA que flota dentro de la creciente ----------
def crater(x, y, z): return 1 if (x-2)**2+(y-2)**2 < 3 or (x+3)**2+(y+2)**2 < 2 else 2 + (x+y < -1)
esfera(9, 152, 0, 5.3, 'fuego', 'Luna', crater)

# ---------- GUARDA: cuernos de hueso segmentados con puntas de oro ----------
def cuerno(s, t, extra, mat):
    px = s*(6 + 25*math.sin(t*1.45)); py = 40 - 5*math.sin(t*3.0) + 19*t**3.2
    r = 4.3*(1-t)**.62 + .5 + extra
    for x in range(int(px-r)-1, int(px+r)+2):
        for y in range(int(py-r)-1, int(py+r)+2):
            for z in range(-6, 7):
                if (x-px)**2+(y-py)**2+(z*1.1)**2 <= r*r+.3:
                    put(x, y, z, mat, 'Guarda', (1 + (y > py) + (y > py+r*.5) if mat == 'hueso' else 1 + (y > py)) - (random.random() < .08))
for s in (-1, 1):
    for i in range(121): cuerno(s, i/120, 0, 'hueso' if i < 104 else 'oro')
    for t in (.3, .44, .58, .72): cuerno(s, t, .7, 'oro')
for x in range(-10, 11):                                   # anillo del ojo
    for y in range(-10, 11):
        d = math.hypot(x, y); a = math.degrees(math.atan2(y, x)) % 45
        if d <= 9.4 or (d <= 10.8 and (a < 9 or a > 36)):
            for z in range(-5, 6):
                if d > 6.2: put(x, 40+y, z, 'oro', 'Guarda', 3 if d < 7.2 else 1 + (abs(z) < 5) * 1 if d < 9 else 1)
                elif abs(z) < 4: put(x, 40+y, z, 'lomo', 'Guarda', 0)
for x in range(-6, 7):                                     # ojo sellado, a las dos caras
    for y in range(-6, 7):
        d = math.hypot(x, y)
        if d <= 6.1:
            top = 4 + round(2.2*math.sqrt(max(0, 1-(d/6.2)**2)))
            for z in range(4, top+1):
                parpado = abs(y) > 4.6 - abs(x)*.42
                for s in (-1, 1):
                    if parpado: put(x, 40+y, s*z, 'cuero', 'Ojo', 1 + (y > 0))
                    elif abs(x) <= (1 if abs(y) < 3 else 0): put(x, 40+y, s*z, 'pupila', 'Ojo', 0)
                    else: put(x, 40+y, s*z, 'ojo', 'Ojo', 2 if d < 3.4 else 1)
for s in (-1, 1): put(-2, 42, s*7, 'ojo', 'Ojo', 3)

# ---------- EMPUÑADURA: cuero con venda cruzada y tres abrazaderas ----------
for y in range(-6, 32):
    r = 3.5 + .5*math.cos((y-13)/19*math.pi*2)
    for x in range(-6, 7):
        for z in range(-6, 7):
            d = math.hypot(x, z)
            if d <= r+.25:
                a = math.atan2(z, x)/(2*math.pi)*12
                venda = (y+a) % 6 < 2 or (y-a) % 12 < 1.4
                put(x, y, z, 'tela' if venda else 'cuero', 'Empunadura', (2 if venda else 1) + (z*z > x*x and d > 3))
            if y in (-6, -5, 12, 13, 30, 31) and d <= 5.1: put(x, y, z, 'oro', 'Empunadura', 2 if y in (-5, 13, 31) else 1)

# ---------- POMO: media luna invertida que muerde una gema ----------
for x in range(-11, 12):
    for y in range(-25, -5):
        if math.hypot(x, y+14) <= 10 and math.hypot(x, y+19) > 7.4:
            h = 3 if math.hypot(x, y+14) < 8.6 else 2
            for z in range(-h, h+1): put(x, y, z, 'oro' if h == 2 else 'hueso', 'Pomo')
esfera(0, -17, 0, 3.6, 'ojo', 'Pomo', lambda x, y, z: 1 + (x+y < 1) + (x < -1 and y > 1))
for z in range(-2, 3): put(0, -13, z, 'oro', 'Pomo', 2)

# ---------- CADENA con cascabel lunar ----------
for i in range(6):
    cy = -24 - i*5
    for a in range(-2, 3):
        for b in range(-3, 4):
            if abs(a) == 2 and abs(b) < 3 or abs(b) == 3 and abs(a) < 2:
                p = (a, 0) if i % 2 == 0 else (0, a)
                put(8+p[0], cy+b, p[1], 'oro', 'Cadena', 2 if b > 0 else 1)
esfera(8, -56, 0, 3.6, 'hueso', 'Cadena')
for x in range(-1, 2):
    for z in (-4, -3, 3, 4): put(8+x, -57, z, 'fuego', 'Cadena', 2)

# ---------- TELA rasgada que cuelga de la guarda ----------
for lado, largo in ((-1, 37), (1, 29)):
    for i in range(largo):
        y = 32-i
        for k in range(6):
            if i > largo-10 and (k*7+i*3) % 11 < (i-largo+10): continue
            x = lado*(8+k+i*.12); z = round(1.2*math.sin(i*.22+k*.3))
            put(round(x), y, z, 'tela', 'Tela', 0 if k in (0, 5) else 1 + (math.sin(i*.22+k*.3) > 0) + (i % 9 == 0))

# =================== EXPORTADORES ===================
DIR6 = [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
vis = [p for p in V if any((p[0]+a, p[1]+b, p[2]+c) not in V for a, b, c in DIR6)]
xs, ys, zs = zip(*V); mn = (min(xs), min(ys), min(zs)); mx = (max(xs), max(ys), max(zs))
dim = [b-a+1 for a, b in zip(mn, mx)]
raw = bytearray()
for p in sorted(vis, key=lambda p: (V[p][1], p[1])):       # x,y,z,color,pieza,oclusión
    oc = sum((p[0]+a, p[1]+b, p[2]+c) in V for a in (-1,0,1) for b in (-1,0,1) for c in (-1,0,1)) - 1
    raw += bytes([p[0]-mn[0], p[1]-mn[1], p[2]-mn[2], V[p][0], V[p][1], oc])
open('sword-data.js', 'w').write('window.SWORD=' + json.dumps(dict(min=mn, dim=dim, total=len(V), cols=COLS,
    glow=sorted(BRILLA), parts=PIEZAS, b64=base64.b64encode(raw).decode())) + ';\n')

# --- .vox (Z arriba) ---
def ch(i, c, k=b''): return i + struct.pack('<ii', len(c), len(k)) + c + k
xyzi = struct.pack('<i', len(V)) + b''.join(bytes([x-mn[0], z-mn[2], y-mn[1], c+1]) for (x, y, z), (c, _) in V.items())
rgb = [tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) for c in COLS]
rgba = b''.join(bytes([*c, 255]) for c in rgb) + b'\0\0\0\xff'*(256-len(rgb))
def dic(d): return struct.pack('<i', len(d)) + b''.join(struct.pack('<i', len(s)) + s.encode() for kv in d.items() for s in kv)
mats = b''.join(ch(b'MATL', struct.pack('<i', c+1) + dic({'_type': '_emit', '_emit': '0.6', '_flux': '2'})) for c in sorted(BRILLA))
open('quiebralunas.vox', 'wb').write(b'VOX ' + struct.pack('<i', 150) + ch(b'MAIN', b'',
    ch(b'SIZE', struct.pack('<iii', dim[0], dim[2], dim[1])) + ch(b'XYZI', xyzi) + ch(b'RGBA', rgba) + mats))

# --- .glb con caras fusionadas (greedy) y paleta como textura ---
def quads(cells):
    """cells: {pos: color}. Solo caras exteriores de la pieza, fusionadas por color."""
    out = []
    for ax in range(3):
        u, w = (ax+1) % 3, (ax+2) % 3
        for s in (1, -1):
            capas = defaultdict(dict)
            for p, c in cells.items():
                q = list(p); q[ax] += s
                if tuple(q) not in cells: capas[p[ax]][p[u], p[w]] = c
            for lv, m in capas.items():
                while m:
                    (a, b) = min(m); c = m[a, b]; W = H = 1
                    while m.get((a, b+W)) == c: W += 1
                    while all(m.get((a+H, b+k)) == c for k in range(W)): H += 1
                    for i in range(H):
                        for j in range(W): del m[a+i, b+j]
                    q = []
                    for da, db in ((0,0),(H,0),(H,W),(0,W)):
                        v = [0,0,0]; v[ax] = lv+(s > 0); v[u] = a+da; v[w] = b+db; q.append(v)
                    n = [0,0,0]; n[ax] = s
                    out.append((q if s > 0 else q[::-1], n, c))
    return out
buf, views, accs, meshes, nodes = bytearray(), [], [], [], []
def acc(a, comp, typ, target, lim=False):
    while len(buf) % 4: buf.append(0)
    views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target)); buf.extend(a.tobytes())
    d = dict(bufferView=len(views)-1, componentType=comp, count=len(a), type=typ)
    if lim: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    accs.append(d); return len(accs)-1
tris = {}
for pi, nom in enumerate(PIEZAS):
    for neon in (False, True):
        cells = {p: c for p, (c, q) in V.items() if q == pi and (c in BRILLA) == neon}
        if not cells: continue
        P, N, T, I = [], [], [], []
        for q, n, c in quads(cells):
            b = len(P)
            for v in q:
                P.append([(v[0]-.5)*ESCALA, (v[1]-.5-ORIGEN_MANO)*ESCALA, (v[2]-.5)*ESCALA]); N.append(n)
                T.append([(c % 8+.5)/8, (c//8+.5)/8])
            I += [b, b+1, b+2, b, b+2, b+3]
        P, N, T = (np.array(a, np.float32) for a in (P, N, T)); name = ('Neon' if neon else '') + nom
        meshes.append(dict(name=name, primitives=[dict(attributes=dict(POSITION=acc(P, 5126, 'VEC3', 34962, True),
            NORMAL=acc(N, 5126, 'VEC3', 34962), TEXCOORD_0=acc(T, 5126, 'VEC2', 34962)),
            indices=acc(np.array(I, np.uint32), 5125, 'SCALAR', 34963), material=int(neon))]))
        nodes.append(dict(name=name, mesh=len(meshes)-1)); tris[name] = len(I)//3
im = Image.new('RGB', (8, 8))
for i, c in enumerate(rgb): im.putpixel((i % 8, i//8), c)
im = im.resize((256, 256), Image.NEAREST); bio = io.BytesIO(); im.save(bio, 'PNG')
while len(buf) % 4: buf.append(0)
views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(bio.getvalue()))); buf += bio.getvalue()
while len(buf) % 4: buf.append(0)
pbr = lambda r, m: dict(baseColorTexture=dict(index=0), roughnessFactor=r, metallicFactor=m)
g = dict(asset=dict(version='2.0', generator='generar.py'), scene=0,
    scenes=[dict(nodes=[len(nodes)])], nodes=nodes+[dict(name='Quiebralunas', children=list(range(len(nodes))))],
    meshes=meshes, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))],
    images=[dict(bufferView=len(views)-1, mimeType='image/png')], samplers=[dict(magFilter=9728, minFilter=9728)],
    textures=[dict(source=0, sampler=0)], materials=[dict(name='Voxel', pbrMetallicRoughness=pbr(.7, 0)),
    dict(name='Neon', pbrMetallicRoughness=pbr(.5, 0), emissiveTexture=dict(index=0), emissiveFactor=[1, 1, 1])])
js = json.dumps(g).encode(); js += b' '*(-len(js) % 4)
open('quiebralunas.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(js)+len(buf)) +
    struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
print('vóxeles', len(V), 'visibles', len(vis), 'dim', dim, 'min', mn, '\ntriángulos', sum(tris.values()), tris)
