# Augusta National: 2026 hole yardages, tee changes since 2018, greens

Research method note: done 18 Dec 2026. In this session only web *search* worked. Page fetches to augustanewsroom.com, pgatour.com, golfmonthly.com and golf.com were all refused by the session network (host not resolvable). Every finding below therefore comes from search-result text and summaries of the linked articles, not from reading the full pages. Treat exact wording as paraphrase. The Masters media guide (the club's own document) is quoted by most of these outlets and is the most authoritative source for yardages; masters.com itself was not reached.

## 1. Official 2026 scorecard: yardage, par and name per hole

### Takeaway
The 2026 Masters card is par 72, 7,565 yd (out 3,775, in 3,790). The only change from 2025 (7,555) is hole 17, 440 to 450. The per-hole values already in `course/facts.json` match every source found.

### Cited Findings
- 2026 card, par 72, 7,565 yd; front nine 3,775, back nine 3,790 — [Golf.com, "Augusta National length: how long is the Masters course"](https://golf.com/news/augusta-national-length-how-long-is-masters-course); also [TheGolfNewsNet 2026 scorecard (3 Apr 2026)](https://thegolfnewsnet.com/golfnewsnetteam/2026/04/03/augusta-national-golf-club-scorecard-and-course-breakdown-for-2026-masters-augusta-national-womens-amateur-host-141778/)
- 2025 total was 7,555; 2026 is 10 yd longer, all at 17 — [Golf.com length article](https://golf.com/news/augusta-national-length-how-long-is-masters-course); [CBS Sports, "What's new at Augusta National for 2026"](https://www.cbssports.com/golf/news/whats-new-augusta-national-2026-masters-course-merchandise-food/)
- Per-hole 2026 card (Golf.com list, matches media guide coverage) — [Golf.com](https://golf.com/news/augusta-national-length-how-long-is-masters-course); [Golf.com media-guide hole descriptions](https://golf.com/news/masters-scorecard-augusta-national-hole-descriptions/):

| Hole | Name | Par | Yards |
|---|---|---|---|
| 1 | Tea Olive | 4 | 445 |
| 2 | Pink Dogwood | 5 | 585 |
| 3 | Flowering Peach | 4 | 350 |
| 4 | Flowering Crab Apple | 3 | 240 |
| 5 | Magnolia | 4 | 495 |
| 6 | Juniper | 3 | 180 |
| 7 | Pampas | 4 | 450 |
| 8 | Yellow Jasmine | 5 | 570 |
| 9 | Carolina Cherry | 4 | 460 |
| Out | | 36 | 3,775 |
| 10 | Camellia | 4 | 495 |
| 11 | White Dogwood | 4 | 520 |
| 12 | Golden Bell | 3 | 155 |
| 13 | Azalea | 5 | 545 |
| 14 | Chinese Fir | 4 | 440 |
| 15 | Firethorn | 5 | 550 |
| 16 | Redbud | 3 | 170 |
| 17 | Nandina | 4 | 450 |
| 18 | Holly | 4 | 465 |
| In | | 36 | 3,790 |
| Total | | 72 | 7,565 |

- Card yardage is to the Masters (back) tees; actual daily playing length changes as tee markers move — [Golf.com length article](https://golf.com/news/augusta-national-length-how-long-is-masters-course)

### Inferences
- Column sums check: front 445+585+350+240+495+180+450+570+460 = 3,775; back 495+520+155+545+440+550+170+450+465 = 3,790; total 7,565. Consistent.
- Card yardage history implied by the changes below: 2018 7,435 -> 2019 7,475 (+40, hole 5) -> 2022 7,510 (+35, holes 11 and 15) -> 2023 7,545 (+35, hole 13) -> 2024 and 2025 7,555 (+10, hole 2) -> 2026 7,565 (+10, hole 17). The 7,510 (2022), 7,545 (2023), 7,555 (2025) and 7,565 (2026) totals are sourced; 7,435 (2018) and 7,475 (2019) are back-calculated here.

### Gaps
- masters.com scorecard page itself could not be reached; the per-hole list is from Golf.com and TheGolfNewsNet, which reproduce the media guide.

## 2. Tee changes since 2018 (year first used at the Masters, direction, yards)

### Takeaway
Five changes: 5 (2019, +40), 11 and 15 (2022, +15 and +20), 13 (2023, +35), 2 (2024, +10), 17 (2026, +10 on the card). The 17 change is described inconsistently: sources agree the card went 440 to 450, but the media guide wording is about 12 yd of the front of the tee box.

### Cited Findings
**Hole 5, Magnolia (first used 2019 Masters): 455 -> 495, +40 yd**
- Announced 30 Jan 2019; card went from 455 to 495 — [TheGolfNewsNet (30 Jan 2019)](https://thegolfnewsnet.com/ryan_ballengee/2019/01/30/augusta-national-lengthens-the-5th-hole-by-40-yards-making-it-495-yards-for-the-masters-112213/); [Golf Digest](https://golfdigest.com/story/augusta-national-lengthens-fifth-hole-by-40-yards-ahead-of-2019-masters); [NBC/Golf Channel](https://www.nbcsports.com/golf/news/augusta-nationals-fifth-hole-lengthened-40-yards-ahead-2019-masters)
- Tee moved straight back, across land formerly used by Old Berckmans Road (the road was rerouted); the old tee crowded the 4th green — [Augusta Chronicle (3 Mar 2019)](https://augusta.com/masters/story/news/2019-03-03/fifth-hole-lengthened-2019-masters-tournament); [Augusta Chronicle (7 Apr 2019)](https://augusta.com/masters/story/news/2019-04-07/summer-lengthening-augusta-nationals-no-5-puts-emphasis-second-shot)
- The two left fairway bunkers were moved back toward the new tee so the carry stayed similar and the 40 yd went onto the approach — [Golf Monthly](https://golfmonthly.com/news/tour-news/augusta-national-5th-hole-lengthened-40-yards-173182) (via search summary)
- The 5th green was also lowered overall and made flatter in places in 2019 — [Augusta Chronicle (7 Apr 2019)](https://augusta.com/masters/story/news/2019-04-07/summer-lengthening-augusta-nationals-no-5-puts-emphasis-second-shot) (via search summary)

**Hole 11, White Dogwood (first used 2022 Masters): 505 -> 520, +15 yd**
- Media guide: Masters tee moved back 15 yd and to the golfer's left; fairway recontoured and several trees removed on the right — [Golf Channel (Feb 2022)](https://www.golfchannel.com/news/augusta-national-announces-alterations-two-holes-masters-second-nine); [TheGolfNewsNet (17 Feb 2022)](https://thegolfnewsnet.com/ryan_ballengee/2022/02/17/what-changes-have-been-made-to-augusta-national-for-the-2022-masters-125368/)
- Conflict: an Asia Economy article says "extended by 20 yards to 520"; its own numbers imply 15. Media guide (15) is authoritative — [Asiae (8 Apr 2022)](https://www.asiae.co.kr/en/article/2022040808501275311)

**Hole 15, Firethorn (first used 2022 Masters): 530 -> 550, +20 yd**
- New back tee; a raised platform had to be built to support it — [SI (2022)](https://www.si.com/golf/news/2022-changes-to-11th-and-15th-at-augusta-national-make-masters-tougher); [Golf Digest (2022)](https://www.golfdigest.com/story/augusta-national-course-changes-11-and-15-ahead-of-2022-masters)
- Course measured a record 7,510 yd in 2022 (+35 total from 11 and 15) — [Sky Sports](https://www.skysports.com/golf/news/12176/12544014/the-masters-augusta-national-to-play-record-length-after-11th-and-15th-holes-both-extended); [Irish Golfer (17 Feb 2022)](https://irishgolfer.ie/latest-golf-news/2022/02/17/augusta-national-extends-masters-test-by-35-yards/)

**Hole 13, Azalea (first used 2023 Masters): 510 -> 545, +35 yd**
- 2023 media guide: 545 yd, +35 from 2022; course 7,545 — [Golf Monthly](https://www.golfmonthly.com/news/augusta-national-reveals-yardage-of-newly-lengthened-13th-hole); [SI](https://www.si.com/golf/news/augusta-national-reveals-new-yardage-lengthened-13th-hole-masters); [CBS Sports](https://www.cbssports.com/golf/news/augusta-national-officially-lengthens-iconic-13th-hole-on-amen-corner-ahead-of-masters-2023)
- New tee is straight back, on land bought from Augusta Country Club (formerly part of ACC's 9th fairway), behind the old tee near the 12th green / Rae's Creek corner — [Golf.com](https://golf.com/news/augusta-nationals-new-longer-13th-tee/); [SI aerials](https://www.si.com/golf/news/augusta-national-13th-hole-changes-2023-masters)
- Conflict: some early reports said ~40 or ~50 yd; the media guide figure of 35 is authoritative — [Bunkered](https://www.bunkered.co.uk/golf-news/augusta-national-changes-confirmed/) vs [Golf Monthly](https://www.golfmonthly.com/news/augusta-national-reveals-yardage-of-newly-lengthened-13th-hole)
- Hole was 480 yd in 1934 and 510 in 2022 — [SI](https://www.si.com/golf/news/augusta-national-reveals-new-yardage-lengthened-13th-hole-masters) (via search summary)

**Hole 2, Pink Dogwood (first used 2024 Masters): 575 -> 585, +10 yd**
- 2024 media guide: Masters tee 10 yd further back and to the golfer's left; now the longest hole, 15 yd longer than 8 — [Golf Digest](https://www.golfdigest.com/story/augusta-national-changes-second-hole); [SI (20 Feb 2024)](https://www.si.com/golf/2024/02/20/masters-2024-augusta-national-course-changes-lengthening-second-hole-par-5); [CBS Sports](https://www.cbssports.com/golf/news/2024-masters-course-changes-lengthening-of-2nd-hole-pink-dogwood-among-tweaks-at-augusta-national)
- Tee previously last moved in 1999 (25 yd back) — [Golf Digest](https://www.golfdigest.com/story/augusta-national-changes-second-hole)

**2025: no tee changes.** Main visible changes were Hurricane Helene tree losses — [CBS Sports](https://www.cbssports.com/golf/news/2025-masters-course-changes-tree-removals-most-notable-adjustment-to-augusta-national-golf-club)

**Hole 17, Nandina (first used 2026 Masters): card 440 -> 450, +10 yd**
- Announced 19 Feb 2026 as a lengthening of 17; course 7,565 — [WGAC / Augusta Newsroom (19 Feb 2026)](https://wgac.com/2026/02/19/augusta-national-lengthens-17th-hole-changes-masters-qualification-for-2026-tournament/); [CBS Sports](https://www.cbssports.com/golf/news/whats-new-augusta-national-2026-masters-course-merchandise-food/)
- Media guide wording, as reported: a 12-yard reduction to the front of the 17th tee box, with the tee marker repositioned; card 450 — [Today's Golfer](https://www.todays-golfer.com/news-and-events/tour-news/2026-masters-augusta-national-course-changes-17th-hole-longer/); [Yahoo / "lone course change"](https://sports.yahoo.com/articles/augusta-national-reveals-lone-course-173022906.html)
- Hole had not been altered since 2014 (Eisenhower Tree removed after ice storm) — [golfguidebook.com](https://golfguidebook.com/augusta-national-2026-course-changes-17th-hole/) (low-authority aggregator)
- Conflict: some outlets reported it as "shortened by 12 yards". The official card (450, up from 440) supports a lengthening of the card yardage — [search summary of golfinspired.com / golfguidebook.com](https://golfinspired.com/augusta-national-17th-hole-change/)

### Inferences
- Most likely reading of 17 (estimate, not confirmed by a primary text I could read): the front portion of the long 17th tee complex was removed (12 yd), so the Masters marker now sits further back and the card measures 450. The back of the tee may or may not have moved. For a model, the 2026 Masters tee point should be about 10 yd behind the pre-2026 card point; do not assume new tee ground was added behind it.
- In every case the "first used" year is the April Masters of the year announced (5: 2019, 11/15: 2022, 13: 2023, 2: 2024, 17: 2026).

### Gaps
- CBS's Feb 2022 headline speaks of "notable adjustments to three holes"; the third (beyond 11 and 15) was not identified in the results I could see — [CBS Sports](https://www.cbssports.com/golf/news/2022-masters-augusta-national-announces-lengthened-course-notable-adjustments-to-three-holes). A later search summary mentioned 18 but without detail; unconfirmed.
- No change found for 2020 or 2021 Masters (none expected; not explicitly confirmed).
- No precise coordinates for any new tee.

## 3. Green sizes per hole

### Takeaway
No source found gives a full per-hole square-footage table. Only the smallest (12, ~4,000-4,135 sq ft), the largest (14, ~9,880-10,000 sq ft) and the course average (6,435 or 6,486 sq ft) are reported.

### Cited Findings
- Average green 6,486 sq ft (2026 GCSAA tournament fact sheet, already the source used by `facts.json`) — [GCSAA/BIGGA fact sheet PDF](https://www.bigga.org.uk/static/fc335ca0-a18a-483a-ba9285544f4c575f/BIGGA-GCSAA-Tournament-Factsheets-GCSAA-FOOTER-Masters-Tournament.pdf)
- Other sources give 6,435 sq ft average — [GolfPass couch-potato guide](https://www.golfpass.com/travel-advisor/articles/a-couch-potatos-guide-to-the-masters-what-to-watch-for-at-augusta-national) (via search summary). Conflict: GCSAA sheet is the more authoritative and more recent; 6,435 is probably an older figure (estimate).
- 12th green smallest: about 4,000 sq ft (one writer), 4,135 sq ft (GolfPass) — [GolfPass](https://www.golfpass.com/travel-advisor/articles/a-couch-potatos-guide-to-the-masters-what-to-watch-for-at-augusta-national); [National Club Golfer](https://www.nationalclubgolfer.com/travel/10-things-we-learned-when-walking-around-augusta-national/)
- 14th green largest: "just under 10,000 sq ft", GolfPass gives 9,880 — same sources as above
- 12th green described as "half the size of your average green at Augusta" — [Ship Sticks guide](https://www.shipsticks.com/blog/augusta-national-golf-club-inside-look/)

### Inferences
- 14th at 9,880 sq ft is about 1,098 sq yd; a 38 x 40 yd rectangle is 1,520 sq yd, so the 38 x 40 in `facts.json` would be overall extents (depth x width) of a rounded shape, not area. An ellipse 38 x 40 yd is about 1,194 sq yd (10,700 sq ft), within ~8% of the published figure. Calculation, not a source.
- 12th at ~4,135 sq ft = ~459 sq yd. A shallow kidney green of ~12-15 yd depth by ~35-40 yd width is consistent (estimate).

### Gaps
- Per-hole depth x width (yards or paces) for holes other than 3, 14, 16 not found. Masters.com hole pages and published green books were not reachable. The `facts.json` values green 3 = 29 x 40, 14 = 38 x 40, 16 = 45 deep were not re-verified in this session.

## 4. Green rebuilds and recontouring since 2019

### Takeaway
Four greens (1, 8, 15, 16) were rebuilt before the 2025 Masters; 16 is reported as rebuilt "exactly as it was". 5 was lowered and flattened in 2019. No green work was announced for 2026. Augusta often rebuilds greens without announcing it, so the list may be incomplete.

### Cited Findings
- 2025: greens 1, 8, 15 and 16 rebuilt; PGA Tour said it was unclear whether Hurricane Helene (Sept 2024) caused it, since the club often rebuilds greens unannounced — [PGA Tour (9 Apr 2025)](https://www.pgatour.com/article/news/latest/2025/04/09/augusta-national-course-repair-fred-ridley-89th-masters-tournament-trees-recovery-hurricane-helene-damage) (via search summary; page fetch blocked); repeated by [Stormwater.com](https://stormwater.com/stormwater-management/news/55281249/the-2025-masters-tournament-changes-to-augusta-national-golf-club-post-hurricane-helene)
- Washington Post: four greens had to be repaired, including 16 — [Washington Post (7 Apr 2025)](https://www.washingtonpost.com/sports/golf/2025/04/07/masters-augusta-national-golf/d9ab95ac-13ce-11f0-8c4c-4878d48028c1_story.html)
- McIlroy: four greens including 16 redone; they played much firmer than the rest but mostly as they always had — [Front Office Sports](https://frontofficesports.com/new-masters-look-post-hurricane-augusta-has-fewer-trees-fresh-greens/)
- 16 green rebuilt exactly as it was before — [Yahoo/Golf Digest "forgotten history" 16th (2026)](https://sports.yahoo.com/articles/masters-2026-forgotten-history-behind-130844015.html) (via search summary)
- Chairman Ridley: only minor damage to playing surfaces — [ESPN](https://africa.espn.com/golf/story/_/id/43443801/fred-ridley-augusta-national-recovered-well-helene)
- 2019: 5th green lowered overall and made flatter in places — [Augusta Chronicle (7 Apr 2019)](https://augusta.com/masters/story/news/2019-04-07/summer-lengthening-augusta-nationals-no-5-puts-emphasis-second-shot)
- 2026: only official change in the media guide was the 17th tee; no green rebuild reported — [Today's Golfer](https://www.todays-golfer.com/news-and-events/tour-news/2026-masters-augusta-national-course-changes-17th-hole-longer/)
- 2nd green history (pre-2018, context only): 1955 rebuild made it shallower with a left extension; ~2010 front widened ~8 ft — [Golf Digest](https://www.golfdigest.com/story/augusta-national-changes-second-hole) (via search summary)
- 16 green history (context): new green debuted 1948; Trent Jones rebuilt it 1949, accentuating the levels and adding the bunker between the putting surface and the water — [Golf Digest](https://www.golfdigest.com/story/masters-the-forgotten-history-behind-overhaul-augusta-national-16th-hole-buried-treasure)

### Inferences
- Since 16 was rebuilt to its previous contours, geometry from pre-2025 imagery should still be valid for 16 (estimate). For 1, 8 and 15 no statement either way about contour changes was found.

### Gaps
- No source found for any rebuild of 14 or 16 between 2019 and 2024 (the task brief's "e.g. 14, 16" could not be confirmed).
- No details of what (if anything) changed in the contours of 1, 8 or 15 in 2025.
- A betting-preview site claimed 15 was lengthened 20 yd with fairway recontoured; that is the 2022 change and it did not mention the green — [golfbettingsystem.co.uk](https://www.golfbettingsystem.co.uk/the-masters-tips-2026/) (low authority).

## 5. Notable green features per hole, and green speed

### Takeaway
Reliable feature notes exist for 1, 3, 5, 6, 9, 10, 12, 14 and 16, mostly from player/writer hole guides; tier counts and slope directions vary by source. Green speed is never officially published; estimates are 12-15 ft on the Stimpmeter.

### Cited Findings
- 1: big false front; short approaches roll back down; front-left pin among the hardest — [LINKS, 10 toughest greens](https://linksmagazine.com/the-10-toughest-greens-at-augusta-national/) / [Golf.com champions guide](https://golf.com/news/features/every-hole-augusta-national-explained-masters-champ/) (via search summary; exact attribution between the two not confirmed)
- 3: thin neck on the left guarded by the one greenside bunker; slopes right to left (existing `facts.json` note) — [Golf.com media guide text](https://golf.com/news/masters-scorecard-augusta-national-hole-descriptions/) (not re-read this session)
- 5: two steep ridges form a false front reaching almost 15 paces into the green at front, front-right and front-left — [LINKS](https://linksmagazine.com/the-10-toughest-greens-at-augusta-national/) (via search summary)
- 6: green tilts toward front-left; small back-left tier (likened to hitting onto a car hood) — [LINKS](https://linksmagazine.com/the-10-toughest-greens-at-augusta-national/)
- 9: tiered green, generally right to left, angled back-left to front-right; false front. Conflict on tier count: two (one source) vs three ("they use all of them") — [ESPN ultimate guide](https://www.espn.com/golf/story/_/id/26437399/the-ultimate-hole-hole-guide-augusta-national); [Golf Channel](https://www.golfchannel.com/news/hole-hole-look-augusta-national). `facts.json` says three tiers.
- 10: severely tilted; one source says back-right to front-left — [Golf Channel](https://www.golfchannel.com/news/hole-hole-look-augusta-national). Another search summary described it sloping toward a pond, which is wrong for 10 (no water on 10); disregard.
- 12: smallest green (above); shallow, set at an angle behind Rae's Creek — [GolfPass](https://www.golfpass.com/travel-advisor/articles/augusta-national-golf-club-hole-by-hole-guide-masters-tournament)
- 14: no bunkers; false front and several tiers; Sunday "bowl" pin; long is serious trouble — [Golf.com champions guide](https://golf.com/news/features/every-hole-augusta-national-explained-masters-champ/); rises nearly 6 ft front-right to back-left (existing `facts.json` note, media guide)
- 16: slopes hard right to left toward the water; high and low levels; in 2025 the Sunday hole location was moved to honour Nicklaus's 1975 putt — [CBS Sports](https://www.cbssports.com/golf/news/why-no-16-hole-at-2025-masters-was-moved-from-traditional-sunday-location-jack-nicklaus-milestone-honored); [Golf Digest](https://www.golfdigest.com/story/masters-the-forgotten-history-behind-overhaul-augusta-national-16th-hole-buried-treasure)
- Speed: Augusta never publishes Stimpmeter readings; estimates range ~12 to 15 ft, rising through the week; Tom Watson estimated 11-13 — [TheGolfNewsNet (9 Apr 2026)](https://thegolfnewsnet.com/ryan_ballengee/2026/04/09/how-fast-greens-augusta-national-golf-club-masters-109110); [Golf Monthly](https://www.golfmonthly.com/tour/us-masters/augusta-blog/how-fast-are-the-greens-at-augusta-national-127020)
- Greens are bentgrass with a SubAir system to control moisture; one report says greens were softened between rounds in 2026 — [Golf Digest, "secret weapon"](https://www.golfdigest.com/story/masters-augusta-national-secret-weapon-for-controlling-scores) (single report)

### Inferences
- For a game, a Stimp of about 13 ft is a fair middle of the published estimates; label it estimated.

### Gaps
- No sourced per-hole green notes found this session for 2, 4, 7, 8, 11, 13, 15, 17, 18 beyond what is already in `facts.json` (media guide text). The PGA Tour 2026 hole-by-hole article ([link](https://www.pgatour.com/article/news/latest/2026/04/02/the-masters-2026-augusta-national-hole-by-hole-look-golf-course)) and the Golf.com media-guide page would fill these but could not be fetched (hosts blocked in this session's network).
- No published per-hole elevation change of green surfaces beyond 14 (~6 ft).
