# Cristal

Reproductor de música personal, sin anuncios, con interfaz oscura de cristal y fondos animados. Es una web sin dependencias ni compilación.

## Abrirla en local

```
cd cristal
python3 -m http.server 8000
```

Abre `http://localhost:8000`. Publicada en un sitio con HTTPS se puede instalar en el móvil («Añadir a pantalla de inicio») y funciona sin conexión.

## Archivos

- `index.html`, `styles.css`: estructura y aspecto
- `app.js`: reproductor, biblioteca, playlists, carpetas y personalización
- `scenes.js`: los trece fondos animados (shaders WebGL), con la galaxia a resolución nativa
- `data.js`: temas, paletas, iconos, canciones de prueba y carátulas generadas
- `tags.js`: lee título, artista, letra y carátula de MP3, M4A y FLAC
- `sw.js`, `manifest.webmanifest`: instalación y modo sin conexión
- `demo/`: seis canciones de prueba originales, creadas con `tools/make_demo.py`

La música que añades se guarda solo en tu navegador, en ese dispositivo.

## Portada viva, detector y música de internet

- `cover.js`: la portada como lámina de vidrio en 3D (WebGL) y la esfera del detector. Se desliza para cambiar de canción, se baja para cerrar y con dos toques marca «Me gusta».
- `online.js`: reconocimiento con AudD, catálogo y fragmentos de 30 s de Deezer y Apple, y canciones enteras de Audius.
- `full.js`: canciones enteras con el buscador y el reproductor oficiales de YouTube. Necesita una clave gratis de YouTube Data API v3, que también se guarda solo en el dispositivo. El vídeo tiene que verse mientras suena, según sus normas.
- `spotify.js`: con una cuenta Premium, busca y reproduce canciones enteras con las herramientas oficiales de Spotify (inicio de sesión PKCE, buscador y reproductor web). Puede sonar dentro de Cristal o en la app de Spotify del móvil que se elija. El Client ID no es secreto; el permiso se guarda solo en el dispositivo y se quita desde Estilo. Con Spotify conectado, la búsqueda en internet usa solo Spotify.
- El detector necesita https, permiso de micrófono y una clave personal de AudD, que se guarda solo en el dispositivo. No escribas ninguna clave en el código.
- `tools/make_covers.js`: dibuja las portadas de las canciones de prueba.
