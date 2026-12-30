# ¿Cómo funciona?

Vídeos verticales (1080×1920, 60 fps) del canal de TikTok «¿Cómo funciona?»: animación 2D en corte, voz en español y subtítulos palabra a palabra. Los vídeos terminados van en `videos/AAAA-MM-DD-tema.mp4`. Habla con el usuario en español.

## Skills: norma permanente del usuario

En cada tarea, antes de empezar:

1. Mira si alguna skill instalada encaja y úsala.
2. Si ninguna encaja y una skill podría mejorar el resultado, usa `find-skills` para buscarla.
3. Si encuentras una buena, instálala sin pedir permiso: el usuario lo ha autorizado de forma permanente. Esto sustituye al paso de `find-skills` que pide confirmación.

Para saludos o preguntas sencillas no hace falta buscar.

Al instalar:

- Prefiere autores oficiales o conocidos y skills con más de 1.000 instalaciones.
- Lee antes su `SKILL.md` y sus scripts. Si algo es sospechoso, no la instales y cuéntaselo al usuario.
- Instálala en el proyecto, no en global, y súbela al repo: `npx --yes skills add <owner/repo> --skill <nombre> -a claude-code`
- Di en una línea qué has instalado y para qué.

El permiso es para instalar skills. No cubre gastos importantes, publicar contenido ni borrar cosas.

## Qué usar

- Vídeo nuevo: `hyperframes`, en vertical (`--resolution portrait`) y a 60 fps (`render --fps 60`).
- Mantener el estilo del canal: toma como referencia los MP4 de `videos/` siguiendo `references/look.md` de `hyperframes`. `style-sampling` es para otros estilos ya hechos.
- Voz y efectos: usa el conector de ElevenLabs. Las skills `text-to-speech` y `sound-effects` sirven de guía para los textos y parámetros; su API directa necesita una clave válida en el entorno (el 30-12-2026 la guardada daba `Invalid API key`).
- Guarda en el repo el código de cada vídeo nuevo, no solo el MP4, para poder editarlo después.
- El usuario no quiere que HyperFrames envíe datos de uso: no mandes notas de uso (`events`) ni valoraciones (`feedback`).
