# SCOPE

**Kind:** ELION product · **Status:** operational (a working, hosted service that runs today)

SCOPE is an ELION product. Hosted use is free up to a daily allowance and paid beyond it.
Additional access is granted individually, per person, by a person who reviews each request.

- Service: <https://app.scopesatellite.com> (used under SCOPE's normal public plans and daily limits)
- Product site, terms and limitations: <https://scopesatellite.com>

Facts below are taken from SCOPE's own published site and terms. Where SCOPE changes them,
SCOPE's own pages are authoritative.

## What it measures

SCOPE detects and measures change on the ground by comparing a place against itself in the same
season a year earlier (or another chosen period):

- land clearing and bare soil appearing
- new construction and earthworks
- burn scars
- flooding, and water appearing where there was none
- drying and water loss

## Satellites and data

- **Sentinel-2** optical imagery (European Space Agency, Copernicus), about 10 m per pixel.
- **Sentinel-1** radar (Copernicus), which sees through cloud and at night.
- **Sentinel-3** ocean colour, for water-quality anomalies (paid plans).
- The place's **own seasonal history**, so that ordinary seasonal change is not reported as an alert.

Sentinel-2 imagery is accessed via AWS Earth Search (Element 84); Sentinel-1 terrain-corrected
radar via Microsoft Planetary Computer; place search uses OpenStreetMap (Nominatim, Photon).

## What a measurement returns

- each changed area measured in **hectares**, with coordinates
- a **confidence score** and an alert status
- a time window between two clear satellite passes in which the change happened
- likely or possible causes, offered with their evidence, never as fact
- before and after imagery, a PDF report, and the areas as GeoJSON and CSV

Areas and confidence scores are computed from the imagery by SCOPE's processing code, not written
by a language model. SCOPE's AI assistant runs on SCOPE's own server and only answers questions
about the results.

## Measured results

As published by SCOPE, from its own benchmark against independently recorded events and control
sites (the method and the misses are described in SCOPE's reports):

- the change was detected at **39 of 41** recorded disaster sites
- **0 of 27** undisturbed control sites raised a false alarm

These are self-reported results, not an independent audit.

## Published examples shown on the ELION page

The product page's comparison viewer shows six real SCOPE outputs, using the before/after imagery,
time windows, number of changed areas and total hectares exactly as SCOPE publishes them on its own
site. ELION adds no numbers of its own. The only change to the imagery is a 16-pixel crop that
removes the white presentation frame from SCOPE's site.

| Place | Change | Windows (before → after) | Areas | Total |
| --- | --- | --- | --- | --- |
| Grünheide, Germany | Forest cleared for a factory | Jun–Aug 2019 → Jun–Aug 2021 | 29 | 283 ha |
| Benishangul-Gumuz, Ethiopia | Reservoir filling behind a dam | Nov 2019–Feb 2020 → Nov 2023–Feb 2024 | 84 | 2,975 ha |
| Navi Mumbai, India | Airport built on flattened ground | Jan–Mar 2018 → Jan–Mar 2024 | 80 | 840 ha |
| Lahaina, Hawaii | Town after the fire | May–7 Aug 2023 → 10 Aug–15 Oct 2023 | 16 | 206 ha |
| Rome, Italy | Wildfire found from imagery alone | May–3 Jul 2026 → 10 Jul–10 Sep 2026 | 29 | 97 ha |
| Aluva, India | Flood seen through cloud (Sentinel-1 radar) | 25 Jun–5 Aug 2018 → 14–24 Aug 2018 | 44 | 316 ha |

Imagery: contains modified Copernicus Sentinel data (European Space Agency), processed by SCOPE.
The SCOPE mark and imagery are served from this site (`public/products/scope/`); no third-party
requests are made.

## What it cannot do

- Imagery resolves about 10–20 metres: single trees, small structures, vehicles and very small
  plots cannot be detected reliably.
- Cloud, haze, shadows, tides, flooding, seasonal vegetation and crop cycles can cause missed or
  false detections. Radar and seasonal history reduce this but cannot remove it.
- Confidence scores rank the strength of the combined evidence; they are not guaranteed
  probabilities.
- Change-type labels (such as "construction" or "burn scar") are automated interpretations and
  may be wrong.
- It cannot say who caused a change or whether it was legal. It is a screening service, not a land
  survey, legal determination, insurance assessment or site inspection.
- Place names are resolved automatically and can match the wrong location; check the coordinates
  shown with every result.
- SCOPE's terms forbid using it to monitor, track or harass individuals.

## SCOPE as an instrument for ELION missions

ELION mission work that needs ground truth (site survey and monitoring, humanitarian response, or
verifying a claim about a place) uses SCOPE rather than a separate tool.

**How a mission requests a measurement**

1. A contributor on the mission names a place or draws the area on SCOPE's map, using their own
   SCOPE account under SCOPE's public plans or access granted to them individually.
2. SCOPE compares the area against itself in the same season a year earlier, or against another
   chosen period.
3. The mission attaches what SCOPE returns to its work unit, so reviewers can trace every number to
   the satellite scene it came from.

**What it gets back:** the changed areas in hectares with coordinates, a confidence score and an
alert status; the time window of the change; before and after imagery, a PDF report, and GeoJSON
and CSV files.

**Status:** no ELION mission has used SCOPE yet. When one does, that use will be recorded here as it
happened. Until then no example mission is described, because none exists
([elion-web#36](https://github.com/ELION-Global/elion-web/issues/36)).

## Access

**Public use.** Anyone, including people arriving from ELION, uses SCOPE under its normal public
plans and daily limits. There is no separate ELION entry path, quota or exception.

**Individual access.** Additional access is decided by a person, for each person individually,
with an amount set per person. It is never unlimited and never automatic.

- No ELION rule, label, role, contributor status or number of merged pull requests grants SCOPE
  access. ELION has no power to grant SCOPE access and must never acquire one.
- The ELION repository holds no SCOPE tokens, API keys, admin endpoints, quota logic or any code
  that touches a SCOPE account. Every grant, change or revocation is carried out outside ELION.
- The only thing ELION provides is a request record: the
  [SCOPE access request](https://github.com/ELION-Global/elion-web/issues/new?template=scope-access-request.yml)
  issue form, which states that the request goes to a person and may be declined. Requests are
  public GitHub issues; the form says so and offers a private way to give an email address,
  through SCOPE's contact page.
- Any future change that would automate granting access must be refused.

## Privacy

SCOPE states that it uses no advertising or tracking cookies, does not sell personal data, and runs
its AI assistant on its own server. ELION's pages about SCOPE add no analytics or trackers.
