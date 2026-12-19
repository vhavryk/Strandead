#!/usr/bin/env python3
"""The alien letters of the damage: python3 tools/alien_font.py FONT.ttf -> src/js/25a0-alien-letters.js
Only the outlines of A-Z are taken (as SVG paths, y down), 100 units = the height of the em. The font file itself is not in the repo:
We Come In Peace BB by Nate Piekos, Blambot.com (the user's file; its licence: blambot.com)."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1])
g, c, k = f.getGlyphSet(), f.getBestCmap(), 100 / f["head"].unitsPerEm
out = ["// made by tools/alien_font.py: do not edit. [width, path] of the letters A-Z of We Come In Peace BB (Nate Piekos, Blambot.com)", "const ALPH = ["]
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
    b = BoundsPen(g); g[c[ord(ch)]].draw(b)
    x0, y0, x1, y1 = b.bounds
    p = SVGPathPen(g, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip(".") if v % 1 else str(int(v)))
    # every letter starts at x = 0, its middle at y = 0
    g[c[ord(ch)]].draw(TransformPen(p, (k, 0, 0, -k, -x0 * k, (y0 + y1) / 2 * k)))
    out.append('  [%.1f, "%s"], // %s' % ((x1 - x0) * k, p.getCommands(), ch))
out.append("];")
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
open("src/js/25a0-alien-letters.js", "w").write("\n".join(out) + "\n")
print(sum(map(len, out)), "bytes")
