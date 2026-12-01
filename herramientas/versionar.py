"""Pone un número de versión (?v=...) a todos los archivos CSS y JS antes de publicar.

Así el navegador nunca mezcla archivos nuevos con copias viejas guardadas en su memoria
(GitHub Pages deja que se guarden unos 10 minutos).

Uso, desde la carpeta del proyecto:
  python3 herramientas/versionar.py           pone (o actualiza) la versión
  python3 herramientas/versionar.py --quitar  la quita (cómodo mientras se edita)
"""
import hashlib
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ARCHIVOS_FUENTE = sorted([*RAIZ.glob('js/*.js'), *RAIZ.glob('css/*.css')])

# La versión depende del contenido: si nada cambió, la versión tampoco.
def contenido_sin_versiones(ruta):
    return re.sub(r'\?v=[0-9a-f]+', '', ruta.read_text(encoding='utf-8'))

huella = hashlib.sha1()
for ruta in ARCHIVOS_FUENTE:
    huella.update(contenido_sin_versiones(ruta).encode('utf-8'))
VERSION = huella.hexdigest()[:8]

# import ... from './x.js'   |   import('./x.js')   |   src="js/x.js"   |   href="css/x.css"
PATRONES = [
    re.compile(r"""((?:from|import)\s*\(?\s*['"])(\.{1,2}/[^'"?]+\.js)(?:\?v=[0-9a-f]+)?(['"])"""),
    re.compile(r"""((?:src|href)=["'])((?:js|css)/[^"'?]+\.(?:js|css))(?:\?v=[0-9a-f]+)?(["'])"""),
]

QUITAR = '--quitar' in sys.argv
cambiados = []
for ruta in [*RAIZ.glob('*.html'), *RAIZ.glob('js/*.js')]:
    texto = ruta.read_text(encoding='utf-8')
    nuevo = texto
    for patron in PATRONES:
        if QUITAR:
            nuevo = patron.sub(lambda m: f'{m.group(1)}{m.group(2)}{m.group(3)}', nuevo)
        else:
            nuevo = patron.sub(lambda m: f'{m.group(1)}{m.group(2)}?v={VERSION}{m.group(3)}', nuevo)
    if nuevo != texto:
        ruta.write_text(nuevo, encoding='utf-8')
        cambiados.append(ruta.relative_to(RAIZ).as_posix())

print(('Versiones quitadas' if QUITAR else f'Versión {VERSION}') + f' · {len(cambiados)} archivos actualizados')
