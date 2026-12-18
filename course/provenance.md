# Course provenance

Where every part of the course comes from, how old it is, and how sure we are. Categories follow `PLAN.md` section 2:

- **A**: countable facts, which must be right.
- **B**: measured shapes, within a stated tolerance.
- **C**: not publicly knowable. These are best estimates and are labelled as such.

Built by `pipeline/v2` (fetch, osm, lidar, bake). The frame is NAD83 / UTM 17N, rotated by the meridian convergence (0.5643°) and scaled by 1/0.99971 into game metres. The origin is 33.4996, -82.0224.

## Sources

| Source | Date | Used for | Licence |
|---|---|---|---|
| USGS 3DEP 1 m DEM, tile x40y371 (GA_Statewide_2018_B18_DRRA) | Flown winter 2018 to spring 2019 | Ground heights | Public domain |
| USGS 3DEP lidar point cloud, same project, 9 LAZ tiles | Same | Canopy height, treetops, ground check | Public domain |
| USDA NAIP 30 cm RGB + near-infrared, tiles ga_m_3308232_se and ga_m_3308240_ne | 25 September 2025 | Checking outlines, vegetation index for live trees. Not shipped. | Listed as "proprietary" on Planetary Computer. **To confirm** before any photo is shipped in the app. NAIP is normally public domain. |
| OpenStreetMap, map API extract | Downloaded December 2026 | Greens, fairways, tees, bunkers, water, streams, bridges, clubhouse | ODbL. See the licence note below. |
| Published facts | Various, see `course/facts.json` | Audit only | n/a |

## Features

| Feature | Source | Date | Category | Notes |
|---|---|---|---|---|
| Pars, names, order, card yardage | facts.json (2026 card) | 2026 | A | All pass |
| Hole lengths | Tee marker slid along its opening line to card length | 2026 card | A/B | All within 3 yd. Tees moved 0.2 to 9.6 m to reach card length. Hole 13's marker is 8.2 m beyond its OSM pad and hole 2's is 2.7 m beyond. Both are tees built after the survey (2023 and 2024). |
| Greens, fairways, tee pads | OSM polygons, checked against the 2025 photos | OSM as of 2026 | B | 18 overlays in `docs/holes/` |
| Bunkers (44) | OSM polygons | OSM as of 2026 | A (count), B (shape) | OSM draws some neighbours 0.76 m apart. The bake trims each to keep at least 1.6 m of grass between them, so they stay separate in the 0.5 m grid. |
| Bunker depth | One standard profile | n/a | C | Not yet measured from lidar (2.3) |
| Water: ponds on 11, 15, 16, Rae's Creek, 12 creek, 13 tributary | OSM polygons and stream lines (lines buffered to 3.2 m wide) | OSM as of 2026 | A | The 13th tributary runs unbroken in front of and left of the green to Rae's Creek |
| Water levels | Lowest terrain on the shore, levelled flat | 2018-19 | B | |
| Ground away from greens | USGS 1 m DEM, resampled to 0.5 m | 2018-19 | B | Lidar ground points minus DEM: median -0.01 m, 90% within 0.10 m |
| Green contours | Lidar ground points (about 1 per m²), local plane fit at 0.5 m with a 1.5 m Gaussian weight, then drawn on the game's 1.375 m grid. No slope limit. | 2018-19 | B where unchanged, C on 1, 8, 15, 16 | The game surface is within 4.4 to 7.3 cm RMS of the lidar points on each green, about the survey's own noise. Per-green numbers are in `pipeline/cache/bake_report.json` under `greens`. The 1st, 8th, 15th and 16th greens were rebuilt before the 2025 Masters, after the survey, so those four are estimates. |
| Softer greens (optional) | The same surface with each green's height scaled about its mean until its steepest 15% is at 3.2%, fading out over 8 m | n/a | C | The game setting, not the course. Off by default. |
| Tees changed since the survey | Not raised by hand yet | n/a | C | 2 (2024), 11 (2022), 13 (2023), 15 (2022), 17 (2026). 5 (2019) is probably in the survey. |
| Trees (4,702) | Lidar treetops above 6 m, kept only where the 2025 photo shows live vegetation (NDVI ≥ 0.15 within 6 m) | 2018-19, checked against Sept 2025 | B/C | Positions and heights are measured. Pine or hardwood is guessed from crown shape (to refine in 2.6). Trees lost after September 2025 are not known. |
| Woods and pine straw | OSM wood plus lidar canopy over 4 m that is still green in 2025 | 2018-19 and 2025 | B | |
| Azalea beds | Rough zones | n/a | C | |
| Pins | One per green: the flattest spot near the middle, or the nearest spot under 3% on steep greens | n/a | C | Four real pin spots per green in 2.7 |
| Bridges (Hogan, Nelson, Sarazen and others) | OSM bridge ways | OSM as of 2026 | A | |
| Clubhouse | OSM building outline, position and rotation | OSM as of 2026 | B | Stand-in shape, not a model of the building |

## Audit fails, with evidence

`python3 tools/audit.py` gives 98 of 102 passes. No tolerance or fact was changed. Each remaining fail was checked against the September 2025 photo:

1. **Hole 1 carry over the fairway bunker: 312 yd, published 317.** The OSM bunker sits on the bunker in the photo, and the tee is at the back of its pad. The 317 figure comes from a single secondary source (mastersupdates). Our 312 is a measurement from the 2025 photo and the 2026 card, so it is not exact either.
2. **Hole 3 green width: 30 yd, published 40.** The OSM outline follows the green in the photo. The published 40 may measure the longest dimension across the diagonal, or include the collar. Left as a fail until a better source turns up.
3. **Average green size: 6,759 sq ft, published 6,486 (+4.2%, tolerance 3%).** The OSM green outlines tend to include part of the collar. Tightening them to the putting surface needs per-green overrides checked against the photo, which are not done yet.
4. **Fairway area: 63 acres, published 79.** The research found no primary source for 79 acres. Our 63 is the OSM fairway polygons inside the club's main course. The published figure may include the second cut. This one stays failing until a source is found or the fact is corrected with a source.

## Conflicts between sources

- **Hole 8 climb.** The figure is 61 ft in some sources and 72 ft in others. The DEM gives 62 ft.
- **Tee changes.** Media reports give lengthenings in yards without coordinates. Tee positions come from OSM pads plus card length.
- Most media facts were read from search snippets during the December 2026 research. Treat them as secondary sources. Notes are in `research_notes/Augusta course accuracy 2026/`.

## Licence note: OpenStreetMap

OSM data is under the Open Database License. Our course files (`course.json`, `surf.png`, `surf2.png`) are built mostly from OSM shapes, so they are very likely a *Derivative Database*. If the app is shared publicly, that means:

- attribution, which the start screen already gives, and
- offering the derived course data under the ODbL.

The repository is public, so the data is already available. The other choice is to use OSM only as a checklist and trace outlines from the 2025 photos instead. **This is the owner's decision.**
