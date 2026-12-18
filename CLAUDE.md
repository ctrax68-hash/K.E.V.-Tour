# Working notes for Claude Code

K.E.V. Tour is a personal iPhone golf game: 18 real holes, three.js, no backend. `PLAN.md` is the plan. Work one phase at a time and stop at each "Done when".

## Commands

- `npm start` serves `app/` at http://localhost:5173
- `npm test` runs touch input and two full simulated rounds (headless Chromium, stepped clock)
- `npm run audit` compares the course with `course/facts.json`. Add `-- -v` to list passes too. It exits 1 while anything fails.
- `npm run views` writes all 18 tee views to `tests/out/views.jpg`

## Layout

- `app/game.js`: round flow, cameras, swing input, scoring, sound
- `app/physics.js`: flight, bounce, roll, trees, cup, club table
- `app/world.js`: loading, terrain, shaders, trees, water, bridges, clubhouse
- `app/course.json`: holes (`p` is tee, corners, pin in metres), trees, azaleas
- `app/height.png`: 1024 x 1024 heights, 16-bit split across red (high) and green (low)
- `app/surf.png`, `surf2.png`: signed distance to the edge of each surface, 8 m range, positive inside. `surf`: red fairway, green green, blue bunker. `surf2`: red water, green woods.
- `course/facts.json`: published facts, sources and tolerances
- `pipeline/v1/`: the old screenshot-based build. Run `prep.py`, `bake.py`, `trees.py` from that folder. Phase 2 replaces it.

World units are metres, x east, z south, origin 33.4996, -82.0224.

## Rules

- Never hand-edit generated course files. Fix the pipeline or `course/overrides.geojson`, then rebuild.
- Never loosen an audit tolerance or edit a fact to get a pass. Facts change only with a source link.
- Say when something is estimated. Do not describe the course as exact where `PLAN.md` section 2 says it cannot be known.
- The physics must sample the same heights the player sees. `hAt` in `world.js` matches the finest terrain mesh, so change both together.
- Decode data PNGs byte by byte as `world.js` does. Reading them back through a canvas can alter values in Safari.
- Custom shaders that write partial alpha must leave canvas alpha at 1, or trees get pale outlines.
- Once Phase 1 is done, nothing may load from another site at runtime. The app has to work in airplane mode. (Today three.js and the font still come from the web.)
- No club logos, Masters marks or copied photos. Reference photos stay in the git-ignored `ref/`.
- Headless Chromium here has no real GPU. It proves correctness, not speed. Speed claims need a debug report from the iPhone.

## Ball flight checks

The flight model was fitted to tour averages and matched them to within a few yards. If you touch lift, drag or the club table, recheck carries: driver 290, 7 iron 182, pitching wedge 143.
