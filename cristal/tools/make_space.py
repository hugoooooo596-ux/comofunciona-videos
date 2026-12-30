"""Prepara la página pública (Hugging Face Space): tres archivos pequeños que cargan la app desde jsDelivr en un commit fijo.
Uso: python3 tools/make_space.py CARPETA_DE_SALIDA   (haz commit y push antes)"""
import json, pathlib, subprocess, sys
here = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=here, text=True).strip()
cdn = f'https://cdn.jsdelivr.net/gh/hugoooooo596-ux/comofunciona-videos@{sha}/cristal/'
# si un archivo no llega por un corte de red, recarga hasta cuatro veces
RETRY = '<script>addEventListener("error",e=>{const t=e.target;if(/^(SCRIPT|LINK)$/.test(t.tagName)&&(t.src||t.href||"").includes("/cristal/")){const n=+sessionStorage.rt||0;if(n<4){sessionStorage.rt=n+1;setTimeout(()=>location.reload(),900)}}},true);addEventListener("load",()=>setTimeout(()=>{if(document.documentElement.classList.contains("ready"))sessionStorage.removeItem("rt")},1500))</script>'
h = (here / 'index.html').read_text()
h = h.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<script>document.write(\'<link rel="manifest" href="\'+new URL("manifest.webmanifest",location.href)+\'">\')</script>\n{RETRY}\n<base href="{cdn}">', 1).replace('<link rel="manifest" href="manifest.webmanifest">\n', '', 1)
(out / 'index.html').write_text(h)
(out / 'sw.js').write_text(f"self.CDN = '{cdn}';\nimportScripts(self.CDN + 'sw.js');\n")
m = json.loads((here / 'manifest.webmanifest').read_text()); m['start_url'] = './index.html'; m['id'] = './'
for i in m['icons']: i['src'] = cdn + i['src']
(out / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False))
(out / 'README.md').write_text('---\ntitle: Cristal\nemoji: 🎧\ncolorFrom: red\ncolorTo: gray\nsdk: static\napp_file: index.html\nheader: mini\nshort_description: Reproductor de música personal\n---\n\nReproductor de música personal. Todo se guarda en el dispositivo de quien lo usa.\n')
print(cdn)
