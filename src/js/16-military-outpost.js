// ---- military outpost ----
function buildMilitary(g) {
  const sb = (x, z, w, d) => {
    A(g, Bx(w, 1.1, d), 0xb9a77a, x, 0.55, z);
    ob(g, x, z, Math.max(w, d) / 2 + 0.3, "military");
  };
  sb(-8, -9, 10, 1.2);
  sb(8, -9, 10, 1.2);
  sb(-13, 0, 1.2, 16);
  sb(13, 0, 1.2, 16);
  sb(-8, 8, 10, 1.2);
  sb(8, 8, 10, 1.2);
  A(g, Co(3.2, 3.4, 6), 0x5a6e3a, -7, 1.7, -3);
  ob(g, -7, -3, 3, "military");
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    A(g, Bx(0.25, 5, 0.25), 0x6b4a3a, 8 + x * 1.2, 2.5, -4 + z * 1.2);
  A(g, Bx(3.2, 0.3, 3.2), 0x6b4a3a, 8, 5.1, -4);
  A(g, Bx(3.4, 0.9, 0.2), 0x5a6e3a, 8, 5.8, -5.6);
  ob(g, 8, -4, 2, "military");
  for (const [x, z] of [
    [-3, -6],
    [-1.8, -6.4],
  ]) {
    A(g, Bx(1.2, 1.2, 1.2), 0x4a5a3a, x, 0.6, z);
    ob(g, x, z, 0.9, "military");
  }
  carAt(g, "police", 5, 3, -0.5);
  A(g, Cy(0.1, 0.1, 6, 5), 0x44445a, -3, 3, 10.5);
  A(g, Bx(1.8, 1.1, 0.1), 0x4a6a3a, -2.1, 5.2, 10.5);
}
let REX = 0;
function talkSapper(n) {
  const N = n.name;
  if (Q.s < 8)
    talkLines(N, [
      "Bohdan, sapper. This is my demolition shop in Diana. Explosives are my trade.",
      "Come back when you know what you are going to blow up.",
    ]);
  else if (Q.s == 8)
    talkLines(
      N,
      [
        "Rex sent you? So that is the alien ship. A normal charge will not do.",
        "I need a special detonator. It is in the crate right here in my shop. Take it.",
        "Then bring me five crystals and four wood for the casing, and I will build you a bomb.",
      ],
      () => {
        Q.s = 9;
        say("Task: take the detonation magazine from the crate in the shop");
      },
    );
  else if (Q.s == 9) talkLines(N, ["The magazine is in the crate here in the shop. Just take it."]);
  else if (Q.s == 10) {
    if (inv.mag && inv.crystal >= 5 && inv.wood >= 4)
      talkLines(
        N,
        [
          "That is it. Give me a minute…",
          "Done. The bomb is ready. But you cannot walk up to that ship: it is crawling with guards.",
          "Engineer Tess can make a cloak that hides you, but she needs tissue from every kind of alien: ten of each.",
          "And take the bomb recipe: wood, crystals and a gland. Alien nests burn nicely.",
        ],
        () => {
          inv.mag = 0;
          inv.crystal -= 5;
          inv.wood -= 4;
          gear.bomb = (gear.bomb || 0) + 1;
          window.UNL.bomb = 1;
          Q.s = 11;
          ui();
          say(
            "Bomb received and recipe unlocked: you can craft more. Task: kill 10 enemies of every type, then go to Tess",
          );
        },
      );
    else
      talkLines(N, [
        "I need the magazine plus 5 crystals and 4 wood. You have: magazine " +
          (inv.mag ? "yes" : "no") +
          ", crystals " +
          inv.crystal +
          "/5, wood " +
          inv.wood +
          "/4.",
      ]);
  } else
    talkLines(N, [
      "The ship is 2 km east of the supermarket. Plant the bomb and run. Thirty seconds. Good luck.",
    ]);
}
function talkRex(n) {
  const N = n.name;
  if (!REX)
    talkLines(
      N,
      [
        "Halt. Show me your hands… you are not coughing? Rare.",
        "I am Rex, I hold this post. They left the patrol car here with the radio, but the police are long gone.",
        "If you want a gun, find Aid in the east. He can teach you to build a pistol.",
        "Let me patch you up. You will not get far without a bandage.",
      ],
      () => {
        REX = 1;
        hp = MAXHP;
        bleed = false;
        ui();
        say("Rex bandaged you: health restored");
      },
    );
  else if (Q.s == 7)
    talkLines(
      N,
      [
        "Radio from the survivors: everyone is hiding. The streets belong to the aliens now, about a thousand of them.",
        "Their mothership landed 2 km east of the supermarket. We have to blow it up. Our sapper, Bohdan, has a demolition shop in the village of Diana, 2 km south along the road. Go to him.",
      ],
      () => {
        Q.s = 8;
        say("Task: find Sapper Bohdan in the village of Diana (2 km south)");
      },
    );
  else if (Q.s >= 8)
    talkLines(N, ["Bohdan is the man for the job. His shop is in Diana, 2 km south. Stay alive."]);
  else talkLines(N, ["Stay on the roads. The aliens are faster in the open."]);
}
