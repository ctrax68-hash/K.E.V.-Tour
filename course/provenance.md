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
| Greens, fairways, tee pads | OSM polygons, checked against the 2025 photos | OSM as of 2026 | B | 18 overlays in `docs/holes/`, reviewed December 2026. They are drawn on the NAIP photo, so they stay out of git until its licence is confirmed. Greens cannot be told from their collars in the September photo (see the audit fails). |
| Bunkers (44) | OSM polygons; 3 retraced from the 2025 photo (`course/overrides.geojson`) | OSM as of 2026, photo Sept 2025 | A (count, side), B (shape) | `pipeline/v2/edges.py` measured 43 of 44 outlines against the photo: median 0.78 m mean distance. 4 were over 1 m and were checked by eye; all 4 are kept with the reason in `course/edge_review.json` (tree canopy, or a neighbouring bunker or path, spoils the photo edge). 3 others were about 1 m too big all round and were retraced; they are now within 0.32 m. OSM draws some neighbours 0.76 m apart; the bake keeps at least 1.6 m of grass between them. The side of each bunker is checked against published hole guides where one gives it. |
| Bunker depth and lips | Lidar ground points, local plane fit with a 0.75 m Gaussian weight, faded in over 1.5 m from the edge | 2018-19 | B | Surveyed depth 0.32 to 1.65 m (median 0.92). In the game the median is 0.86 m: the game grid is 1.375 m, so it rounds the lips, game minus survey 10th/50th/90th percentile -0.12/-0.08/0.00 m. Per-bunker numbers are in `pipeline/cache/bake_report.json` under `bunkers`. Sand raked or rebuilt since the survey is not known. |
| Water: ponds on 11, 15, 16, Rae's Creek, 12 creek, 13 tributary | OSM polygons and stream lines (lines buffered to 3.2 m wide) | OSM as of 2026 | A | 4 of 5 water outlines measured on the photo; all 4 differ by over 1 m on average only where tree shadow or shallow water hides the bank, and are kept (`course/edge_review.json`). The 13th tributary runs unbroken across the front of the green and down the left side to its lowest point, about 70 m from Rae's Creek. The last stretch is under the fairway (inferred, not published): the survey shows the ground 1.2 m higher than the outlet between it and the creek, and the 2025 photo shows mown fairway there. |
| Water levels | Lowest terrain on the shore, levelled flat | 2018-19 | B | |
| Ground away from greens | USGS 1 m DEM, resampled to 0.5 m | 2018-19 | B | Lidar ground points minus DEM: median -0.01 m, 90% within 0.10 m |
| Green contours | Lidar ground points (about 1 per m²), local plane fit at 0.5 m with a 1.5 m Gaussian weight, then drawn on the game's 1.375 m grid. No slope limit. | 2018-19 | B where unchanged, C on 1, 8, 15, 16 | The game surface is within 4.4 to 7.3 cm RMS of the lidar points on each green, about the survey's own noise. Per-green numbers are in `pipeline/cache/bake_report.json` under `greens`. The 1st, 8th, 15th and 16th greens were rebuilt before the 2025 Masters, after the survey, so those four are estimates. |
| Softer greens (optional) | The same surface with each green's height scaled about its mean until its steepest 15% is at 3.2%, fading out over 8 m | n/a | C | The game setting, not the course. Off by default. |
| Tees changed since the survey | Built-up pads in `course/overrides.geojson` for 11 (2022), 15 (2022) and 13 (2023), each 14 x 7 m and levelled with the highest surveyed ground under it | n/a | C | Levelled at 69.61, 66.43 and 59.56 m (estimated). The survey shows sloping ground there, so the pad height is a guess. Every other tee, 2 (2024) and 17 (2026) included, gets only a small level circle at the marker. 5 (2019) is probably in the survey. |
| Trees (4,551 in play range) | Lidar treetops (11,163 in the area), kept where the 2025 photo still shows canopy over at least 15% within 8 m (`pipeline/v2/trees.py`) | 2018-19, checked against Sept 2025 | B/C | Positions and heights are measured. A colour classifier trained on the photo marks canopy with about 82% accuracy, so the 483 treetops judged gone are an estimate. 405 of them are more than 60 m from any hole; no hole lost more than 11 near its line of play. Pine or hardwood comes from height and crown shape, since near-infrared did not separate them: an estimate. The species drawn (`src/species.js`: six tall pine shapes, a young pine under 11 m, two hardwoods, magnolia, dogwood) is estimated from height and place; the 54 trees within 15 m of Magnolia Lane are drawn as magnolias. 238 trees on fairway, green, sand or water today are left out; the audit checks none remain. Trees lost after September 2025 are not known. Checked by eye on the 15th approach, the 18th chute, the 13th corner and the 11th (`docs/holes/trees-*.jpg`, not committed); on 11 the trees marked gone match the 2022 removals right of the fairway. The PGA Tour reported about 1,500 trees lost to Hurricane Helene across the property; only 483 lidar treetops near the holes are judged gone, so most losses were probably young or understorey trees under 6 m, or outside the area built (not checked). |
| Woods and pine straw | OSM wood plus lidar canopy over 4 m that is still green in 2025 | 2018-19 and 2025 | B | |
| Azalea beds | Rough zones | n/a | C | |
| Pins | Four per green, Thursday to Sunday (`course/pins.json`) | 2024-2025 reports for the Sunday areas | C | Sunday areas on 8, 10, 11, 12, 15, 16 and 18 come from reports of recent final rounds, read from search-result text; every other area is estimated. Within its area each pin is put on a spot at least 3.5 m from the edge and under 3% slope, eased to 3.2 m and 3.4% where there is none. The audit checks all 72 in the game's own heights: at most 3.5%, at least 3 m from the edge. The spot within an area is always estimated. |
| Collar and second cut | Collar: the first 0.9 m outside each green (estimated width). Second cut: everything else off the fairway that is not woods | n/a | C | Collar putts and rolls like a slow fringe |
| Scoreboards and the clubhouse oak | OSM nodes (9 boards with `board_type=sport`, the main leader board, and "The Tree") | OSM as of 2026 | B | Plain boards with no marks. The oak is drawn as hardwood trees; trees within 12 m of it are always kept |
| Bridges (Hogan, Nelson, Sarazen and others) | OSM bridge ways | OSM as of 2026 | A | |
| Clubhouse | OSM building outline, position and rotation | OSM as of 2026 | B | Stand-in shape, not a model of the building. Window and shutter counts, porch rail, chimneys and cupola windows are estimated. |
| Bridge arches and stone edging | Spans and widths from the OSM bridge ways | OSM as of 2026 | C | Arch heights and shapes are estimated. Stone edging is drawn on water banks within about 25 m of the three bridges; its real extent is not known. |
| Azalea beds | OSM and photo-traced azalea points, plus two drawn companions per bush; pine straw under each bed | n/a | C | Companion positions, bed size (crown radius x .55 + 1.4 m) and flower colours are estimated. |
| Mowing pattern and cuts | Grain follows the line of play; approach cut 28 to 42 m short of the pin | n/a | C | Estimated. The real stripe direction changes day to day. |
| Morning and late-Sunday light | Sun positions for Sunday 12 April 2026 at 8:45 and 18:30 EDT (NOAA formula) | n/a | A | Midday light keeps the earlier sun (40 degrees up). Clouds are drawn, not real weather. |

