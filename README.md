# Strandead

Low-poly 3D survival game for the browser (three.js r128). The shipped build is the single file `index.html`
(open it in a browser, or enable GitHub Pages on `main`).

## Layout

- `src/js/*.js` - the game code, formatted with Prettier. It is ONE script split into numbered files (concatenated
  in file-name order, so all top-level declarations are shared):
  `00-core` (state, helpers), `01-prefabs`, `02-world-chunks`, `03-story-and-pois`, `04..05` landmarks and key places,
  `06-enemies-and-recipes`, `07-humans-and-van`, `09-interiors-furniture`, `10..12` roads, signs, vehicles,
  `13-towns`, `14-house-interiors`, `16..19` outpost, river, parks, villages, `20-plane-and-vaccine`, `21-drone`,
  `22-alien-ship`, `23-sweep-after-ship`, `24-lisne-village`, `25-models-and-textures`, `26-autosave-and-ui`.
- `src/index.template.html` - page shell and CSS (three.js is loaded from a CDN).
- `assets/models/*.glb` - every 3D model (Kenney kits, Quaternius, etc.); `order.json` is the embed order.
- `tools/build.py` - builds `index.html` by inlining the code and the models (base64) into the template.
- `index.html` - the built single-file game.

## Build

    python3 tools/build.py        # -> index.html
    prettier --write src/js       # optional formatting (config in .prettierrc)

Edit a file in `src/js/` (or add a model to `assets/models/` and its name to `order.json`), rebuild, commit.
