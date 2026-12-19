# Working notes for Claude Code

K.E.V. Tour is a personal iPhone golf game: 18 real holes, three.js, no backend. `PLAN.md` is the plan. Work one phase at a time and stop at each "Done when".

## Commands

- `npm start` runs the Vite dev server at http://localhost:5173
- `npm run build` writes the installable app to `dist/`; `npm run preview` serves that build
- `npm test` builds, then runs touch input, two full simulated rounds and `tests/app.py` (save and resume, lost graphics, offline reload, landscape, debug overlay) against `dist/` served at `/K.E.V.-Tour/` (headless Chromium, stepped clock). Any request to another site fails the tests. If Playwright's own browser is missing, set `PW_CHROMIUM` to a Chrome binary.
- `npm run audit` compares the course with `course/facts.json`. Add `-- -v` to list passes too. It exits 1 while anything fails; `-- --gate` exits 1 only on fails not listed in `course/audit_open.json`.
- `npm run views` writes all 18 tee views to `tests/out/views.jpg`
- `python3 tests/compare.py NAME [holes]` writes tee and approach views (default holes 1, 6, 10, 12, 13) to `tests/out/compare-NAME.jpg`, for Phase 3 before and after
- `npm run icons` redraws the app icons into `public/icons/`
- Every push runs `.github/workflows/pages.yml` (audit report, audit gate, tests, build). Pushes to `main` also deploy to GitHub Pages.

## Layout

- `index.html`: page, styles and HUD markup. `vite.config.js`: build, manifest and service worker.
- `src/game.js`: round flow, cameras (TV tower and green cameras, last-shot replay at 30 Hz), swing input, scoring, sound, saving after every shot, automatic quality in `perf()`
- `src/post.js`: the finish pass (multisampled half-float target, bloom, background blur on close-ups, then the film curve). `?post=0` turns it off. `src/fx.js`: sand and water splashes
- `src/shell.js`: build stamp, update prompt, install tip, screen wake lock, `?debug=1` overlay
- `src/physics.js`: flight, bounce, roll, trees, cup, club table
- `src/world.js`: loading, terrain (8 x 8 chunks of 176 m), shaders, sky, water, bridges, clubhouse, scoreboards, the three lights (`LIGHTS`, stored in `kev.light`) (static props are merged into one mesh per material to keep draw calls down)
- `src/trees.js`: trees, all drawn by code at load: full 3D under 60 m, lighter 3D to 160 m, pictures baked at load from 8 angles (with normals) beyond. `src/species.js`: the 11 species and their crown shapes, shared with the physics so a ball hits what is drawn.
- `public/course/course.json`: holes (`p` is tee, corners, pin in metres; `pins` are Thursday to Sunday, `pin_src` says where each came from), `greens` (per hole: x, z, radius, mean height, Softer greens scale), trees (x, z, kind, height), azaleas, scoreboards, the clubhouse oak. Softer greens is applied in `world.js` `setGreens`, which rebuilds heights, slopes and the mesh together; the choice is stored in `kev.greens`.
- `public/course/height.png`: 1024 x 1024 heights, 16-bit split across red (high) and green (low)
- `public/course/shade.webp`, `shade_am.webp`, `shade_pm.webp`: baked tree and azalea shadows for midday, morning and late Sunday (grey, 2048 x 2048; sun vectors in course.json `suns`). The game darkens the woods itself from `surf2`'s woods distance, and swaps the baked shadows for the live shadow map near the player (`shadows()` in `world.js`).
- `public/course/surf.png`, `surf2.png`: signed distance to the edge of each surface, 8 m range, positive inside. `surf`: red fairway, green green, blue bunker. `surf2`: red water, green woods, blue azalea beds (pine straw).
- `course/facts.json`: published facts, sources and tolerances
- `pipeline/v2/`: the course build from source data. `pip install -r pipeline/v2/requirements.txt`, then from the repo root: `python3 pipeline/v2/fetch.py dem naip osm lidar` (downloads into the git-ignored `pipeline/cache/`, about 1 GB), `osm.py`, `lidar.py`, `trees.py` (which treetops still stand in the 2025 photo; `trees.py check` draws the hand-check images), then `cd pipeline/v2 && python3 bake.py`. Then `edges.py` measures every bunker, green and water outline against the photo into `course/edges.json`, which the audit reads; rerun it after any outline change. `edges.py --fix` retraces the shapes marked `trace` in `course/edge_review.json` into the overrides (then bake again). `overlay.py all` draws each hole and its four pins on the 2025 aerial photo into `docs/holes/`, which is git-ignored until the photo licence is confirmed.
- `course/overrides.geojson`: hand corrections applied on top of OpenStreetMap, each with a reason. `course/provenance.md`: source, date and A/B/C category of every feature, and the evidence for each audit fail. `course/edge_review.json`: the by-eye verdict on each outline more than 1 m from the photo. `course/pins.json`: pin areas per day, with sources. `course/audit_open.json`: audit fails waiting for the owner's decision; `tools/audit.py --gate` (run in CI) blocks the deploy on any other fail.
- `pipeline/v1/`: the old screenshot-based build, kept for reference only.

World units are metres, x east, z south, origin 33.4996, -82.0224.

## Rules

- Never hand-edit generated course files. Fix the pipeline or `course/overrides.geojson`, then rebuild.
- Never loosen an audit tolerance or edit a fact to get a pass. Facts change only with a source link.
- Say when something is estimated. Do not describe the course as exact where `PLAN.md` section 2 says it cannot be known.
- The physics must sample the same heights the player sees. `hAt` in `world.js` matches the finest terrain mesh, so change both together.
- Decode data PNGs byte by byte as `world.js` does. Reading them back through a canvas can alter values in Safari.
- Custom shaders that write partial alpha must leave canvas alpha at 1, or trees get pale outlines.
- Light is linear with ACES tone mapping. Every custom shader works in linear (`lin()` decodes a colour chosen in sRGB), ends with `OUT` from `world.js`, and uses the shared `AMB`/`SUNL` light; colour textures get `SRGBColorSpace`, data textures none. Anything that should cast a live shadow goes on layer 2. With the finish pass on, the scene is drawn into a render target, so three.js skips tone mapping there and `post.js` applies it once; do not tone map twice.
- `tests/app.py` checks `gl.getError()` after drawing several holes. WebGL errors can hide geometry without throwing (a compare-mode shadow sampler once made the far trees vanish).
- Nothing may load from another site at runtime. The app has to work in airplane mode. three.js and Barlow Condensed are bundled from npm, and every built file is precached by the service worker.
- Saved rounds are versioned (`kev.round`, `v`, now 3 with the pin day; a v2 save plays Thursday's pins). If the format changes, bump the version and keep loading the old one. The pin day for new rounds is stored in `kev.day`.
- Updates are offered only on the start screen. Never reload during a round.
- No club logos, Masters marks or copied photos. Reference photos stay in the git-ignored `ref/`.
- Headless Chromium here has no real GPU. It proves correctness, not speed. Speed claims need a debug report from the iPhone.

## Ball flight checks

The flight model was fitted to tour averages and matched them to within a few yards. If you touch lift, drag or the club table, recheck carries: driver 290, 7 iron 182, pitching wedge 143.
