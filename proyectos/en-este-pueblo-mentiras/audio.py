"""Música y efectos sintetizados (sin samples de terceros) + mezcla con la voz.

Uso: python3 -I audio.py <carpeta_build>
Lee voz.wav y eventos.json; escribe banda.wav (música+efectos) y mezcla.wav (todo, 48 kHz).
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf

B = Path(sys.argv[1])
SR = 48000
ev = json.loads((B / "eventos.json").read_text())
E = ev["events"]
END = ev["end"]
N = int((END + 0.5) * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def add(buf, sig, t0, gain=1.0):
    i = int(t0 * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def note_hz(n):  # n = semitonos desde La4
    return 440 * 2 ** (n / 12)


# ---------------- instrumentos
def pluck(freq, dur=0.5):
    """Pizzicato: Karplus-Strong simple."""
    n = int(dur * SR)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.994
    return out * env(n, 0.002, dur * 0.6)


def bass(freq, dur=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)
    return s * env(n, 0.01, dur * 0.5)


def tick(dur=0.06, f=2400):
    n = int(dur * SR)
    return bandpass(rng.standard_normal(n), f * 0.6, f * 1.6) * env(n, 0.001, 0.012)


def shaker(dur=0.09):
    n = int(dur * SR)
    return bandpass(rng.standard_normal(n), 5000, 12000) * env(n, 0.01, 0.025)


# ---------------- efectos
def fx_pop():
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = 320 + 900 * np.minimum(1, t / 0.07)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.06)
    thunk = np.sin(2 * np.pi * 140 * t) * env(n, 0.001, 0.05)
    return 0.8 * s + 0.6 * thunk


def fx_bigpop():
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 110 * np.exp(-t * 3) + 45
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.28)
    thud = bandpass(rng.standard_normal(n), 60, 900) * env(n, 0.001, 0.05)
    return boom + 0.8 * thud


def fx_bonk():
    n = int(0.7 * SR); t = np.arange(n) / SR
    wood = (np.sin(2 * np.pi * 420 * t) + 0.6 * np.sin(2 * np.pi * 260 * t)) * env(n, 0.001, 0.05)
    boing = np.sin(2 * np.pi * (300 + 40 * np.sin(2 * np.pi * 14 * t)) * t) * env(n, 0.005, 0.18) * 0.5
    click = bandpass(rng.standard_normal(n), 1500, 6000) * env(n, 0.0005, 0.006)
    return wood + boing + 0.5 * click


def fx_ding():
    n = int(1.4 * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * 1318 * k * t) for k, a in [(1, 1), (2.76, 0.4), (5.4, 0.2)])
    return s * env(n, 0.002, 0.45) * 0.6


def fx_sting():
    n = int(1.4 * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for semi in [-33, -21, -18, -14, -9]:  # Do menor: Do, Mib, Sol, Do
        f = note_hz(semi + 3)
        for h in range(1, 7):
            s += np.sin(2 * np.pi * f * h * t) / h
    s = s / 12 * env(n, 0.004, 0.45)
    hit = bandpass(rng.standard_normal(n), 40, 2000) * env(n, 0.001, 0.08)
    return s + 0.6 * hit


def fx_boom():
    n = int(2.2 * SR); t = np.arange(n) / SR
    f = 70 * np.exp(-t * 1.2) + 32
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.7)
    rumble = bandpass(rng.standard_normal(n), 25, 220) * env(n, 0.01, 0.5) * 0.8
    return s + rumble


def fx_whoosh():
    n = int(0.45 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    a = bandpass(x, 400, 1400); b = bandpass(x, 1400, 5000)
    u = t / t[-1]
    shape = np.sin(np.pi * u) ** 2
    return (a * (1 - u) + b * u) * shape * 0.5


def fx_step():
    n = int(0.3 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (90 * np.exp(-t * 8) + 40) * t) * env(n, 0.002, 0.07)
    g = bandpass(rng.standard_normal(n), 80, 1500) * env(n, 0.001, 0.025)
    return s + 0.7 * g


# ---------------- música
music = np.zeros(N)
dusk = E["boom"][0]
bpm = 112; beat = 60 / bpm
# progresión Do - Lam - Fa - Sol (semitonos respecto a La4)
chords = [[-9, -5, -2], [-12, -9, -5], [-16, -12, -9], [-14, -10, -7]]
roots = [-33, -36, -40, -38]
pattern = [0, 1, 2, 1, 0, 2, 1, 2]  # corcheas
nbeats = int(dusk / beat)
melody_rest = {7, 15}
for b8 in range(nbeats * 2):
    tt = b8 * beat / 2
    bar = int(b8 // 8) % 4
    ch = chords[bar]
    if b8 % 16 in melody_rest:
        continue
    semi = ch[pattern[b8 % 8]] + (12 if (b8 // 32) % 2 and b8 % 4 == 0 else 0)
    add(music, pluck(note_hz(semi), 0.45), tt, 0.33)
for bt in range(nbeats):
    tt = bt * beat
    bar = (bt // 4) % 4
    if bt % 2 == 0:
        add(music, bass(note_hz(roots[bar]), 0.5), tt, 0.5)
    add(music, shaker(), tt + beat / 2, 0.08)
    if bt % 4 in (1, 3):
        add(music, tick(0.05, 1800), tt, 0.25)
# "frenazo" de la música en el giro: corta con un pequeño descenso
fade = np.ones(N)
i0 = int((dusk - 0.35) * SR); i1 = int(dusk * SR)
fade[i0:i1] = np.linspace(1, 0, i1 - i0) ** 2
fade[i1:] = 0
music *= fade

# suspense: dron grave + latido + reloj
tail = np.zeros(N)
ts = t_all[int(dusk * SR):] - dusk
nn = len(ts)
drone = (np.sin(2 * np.pi * 65.4 * ts) + 0.5 * np.sin(2 * np.pi * 98.0 * ts) + 0.25 * np.sin(2 * np.pi * 77.8 * ts + 0.3)) \
    * np.minimum(1, ts / 2.5) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * ts))
pad = bandpass(rng.standard_normal(nn), 900, 2200) * 0.12 * np.minimum(1, ts / 4) * (0.6 + 0.4 * np.sin(2 * np.pi * 5.5 * ts))
tail[int(dusk * SR):] = 0.22 * drone + pad
hb = 60 / 76
t = dusk + 1.2
while t < END - 0.3:
    k = fx_step() * 0.9
    add(tail, k, t, 0.55); add(tail, k, t + 0.22, 0.4)
    t += hb
t = dusk + 0.6
while t < E["step"][0] - 0.2:
    add(tail, tick(0.04, 3200), t, 0.22)
    t += 0.5
end_fade = np.ones(N)
j0 = int((END - 0.9) * SR)
end_fade[j0:] = np.linspace(1, 0, N - j0)
music = (music + tail) * end_fade

# ---------------- efectos en su sitio
fx = np.zeros(N)
for k, fn, g in [("pop", fx_pop, 0.42), ("bigpop", fx_bigpop, 0.6), ("bonk", fx_bonk, 0.45), ("ding", fx_ding, 0.3),
                 ("sting", fx_sting, 0.4), ("boom", fx_boom, 0.5), ("whoosh", fx_whoosh, 0.22), ("step", fx_step, 0.45)]:
    for t0 in E[k]:
        sig = fn()
        add(fx, sig / np.abs(sig).max(), t0, g)

MUS = 0.18
banda = MUS * music + fx
# la voz manda: bajamos la banda un poco cuando se habla
vz, vsr = sf.read(B / "voz.wav", dtype="float32")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(B / "voz.wav"), "-ar", str(SR), str(B / "voz48.wav")], check=True)
voz, _ = sf.read(B / "voz48.wav", dtype="float64")
voz = np.pad(voz, (0, max(0, N - len(voz))))[:N]
win = int(0.08 * SR)
envv = np.sqrt(np.convolve(voz ** 2, np.ones(win) / win, mode="same"))
duck = 1 - 0.25 * np.clip(envv / 0.05, 0, 1)
duck = np.convolve(duck, np.ones(win) / win, mode="same")
mez = voz + banda * duck
mez = mez / np.abs(mez).max() * 0.95
sf.write(B / "banda.wav", (banda / np.abs(banda).max() * 0.9).astype(np.float32), SR)
sf.write(B / "mezcla.wav", mez.astype(np.float32), SR)
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
hab = envv > 0.02
print(f"voz al hablar {rms(voz[hab]):.1f} dBFS, música {rms(MUS * music):.1f} dBFS (bajo la voz {rms((MUS * music * duck)[hab]):.1f}), "
      f"pico efectos {20 * np.log10(np.abs(fx).max()):.1f} dBFS, pico voz {20 * np.log10(np.abs(voz).max()):.1f} dBFS, duración {N / SR:.2f} s")
