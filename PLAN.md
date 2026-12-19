# K.E.V. Tour: build plan

K.E.V. Tour is a personal iPhone golf game. Its first course is Augusta, all 18 holes. This plan takes the working browser game in `app/` and turns it into a home-screen iPhone app hosted on GitHub Pages, with an accurate course and much better graphics.

Order of work: get it on the phone first, rebuild the course from real survey data second, then graphics. Graphics come after the course because trees, greens and water are all inputs to them.

| Phase | Result | Rough size (a guess) |
|---|---|---|
| 0. Import | Repo runs and tests pass | Part of one session |
| 1. iPhone app | Installed from GitHub Pages, plays offline | 1 session |
| 2. Course accuracy | Every check in `npm run audit` passes | 3 to 4 sessions |
| 3. Graphics | Real trees, shadows, water, sand, light | 4 to 6 sessions |
| 4. Feel and extras | Swing tuning, Sunday pins, stats | 1 to 2 sessions |

## 1. Where it stands

- All 18 holes play, with ball flight, bounce, roll, putting, trees, water penalties and a scorecard.
- Simulated players with small random misses shoot about 69 to 76.
- Download is about 4 MB plus three.js. The busiest view uses about 190 draw calls and 100,000 triangles.
- It has only run in a simulated phone browser. There are no real iPhone speed numbers yet.
- The course was traced from **screenshots** of a map and an elevation viewer. That is the cause of almost every accuracy error below.

### What the course check found

`python3 tools/audit.py` compares the game with published facts in `course/facts.json`. The screenshot build passed 82 of 102 checks; the table below is that build.

**Phase 2 progress (December 2026):** the course is built by `pipeline/v2` from USGS terrain and lidar, OpenStreetMap shapes and the September 2025 aerial photos. All of 2.1 to 2.8 is done. Greens and bunkers follow the lidar. The tees built since the survey on 11, 13 and 15 are levelled pads, with estimated heights. 3 bunkers were retraced from the photo, and every other outline more than 1 m off was checked by eye and kept with a reason. 4,551 trees are lidar treetops still standing in the 2025 photo; pine or hardwood is estimated. There are four pins per green, Thursday to Sunday, with Sunday areas sourced on 7 greens. The 13th tributary is unbroken to its outlet; the last 70 m to Rae's Creek runs under the fairway (inferred from the survey and photo). The audit has 142 checks, adding bunker sides, edges, trees, pin slopes and the creek, and 138 pass. The 4 fails are published figures that the map and photo disagree with (1st carry, 3rd green width, average green size, fairway acres). They are in `course/audit_open.json` with evidence and wait for the owner's decision. Deploys are blocked on any other fail. Overlays of all 18 holes with their four pins were reviewed; they stay out of git until the NAIP photo licence is confirmed. Simulated players, who read putts with a human-sized error, shoot about 69 to 76.

| Problem | Detail | Cause |
|---|---|---|
| **No creek in front of the 13th green** | The tributary stops short of the green | Image tracing dropped the thin blue line. The source map has it. |
| Bunkers: 42 of 44 | One short at 7, one short at 13 | Neighbouring bunkers merged into one |
| Stray patch of sand by the 2nd tee | Not a real bunker | A building corner with a similar colour |
| Hole lengths | 11 holes are 4 to 13 yards off the card | Tee marker positions estimated by eye |
| 3rd green too narrow | 28 yards wide, published 40 | Check the map outline against aerial photos |
| 16th green too short | 42 yards deep, published 45 | Same |
| Fairway area | 63 acres, published 79 | Map outlines may be tight, or the published figure counts more. Investigate. |
| Overall drop | 170 ft, published 175 | Heights were read from 8-bit images, in steps of about 6 inches |

These already match: pars, names, card yardages, every published bend, the drops and climbs on 2, 8, 10 and 11, the carries over the bunkers on 1 and 5, and average green size (within 2%).

Four more things are invented and the checker cannot see them:

- Most tree positions are random scatter inside mapped woods.
- Azalea beds are placed by rough zone.
- Green slopes are flattened to a limit of about 3.2%.
- Bunker depth is one standard shape.

## 2. What "100% accurate" means here

Nobody outside the club has a current survey, so the target is split into three parts.

**A. Countable facts: 100%, no exceptions.** Par, card yardage, names, order, direction of each bend, 44 bunkers on the right holes and sides, every creek and pond, all three stone bridges. Enforced by the audit.

