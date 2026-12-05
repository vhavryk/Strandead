# Strandead

Low-poly 3D survival game for the browser (three.js r128). The shipped build is the single file `index.html`
(open it in a browser, or enable GitHub Pages on `main`).

## Layout

- `src/game.js` - all game code (about 660 KB, one script; the models are injected at build time).
- `src/index.template.html` - page shell, CSS and script tags (three.js is loaded from a CDN).
- `assets/models/*.glb` - every 3D model (Kenney city/furniture/car/character kits, Quaternius, etc.); `order.json` is the embed order.
- `tools/build.py` - builds `index.html` by inlining `src/game.js` and the models (base64) into the template.
- `index.html` - the built single-file game.

## Build

    python3 tools/build.py

Edit `src/game.js` (or add/replace a model in `assets/models/`, and add its name to `order.json`), rebuild, commit.
