# Strandead — notes for Claude

Low-poly 3D survival game for phones, three.js r128. One classic script (no modules) split into `src/js/*.js`,
concatenated in file-name order by `tools/build.py` into the single file `index.html` (~5 MB, models inlined).

## Working with the user
- Replies in Russian, short; in-game text in English. The user plays on a phone and sends screenshots and
  stats dumps (Debug → "Stats: copy short (15 lines)" or "Stats: copy full").
- Give explicit numbers; if the user gives none, pick one and say it. «Верни как было» = revert that change.
- Push only when the user says «запушь»: `git -c push.negotiate=true push origin main`.
- Prices: Google Sheet "Strandead: ресурсы" (id 1qDL8NcVYBKnG7JDfn5D0V5UuSrnKaXtq5eHhU_44Tzo, tabs "Задачи" and "Крафт", column K = id). The user edits it; read it only when asked («прочитай таблицу»), do not write to it unless asked; show what differs from the code before changing the prices. In the code: `PRC` (01) = the tasks (t_samples … t_launcher, the chainsaw t_saw), `rec` (01) = recipes and the three guns, `TKC` (20) = canister in `rec`; the talks and the tasks take their numbers from there (prTxt, prHave, prHas, prPay).
- Tried and taken back by the user (20.12.2026): another light, colour grade, pastel colours, patches in the grass (commits 31094fe and the one after it). He also wants no grass tufts, the blob shadows and the striped fields as they are. Green bands on the grass: taken back too; then a smooth gradient of two greens on the grass (gw in fldC, 17b), only on foot and in the car: from the plane the grass is one even green round houses and between fields, a block all of grass has wide bands too; all fields have wide bands, 2 to 4 wingspans (38-75 m) each (FLYG in fldC).
- Taken back too (23.12.2026): a bigger, brighter heart and health number; the health panel stays as it was.
- Unity port only when the web version is final.
- Never use the `low-detail-building-*` models (Kenney City Kit Commercial); the towers are `com-tower-e` = building-skyscraper-e.
- Text has two sizes only: headings `var(--th)` (Small 20 px, Large 26) and plain text `var(--tb)` (14 / 19), set by Settings → Text size (`body.dbig`, src/index.template.html). New UI text uses these variables, never px. Exceptions: the STRANDEAD logo, YOU DIED, icons, the small lines of the menu `var(--ts)` (11 / 16), the number under a picture on a button (17 / 23 % of the button, pictures 46 %, 34 % with a ring and a number: all goes with the size of the button), the text of the next task `.now`, the next task in the TASK COMPLETE banner `#tcb i`, the description in the recipe window `.rc-d` and the text of dialogues `#dt` = `calc(var(--tb) + 2px)` (16 / 21).
- Interior halls are `INTH` = 8 m high (03z-interior-look).
- Places of the stick and the buttons on a wide screen are taken from the user's picture of CoD Mobile (% of the screen, style in 09-interiors-furniture and #stick in the template), but Hit always stands 120 px over the row of Heal (less only where it would touch Debug) and the buttons of the row are at least 12 px apart; the game is always played horizontally (user, 18.12.2026): do not work on or test the tall screen.
- No invisible walls: a collision must fit what is seen. Things hidden while driving (benches, tables, fences) have `o.sm = 1`, a car passes them.

## Build, test, publish
    python3 tools/build.py      # -> index.html; fails on duplicate top-level functions or a syntax error
    node tools/smoke.js         # runs the built script in a node vm with a dummy THREE; prints {"errs":[...]}
Published as claude.ai artifact slug `7910a6fc-c3a0-4c1e-8f2c-8eb72bd895de`: publish_files with
`index.html` from the repo root (get the live version first for base_version).

