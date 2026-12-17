# Strandead — notes for Claude

Low-poly 3D survival game for phones, three.js r128. One classic script (no modules) split into `src/js/*.js`,
concatenated in file-name order by `tools/build.py` into the single file `index.html` (~5 MB, models inlined).

## Working with the user
- Replies in Russian, short; in-game text in English. The user plays on a phone and sends screenshots and
  stats dumps (Debug → "Stats: copy short (15 lines)" or "Stats: copy full").
- Give explicit numbers; if the user gives none, pick one and say it. «Верни как было» = revert that change.
- Push only when the user says «запушь»: `git -c push.negotiate=true push origin main`.
- Unity port only when the web version is final.

## Build, test, publish
    python3 tools/build.py      # -> index.html; fails on duplicate top-level functions or a syntax error
    node tools/smoke.js         # runs the built script in a node vm with a dummy THREE; prints {"errs":[...]}
Published as claude.ai artifact slug `7910a6fc-c3a0-4c1e-8f2c-8eb72bd895de`: publish_files with
`index.html` from the repo root (get the live version first for base_version).

## Map of the code (where to look)
- `00-core` state, helpers, ground material (GMAT), floorCol (old ground colour, only tints trees now)
- `01-prefabs` crafting recipes (`rec`), enemy AI main loop, camera, HUD message (`msgT`)
- `02-world-chunks` chunk streaming (CHQ, chunkScan, streamMore), culling (`cull`), decor
- `03-story-and-pois` story stages (`Q.s`), tasks text, POIs; `03z-interior-look` interior walls/floors/beams
- `04`/`05` landmarks (cryo, hospital, biolab, workshop, armory), doors (`solidDoor`, `mkPad`)
- `06-enemies-and-recipes` enemy types `ET`, `die()` causes, burster/brute waves (`slam`)
- `07-humans-and-van` driving (`driveUpd`, `carHurt`, `CARFLY`)
- `09-interiors-furniture` `shoot()`, `crowdUpd` (crowd and hero keep-away), interior entry
- `10..12` roads, signs (`11b-sign-text` text atlas), vehicles; `13-towns` houses, building obstacles (`.bld`)
- `14-house-interiors` NPC talks; `15` medkits; `16..19` outpost, river, parks, villages, nests (`nestBoom`)
- `20-plane-and-vaccine` flight, bosses (`bossDown`), rockets (`rocketBlast`, `rktUpd`)
- `21-drone`, `22-alien-ship`, `24-lisne-village` (per-frame updates list), `25-models-and-textures`
- `25a` juice, `25b` audio, `25c` blob shadows, `25d` time/rain, `25e` profiler + stats dump (WS, PROF), jerk tracker (JRK), flight jerk test (JT),
  `25f` laser, `25g` shader warm-up, `25h-people` killing people (PKILL, max 50), car hits on people, `25i-impostors` pictures of far houses for the flight (IMP), `25j-flight-ground` ground shader in flight: fields, furrows, dirt roads (FGM), `25k-flight-trees` rows of trees in flight (FTR); `17b-fields` the blocks of fields and their rows of trees (FLD), the land's colour `fldC` (GLSL, used by the ground underfoot GMAT and in flight)
- `26-autosave-and-ui` save/load (`saveGame`), tasks tab; `27-endgame` capsules (POD), freed people; `99-start` loop

Use `grep -n` to find a function instead of reading whole files: they are long.
