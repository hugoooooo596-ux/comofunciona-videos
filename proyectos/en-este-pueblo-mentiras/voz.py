"""Genera la narración (voz.wav) y los tiempos de cada palabra (palabras.json).

Uso: python3 -I voz.py <carpeta_modelos_kokoro> <carpeta_salida> [guion.json] [es|en]
"""
import json, re, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODELOS, SALIDA = Path(sys.argv[1]), Path(sys.argv[2])
GUION = sys.argv[3] if len(sys.argv) > 3 else "guion.json"
LANG = sys.argv[4] if len(sys.argv) > 4 else "es"
AQUI = Path(__file__).parent
SR = 24000

VOCES = {  # voz, velocidad
    "es": {"narr": ("em_alex", 1.12), "paco": ("em_santa", 1.05), "lucia": ("ef_dora", 1.08)},
    "en": {"narr": ("am_puck", 1.04), "gary": ("am_michael", 1.0), "lily": ("af_heart", 1.06)},
}[LANG]
KLANG = {"es": "es", "en": "en-us"}[LANG]
PAUSA_SEG = 0.14      # entre trozos de una misma frase
PAUSA_LINEA = 0.26    # entre frases
PAUSA_EXTRA = {18: 0.30, 19: 0.25, 20: 0.35, 23: 0.25}  # antes de estas líneas (drama)

k = Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))
guion = json.loads((AQUI / GUION).read_text())


def recorta(a, umbral=0.012):
    idx = np.where(np.abs(a) > umbral)[0]
    if len(idx) == 0:
        return a
    ini = max(0, idx[0] - int(0.02 * SR))
    fin = min(len(a), idx[-1] + int(0.06 * SR))
    return a[ini:fin]


def silencios(a, min_dur=0.09, umbral=0.02):
    """Huecos de silencio internos (inicio, fin) en segundos."""
    win = int(0.01 * SR)
    n = len(a) // win
    env = np.array([np.abs(a[i * win:(i + 1) * win]).max() for i in range(n)])
    quiet = env < umbral
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * 0.01 >= min_dur and i > 3 and j < n - 3:
                out.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1
    return out


def peso(palabra):
    """Duración relativa aproximada de una palabra (grupos vocálicos ~ sílabas)."""
    limpia = re.sub(r"[^\wáéíóúüñ]", "", palabra.lower())
    sil = len(re.findall(r"[aeiouyáéíóúü]+", limpia)) or 1
    if LANG == "en" and len(limpia) > 3 and limpia.endswith("e") and sil > 1:
        sil -= 1
    return sil + 0.15 * len(limpia) / 4


def tiempos_palabras(texto, dur, sil):
    """Reparte las palabras del texto en [0, dur], cortando en las pausas de puntuación."""
    palabras = texto.split()
    # grupos separados por puntuación fuerte o coma
    grupos, actual = [], []
    for p in palabras:
        actual.append(p)
        if re.search(r"[,.:;!?»]$", p):
            grupos.append(actual)
            actual = []
    if actual:
        grupos.append(actual)
    # tramos hablados: entre silencios detectados (usa los más largos si hay de más)
    sil = sorted(sorted(sil, key=lambda s: s[1] - s[0], reverse=True)[: len(grupos) - 1])
    tramos, t = [], 0.0
    for s0, s1 in sil:
        tramos.append((t, s0))
        t = s1
    tramos.append((t, dur))
    if len(tramos) != len(grupos):  # no cuadra: un único tramo proporcional
        grupos, tramos = [palabras], [(0.0, dur)]
    res = []
    for g, (a, b) in zip(grupos, tramos):
        pesos = [peso(p) for p in g]
        tot = sum(pesos)
        t = a
        for p, w in zip(g, pesos):
            d = (b - a) * w / tot
            res.append({"w": p, "s": round(t, 3), "e": round(t + d, 3)})
            t += d
    return res


audio, palabras, lineas = [], [], []
t = 0.25  # pequeño respiro al principio para que el primer fotograma se lea
audio.append(np.zeros(int(t * SR), dtype=np.float32))
for i, linea in enumerate(guion):
    n = linea["line"]
    if i > 0:
        pausa = PAUSA_LINEA + PAUSA_EXTRA.get(n, 0)
        audio.append(np.zeros(int(pausa * SR), dtype=np.float32))
        t += pausa
    inicio_linea = t
    for j, (quien, texto) in enumerate(linea["segs"]):
        if j > 0:
            audio.append(np.zeros(int(PAUSA_SEG * SR), dtype=np.float32))
            t += PAUSA_SEG
        voz, vel = VOCES[quien]
        a, sr = k.create(texto, voice=voz, speed=vel, lang=KLANG)
        assert sr == SR
        a = recorta(a.astype(np.float32))
        if quien != "narr":  # los personajes un pelín más bajos que el narrador
            a *= 0.92
        dur = len(a) / SR
        for w in tiempos_palabras(texto, dur, silencios(a)):
            palabras.append({"w": w["w"], "s": round(t + w["s"], 3), "e": round(t + w["e"], 3),
                             "line": n, "who": quien})
        audio.append(a)
        t += dur
    lineas.append({"line": n, "s": round(inicio_linea, 3), "e": round(t, 3),
                   "text": " ".join(s[1] for s in linea["segs"])})
audio.append(np.zeros(int(1.2 * SR), dtype=np.float32))
total = np.concatenate(audio)
total = total / max(1e-6, np.abs(total).max()) * 0.89

SALIDA.mkdir(parents=True, exist_ok=True)
sf.write(SALIDA / "voz.wav", total, SR)
(SALIDA / "palabras.json").write_text(json.dumps(palabras, ensure_ascii=False, indent=0))
(SALIDA / "lineas.json").write_text(json.dumps(lineas, ensure_ascii=False, indent=1))

habl = sum(w["e"] - w["s"] for w in palabras)
print(f"duración total {len(total) / SR:.2f} s, {len(palabras)} palabras, "
      f"{len(palabras) / (lineas[-1]['e'] - 0.25):.2f} palabras/s de media")
for l in lineas:
    print(f"{l['line']:>2} {l['s']:6.2f}-{l['e']:6.2f}  {l['text']}")
