"""Revisa que cada función importada exista y que no se use ninguna sin importar."""
import re, pathlib, sys
raiz = pathlib.Path(__file__).resolve().parent.parent
exports = {}
for f in raiz.glob('js/*.js'):
    t = f.read_text(encoding='utf-8')
    exports[f.name] = set(re.findall(r'export (?:async )?(?:function|const|let) (\w+)', t)) | \
        {x.strip() for g in re.findall(r'export \{([^}]*)\}', t) for x in g.split(',')}
todos = set().union(*exports.values())
problemas = 0
for f in [*raiz.glob('js/*.js'), *raiz.glob('*.html')]:
    t = f.read_text(encoding='utf-8')
    importados = set()
    for nombres, mod in re.findall(r"import \{([^}]*)\} from '\.{1,2}/(?:js/)?([a-z-]+\.js)", t):
        for n in [x.strip() for x in nombres.split(',') if x.strip()]:
            importados.add(n)
            if n not in exports.get(mod, set()):
                print('NO EXISTE:', f.name, '->', mod, n); problemas += 1
    propios = exports.get(f.name, set()) | set(re.findall(r'(?:function|const|let|var|class) (\w+)', t))
    for n in todos:
        if re.search(r'(?<![\w.$\-])' + n + r'\s*\(', t) and n not in importados and n not in propios:
            print('USADO SIN IMPORTAR:', f.name, n); problemas += 1
print('Problemas:', problemas)
sys.exit(1 if problemas else 0)
