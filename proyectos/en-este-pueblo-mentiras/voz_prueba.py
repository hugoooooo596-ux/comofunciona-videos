import sys, soundfile as sf
from kokoro_onnx import Kokoro
d = sys.argv[1]
k = Kokoro(f"{d}/kokoro-v1.0.onnx", f"{d}/voices-v1.0.bin")
print([v for v in k.get_voices() if v[:2] in ("ef","em")])
txt = "En este pueblo, cada vez que dices una mentira, te sale un bloque en la cabeza."
for v in ["em_alex","em_santa","ef_dora"]:
    for sp in [1.0, 1.15]:
        a, sr = k.create(txt, voice=v, speed=sp, lang="es")
        sf.write(f"{d}/prueba_{v}_{sp}.wav", a, sr)
        print(v, sp, round(len(a)/sr,2), "s", round(16/(len(a)/sr),2), "palabras/s", "max", float(abs(a).max()))
