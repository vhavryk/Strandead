#!/usr/bin/env python3
"""The things of the military base (flag, sandbags, wall panel, watchtower): downloaded GLBs -> assets/models/ic-<name>.glb, like the things
of the parks (load and save come from park_pack.py), in metres, in the base's own colours.
usage: python3 tools/mil_pack.py <folder with flag bags wall tower .glb>"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "park_pack.py")).read().split('\n\nP, N, C = load("bench")')[0])

P, N, C = load("flag")  # Quaternius. 8 m; the cloth flies to +x. save() puts the middle at 0: the pole stands at x = -2.0
pole = P[:, 0] < 0.09
red = C[:, 1] < C[:, 0] * 0.6
C[red], C[~red] = hexc(0x4E7A3A), hexc(0xB4B8C0)
print("pole x", (P[~red][:, 0].min() + P[~red][:, 0].max()) / 2 * 2 - (P[:, 0].min() + P[:, 0].max()) / 2 * 2)
save("flag", P * 2, flat(P), C)
P, N, C = load("bags")  # J-Toastie. 3.2 m long along z, the middle bulges to +x
K = np.array([0.92 + 0.16 * np.modf(abs(np.sin(q @ [12.9, 78.2, 37.7])) * 437.5)[0] for q in P.reshape(-1, 3, 3).mean(1).round(1)])
save("sandbags", P * (3.2 / np.ptp(P[:, 2])), flat(P), np.repeat(hexc(0xB9A77A)[None] * K[:, None], 3, 0).clip(0, 255), 0.04)
P, N, C = load("wall")  # Kenney. One panel, 1 m wide along z, 1 m high, 1 m thick: the game stretches it
P = (P - P.min(0)) / np.ptp(P, axis=0)
save("wallpanel", P, flat(P), np.tile(hexc(0xFFFFFF), (len(P), 1)))
P, N, C = load("tower")  # Quaternius. 9.9 m with its little flag, 3.9 m wide
red = C[:, 1] < C[:, 0] * 0.6
C[red], C[~red] = hexc(0x5C6B42), hexc(0x8A6A4A)
save("tower", P * 2.6, flat(P), C)
