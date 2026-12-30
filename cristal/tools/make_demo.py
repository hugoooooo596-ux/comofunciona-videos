"""Compone las canciones de prueba de Cristal (originales, sin derechos de terceros).
Uso: python3 tools/make_demo.py   (necesita numpy y ffmpeg)"""
import numpy as np, subprocess, os, tempfile, wave
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'demo')
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

class Mix:
    def __init__(s, sec):
        s.n = int(sec * SR); s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n))
    def add(s, x, t, g=1., pan=0., send=.2):
        i = int(t * SR)
        if i >= s.n or i < 0: return
        x = x[:s.n - i]; lr = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]])
        y = x[None] * lr * g; s.dry[:, i:i + x.size] += y; s.wet[:, i:i + x.size] += y * send

def T(d): return np.arange(int(d * SR)) / SR
def env(t, d, a, r): return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def pad(f, d, bright=1.6, a=1.2, r=1.5):
    t = T(d); y = np.zeros(t.size)
    for det in (-.004, 0, .005):
        ph = rng.random() * 6
        for k in range(1, 9):
            y += np.sin(2 * np.pi * f * (1 + det) * k * t + ph * k) / k ** bright * (.75 + .25 * np.sin(2 * np.pi * .13 * t + k))
    return y * env(t, d, a, r) / 4
def keys(f, d=2.2):
    t = T(d); trem = 1 + .12 * np.sin(2 * np.pi * 4.6 * t)
    return (np.sin(2 * np.pi * f * t + .9 * np.exp(-t * 5) * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 1.7)
            + .12 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 14)) * trem * env(t, d, .004, .2)
def piano(f, d=4.):
    t = T(d); y = np.zeros(t.size)
    for k in range(1, 10):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk < 9000: y += np.sin(2 * np.pi * fk * t) * np.exp(-t * (.7 + .5 * k)) / k ** 1.5
    return y * env(t, d, .003, .5) * .7
def bell(f, d=2.6):
    t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 5) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)) * env(t, d, .002, .2)
def pluck(f, d=.45):
    t = T(d); y = np.zeros(t.size)
    for k in range(1, 12):
        if f * k < 12000: y += np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * (4 + 2.2 * k))
    return y * env(t, d, .003, .05)
def bass(f, d, drive=1.5):
    t = T(d); return np.tanh(drive * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))) * env(t, d, .006, .06) * .7
def kick(d=.32, top=120):
    t = T(d); return np.sin(2 * np.pi * (46 * t + top / 28 * (1 - np.exp(-t * 28)) )) * np.exp(-t * 9) * env(t, d, .001, .04)
def noise(d, dec, hp=1):
    x = rng.standard_normal(int(d * SR))
    for _ in range(hp): x = np.diff(x, prepend=0) * .6
    return x * np.exp(-T(d) * dec)[:x.size]
def snare(d=.22):
    t = T(d); return (noise(d, 20) * .5 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 26) * .7)
hat = lambda d=.06: noise(d, 70, 2) * .5
def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(x.shape[-1], 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (f / fc) ** 4), x.shape[-1])

