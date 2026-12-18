#!/usr/bin/env python3
"""Pictures of the buttons: assets/icons/*.png (from the user) -> src/js/25s-button-icons.js.
Only the shape (alpha) is used: cut to what is drawn, put into a square 128 px, coloured light grey like the text of the buttons."""
import base64, glob, io, os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
GREY, S = (0xC8, 0xCB, 0xD2), 128
out = ["// made by tools/icon_pack.py from assets/icons/*.png: do not edit", "const BICO = {"]
for f in sorted(glob.glob("assets/icons/*.png")):
    a = Image.open(f).convert("RGBA").getchannel("A")
    a = a.crop(a.getbbox())
    k = S / max(a.size)
    a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    sq = Image.new("L", (S, S), 0)
    sq.paste(a, ((S - a.width) // 2, (S - a.height) // 2))
    # 16 steps of transparency of one colour: a palette picture, about 1 KB
    p = sq.point(lambda v: round(v / 17)).convert("L")
    im = Image.frombytes("P", p.size, p.tobytes())
    im.putpalette(list(GREY) * 16)
    b = io.BytesIO()
    im.save(b, "PNG", transparency=bytes(i * 17 for i in range(16)), bits=4)
    out.append('  %s: "%s",' % (os.path.basename(f)[:-4], base64.b64encode(b.getvalue()).decode()))
out.append("};")
open("src/js/25s-button-icons.js", "w").write("\n".join(out) + "\n")
print(sum(map(len, out)), "bytes")
