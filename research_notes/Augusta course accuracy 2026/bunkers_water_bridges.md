# Augusta National: bunkers, water features and bridges (state as of the 2026 Masters, researched 2026-12-18)

Method note: this session's network allowlist blocked direct page fetches (masters.com, pgatour.com, golfmonthly.com, wikipedia.org, openstreetmap.org / nominatim, overpass-api.de all refused). Every finding below comes from web-search result text attributed to the linked page, not a full read of that page. Treat single-source items as "reported", and re-check against masters.com hole pages once that host is allowed. Where a fact also appears in the repo's `course/facts.json`, that is noted, but facts.json is not used as a source on its own.

## 1. Total bunker count and per-hole inventory (fairway vs greenside, side, position)

### Takeaway
44 bunkers: 12 fairway and 32 greenside, with hole 14 the only hole with none. A per-hole breakdown built from hole guides adds up to exactly 12 + 32. Most per-hole details are confirmed by at least one 2024-2026 guide. Hole 5's greenside bunker, hole 8's greenside count of zero, and hole 10's fairway bunker could not be confirmed in this session.

### Cited Findings
Totals
- 44 bunkers total, filled with Spruce Pine sand; 32 greenside and 12 fairway — [Golf Monthly](https://golfmonthly.com/features/how-many-bunkers-are-there-at-augusta-national-and-can-you-guess-the-largest-and-smallest)
- 44 total, an average of about 2.5 per hole, and the 14th has none. The text has a typo ("32 are green side, and just 12 are greenside") — [National Club Golfer](https://www.nationalclubgolfer.com/travel/three-things-that-our-golf-courses-can-learn-from-augusta-national-and-three-things-we-cant/)
- 32 greenside / 12 fairway / none on 14 is also the source already cited in the repo's facts.json — [Today's Golfer](https://www.todays-golfer.com/news-and-events/majors/the-masters/crazy-facts-from-augusta-national-the-masters/)
- Hole 14 (Chinese Fir) is "the only hole on the course without a bunker" (AP 2026 preview) — [US News / AP, 2026-04-02](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national)
- The bunkers have not changed meaningfully in number or style since the 1983 split of the 3rd-hole fairway bunker — [Australian Golf Digest, 2025](https://www.australiangolfdigest.com.au/the-creation-stories-of-augusta-national-bunkers/)

Per hole (2026 card yardage in brackets)
- **1 Tea Olive (445):** 1 fairway bunker on the RIGHT. It is a deep bunker that needs a **317-yard carry** off the tee on this slight uphill dogleg right — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national). 1 greenside bunker LEFT of the green; the green falls off sharply at the back and right — [bunkered / ESPN hole guides (search summary)](https://www.bunkered.co.uk/golf-news/the-masters-hole-by-hole-augusta-national/). The 1st fairway bunker has been "deepened and reshaped" (no date given) — [Golf Digest](https://www.golfdigest.com/story/the-creation-stories-of-augusta-national-bunkers)
- **2 Pink Dogwood (585):** 1 fairway bunker on the **RIGHT** (outside of the dogleg left) that "comes into play" and can force a layup — [Fox Sports / AP 2026](https://www.foxsports.com/articles/golf/masters-26-a-holebyhole-look-at-augusta-national). Green "guarded by two deep bunkers in the front" (front left and front right) — same source; [Shackelford](https://quadrilateral.substack.com/p/the-second-hole-at-augusta-national). **Conflict with the brief:** the brief says "2 left fairway bunker". Every source found puts it on the RIGHT.
- **3 Flowering Peach (350):** 4 fairway bunkers LEFT. Originally one big MacKenzie-era bunker, split into four in the early 1980s (1983) at Jack Nicklaus's suggestion. 1 greenside bunker LEFT of the green — [The Fried Egg](https://www.thefriedegg.com/articles/augusta-national-golf-club-3-flowering-peach); [Australian Golf Digest](https://www.australiangolfdigest.com.au/the-creation-stories-of-augusta-national-bunkers/). One minority guide says two front bunkers. That conflicts with the others and is probably wrong.
- **4 Flowering Crab Apple (240):** No fairway bunkers. 2 greenside: "A deep bunker protects the right side of the green, with another bunker to the left" — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national)
- **5 Magnolia (495):** 2 fairway bunkers LEFT, needing a **313-yard carry** (one preview says 315) on an uphill slight dogleg left. The tee moved back 40 yd in 2019 — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national); "two bunkers up the left side" — [Today's Golfer](https://www.todays-golfer.com/news-and-events/majors/the-masters/augusta-national-hole-by-hole-course-guide/). Greenside: facts.json lists 1, behind the green. No source found in this session confirmed it (see Gaps).
- **6 Juniper (180, par 3):** No fairway bunkers. 1 greenside: "a large gaping bunker at the front of the green" / "a large bunker in front of the even larger putting green" — [The Fried Egg / yourgolftravel (search summary)](https://www.yourgolftravel.com/the-masters/guide-to-augusta-national). Some guides claim three or five bunkers, or Rae's Creek, on 6. These conflict with the 44 total and appear to be wrong.
- **7 Pampas (450):** No fairway bunkers. **5 greenside**, "the most around any green" — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national). Three in front and two behind, as in the brief and facts.json; the AP snippet only gives the count. **Conflict:** Racing Post / an unattributed doc give "five greenside" to hole 5. That is an apparent hole-number error, since 7 is the hole most sources name — [Racing Post](https://www.racingpost.com/sport/golf-tips/the-masters/hole-by-hole-guide-to-augusta-national-akAl53x3zDQR/)
- **8 Yellow Jasmine (570):** 1 fairway bunker on the RIGHT ("avoid the fairway bunker on the right side") — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national). The fairway bunker has been "deepened and reshaped" — [Golf Digest](https://www.golfdigest.com/story/the-creation-stories-of-augusta-national-bunkers). Greenside: no bunkers, only mounds. The 1956 removal and 1979 restoration of greenside mounds under Byron Nelson are reported in the [Shackelford / evalu18 search summary](https://evalu18.com/evolution-augusta-national/), but that summary attributed them to the 7th. Hole attribution is uncertain.
- **9 Carolina Cherry (460):** No fairway bunkers. 2 greenside, both LEFT of the green; players drive right to avoid them — [The Fried Egg](https://www.thefriedegg.com/articles/augusta-national-golf-club-9-carolina-cherry); [Fox News](https://www.foxnews.com/sports/augusta-nationals-9th-hole-simple-but-scary.amp)
- **10 Camellia (495):** 1 greenside bunker at the FRONT-RIGHT / right of the green — [yourgolftravel / Today's Golfer (search summary)](https://www.todays-golfer.com/news-and-events/majors/the-masters/augusta-national-hole-by-hole-course-guide/). The fairway count of 1 (the MacKenzie bunker well short of the green, in the fairway, roughly 50-60 yd short and left-centre) is from facts.json and common knowledge. It was not confirmed in this session.
- **11 White Dogwood (520):** No fairway bunkers. The original MacKenzie fairway bunkers were removed (date not given) — [golfclubatlas / evalu18 (search summary)](https://golfclubatlas.com/in-my-opinion/wexler-daniel-augusta/). 1 greenside bunker RIGHT-centre / back-right; pond LEFT — [yourgolftravel](https://www.yourgolftravel.com/the-masters/guide-to-augusta-national); [Today's Golfer](https://www.todays-golfer.com/news-and-events/majors/the-masters/augusta-national-hole-by-hole-course-guide/)
- **12 Golden Bell (155):** 3 greenside: 1 FRONT (guarding a shaved bank into Rae's Creek) and 2 BEHIND, cut into an azalea ledge. The back pair are reported as the smallest on the course — [The Fried Egg](https://www.thefriedegg.com/articles/augusta-national-golf-club-12-golden-bell); [Golf Monthly](https://www.golfmonthly.com/features/how-many-bunkers-are-there-at-augusta-national-and-can-you-guess-the-largest-and-smallest)
- **13 Azalea (545):** No fairway bunkers. **4 greenside, all BEHIND** the green; a tributary of Rae's Creek crosses in front — [yourgolftravel](https://www.yourgolftravel.com/the-masters/guide-to-augusta-national); [Today's Golfer](https://www.todays-golfer.com/news-and-events/majors/the-masters/augusta-national-hole-by-hole-course-guide/). **Conflicts:** Golf Monthly mentions "the single bunker at the back of the green" on 13, and GolfShake claims 13 has no bunkers or water. Both are outliers. GolfShake also uses an obsolete 510-yd card, so the four-bunker majority is preferred — [GolfShake](https://www.golfshake.com/news/view/16128/Hole_by_Hole_Guide_to_Augusta_National.html)
- **14 Chinese Fir (440):** none — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national)
- **15 Firethorn (550):** No fairway bunkers. 1 greenside bunker to the RIGHT of the green ("forget about going long"); pond in front — [bunkered / golfpass (search summary)](https://www.bunkered.co.uk/golf-news/the-masters-hole-by-hole-augusta-national/). Historical: no green bunker in 1935 — [yourgolftravel](https://www.yourgolftravel.com/the-masters/guide-to-augusta-national)
- **16 Redbud (170):** 3 greenside: "three bunkers surround the green", which tilts hard right to left. Two are on the right; the third was added by Trent Jones on the inside (left/water side) of the green — [SI](https://www.si.com/golf/news/feature-2021-03-29-masters-16th-hole-stats-history-memorable-moments-from-augusta-nationals-par-3-redbud); [Golf Digest](https://www.golfdigest.com/story/masters-the-forgotten-history-behind-overhaul-augusta-national-16th-hole-buried-treasure); "Two bunkers guard the right side" — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national)
- **17 Nandina (450):** 2 greenside, both at the FRONT — [Today's Golfer / foxnews (search summary)](https://www.foxnews.com/sports/a-hole-by-hole-look-at-augusta-national). A 2011 table listed only one front-left bunker. That is older and a minority view.
- **18 Holly (465):** 2 fairway bunkers at the LEFT elbow (dogleg right; the brief's statement). 2 greenside: "a green guarded by two bunkers" — [US News / AP 2026](https://www.usnews.com/news/sports/articles/2026-04-02/masters-26-a-hole-by-hole-look-at-augusta-national)

### Inferences
- Summing the per-hole counts above gives fairway 1+1+4+2+1+1+2 = 12 (holes 1, 2, 3, 5, 8, 10, 18) and greenside 1+2+1+2+1+1+5+0+2+1+1+3+4+0+1+3+2+2 = 32, total 44. This matches the published split exactly, which is good internal evidence that the breakdown, and the repo's facts.json counts, are right.
- To make that work, the hole 10 "MacKenzie" bunker must be counted as a fairway bunker, and hole 8 must have no greenside bunker.

### Gaps
- No source fetched in this session gives carry distances for any fairway bunker except holes 1 (317) and 5 (313/315). Carries for 3, 8, 10, 18 and distances short of green are not published in what I could reach.
- Hole 5's greenside bunker (side/position) and hole 10's fairway bunker were not confirmed by any search result. Check masters.com hole pages when allowed.
- No bunker sizes in square feet; Golf Monthly's largest/smallest list could not be fetched beyond the snippet (12's back bunkers = smallest).

## 2. Bunker changes since 2018

### Takeaway
The only documented bunker rebuild since 2018 is hole 5 in 2019: its two left fairway bunkers were rebuilt and repositioned along with a new 40-yd-longer tee. The other 2018-2026 changes were tees, trees and recontouring, not bunker additions or removals.

### Cited Findings
- 2019, hole 5: new back tee, +40 yd to 495; "fairway bunkers were repositioned and rebuilt" — [Golf Digest, 2019](https://www.golfdigest.com/story/masters-2019-we-redesigned-augusta-national) (via search summary)
- 2022, hole 11: fairway recontoured, trees removed on the right, and the bail-out area right of the green lowered/mounds adjusted. No bunker change reported. Changes were also made at 15 (tee) — [Golf Digest](https://www.golfdigest.com/story/augusta-national-changes-eleventh-hole); [CBS Sports](https://www.cbssports.com/golf/news/2022-masters-augusta-national-announces-lengthened-course-notable-adjustments-to-three-holes)
- 2023: 13th tee moved back 35 yd (repo facts.json; no bunker change reported).
- 2024, hole 2: tee moved 10 yd back and to the left. Tee only — [CBS Sports](https://www.cbssports.com/golf/news/2024-masters-course-changes-lengthening-of-2nd-hole-pink-dogwood-among-tweaks-at-augusta-national)
- 2025: no major planned changes; tree work after Hurricane Helene — [CBS Sports](https://www.cbssports.com/golf/news/2025-masters-course-changes-tree-removals-most-notable-adjustment-to-augusta-national-golf-club/)
- 2026: 17th tee front cut, card 440 -> 450 (repo facts.json). No bunker change found.
- Undated: 1st and 8th fairway bunkers "deepened and reshaped" — [Golf Digest](https://www.golfdigest.com/story/the-creation-stories-of-augusta-national-bunkers)
- Older: hole 2 fairway bunker placed on the right in 1966 (George Cobb, at Sarazen's suggestion), enlarged 12-15 ft on its left side in 1967, adjusted by Fazio in 1999; hole 2 green: left bunker added in 1946, right bunker reduced in 1966 — [Shackelford](https://quadrilateral.substack.com/p/the-second-hole-at-augusta-national); [evalu18](https://evalu18.com/evolution-augusta-national/)

### Inferences
- The bunker layout should be stable from 2019 to 2026. A model built from post-2019 imagery should show 44 bunkers.

### Gaps
- No 2020, 2021, 2023, 2024, 2025 or 2026 source mentions a bunker being added, removed or reshaped. Absence of reports is not proof, because the club does not publish full change lists.

## 3. Water features

### Takeaway
Rae's Creek enters the play corridor at the Nelson Bridge (13 tee) and runs in front of the 12th green, under the Hogan Bridge, and behind the 11th green, the property's low point, before leaving toward Augusta Country Club. A tributary runs down the LEFT of 13 and across the front of its green. There are dammed ponds left of 11 green (1950), in front of 15 green, and between the 16th tee and green (about 1947). There is no water on 6, and a small lateral hazard lies far left of 2.

### Cited Findings
- Rae's Creek route: "moves beneath Nelson Bridge in front of No. 13 tee and No. 12 green, under the Hogan Bridge, and behind No. 11 green before exiting into Augusta Country Club and, finally, Lake Olmstead" — [Masters.com 2015 article (archived 2017 site)](http://2017.masters.com/en_US/news/articles/2015-04-10/raes_creeks_history_is_deep_and_wide.html)
- Where Rae's Creek passes behind the 11th green is "the exact low point" of the property — same source
- The creek is widest on the property in front of the 12th green, about 60 ft across — [golfcompendium (Hogan Bridge)](https://www.golfcompendium.com/2019/03/hogan-bridge-augusta-national.html)
- 13 tributary: "The narrow creek running along the left side of No. 13 and across the front of its green is a Rae's Creek tributary," often misnamed Rae's Creek — [Masters.com 2015](http://2017.masters.com/en_US/news/articles/2015-04-10/raes_creeks_history_is_deep_and_wide.html); [The Golf News Net, 2026-04-11](https://thegolfnewsnet.com/golfnewsnetteam/2026/04/11/raes-creek-at-augusta-national-golf-club-where-it-runs-who-its-named-after-on-which-holes-its-in-play-142063/)
- 11 pond: until 1950 the area left of the 11th green was fed directly by Rae's Creek; a dam then created the pond. The dam is hidden by a wooden structure behind the green — [Masters.com 2015](http://2017.masters.com/en_US/news/articles/2015-04-10/raes_creeks_history_is_deep_and_wide.html); [The Golf News Net 2026](https://thegolfnewsnet.com/golfnewsnetteam/2026/04/11/raes-creek-at-augusta-national-golf-club-where-it-runs-who-its-named-after-on-which-holes-its-in-play-142063/)
- 15 pond: a dammed creek backed water into a hollow, creating the pond in front of the 15th green. A formal dam / walkway sits on the LEFT of the pond (the Sarazen Bridge) — [augusta.com](https://augusta.com/masters/story/news/no-15-home-famous-approach-shot-double-eagle); [Golf Monthly](https://golfmonthly.com/tour/us-masters/masters-history-records/sarazen-bridge-augusta-national-88634)
- 16 pond: in 1947 Robert Trent Jones moved the tee well left, "built a pond from tee to green" and set the green diagonally. The pond hugs the LEFT side of the green; it was made by damming a creek — [SI 2019](https://www.si.com/golf/news/feature-2019-04-09-augustas-revised-16th-often-shapes-fate); [Golf Digest](https://www.golfdigest.com/story/masters-the-forgotten-history-behind-overhaul-augusta-national-16th-hole-buried-treasure). **Date conflict:** some sources put the redesign in 1948. 1947 is the most consistent date for the pond, and the extra greenside bunker was added "the following year".
- The 16th tee sits beside/left of the 15th green, so the 15 and 16 ponds are adjacent — [Golf Digest](https://www.golfdigest.com/story/augusta-national-changes-sixteenth-hole) (search summary). That the two ponds are physically connected is my inference, not sourced.
- Hole 2: "a drive too far to the left will put a player in danger with trees and a lateral water hazard" — [Fox Sports / AP](https://www.foxsports.com/articles/golf/masters-26-a-holebyhole-look-at-augusta-national)
- Hole 6: one guide claims Rae's Creek guards 6. No other source supports it, and Rae's Creek's documented route does not go there. Treat it as wrong — [yourgolftravel search summary](https://www.yourgolftravel.com/the-masters/guide-to-augusta-national)

### Inferences
- In plan view the creek runs along the far (south-west) end of 11, across the front of 12, and along the front of the 13 tee, then the tributary runs up the left of 13. Water bodies in the model: Rae's Creek (11 back / 12 front / 13 tee), the 13 tributary, the 11 pond (left of green), the 15 pond (front, with a dam on the left), the 16 pond (tee to green, left of green), and optionally the hole 2 left hazard.

### Gaps
- No pond areas, lengths or creek widths found except "60 ft wide at 12".
- Which way the 13 tributary flows: by topography it flows down to Rae's Creek near the 13 tee/12 green, but no source stated this explicitly.

## 4. The three stone bridges

### Takeaway
Sarazen Bridge (15 pond, dedicated 6 April 1955) was the first player-dedicated bridge. Hogan Bridge (12, over Rae's Creek to the green) and Nelson Bridge (13 tee over Rae's Creek) were both dedicated 2 April 1958. All three are stone; no source gives exact lengths beyond "about 20 paces" for Hogan.

### Cited Findings
- **Hogan Bridge:** crosses Rae's Creek to the 12th green (left side of the approach), stone and covered with artificial turf, about 20 paces to cross; the creek there is about 60 ft wide. Dedicated 2 April 1958 for Hogan's 274 record in 1953 — [golfcompendium](https://www.golfcompendium.com/2019/03/hogan-bridge-augusta-national.html); [Golf Monthly](https://golfmonthly.com/tour/us-masters/masters-history-records/hogan-bridge-augusta-national-88622). Sources differ on whether it starts from the 12 tee side or "connects the 12th fairway to the green" — [Golf365](https://www.golf365.com/features/everything-you-need-to-know-about-augusta-national)
- **Nelson Bridge:** a gently arched stone span over Rae's Creek with three smaller arches beneath. It carries players from the 13th tee to the 13th fairway. Dedicated 2 April 1958 for Nelson's 1937 play (2-3 on 12 and 13, picking up six strokes on Ralph Guldahl) — [golfcompendium](https://www.golfcompendium.com/2021/02/nelson-bridge-augusta-national.html); [Golf Monthly](https://golfmonthly.com/tour/us-masters/masters-history-records/nelson-bridge-augusta-national-88630)
- **Sarazen Bridge:** on the LEFT of the pond fronting the 15th green, on top of the dam/walkway. Dedicated 6 April 1955 for Sarazen's 1935 double eagle (4-wood from about 235 yd); the first bridge dedicated to a player — [Golf Monthly](https://golfmonthly.com/tour/us-masters/masters-history-records/sarazen-bridge-augusta-national-88634); [Links Magazine](https://linksmagazine.com/a-chat-with-the-sarazen-bridge/); [Golf.com](https://golf.com/news/augusta-national-10-most-famous-landmarks)

### Inferences
- Hogan Bridge length is probably about 15-20 m: 20 paces and a 60 ft creek. That is an estimate, not a published figure.

### Gaps
- No published length or width for any bridge.

## 5. Coordinates (lat/lon)

### Takeaway
I could not get any coordinates. OpenStreetMap, Nominatim and Overpass were blocked by the session network policy, and no search result gave lat/lon for greens, tees or bridges.

### Cited Findings
- None. Searches for OSM data on the Hogan Bridge returned only descriptive articles — e.g. [golfcompendium](https://www.golfcompendium.com/2019/03/hogan-bridge-augusta-national.html)

### Inferences
- The repo origin (33.4996, -82.0224) is consistent with the property's general location, but I could not independently verify it here.

### Gaps
- Allowing `overpass-api.de` or `nominatim.openstreetmap.org` would make it possible to pull OSM `bridge=yes`, `natural=water`, `golf=bunker` and `golf=green` ways for the club polygon. OSM golf=bunker mapping can then be counted against 44.