def finish(m, name, title, artist, album, rev=2.4, wet=.5, lp=None, duck=None):
    L = int(rev * 1.6 * SR); t = np.arange(L) / SR; N = m.n + L; out = m.dry.copy()
    for c in (0, 1):
        ir = lowpass(rng.standard_normal(L), 5200) * np.exp(-t * 6.9 / rev) * np.clip(t / .02, 0, 1); ir /= np.sqrt((ir ** 2).sum())
        out[c] += np.fft.irfft(np.fft.rfft(m.wet[c], N) * np.fft.rfft(ir, N), N)[:m.n] * wet * 2
    if duck: out *= duck(np.arange(m.n) / SR)
    if lp: out = lowpass(out, lp)
    out = np.tanh(out / np.percentile(np.abs(out), 99.7) * .85)
    tt = np.arange(m.n) / SR; out *= np.clip(tt / .05, 0, 1) * np.clip((m.n / SR - tt) / 3.5, 0, 1) * .85
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: tmp = f.name
    with wave.open(tmp, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out.T * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-b:a', '112k', '-map_metadata', '-1', '-metadata', f'title={title}', '-metadata', f'artist={artist}', '-metadata', f'album={album}', f'{OUT}/{name}.mp3'], check=True)
    os.unlink(tmp); print(name, round(m.n / SR), 's')

def luz_baja():
    b = 60 / 76; bars = 20; m = Mix(bars * 4 * b + 4)
    ch = [[53, 60, 64, 67, 69], [52, 59, 62, 67, 71], [50, 57, 60, 65, 69], [48, 55, 59, 64, 67]]
    mel = [(0, 76), (1.5, 74), (2.5, 72), (4, 71), (6, 67), (8, 69), (9.5, 72), (10.5, 77), (12, 76), (14.5, 74)]
    for k in range(bars):
        t0 = k * 4 * b; c = ch[k % 4]
        for off, g in ((0, .3), (2.5, .2)):
            for j, n in enumerate(c[1:]): m.add(keys(hz(n)), t0 + off * b + j * .012, g, (j - 1.5) * .25, .3)
        m.add(bass(hz(c[0] - 12), 1.4 * b), t0, .5, 0, 0); m.add(bass(hz(c[0] - 12), .8 * b), t0 + 2.5 * b, .42, 0, 0)
        if k >= 2:
            for o in (0, 2.5): m.add(kick(), t0 + o * b, .85, 0, 0)
            for o in (1, 3): m.add(snare(), t0 + o * b, .34, .05, .15)
            for i in range(8): m.add(hat(), t0 + (i * .5 + (.09 if i % 2 else 0)) * b, .22 if i % 2 else .34, .25, .05)
    for r in range(1, 5):
        for o, n in mel: m.add(keys(hz(n), 1.6), (r * 16 + o) * b, .24, .2 if r % 2 else -.2, .5)
    cr = np.where(rng.random(m.n) > .99985, rng.standard_normal(m.n) * .5, 0); m.dry += lowpass(cr, 6000) * .5
    finish(m, 'luz-baja', 'Luz baja', 'Costa Lenta', 'Sobremesa', 1.6, .3, 6500)

def marea():
    m = Mix(76); ch = [[45, 57, 64, 69, 71], [41, 57, 60, 65, 72], [48, 55, 64, 67, 74], [43, 55, 62, 69, 71]]
    for k in range(9):
        for j, n in enumerate(ch[k % 4]): m.add(pad(hz(n), 10.5, 1.9, 3, 4), k * 8, .3, (j - 2) * .35, .6)
    for i in range(34): m.add(bell(hz(rng.choice([69, 72, 76, 79, 81, 84])), 3.5), 6 + i * 1.9 + rng.random() * .8, .09, rng.uniform(-.8, .8), 1.4)
    t = np.arange(m.n) / SR; sea = lowpass(rng.standard_normal((2, m.n)), 700) * (.5 + .5 * np.sin(2 * np.pi * t / 9 - 1.5)) ** 2
    m.dry += sea * .28; finish(m, 'marea', 'Marea', 'Nácar', 'Aguas interiores', 4.5, .6)

def km_cero():
    b = 60 / 104; bars = 28; m = Mix(bars * 4 * b + 3); ch = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]]
    arp = [0, 1, 2, 3, 2, 1, 3, 2]
    lead = [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 2), (4, 72, 1.5), (5.5, 69, .5), (6, 67, 2), (8, 67, 1), (9, 72, 1), (10, 76, 2), (12, 74, 3)]
    for k in range(bars):
        t0 = k * 4 * b; c = ch[k % 4]
        for n in c[1:]: m.add(pad(hz(n), 4 * b + .3, 1.5, .08, .3), t0, .2, rng.uniform(-.6, .6), .3)
        for i in range(16): m.add(pluck(hz([*c[1:], c[1] + 12][arp[i % 8]] + 12), .35), t0 + i * b / 4, .2, .5 * np.sin(i), .4)
        if k >= 4:
            for i in range(8): m.add(bass(hz(c[0] - 12), b * .42, 2.2), t0 + i * b / 2, .42, 0, 0)
        if k >= 8:
            for i in (0, 1, 2, 3): m.add(kick(), t0 + i * b, .8, 0, 0)
            for i in (1, 3): m.add(snare(.3), t0 + i * b, .5, 0, .6)
            for i in range(8): m.add(hat(), t0 + i * b / 2, .25, .3, .05)
    for r in range(3, 7):
        for o, n, d in lead: m.add(pad(hz(n), d * b + .2, 1.1, .02, .2), (r * 16 + o) * b, .34, 0, .5)
    finish(m, 'kilometro-cero', 'Kilómetro cero', 'Motel Sur', 'Carretera secundaria', 2.2, .35)

