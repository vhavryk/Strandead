#!/usr/bin/env python3
"""Build the single-file game: python3 tools/build.py  ->  index.html
Inlines src/game.js into src/index.template.html and embeds every assets/models/*.glb
(as base64, in assets/models/order.json order) in place of /*@MODELS@*/."""
import base64, json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
order = json.load(open(os.path.join(root, 'assets/models/order.json')))
models = '{' + ','.join('"%s":"%s"' % (k, base64.b64encode(open(os.path.join(root, 'assets/models/%s.glb' % k), 'rb').read()).decode()) for k in order) + '}'
game = rd('src/game.js').replace('/*@MODELS@*/', models)
html = rd('src/index.template.html').replace('/*@GAME@*/', game)
open(os.path.join(root, 'index.html'), 'w', encoding='utf-8').write(html)
print('index.html', len(html) // 1024, 'KB')
