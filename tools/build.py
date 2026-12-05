#!/usr/bin/env python3
"""Build the single-file game:  python3 tools/build.py  ->  index.html

The code in src/js/*.js is ONE script split into numbered files; they are concatenated in
file-name order (so top-level const/let/function declarations are shared, as before).
The models in assets/models/*.glb are embedded as base64 in place of "@@MODELS@@"
(order from assets/models/order.json)."""
import base64, glob, json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(root, *a)
order = json.load(open(P('assets', 'models', 'order.json')))
models = '{' + ','.join('"%s":"%s"' % (k, base64.b64encode(open(P('assets', 'models', k + '.glb'), 'rb').read()).decode()) for k in order) + '}'
game = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(P('src', 'js', '*.js'))))
assert game.count('"@@MODELS@@"') == 1
game = game.replace('"@@MODELS@@"', models)
html = open(P('src', 'index.template.html'), encoding='utf-8').read().replace('/*@GAME@*/', game)
open(P('index.html'), 'w', encoding='utf-8').write(html)
print('index.html', len(html) // 1024, 'KB from', len(glob.glob(P('src', 'js', '*.js'))), 'source files')