def vidriera():
    b = 60 / 92; bars = 24; m = Mix(bars * 3 * b + 5); ch = [[50, 62, 66, 69, 73], [47, 62, 66, 69, 74], [43, 59, 62, 66, 69], [45, 57, 61, 64, 71]]
    for k in range(bars):
        t0 = k * 3 * b; c = ch[k // 2 % 4]
        for i, j in enumerate([1, 3, 4, 2, 3, 4]): m.add(bell(hz(c[j] + 12), 2.2), t0 + i * b / 2, .26 if i else .36, .6 * np.sin(i * 1.3 + k), .6)
        if k >= 8:
            for j, i in ((4, 1.5), (3, 2.25)): m.add(bell(hz(c[j] + 24), 1.6), t0 + i * b, .1, -.5, 1)
        if k % 2 == 0:
            m.add(pad(hz(c[0]), 6 * b + 1, 2.2, .6, 1), t0, .5, 0, .3)
            if k >= 4:
                for n in c[1:4]: m.add(pad(hz(n), 6 * b + 1.5, 2, 1, 1.5), t0, .22, rng.uniform(-.7, .7), .5)
    finish(m, 'vidriera', 'Vidriera', 'Nácar', 'Aguas interiores', 3.4, .5)

def ultima_planta():
    b = 60 / 122; bars = 34; m = Mix(bars * 4 * b + 3); ch = [[45, 60, 64, 67, 71], [50, 60, 65, 69, 72]]
    for k in range(bars):
        t0 = k * 4 * b; c = ch[k // 2 % 2]
        for o in (.75, 1.5, 2.75, 3.5):
            for j, n in enumerate(c[1:]): m.add(pluck(hz(n), .5), t0 + o * b, .17 if k < 4 else .22, (j - 1.5) * .4, .7)
        if k >= 4:
            for i in range(4): m.add(kick(.3, 140), t0 + i * b, 1., 0, 0)
            for i in range(4): m.add(hat(.09), t0 + (i + .5) * b, .5, .1, .1)
        if k >= 8:
            for i in (1, 3): m.add(noise(.18, 26) * .8, t0 + i * b, .3, 0, .4)
            for o, d, s in ((.5, .3, 0), (1.25, .2, 0), (1.5, .4, 12), (2.5, .3, 0), (3.25, .2, 7), (3.5, .3, 0)): m.add(bass(hz(c[0] - 12 + s), d * b * 1.4, 2), t0 + o * b, .5, 0, 0)
        if k >= 12 and k % 4 == 0:
            for j, n in enumerate((76, 79, 83)): m.add(pad(hz(n), 8 * b, 1.6, 2, 2), t0, .12, (j - 1) * .7, .8)
    finish(m, 'ultima-planta', 'Última planta', 'Motel Sur', 'Carretera secundaria', 1.9, .35)

def primera_nieve():
    b = 60 / 66; m = Mix(18 * 4 * b + 5); ch = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]]
    mel = [(0, 79), (1, 76), (2, 72), (3, 74), (4, 76), (6.5, 72), (7, 69), (8, 72), (9, 77), (10, 76), (11, 72), (12, 74), (14, 71), (15, 67)]
    for k in range(17):
        c = ch[k % 4]; t0 = k * 4 * b
        for i, j in enumerate((0, 1, 2, 1, 2, 1, 2, 1)): m.add(piano(hz(c[j] - (12 if i == 0 else 0))), t0 + i * b / 2 + rng.random() * .012, .32 if i == 0 else .2, -.2, .4)
    for r in range(1, 4):
        for o, n in mel:
            m.add(piano(hz(n), 5), (r * 16 + o) * b + rng.random() * .02, .42, .15, .5)
            if r == 3: m.add(piano(hz(n + 12), 4), (r * 16 + o) * b + .02, .14, .3, .6)
    for i in range(4):
        for n in (60, 64, 67): m.add(pad(hz(n), 16 * b, 2.3, 5, 5), (i + .5) * 16 * b, .07, 0, .8)
    finish(m, 'primera-nieve', 'Primera nieve', 'Costa Lenta', 'Sobremesa', 3, .4, 7000)

for f in (luz_baja, marea, km_cero, vidriera, ultima_planta, primera_nieve): f()