## Map of the code (where to look)
- `00-core` state, helpers, ground material (GMAT), floorCol (old ground colour, only tints trees now)
- `01-prefabs` crafting recipes (`rec`), enemy AI main loop, camera, HUD message (`msgT`)
- speeds on foot: `HWALK` 9, `HRUN` 18 m/s, `FOEK` 1.5 = all aliens (01-prefabs)
- `02-world-chunks` chunk streaming (CHQ, chunkScan, streamMore), culling (`cull`), decor
- `03-story-and-pois` story stages (`Q.s`), tasks text, POIs; `03z-interior-look` interior walls/floors/beams
- `04`/`05` landmarks (cryo, hospital, biolab, workshop, armory), doors (`solidDoor`, `mkPad`)
- `06-enemies-and-recipes` enemy types `ET`, `die()` causes, burster/brute waves (`slam`), red arrows to enemies out of view within 40 m (THR, thrUpd, thrDraw)
- `07-humans-and-van` driving (`driveUpd`, `carHurt`, `CARFLY`)
- `09-interiors-furniture` `shoot()`, `crowdUpd` (crowd and hero keep-away), interior entry
- `10..12` roads, signs (`11b-sign-text` text atlas), vehicles; `13-towns` houses, building obstacles (`.bld`)
- `19-villages-and-market` also the inside of the supermarket: `MKPUT` (things), `MKOB` (collisions), `shopFill`; model `ic-shop` = Kenney Mini Shop by `tools/shop_pack.py`
- `14-house-interiors` NPC talks, medkits in the houses (30 % by chance, at least 2 in each town, village and park: medMin); `15` medkits (pickup boxes `boxMesh`: ic-medkit, ic-ammobox, ic-crate); `16..19` outpost, (all things of the parks: `tools/park_pack.py` → ic-*.glb, `kitObj`, their collisions `PKOB` in 01) river, wind farms (WFP), parks, villages, nests (`nestBoom`)
- `16-military-outpost`: flasks of the biolab: `tools/lab_pack.py`, `LABF` in 05; things of the bases by `tools/mil_pack.py` (ic-flag, ic-sandbags, ic-wallpanel, ic-tower), `kitMesh` puts many models into one mesh, `milBags/milTower/milFlag` with collisions
- `20-plane-and-vaccine` runway (STRIP, stripPut), Land on the runway or a road (landSpot), getting out to the nearest free place (outOf, 07), knockback of enemies (KNOCK, foePush), flight, bosses (`bossDown`), rockets (`rocketBlast`, `rktUpd`)
- `21-drone` (drGo: round trees and houses, drTurn: slow turn near a shot), `22-alien-ship` (nest, its capsules: nestPod, podOpen), `24-lisne-village` (per-frame updates list), `25-models-and-textures`
- `25a` juice, the damage as random alien letters, one for each point, at most 10 (popWord, POPG; `25a0` = outlines by `tools/alien_font.py`), `25b` audio, `25c` blob shadows, `25d` time/rain and the sun (SUN, sunPut), `25e` profiler + stats dump (WS, PROF), jerk tracker (JRK), flight jerk test (JT),
  `25q-stick` the stick is drawn in WebGL, `#stick` only catches the finger (DOM changes under a finger gave jerks on the tablet),
  `25r-aim-weapon` the weapon for the enemy under the crosshair (AIMW, aimBest) and auto fire (AFIRE, AUTOF in Settings), the axe chops by itself too (autoAxe), gunRad = how wide a gun hits,
  `25s-buttons` the look of all buttons on the screen (all dark and 60 % see-through, the health panel #hud too; no light rims on buttons and panels, only the windows (menu, recipe) have one; the text, the rings and the knob of the stick are light grey #c8cbd2, the text and pictures of the health panel too, only the heart has a colour; pictures instead of words: btnIco, data-i / data-n, from `assets/icons/*.png` by `python3 tools/icon_pack.py` → 25s-button-icons; no seconds or per cent on the buttons, the ring shows them; what has run out keeps its own picture with x0, a press always opens the Craft tab, crafting it there closes the tab and starts the thing: outMenu / OUTW in 01; Heal is always there) and their rings (a band inside the dark circle, which goes a little beyond it, `.pg`; btnRings: rounds in the magazine of the weapon in hand, 12 / 6 / 30, the number under it = magazines left with the one in the weapon: AMMOF, GMAG, gmagUpd, only shown, no reloading, saw, harvester, collector, mine, run, cloak, spray), violet strips at the edges under 30 % health (lowEdge),
  `25u-people-batch` all people (hum, 07) are drawn in batches: the same piece of all people is one InstancedMesh (PB, pbUpd after scene.updateMatrixWorld in 01); the pieces themselves are on layer 31 and keep their animation,
  the start menu (#mm in the template, menuState in 26): title and chunky buttons on the left (.mmb, they sink when pressed), the moon on the right; no save = no Continue and New game is yellow; Continue shows the chapter and a progress bar (user, 23.12.2026),
  `25t-wake-up` the beginning of a new game: waking in capsule 7 (WAKE, wakeUpd), the terminal by the door (wakeTerm, wakeLog); the Debug button shows only on claude.ai (`body.nodbg`, 01),
  `25f` laser, `25g` shader warm-up and `roomWarm` (a room is sent to the graphics chip whole on coming in), `25h-people` killing people (PKILL, max 50), car hits on people, `25i-impostors` pictures of far houses for the flight (IMP), `25p-park-flight` the trees and big things of the parks as pictures in flight (IMK, parkTrees, parkBig) and the far bridges (brFly); ~500 parks on the village lattice to 15 km from the city: parkNode, parksNear, parkRoad in `17b-fields`, `25j-flight-ground` ground shader in flight: fields, furrows, dirt roads (FGM), `25k-flight-trees` rows of trees in flight, no shadows (FTR; none near the runway: CLR, onApproach); `25l-flight-cars` cars in flight (FCR: real within 170 m, pictures IMV to 700 m); `25m-studios` the flats in ordinary houses (STU, STCOL 12 colour schemes, stPlan, studioPut): 50 plans in `tools/studios.txt` → `python3 tools/studios.py` → `assets/studios.json`, furniture (scale 3.15) in `assets/furniture.bin` (Kenney kit by `tools/furniture_pack.py`, then the Office Pack by `tools/office_pack.py`, list and sizes in `tools/office.txt`, then the cryo capsule by `tools/cryopod.py`); `25n-halls` the rooms of the named characters (HALLC colours, hallPut, furnished on entering: hallEnter): plans in `tools/halls_plan.py` → `python3 tools/halls.py` (checks overlaps and that all can be reached) → `assets/halls.json`; `17b-fields` the blocks of fields and their rows of trees (FLD), the land's colour `fldC` (GLSL, used by the ground underfoot GMAT and in flight)
- `26-autosave-and-ui` save/load (`saveGame`), targets of the tasks; `26a-menu` the menu: tabs on top, a list on the left, the chosen thing and one big button on the right (cwTab, MN, mnTasks, mnMake; `#craft` stays hidden, its buttons hold the rules); yellow = only an action (Go, Craft); what is chosen (tab, row, target) is light grey, the chosen On/Off almost white with dark text; the recipe window: light rim, yellow Got it (user, 23.12.2026); `27-endgame` capsules (POD), freed people; `99-start` loop

Use `grep -n` to find a function instead of reading whole files: they are long.
