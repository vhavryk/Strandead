#!/usr/bin/env python3
"""Build the single-file game:  python3 tools/build.py  ->  index.html

The code in src/js/*.js is ONE script split into numbered files; they are concatenated in
file-name order (so top-level const/let/function declarations are shared, as before).
The models in assets/models/*.glb are embedded as base64 in place of "@@MODELS@@"
(order from assets/models/order.json)."""
import base64, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(root, *a)
order = json.load(open(P('assets', 'models', 'order.json')))
# every model back to back in one gzipped blob (about 4x smaller than plain base64), with a name/offset/length index;
# the game unpacks it with the browser's DecompressionStream (see kunpack in 25-models-and-textures.js)
import gzip
blob, idx = bytearray(), []
for k in order:
    d = open(P('assets', 'models', k + '.glb'), 'rb').read()
    idx.append([k, len(blob), len(d)])
    blob += d
models = json.dumps({'z': base64.b64encode(gzip.compress(bytes(blob), 9, mtime=0)).decode(), 'i': idx}, separators=(',', ':'))
game = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(P('src', 'js', '*.js'))))
# guard 1: the same top-level function name twice in one script silently replaces the first one (this broke the game
# twice), so the build stops on it
dup = {}
for f in sorted(glob.glob(P('src', 'js', '*.js'))):
    for m in re.finditer(r'^function\s+([A-Za-z0-9_$]+)\s*\(', open(f, encoding='utf-8').read(), re.M):
        dup.setdefault(m.group(1), []).append(os.path.basename(f))
bad = {k: v for k, v in dup.items() if len(v) > 1}
if bad:
    sys.exit('build stopped: function defined twice: ' + '; '.join('%s in %s' % (k, ', '.join(v)) for k, v in bad.items()))
# guard 3: the first frame (loop();) must be started only from the last file, after every declaration
files = sorted(glob.glob(P('src', 'js', '*.js')))
starts = [os.path.basename(f) for f in files if re.search(r'^loop\(\);', open(f, encoding='utf-8').read(), re.M)]
if starts != [os.path.basename(files[-1])]:
    sys.exit('build stopped: loop(); must be called once, in the last file (%s), found in: %s' % (os.path.basename(files[-1]), starts))
# guard 2: syntax (node --check), when node is installed
if shutil.which('node'):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t:
        t.write(game)
    r = subprocess.run(['node', '--check', t.name], capture_output=True, text=True)
    os.unlink(t.name)
    if r.returncode:
        sys.exit('build stopped: syntax error\n' + r.stderr[-1500:])
# the furniture of the studio flats and the halls with their plans (25m-studios.js, 25n-halls.js): one more gzipped blob
fj = json.load(open(P('assets', 'furniture.json')))
fb = open(P('assets', 'furniture.bin'), 'rb').read()
furn = json.dumps({'z': base64.b64encode(gzip.compress(fb + b'{"s":' + open(P('assets', 'studios.json'), 'rb').read() + b',"h":' + open(P('assets', 'halls.json'), 'rb').read() + b'}', 9, mtime=0)).decode(),
                   'n': len(fb), 'mats': fj['mats'], 'i': fj['i']}, separators=(',', ':'))
assert game.count('"@@FURN@@"') == 1
game = game.replace('"@@FURN@@"', furn)
# the build's own short code (from the sources), shown in the stats dump
assert game.count('@@BUILD@@') == 1
mbg = open(P('assets', 'menu-bg.jpg'), 'rb').read()  # the picture behind the start menu (a scene of the game at sunset)
game = game.replace('@@BUILD@@', hashlib.sha256((game + open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'index.template.html')).read()).encode() + mbg).hexdigest()[:6])
assert game.count('"@@MODELS@@"') == 1
game = game.replace('"@@MODELS@@"', models)
html = open(P('src', 'index.template.html'), encoding='utf-8').read()
assert html.count('@@MENUBG@@') == 1
# the sky that the river mirrors (17-river-and-trees.js)
assert game.count('@@RIVSKY@@') == 1
game = game.replace('@@RIVSKY@@', 'data:image/webp;base64,' + base64.b64encode(open(P('assets', 'river-sky.webp'), 'rb').read()).decode())
html = html.replace('@@MENUBG@@', 'data:image/jpeg;base64,' + base64.b64encode(mbg).decode()).replace('/*@GAME@*/', game)
open(P('index.html'), 'w', encoding='utf-8').write(html)
print('index.html', len(html) // 1024, 'KB from', len(glob.glob(P('src', 'js', '*.js'))), 'source files')
