# Public geospatial data for Augusta National (bbox lat 33.4925 to 33.5075, lon -82.0315 to -82.0130), as of 18 December 2026

Method note: most findings below come from querying the official APIs and file servers directly on 2026-12-18 (TNM Access API, USGS WESM index, rockyweb, the usgs-lidar-public bucket, Planetary Computer STAC, the OpenStreetMap API). Each "query" link is the exact request that was run. This session could not reach sciencebase.gov, index.nationalmap.gov, gismap.augustaga.gov, registry.opendata.aws, fisheries.noaa.gov or overpass-api.de (proxy refusals), so findings from those sites come from search snippets only and are flagged.

## 1. USGS 3DEP lidar and DEMs

### Takeaway
GA_Statewide_2018_B18_DRRA (work unit GA_Statewide_B8_2018, flown 28 Nov 2018 to 28 Jan 2019, QL2, about 4.2 to 4.5 points/m2 measured on the course tiles) is still the newest public lidar over Augusta National. The 2025 post-Hurricane Helene QL1 lidar (GA_HurricaneHelene_D25, published Sep to Dec 2026) exists and covers nearby Columbia County, but its tiles stop about 6 to 7 km north of the course. No newer collection over the site was found.

### Cited Findings
**What TNM returns for the bbox** (query: `https://tnmaccess.nationalmap.gov/api/v1/products?bbox=-82.0315,33.4925,-82.0130,33.5075&datasets=Lidar%20Point%20Cloud%20(LPC)&max=50`)
- 13 LPC tiles: 8 from GA_Statewide_2018_B18_DRRA (`e1284n1252`, `e1284n1253`, `e1284n1254`, `e1285n1252`, `e1285n1253`, `e1285n1254`, `e1286n1253`, `e1286n1254`), plus 4 SC_AIKENCO_2006 legacy tiles and 1 Six_County_SC 2012 tile. The SC tiles are across the state line, not on the course. Tile URL pattern: `https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/LAZ/USGS_LPC_GA_Statewide_2018_B18_DRRA_e1285n1253.laz`. TNM lists them as published 2022-04-08. — [TNM Access API query](https://tnmaccess.nationalmap.gov/api/v1/products?bbox=-82.0315,33.4925,-82.0130,33.5075&datasets=Lidar%20Point%20Cloud%20(LPC)&max=50)
- A full tile list for the work unit is at `.../GA_Statewide_B8_2018/0_file_download_links.txt`. A virtual point cloud file is also there: `GA_Statewide_B8_2018.vpc`. — [rockyweb work unit folder](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/)
- 1 m DEM: there is one tile, `USGS_1M_17_x40y371_GA_Statewide_2018_B18_DRRA.tif` (published 2022-05-31), at `https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/GA_Statewide_2018_B18_DRRA/TIFF/USGS_1M_17_x40y371_GA_Statewide_2018_B18_DRRA.tif`. An SC_SavannahPeeDee_2019_B19 tile with the same name also exists for the SC side. — [TNM 1 m DEM query](https://tnmaccess.nationalmap.gov/api/v1/products?bbox=-82.0315,33.4925,-82.0130,33.5075&datasets=Digital%20Elevation%20Model%20(DEM)%201%20meter&max=50)
- Original-resolution (OPR) DEM tiles cover the same 8 tile names, e.g. `https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/OPR/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/TIFF/USGS_OPR_GA_Statewide_2018_B18_DRRA_e1285n1253.tif`. — [TNM OPR query](https://tnmaccess.nationalmap.gov/api/v1/products?bbox=-82.0315,33.4925,-82.0130,33.5075&datasets=Original%20Product%20Resolution%20(OPR)%20Digital%20Elevation%20Model%20(DEM))

**Project facts** (from the WESM index, `WESM.csv`, which was last modified 2026-12-18 10:15 GMT)
- GA_Statewide_B8_2018 (work unit id 222860): collected 2018/11/28 to 2019/01/28. QL 2, USGS Lidar Base Specification 1.3, linear-mode. DEM GSD 1 m. Horizontal CRS EPSG:6350 (NAD83(2011) CONUS Albers), vertical EPSG:5703 (NAVD88), GEOID12B. LPC and source DEM published 2022/04/08. Rated "Meets" for LPC, source DEM, 1 m DEM and seamless. — [WESM.csv](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/metadata/WESM.csv)
- Tile metadata gives the same time period, begdate 20181128 and enddate 20190128. — [tile XML](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/metadata/USGS_LPC_GA_Statewide_2018_B18_DRRA_e1285n1253.xml)
- Vendor metadata: Leica ALS70-HP sensor, up to 5 returns, flown at 2000 m and 130 kt. Scan angle 45 degrees, pulse rate 265 kHz. Nominal pulse spacing 0.5493 m (density 3.31 pulses/m2), aggregate NPS 0.5802 m (2.97/m2). Beam divergence 0.15 mrad. The project was specified at ANPS 0.71 m or finer and covered 82 Georgia counties in winter 2018 and spring 2019. — [vendor ClassifiedPointCloud.xml](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/metadata/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/reports/vendor_provided_xml/18066_5_ClassifiedPointCloud.xml)
- Measured from the LAZ headers of the course tiles (fetched by HTTP range request): tiles are 1000 m x 1000 m in EPSG:6350, LAS 1.4. Tile e1285n1253 has 4,199,240 points (4.20 pts/m2 over all returns, 3.22 first returns/m2) and z 39.7 to 124.2 m. Tile e1284n1253 has 4,541,177 points (4.54 pts/m2, 3.64 first returns/m2) and z 43.4 to 117.4 m. — [LAZ tile e1285n1253](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/LAZ/USGS_LPC_GA_Statewide_2018_B18_DRRA_e1285n1253.laz)
- QA reports and breaklines are in `.../metadata/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/reports/`: `USGS_GA_Statewide_8_2018_FINAL_LPC_Report.txt`, `..._FINAL_DEM_Report.txt`, `..._Summary_Report.pdf` and `18066_Project Report_Blk05.pdf`. Breaklines are in `breaklines.zip`. The vendor XML reports its accuracy fields as 0 (blank), so the actual NVA/VVA figures must be read from the PDF reports. — [S3 listing](https://prd-tnm.s3.amazonaws.com/?prefix=StagedProducts/Elevation/metadata/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/reports/)
- Licence: USGS public domain in practice. The metadata use constraint asks that the originating agencies be acknowledged and that modifications be described, and says the data must not imply USGS endorsement. — [tile XML useconst](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_Statewide_2018_B18_DRRA/GA_Statewide_B8_2018/metadata/USGS_LPC_GA_Statewide_2018_B18_DRRA_e1285n1253.xml)

**Newer collections checked**
- Every GA/SC work unit in WESM that was collected in 2021 or later: SC_2023HorryProcessing_1_D24 (2023, QL2), GA_9County_1_D24 (Feb to Mar 2024, QL1), SC_Northern_1_D24 (Dec 2024 to Feb 2025, QL1), and GA_HurricaneHelene_1..4_D25 (Jun to Nov 2025, QL1, LBS 2025 Rev A, 0.5 m DEM, LPC published 2026-09-17 to 2026-12-11). — [WESM.csv](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/metadata/WESM.csv)
- GA_HurricaneHelene_D25 work units 3 and 4 use EPSG:6346 (UTM 17N) with 1 km tiles named `USGS_LPC_GA_HurricaneHelene_D25_{E km}_{N km}.laz`. Work unit 3 spans E 331 to 427 km and N 3696 to 3816 km. Its nearest tiles to the course are at N 3714 to 3716 for E 404 to 406 (for example `405_3714`), with nothing further south at that easting. The course is at about E 404.2 to 405.9 km and N 3706.4 to 3708.0 km (UTM 17N, computed). So Helene lidar stops about 6 to 7 km north of the course, roughly where the Columbia County line runs. — [WU3 tile list](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/GA_HurricaneHelene_D25/GA_HurricaneHelene_3_D25/0_file_download_links.txt)
- No Richmond County or Augusta 2020-2026 lidar project appears in the rockyweb project list. The only GA projects listed are GA_9County_D24, GA_Central_2019_B19, GA_Georgia_Lidar_2016_D16, GA_HurricaneHelene_D25, GA_SW_Georgia_22_County_Lidar_2017_B17 and GA_Statewide_2018_B18_DRRA. — [rockyweb Projects](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/)
- Older alternative: the 2011 GA DNR lidar (Woolpert, NOAA contract) covers Burke, Lincoln and Richmond Counties. It was flown 13, 14 and 17 December 2011 at 1.0 m NPS. Point cloud is on `noaa-nos-coastal-lidar-pds` (`laz/geoid18/1389/`), the DEM is NOAA InPort 48375, and there are no access restrictions. Not verified directly: this comes from search results only, because NOAA's sites were blocked here. — [NOAA InPort 48181](https://www.fisheries.noaa.gov/inport/item/48181); [S3 index](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/1389/index.html)

**Entwine / EPT on AWS**
- There is no `usgs-lidar-public/GA_Statewide_2018_B18_DRRA/ept.json` (NoSuchKey). The EPT is published per work unit at `https://s3-us-west-2.amazonaws.com/usgs-lidar-public/GA_Statewide_B8_2018/ept.json`. It holds 36,451,418,654 points and stores bounds in EPSG:3857, from [-9285911, 3846653] to [-9107619, 4024945]. — [ept.json](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/GA_Statewide_B8_2018/ept.json)
- The bucket lists GA_Statewide_B1..B8_2018 and GA_Statewide_9..12_2018 among the GA_ prefixes. No GA_HurricaneHelene prefix was seen in the GA_ listing. — [bucket listing](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/?prefix=GA_&delimiter=/)

### Inferences
- The lidar was flown 28 Nov 2018 to 28 Jan 2019. That is before Hurricane Helene (late Sep 2024) and before any course work done after early 2019. Ground under turf should still be good. Tree canopy in the lidar will include trees the storm removed, and greens, tees or bunkers rebuilt since 2019 will show their old shape. Check those against the September 2025 NAIP.
- At about 4.2 to 4.5 pts/m2 overall (about 3.3 first returns/m2), ground points on open turf come out at roughly 0.5 m spacing. Sub-0.5 m green contouring is not available from public lidar. A 0.5 m smoothed surface fitted to ground returns is about the limit.
- The flight was in winter, so deciduous trees were leaf-off. Canopy heights for hardwoods may be underestimated, but pines are well captured.
- PDAL can read the EPT directly with a bounds filter in EPSG:3857. Alternatively, download the 8 LAZ tiles (about 4 to 5 M points each).

### Gaps
- NVA/VVA accuracy for work unit B8 was not read, because the PDFs were not opened. The summary report PDF linked above should have them.
- Whether USGS has a Richmond County collection that is planned or in progress but not yet in WESM. WESM lists only collected work units. The 3DEP planning map (index.nationalmap.gov) was blocked here.
- Whether TNM has indexed the Helene LPC yet. The bbox query did not return it, which is consistent with it not covering the course.

## 2. NAIP imagery

### Takeaway
The newest NAIP over the course is 2025 at 30 cm with 4 bands (RGB+NIR), flown 25 September 2025 (about a year after Helene). It is split across two quarter-quads that are both needed. Earlier years are 2023, 2021 and 2019 (60 cm), and 2017 and older (1 m). NAIP is US government data, normally treated as public domain, but Planetary Computer labels the licence "proprietary". See Gaps.

### Cited Findings
- STAC search over the bbox (`POST https://planetarycomputer.microsoft.com/api/stac/v1/search`, collection `naip`, bbox [-82.0315,33.4925,-82.0130,33.5075]) returns:
  - 2025: `ga_m_3308240_ne_17_030_20250925` and `ga_m_3308232_se_17_030_20250925`, gsd 0.3 m. There is also an SC-delivered copy of the north quad, `sc_m_3308232_se_17_030_20250522`, dated 22 May 2025.
  - 2023: `ga_m_3308240_ne_17_060_20231003_20240103`, `ga_m_3308232_se_17_060_20231003_20240103` (0.6 m, 3 Oct 2023), and `sc_m_3308232_se_17_060_20230412_20230627`.
  - 2021: `ga_m_3308240_ne_17_060_20211212` (12 Dec 2021), `ga_m_3308232_se_17_060_20210508` (8 May 2021).
  - 2019: 0.6 m, Oct 2019. 2017, 2015, 2013, 2011 and 2010: 1.0 m.
  — [Planetary Computer STAC](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip)
- Item `ga_m_3308240_ne_17_030_20250925`: EPSG:26917 (NAD83 / UTM 17N), 23371 x 19669 px, transform origin (401224.2, 3707235.9) at 0.3 m, bands Red, Green, Blue, NIR. Lat/lon bbox [-82.063393, 33.436868, -81.999151, 33.500626]. Asset: `https://naipeuwest.blob.core.windows.net/naip/v002/ga/2025/ga_030cm_2025/33082/m_3308240_ne_17_030_20250925.tif` (a SAS token is needed, from `https://planetarycomputer.microsoft.com/api/sas/v1/sign?href=...`). — [STAC item](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/ga_m_3308240_ne_17_030_20250925)
- Item `ga_m_3308232_se_17_030_20250925`: bbox [-82.063396, 33.499367, -81.999148, 33.563128]. Asset `.../ga/2025/ga_030cm_2025/33082/m_3308232_se_17_030_20250925.tif`. The seam between the two quads is at about lat 33.500, which crosses the course. — [STAC item](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/ga_m_3308232_se_17_030_20250925)
- The collection's temporal extent is 2010-01-01 to 2025-12-31, and its `license` field is "proprietary". USDA FSA is listed as producer and licensor. — [collection JSON](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip)
- About half the states were delivered at 60 cm in 2025 and the other half at 30 cm. Georgia's was 30 cm, as the item gsd above shows. — [FGDC NGAC NAIP briefing (via search)](https://www.fgdc.gov/ngac/meetings/april-2024/the-national-agriculture-imagery-program-naip-ngac.pdf)
- FSA has in the past considered moving NAIP away from public domain after FY2018. NAIP was to remain public domain at least through 2019 acquisitions. — [Wikipedia: NAIP](https://en.wikipedia.org/wiki/National_Agriculture_Imagery_Program); FSA's public-use statement says the data is intended for public access and use — [data.gov NAIP record](https://catalog.data.gov/dataset/national-agriculture-imagery-program-naip-imagery)

### Inferences
- The 2025 30 cm NAIP is the best free source for current (post-Helene) outlines of greens, bunkers, fairways and water, and for checking which trees are gone. The 2023 60 cm images show pre-storm conditions in October 2023, which is useful for change detection against the 2018-19 lidar.
- Imagery-only edges are only good to about 1 pixel (30 cm) plus registration error. NAIP's horizontal accuracy spec is looser than that. The spec value was not verified here, so treat edges as estimated.
- The app copies no photos at runtime, so using NAIP to trace or classify surfaces offline should be fine. NAIP is federal data, but see Gaps on the licence label.

### Gaps
- An authoritative licence statement for 2025 NAIP was not found. Planetary Computer says "proprietary", and FSA pages were not checked directly. NAIP is generally distributed free with no use restrictions, but confirm on the FSA NAIP page before shipping anything derived from it.
- AWS `naip-analytic` / `naip-visualization` buckets (requester-pays): whether 2025 GA is there and the exact keys were not verified.
- The NAIP horizontal accuracy specification was not verified.

## 3. Augusta-Richmond County and Georgia state GIS

### Takeaway
Augusta's ArcGIS server (`gismap.augustaga.gov`) exposes map services, including a Pictometry service, but nothing found shows free lidar, contour or orthophoto downloads. Data appears to be sold under a price schedule. Georgia's GIO runs a statewide imagery program for government users. Neither could be inspected directly from this session.

### Cited Findings
- Augusta GIS REST endpoints exist: `https://gismap.augustaga.gov/arcgis/rest/services/Map_LayersTS/MapServer`, `.../BasemapAUGGIS/MapServer` and `.../EnterpriseApps/Pictometry/MapServer`. Some show "Login | Get Token", which means parts are secured. — [Map_LayersTS layers](https://gismap.augustaga.gov/arcgis/rest/services/Map_LayersTS/MapServer/layers); [Pictometry service](https://gismap.augustaga.gov/arcgis/rest/services/EnterpriseApps/Pictometry/MapServer/layers)
- Augusta GIS publishes a "GIS Data and Map Prices" schedule, so data is sold rather than freely downloaded. From search summary only. — [Augusta GIS disclaimer page](https://gismap.augustaga.gov/AugustaJS/Disclaimer.html)
- Georgia GIO State Imagery Program: 6-inch imagery is offered to Georgia governmental entities at no cost during a pilot. GIO's FAQ says it bought the imagery available on the contract date and has no extra funding for newer flights. — [GIO State Imagery Program FAQ](https://gio.ga.gov/?p=2031); [GIO program info](https://gio.ga.gov/?p=2038)
- GIO helped secure the 2017 USGS grant behind the 2018-19 statewide lidar (the same GA_Statewide_2018_B18 dataset). — [GIO](https://gio.ga.gov/?p=149)
- A third-party portal (Equator) offers Richmond County lidar, contours and parcels. It is commercial. — [Equator Richmond County](https://gis.equatorstudios.com/georgia_richmond/)

### Inferences
- County Pictometry (oblique) imagery is licensed and almost certainly not usable for a hobby app.
- The GIO 6-inch imagery is for government entities, so a private individual is unlikely to get it.

### Gaps
- The Augusta REST directory could not be listed (gismap.augustaga.gov is blocked in this session). Whether any public orthophoto MapServer/ImageServer exists, and its year and resolution, is unknown. To check, allow `gismap.augustaga.gov` and fetch `https://gismap.augustaga.gov/arcgis/rest/services?f=json`.
- Whether Augusta publishes contours derived from the 2018-19 lidar was not confirmed.

## 4. Other imagery (Sentinel-2, Esri, Google) and licence fit

### Takeaway
Esri World Imagery has an explicit tracing grant, but it is scoped to creating vector data and the OSM editing context, so it is unclear for a game. Google's terms forbid derivative works and bulk extraction, so do not trace from Google. NAIP (and Sentinel-2, at 10 m too coarse for golf features) are the safe free sources.

### Cited Findings
- Esri's quoted terms: "Esri and its imagery contributors grant Users the non-exclusive right to use the World Imagery map to trace features and validate edits in the creation of vector data". All other uses stay under Esri's Master Agreement or Terms of Use. The grant was announced for OSM editing, and the OSM wiki says it is aimed at non-revenue uses centred on editing OpenStreetMap. — [OSM wiki: Esri](https://wiki.openstreetmap.org/wiki/Esri); [Esri blog](https://www.esri.com/arcgis-blog/products/arcgis-hub/constituent-engagement/esri-world-imagery-in-openstreetmap); [Esri terms of use](https://esri.com/en-us/legal/terms/web-site-service)
- The Google Maps/Earth Universal Acceptable Use Policy bars creating derivative works of any aspect of the Products, and bars pre-fetching or caching content outside Google services. Google Earth terms bar copying, modifying or making derivative works, and bar mass downloads. Google Maps end-user terms bar using Maps to create or augment a mapping-related dataset. — [Google Maps/Earth Universal AUP](https://cloud.google.com/maps-platform/terms/other/universal-aup); [Google Maps/Earth Additional Terms](https://www.google.com/help/terms_maps/)

### Inferences
- For this project, use NAIP 2025 as the tracing base and the lidar for heights. Esri and Google can serve as eyes-only checks for the user. Do not digitise from them into shipped files.
- Sentinel-2 (10 m) is too coarse for greens and bunkers. Its only use would be seasonal colour, which the game does not need.

### Gaps
- No primary source on the Sentinel-2/Copernicus licence was retrieved in this session. It is widely known to be free and open, but that was not verified here.
- Whether Esri's tracing grant extends to non-OSM hobby projects is unclear. A lawyer-level reading would be needed.

## 5. OpenStreetMap coverage and ODbL

### Takeaway
Augusta National is mapped in detail in OSM. As of the 2026-12-18 API pull, inside the club boundary there are 18 named holes with par and pin, 47 tees, 43 greens, 26 fairways, 69 bunkers (this count includes the Par 3 course), 7 lateral water hazards, 106 wood polygons and 659 individually mapped tree nodes. A game that ships geometry derived from OSM is likely a Derivative Database, which means ODbL attribution plus share-alike for the derived data.

### Cited Findings
- `https://api.openstreetmap.org/api/0.6/map.json?bbox=-82.0315,33.4925,-82.0130,33.5075` returned 4.86 MB. The course polygon is way 871993734 (`leisure=golf_course`, name "Augusta National Golf Club", wikidata Q765780), with bbox -82.03097, 33.49305 to -82.01473, 33.50885. The bbox also includes Augusta Country Club (way 871997938). — [OSM API map call](https://api.openstreetmap.org/api/0.6/map.json?bbox=-82.0315,33.4925,-82.0130,33.5075); [way 871993734](https://www.openstreetmap.org/way/871993734)
- Features whose centroid falls inside the ANGC polygon: golf=hole 27 (holes 1 to 18 named Tea Olive to Holly with correct pars, plus 9 Par 3 course holes), golf=pin 27, tee 47, green 43, fairway 26, bunker 69, lateral_water_hazard 7, rough 14, cartpath 37, path 13, driving_range 2, clubhouse 1, "pine straw" 1, natural=wood 106, natural=tree 659. The tree nodes have no height or species tags. — same OSM API call
- Golf features were last edited between 2020-10-04 and 2026-11-02 (351 golf-tagged elements in the bbox). The most active editors are coleunderpar, dsfarc, "Spaghetti Monster", DividedFrame and Denomyc. — same OSM API call
- Overpass example (could not be run from this session because overpass-api.de dropped the connection):
  `[out:json][timeout:60];way(871993734);map_to_area->.a;(nwr["golf"](area.a);nwr["natural"~"tree|wood|water"](area.a););out geom;`
- ODbL: a game that includes OSM data is a Produced Work, and only the data is covered. Produced Works need a notice that the content came from OpenStreetMap. If you distribute the data or a Derivative Database, it must stay ODbL. For a Produced Work you must offer the underlying derivative data on request. — [OSMF Licence and Legal FAQ](https://osmfoundation.org/wiki/Licence_and_Legal_FAQ); [OSMF Attribution guideline](https://osmfoundation.org/wiki/Attribution)
- Works "used to extract, copy, or recreate substantial parts" of OSM data count as Derivative Databases. — [OSM wiki Produced Work guideline](https://wiki.openstreetmap.org/wiki/Open_Data_License/Produced_Work_-_Guideline)

### Inferences
- `course.json`, the surf PNGs and the tree lists are machine-readable data shipped inside the app. If they were built from OSM polygons, they are most likely a Derivative Database. They would then need to be ODbL-licensed and made available, and the app would need "© OpenStreetMap contributors" credit. Using OSM only as a checklist (counts and approximate positions), and tracing final shapes from NAIP plus lidar, avoids most of this. Showing an OSM credit is cheap either way.
- OSM geometry was mostly traced from Esri or Bing imagery of unknown date, so treat it as estimated (about 1 to 3 m). It is a good cross-check against the facts file (for example 18 holes and pars) but not ground truth. The 69 bunkers include the Par 3 course. Restricted to the 18-hole layout, the count should be compared with the published 44.

### Gaps
- The exact count of OSM bunkers on the 18-hole course alone was not computed. It needs per-hole buffering.
- Imagery source tags on the golf features were not tallied.

## 6. Tree inventory and canopy height

### Takeaway
No public tree inventory for Augusta National was found. The best tree source is the 3DEP lidar itself: a canopy height model from first returns minus ground, about 3.3 first returns/m2, from winter 2018-19, before Helene. Meta/WRI 1 m global canopy height (CC BY 4.0) is a weaker, ML-derived alternative, and a v2 product exists. OSM has 659 tree nodes inside the club boundary, with no heights.

### Cited Findings
- Meta/WRI High Resolution Canopy Height Maps v1 are 1 m, CC BY 4.0, with attribution to Meta and WRI. Source imagery is Maxar (about 2009 to 2020, not a single date). On AWS at `s3://dataforgood-fb-data/forests/v1/` (prefix `alsgedi_global_v6_float/`, no AWS account needed). — [AWS Open Data registry v1](https://registry.opendata.aws/dataforgood-fb-forests/); [WRI dataset page](https://datasets.wri.org/datasets/meta-tree-canopy-height)
- CHM v2 (DINOv3-based, 2026) is at `s3://dataforgood-fb-data/forests/v2/global/dinov3_global_chm_v2_ml3/`. Its licence was not confirmed in this session. — [AWS registry v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/); [Meta AI blog](https://ai.meta.com/blog/world-resources-institute-dino-canopy-height-maps-v2/)
- Bucket prefixes confirmed by listing: `forests/v1/alsgedi_global_v6_float/`, `forests/v1/alsgedi_global_v6_float_epsg4326_v3_10deg/`, `forests/v2/global/`. — [bucket listing](https://dataforgood-fb-data.s3.amazonaws.com/?prefix=forests/v2/&delimiter=/)
- OSM: 659 `natural=tree` nodes and 106 `natural=wood` polygons inside the ANGC boundary, none with height tags. — [OSM API map call](https://api.openstreetmap.org/api/0.6/map.json?bbox=-82.0315,33.4925,-82.0130,33.5075)

### Inferences
- Plan: build a CHM from the 2018-19 lidar (first returns minus ground) and detect treetops. Then drop trees missing from the 2025 NAIP (NDVI or visual check) to account for Helene losses. Meta CHM is only a fallback, since lidar is better here.
- The OSM tree nodes can serve as a cross-check for single specimen trees near play, such as the Eisenhower-era trees and the big oak. They are hand-placed, so positions are estimated.

### Gaps
- No ANGC-specific tree inventory or published list of storm losses with positions was found.
- Meta CHM tile names covering lat 33.50, lon -82.02 were not resolved, and neither was the v2 licence.
