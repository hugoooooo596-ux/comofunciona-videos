# En este pueblo… (mentiras = bloques)

Short vertical (1080×1920, 30 fps, ~70 s) al estilo de los vídeos virales "In this town / En este pueblo":
un narrador cuenta una historia de un pueblo con una regla imposible, y personajes de bloques la representan.

**Historia:** en este pueblo, cada vez que mientes, te sale un bloque en la cabeza. El alcalde tiene 47 y jura que
ninguno es suyo. El protagonista nunca ha tenido ni uno… hasta que Lucía le reta a mentir y al alcalde le salen tres
bloques más. Giro: el alcalde lleva 14 años cargando con sus mentiras.

Todo es original y se genera con código: guion, voces, pueblo 3D, personajes, música y efectos. No usa material de terceros.

## Archivos
| Archivo | Qué hace |
|---|---|
| `guion.json` | El guion, frase a frase, con quién habla cada trozo (narrador, Paco, Lucía) |
| `voz.py` | Genera la voz con Kokoro (local, gratis) y el tiempo de cada palabra |
| `mundo.js` | Texturas, edificios, plaza, árboles, farolas, coches |
| `personajes.js` | Personajes de 6 bloques, caras dibujadas, poses y torres de bloques |
| `escena.js` | Reparto, posiciones por instante, cámara plano a plano, luz, subtítulos y pegatinas |
| `escena.html` / `render.mjs` | Renderiza fotogramas con Chromium (Three.js) y los pasa a ffmpeg |
| `audio.py` | Música y efectos sintetizados, mezcla con la voz |

## Cómo se genera
```bash
# 1. voz (modelos de Kokoro: kokoro-v1.0.onnx y voices-v1.0.bin en $MODELOS)
python3 -I voz.py $MODELOS $BUILD
# 2. vídeo (three, @fontsource/fredoka en $NM/node_modules)
node render.mjs $NM/node_modules $BUILD stills $BUILD/fotos 1.5 10 30   # fotos de prueba
node render.mjs $NM/node_modules $BUILD video $BUILD/video.mp4         # vídeo completo (~1-2 s por fotograma)
# 3. audio y montaje
python3 -I audio.py $BUILD
ffmpeg -i $BUILD/video.mp4 -i $BUILD/mezcla.wav -map 0:v -map 1:a -c:v copy \
  -af loudnorm=I=-15:TP=-1.5:LRA=11 -c:a aac -b:a 192k -shortest final.mp4
```

Para otra historia: cambia `guion.json`, regenera la voz, y ajusta en `escena.js` los cortes (`T.cut`, anclados a
palabras), las posiciones del reparto (`states`) y los planos (`camPlan`).