## Audit fails, with evidence

`python3 tools/audit.py` gives 138 of 142 passes. No tolerance or fact was changed. The 40 new checks (December 2026) cover bunker sides, outlines against the photo, trees in play, pin slopes and the 13th tributary. Each remaining fail was checked against the September 2025 photo. They are listed in `course/audit_open.json`, which lets deploys go ahead while they wait for a decision. Any other fail, or one of these starting to pass, stops the deploy (`tools/audit.py --gate`):

1. **Hole 1 carry over the fairway bunker: 312 yd, published 317.** The OSM bunker sits on the bunker in the photo, and the tee is at the back of its pad. The 317 figure comes from the AP 2026 hole guide and mastersupdates, neither of which says where it is measured from. Our 312 is a measurement from the 2025 photo and the 2026 card, so it is not exact either.
2. **Hole 3 green width: 30 yd, published 40.** The OSM outline follows the green in the photo. The published 40 may measure the longest dimension across the diagonal, or include the collar. Left as a fail until a better source turns up.
3. **Average green size: 6,759 sq ft, published 6,486 (+4.2%, tolerance 3%).** `edges.py` could not separate the green from its collar in the September photo, since the fairways were scalped and the colour change is at the collar's outer edge. On the 15 greens it could measure, the bright turf runs a median 0.9 m beyond the OSM outline, which is about a collar's width. So there is no photo evidence that the outlines are too big, and they are left as mapped.
4. **Fairway area: 63 acres, published 79.** The research found no primary source for 79 acres. Our 63 is the OSM fairway polygons inside the club's main course. The published figure may include the second cut. This one stays failing until a source is found or the fact is corrected with a source.

## Conflicts between sources

- **13th green bunkers.** Hole guides put all four behind the green. The 2025 photo shows three behind and one to the left as seen from the fairway. Their sides are left out of the audit until a better source is found (`course/facts.json`, hole 13).
- **2nd fairway bunker.** The original brief had it on the left. Every source found puts it on the right, which matches the map.

- **Hole 8 climb.** The figure is 61 ft in some sources and 72 ft in others. The DEM gives 62 ft.
- **Tee changes.** Media reports give lengthenings in yards without coordinates. Tee positions come from OSM pads plus card length.
- Most media facts were read from search snippets during the December 2026 research. Treat them as secondary sources. Notes are in `research_notes/Augusta course accuracy 2026/`.

## Licence note: OpenStreetMap

OSM data is under the Open Database License. Our course files (`course.json`, `surf.png`, `surf2.png`) are built mostly from OSM shapes, so they are a *Derivative Database*. The owner accepted the ODbL in December 2026. That means:

- attribution, which the start screen and README give ("Course map © OpenStreetMap contributors (ODbL)"), and
- offering the derived course data under the ODbL. The repository is public, so it is.
