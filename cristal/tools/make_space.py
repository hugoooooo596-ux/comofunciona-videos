"""Prepara la página pública (Hugging Face Space). La página solo contiene un arranque: el service worker descarga la app
desde GitHub en un commit fijo y la guarda en el móvil. Para publicar cambios basta con subir el sw.js nuevo.
Uso: python3 tools/make_space.py CARPETA_DE_SALIDA   (haz commit y push antes)"""
import json, pathlib, subprocess, sys
here = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=here, text=True).strip()
raw = f'https://raw.githubusercontent.com/hugoooooo596-ux/comofunciona-videos/{sha}/cristal/'
(out / 'index.html').write_text((here / 'tools' / 'space.html').read_text())
(out / 'sw.js').write_text(f"self.RAW = '{raw}';\n" + (here / 'sw.js').read_text())
m = json.loads((here / 'manifest.webmanifest').read_text()); m['start_url'] = './index.html'; m['id'] = './'
for i in m['icons']: i['src'] = raw + i['src']
(out / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False))
print(raw)