**B. Measured shapes: within a stated tolerance.**

| Item | Tolerance | Checked against |
|---|---|---|
| Hole length, tee marker to middle of green | 3 yd | 2026 scorecard |
| Green, bunker, fairway and water edges | 1 m | September 2025 aerial photos |
| Ground height away from rebuilt areas | 0.3 m | USGS 1 m terrain |
| Published drops and carries | 5 ft, 5 yd | Sources in `course/facts.json` |
| Trees in play (within 40 m of a fairway) | 3 m, and none that are gone | Lidar, then 2025 photos |

**C. Not publicly knowable. Build the best estimate and label it.**

- Green contours to the inch. The survey was flown in winter 2018 to spring 2019, and the [1st, 8th, 15th and 16th greens were rebuilt before the 2025 Masters](https://www.stormwater.com/stormwater-management/news/55281249/the-2025-masters-tournament-changes-to-augusta-national-golf-club-post-hurricane-helene).
- Tees changed after that survey. Confirmed: 13 (2023), 2 (2024), 17 (2026). Holes 11 and 15 have also been lengthened since 2019. Treat 5 as suspect, because its new tee dates from 2019.
- Exact flower beds and the species of individual trees.

Keep a `course/provenance.md` that lists each feature, its source, its date and whether it falls under A, B or C.

## 3. Decisions

**To confirm (the recommendation applies if there is no answer):**

1. **The web address will be public.** GitHub Pages needs a [public repo on the free plan](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), and a personal-account site is public even from a private repo. The repo and app are called K.E.V. Tour. Recommendation: use that name for the icon, page title and start screen, add a `noindex` tag, and use no club logos or Masters marks. The course and hole names stay inside the game.
2. **Green slopes.** Recommendation: real contours by default, with a "Softer greens" switch that keeps today's limit.

**Settled:**

- Vite with plain JavaScript modules. No framework.
- Stay on WebGL 2 and today's shader approach through Phase 3. three.js can now use WebGPU on iOS 26, but [custom shaders like ours must be rewritten for it](https://threejsresources.com/blog/3d-product-configurators-2026). Revisit only if measured speed demands it.
- Portrait, one thumb. Landscape must not break.
- Do not mix a three.js upgrade (pinned at 0.180.0) with other work. Do it as its own commit with before and after screenshots.

## 4. Phases

### Phase 0: Import

1. The code is already in this repo. Run `npm install`, `pip install -r requirements.txt` and `playwright install chromium`.
2. Run `npm test` and `npm run audit`. The tests should pass. The audit should report 82 of 102.
3. Run `npm run views` and compare the result with `docs/baseline-views.jpg`.

**Done when** all three commands behave as described.

### Phase 1: iPhone app on GitHub Pages

**Build**

1. Rename the game from "Augusta" to "K.E.V. Tour" on the start screen, loading screen and page title.
2. Move `app/` into a Vite project: code in `src/`, course files in `public/course/`, `base: './'` so it works under `/K.E.V.-Tour/`. Treat that path as case-sensitive.
3. Bundle three.js and Barlow Condensed locally. Nothing may load from another site, or offline play breaks.
4. Update the paths in `tools/` and `tests/`.

**Install**

5. Manifest: `display: standalone`, relative `start_url` and `scope`, theme and background colour, 192 and 512 px icons plus a maskable one.
6. Add a 180 px `apple-touch-icon`, because iOS takes the icon from there. Draw an original icon: a yellow flag on a green slope.
7. [iOS ignores the manifest `orientation` field](https://dzone.com/articles/ios-pwa-offline-caching), so show a small "turn your phone upright" panel only where landscape is too short to play.
8. Show a short "Share, then Add to Home Screen" tip in Safari, and hide it once installed.

**Offline and updates**

9. Use `vite-plugin-pwa` and precache everything. Raise `maximumFileSizeToCacheInBytes`: its 2 MB default will reject large course files.
10. Offer updates on the start screen only ("New version ready"). Never reload mid-round.
11. Show the build number and date on the start screen, so it is obvious which version the phone has.

**Surviving real phone use**

12. Save after every shot, not every hole, and resume from the exact lie.
13. Handle a call, the lock screen and app switching: pause the clock, resume sound on the next touch, and rebuild after a lost graphics context.
14. Keep the screen awake during a round.
15. Check the notch and home bar, and confirm the push-up swing never triggers the home gesture.

**Measuring**

16. Add a `?debug=1` overlay: frames per second, worst frame, draw calls, triangles, resolution scale, device and build. Give it a "Copy report" button so results can be pasted into Claude Code.

**Deploy**

17. GitHub Actions on every push to `main`: install, test, build, publish to Pages. Set Settings > Pages > Source to "GitHub Actions".
18. Run the audit in the same workflow. It only reports until Phase 2 ends, then it blocks the deploy.

**Done when**, on the real iPhone:

- it installs, opens full screen and shows the right icon
- a full round works in airplane mode
- killing the app mid-hole resumes at the same shot
- a new push reaches the phone without reinstalling
- debug reports from the tees on 1, 11, 12, 13 and 16 are saved in `docs/perf/`

### Phase 2: Rebuild the course from source data

Replace `pipeline/v1` (screenshots) with `pipeline/v2` (real data). Keep the output format where possible, so the game keeps running while this happens.

**2.1 Download.** Write `pipeline/v2/fetch.py` using the sources in section 6. Cache to `pipeline/cache/`, which is git-ignored. The terrain file is 351 MB and GitHub rejects files over 100 MB.

**2.2 One coordinate system.** Do all work in NAD83 / UTM zone 17N metres (EPSG:26917). Keep the game's origin at 33.4996, -82.0224, with x east and z south.

**2.3 Ground**

- Crop the 1 m terrain to the property plus 300 m.
- On greens and surrounds, work from lidar ground points at 0.5 m or finer, and fit a smooth surface. Record the leftover error for each green.
- Remove the slope limit. Keep it only for "Softer greens".
- Shape real bunkers from the survey: floor depth and lip height each measured.
- Build up the tees changed since the survey by hand, in the overrides file.

**2.4 Surfaces from map shapes, not colours**

- Read greens, bunkers, fairways, tees and water as OpenStreetMap polygons, each tagged with its hole.
- Lay them over the September 2025 aerial photos and correct anything more than 1 m out.
- Put every correction in `course/overrides.geojson` with a reason, so a rebuild never loses it.
- Make separate layers for green, collar, approach, fairway, second cut, pine straw, sand and water.

**2.5 Water**

- The 13th tributary must run unbroken across the front of the green, along the left side, to Rae's Creek. Take the centre line from the map and the width from photos.
- Set levels from the terrain. Check the ponds on 11, 15 and 16, and the creek at 12.

**2.6 Trees**

- Build a canopy height map from the lidar, find each treetop, and record position, height and crown width.
- Remove trees that are gone in the 2025 photos. About [1,500 were lost to Hurricane Helene](https://www.pgatour.com/article/news/latest/2025/04/09/augusta-national-course-repair-fred-ridley-89th-masters-tournament-trees-recovery-hurricane-helene-damage), so the survey alone is wrong.
- Sort pines from hardwoods using crown shape and the near-infrared band of the photos.
- Check by hand every tree that affects a shot: the chute on 18, the trees on 11, the corner of 13, and the approach to 15.

**2.7 Tees, pins and landmarks**

- Place each tee marker on its real tee pad so the hole measures its card length.
- Give each green at least four pins, including its traditional Sunday pin. Record the source of each.
- Place the Hogan, Nelson and Sarazen bridges, the clubhouse and its oak, and the main scoreboards.

**2.8 Extend the checker.** Add bunker side and position for each hole, edge distance against the photos, tree checks, pin slope limits and an unbroken-creek test. Never loosen a tolerance to get a pass. If a published figure looks wrong, write down why in `course/provenance.md`.

**Done when**

- the audit passes completely and blocks deploys
- an overlay image of each hole on the aerial photo has been reviewed and saved to `docs/holes/`
- simulated rounds still finish, with a sensible average

### Phase 3: Graphics

Keep the bright television look. Listed by how much each one will show on the phone.

1. **Trees.** This is the biggest gap. Today each tree is one flat picture that turns to face you.
   - Within about 60 m: real 3D pines with needle clusters, bark and wind.
   - Further out: pictures baked from 8 or more angles, with lighting data so the sun side is right.
   - At least six pines, two hardwoods, a magnolia, a dogwood and small replacement pines.
2. **Light.** Move to a correct linear colour pipeline with film-style tone mapping. Add real-time shadows near the player that blend into baked shadows far away. Retune all colours in the same step, because everything shifts.
3. **Grass.** Show mowing direction on fairways, tighter cut on approaches and collars, visible second cut, and more and finer blades near the ball.
4. **Bunkers.** Bright white sand, real lips with turf edges, rake lines, a splash on impact.
5. **Water.** A live reflection on holes with water in view, depth colour, banks and stone edging, rings where a ball lands.
6. **Flowers.** Fuller azalea beds with several shapes and colours, dogwood blossom, pine straw beneath.
7. **Landmarks.** Proper stone bridges, clubhouse, flagsticks and plain scoreboards with original lettering.
8. **Sky and time of day.** Better clouds, plus a morning and a late-Sunday light.
9. **Cameras.** Television-style tower and green cameras, replay of the last shot, slow motion near the cup.
10. **Finish.** Light bloom, background blur on close-ups, smoother edges.

**Phase 3 progress (December 2026):** item 1 (trees) is built: 11 species drawn by code in `src/trees.js` (no tree pictures downloaded; the old 1 MB tree sheet is gone), full 3D under 60 m with bark, needle and leaf clusters and wind from the hole's own wind, a lighter 3D version to 160 m, and pictures baked at load from 8 angles with normals beyond. In headless tests the busiest view is 120 draw calls and 104,000 triangles (static props were merged to make room). Speed on the iPhone is not yet measured. Item 2 (light) is built: light is worked out on linear values and tone mapped with the ACES film curve (exposure .72; AgX and Neutral were tried and looked washed out or neon). Surface colours are still chosen in sRGB and decoded first. Each frame the trees, buildings and flagstick within 85 m of a point ahead of the camera are drawn from the sun into a 2048 px depth map (8 cm texels, 3 x 3 soft edges), which shades the ground, grass blades, azaleas and the trees themselves; it fades into the baked shadows at its edge. The baked shadows now use each species' crown height and width. With the shadow pass counted, the busiest headless view is 141 draw calls and 189,000 triangles; the shadow map adds about 32 MB of graphics memory. Speed on the iPhone is not yet measured for either item.

Items 3 to 10 are built (December 2026), all drawn by code with no new pictures, so KTX2 compression was not needed:
- **Grass.** Fairways show light and dark grain along the line of play (the mowing pattern is estimated, not taken from photos), a tighter, lighter approach cut from 28 to 42 m short of each pin, a collar, and a darker second cut. 16,000 finer blades near the ball, plus blades on the collar, all shaded by the live shadow.
- **Bunkers.** Near-white sand with a darker face band, a shaded lip from the edge distance, rake furrows, and a sand splash on bunker shots and landings (`src/fx.js`).
- **Water.** Depth colour from the edge distance, damp banks, dressed stone within about 25 m of the three bridges (extent estimated), the live reflection now refreshed one cube face a frame, and rings plus a splash where a ball lands.
- **Flowers.** Azaleas come from an 8-shape sheet drawn at load in pink, red, white and coral; each mapped bush gets two companions to fill the beds (their places are estimated). Pine straw is drawn under every bed (a new bed mask in `surf2.png` blue) and plays as pine straw. Dogwoods carry white blossom.
- **Landmarks.** Stone arch bridges with turf decks, parapets and cap stones (spans from the map; arch sizes estimated). The clubhouse gains drawn windows and shutters, an upper porch rail, chimneys and cupola windows (window counts estimated; still a stand-in, not a model). Scoreboards show plain "LEADERS" boards with your hole-by-hole score in original lettering. Flagstick and buildings cast live shadows.
- **Sky and time of day.** Drawn clouds lit toward the sun. A **Light** button on the start screen picks Midday, Morning (8:45) or Late Sunday (18:30); the morning and evening sun positions are worked out for Sunday 12 April 2026 at the club, and each has its own baked shadow sheet (`shade_am.webp`, `shade_pm.webp`). The choice is stored in `kev.light`.
- **Cameras.** Tower cameras for long shots and green cameras for short ones, placed on open ground with nothing tall in the line of sight. A **Replay** button replays the last shot from a tower camera, or a putt from low behind the hole, slowed near the cup. Live rolls near the cup also slow down.
- **Finish.** The scene is drawn into a 4x multisampled half-float target (smooth edges, and tree outlines keep their alpha-to-coverage softening), then one pass adds bloom, blurs the background on putts, chips and green-camera shots, and applies the film curve (`src/post.js`). Quality starts at **High** (bloom and blur at quarter size) and drops to **Balanced** (smooth edges only) and then to lower resolution if frames average over 26 ms; the debug overlay shows which. Browsers without half-float targets draw directly with the canvas's own smoothing.

Headless, the busiest of 54 views (tee, mid-hole and approach on every hole) is 99 draw calls and 442,000 triangles, with no WebGL errors. Graphics memory is not measured: the finish targets are estimated at about 80 MB on a 393 x 852 pt iPhone at 2x, replacing about 45 MB the canvas used for its own smoothing, so roughly 35 MB more. Frame rate, memory and the 20-minute warm-phone check need a debug report from the iPhone, and the comparison with reference photos has not been made. Before and after: `docs/phase3/phase3-before-after.jpg`.

**Working rules**

- One item per branch. Capture `npm run views` before and after, then check it on the phone.
- Make all art in the repo from scripts, or use CC0 sources listed in `docs/credits.md`.
- Keep reference photos in a git-ignored `ref/` folder. They are for looking at, never for shipping.

**Limits to hold throughout**

| Budget | Limit |
|---|---|
| Frame rate in play | 60, never under 50 on the target iPhone |
| Draw calls | 200 |
| Triangles in view | 600,000 |
| Graphics memory | 250 MB |
| First playable hole | 12 MB download |
| Whole app | 40 MB |

Compress textures to KTX2 before adding more of them. Offer High and Balanced quality, chosen automatically from measured speed.

**Done when** all 18 tee views and 18 approach views have been compared with reference photos, and the limits hold after 20 minutes of play on a warm phone.

### Phase 4: Feel and extras

- Tune swing sensitivity, power range and the forgiving zone from real rounds. Keep the numbers in one settings file.
- Add green speed choices. Reported tournament speeds are [around 12 to 14 on the Stimpmeter](https://greencardgolf.com/2025-masters-facts-18-augusta-facts-stats/); the game plays at about 11.
- Add swirling wind at 12, Sunday pins, three difficulty levels and a putting preview setting.
- Keep round history: fairways, greens and putts per hole.
- Add crowd and bird sound, and more varied strike sounds by club and lie.

## 5. Hole-by-hole worksheet

Yardage is the 2026 card. "Now" is measured from tee marker to middle of green. FW and GS are fairway and greenside bunkers.

| Hole | Card | Now | FW | GS | Must be right | To fix |
|---|---|---|---|---|---|---|
| 1 Tea Olive | 445 | 448 | 1 | 1 | Bends right, uphill, highest green on the course, 317 yd to clear the bunker | Rebuilt green |
| 2 Pink Dogwood | 585 | 581 | 1 | 2 | Bends left, drops 90 ft, two bunkers front the green | Length, stray sand by tee |
| 3 Flowering Peach | 350 | 344 | 4 | 1 | Thin left neck on the green, slopes right to left | Length, green outline |
| 4 Flowering Crab Apple | 240 | 243 | 0 | 2 | Bunkers front right and left | Pins |
| 5 Magnolia | 495 | 495 | 2 | 1 | Bends left, 313 yd to clear left bunkers, bunker behind | Tee height |
| 6 Juniper | 180 | 186 | 0 | 1 | High tee, large front bunker, three tiers | Length, storm tree losses |
| 7 Pampas | 450 | 449 | 0 | 5 | Three bunkers in front, two behind, narrow drive | **Missing bunker** |
| 8 Yellow Jasmine | 570 | 572 | 1 | 0 | Climbs 61 ft, mounds and no sand at the green | Mounds, rebuilt green |
| 9 Carolina Cherry | 460 | 467 | 0 | 2 | Bends left, both bunkers left, false front | Length, false front |
| 10 Camellia | 495 | 508 | 1 | 1 | Falls 116 ft to its low point, big bunker short of the green | Length |
| 11 White Dogwood | 520 | 530 | 0 | 1 | Drops 62 ft, pond left of the green | Length, current trees |
| 12 Golden Bell | 155 | 155 | 0 | 3 | Creek in front, one bunker front, two behind, shallow green | Back bunker sizes |
| 13 Azalea | 545 | 535 | 0 | 4 | Creek across the front, four bunkers behind, big left bend | **Creek, missing bunker**, length |
| 14 Chinese Fir | 440 | 440 | 0 | 0 | No bunkers, green about 38 by 40 yd with a 6 ft rise | True contours |
| 15 Firethorn | 550 | 555 | 0 | 1 | Pond in front, bunker right, shallow wide green | Length, rebuilt green, trees |
| 16 Redbud | 170 | 176 | 0 | 3 | All carry over water, strong right-to-left slope | Length, green depth, rebuilt green |
| 17 Nandina | 450 | 446 | 0 | 2 | Two front bunkers, no Eisenhower Tree | Length, 2026 tee |
| 18 Holly | 465 | 473 | 2 | 2 | Uphill, bends right, bunkers at the left elbow | Length, tree chute |

Hole 1's split of one fairway and one greenside bunker is worked out from the published totals (12 fairway, 32 greenside). Every other count comes from a published hole description.

## 6. Data sources

| Data | Where | Status |
|---|---|---|
| Ground, 1 m | `https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/GA_Statewide_2018_B18_DRRA/TIFF/USGS_1M_17_x40y371_GA_Statewide_2018_B18_DRRA.tif` | Found in the USGS catalogue, covers the course. Public domain. |
| Lidar points | `https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/LAZ/`, tiles named like `USGS_LPC_GA_Statewide_2018_B18_DRRA_e1284n1253.laz` | Same survey. Get the full tile list from the query below. |
| USGS catalogue | `https://tnmaccess.nationalmap.gov/api/v1/products?bbox=-82.0285,33.4935,-82.0150,33.5060&datasets=Lidar Point Cloud (LPC)` | Works. Check it for a newer survey first. |
| Aerial photos, 30 cm | Planetary Computer, collection `naip`, items `ga_m_3308232_se_17_030_20250925` and `ga_m_3308240_ne_17_030_20250925` at `https://planetarycomputer.microsoft.com/api/stac/v1` | Dated 25 September 2025, a year after the storm. Asset links need a free signing call. |
| Course shapes | OpenStreetMap through Overpass (`https://overpass-api.de/api/interpreter`), tags `golf=*`, `waterway=*`, `natural=water`, `natural=tree`, box 33.4925,-82.0315,33.5075,-82.0130 | Not tested from here: the server refused the connection. Fallback: the OpenStreetMap API `map` call. |
| Published facts | `course/facts.json`, with links | 2026 season. Recheck when the 2027 Masters guide appears. |

**If Claude Code runs in the cloud**, its default network access blocks most of these sites. Edit the environment, set [Network access to Custom](https://code.claude.com/docs/en/cloud-environments), keep the default list, and add: `prd-tnm.s3.amazonaws.com`, `rockyweb.usgs.gov`, `tnmaccess.nationalmap.gov`, `planetarycomputer.microsoft.com`, `*.blob.core.windows.net`, `overpass-api.de`, `api.openstreetmap.org`. Claude Code on your own computer needs none of this.

**Credits to keep in the app:** "© OpenStreetMap contributors", the US Geological Survey, and USDA for the aerial photos.

## 7. Risks

| Risk | Response |
|---|---|
| The iPhone is slower than expected | Phase 1 measures it before any art is made |
| The phone heats up and slows after 10 minutes | Test long rounds, and lower resolution before removing detail |
| True greens are too hard | "Softer greens" switch, and difficulty levels |
| Map outlines are out of date | The 2025 photos win, and corrections live in the overrides file |
| An update breaks a round in progress | Version the saved data, and test loading an old save |
| The club objects to a public page | Neutral name, no marks, easy to take down or move behind a login |

## 8. Prompts to paste into Claude Code

**Start**

> Read CLAUDE.md and PLAN.md. Do Phase 0, then stop and show me the test and audit results.

**Phase 1**

> Do Phase 1 of PLAN.md on a branch. Stop after the first deploy so I can install it on my iPhone, and tell me exactly what to check.

**Phase 2**

> Do Phase 2, starting with 2.1 to 2.5. Show me an overlay of each rebuilt hole on the aerial photo before you move on to trees. Do not loosen any audit tolerance.

**Phase 3, one at a time**

> Do item 1 of Phase 3. Show before and after views for holes 1, 6, 10, 12 and 13, then give me a build to try on my phone.
