# Ithaca Nordic

An English-only static Nordic skiing dashboard around Ithaca. Website: **https://dyjin2.github.io/ithaca-nordic/** · Repository: https://github.com/dyjin2/ithaca-nordic. This project is separate from the personal homepage.

## Run locally

Node.js 22 or newer. No dependency installation, API keys, server backend or account system is required.

```sh
node scripts/fetch-data.mjs
node --test tests/*.test.mjs
node scripts/build-static.mjs
node scripts/preview.mjs
```

Open http://127.0.0.1:5173/ithaca-nordic/. Stop with Ctrl+C. npm run refresh / npm test / npm run build / npm run dev are equivalent when npm is available. Internal assets use relative paths. To use another port in PowerShell: `$env:PORT=5174; node scripts/preview.mjs`.

## GitHub Pages deployment

1. Create or select the separate repository `dyjin2/ithaca-nordic`. Do not replace `dyjin2.github.io`. Push this project's tracked files to `main`; exclude node_modules, .sites-runtime, .local-sources and dist.
2. In repository Settings → Pages, set Source to **GitHub Actions**. Allow workflow content writes and approve the github-pages environment if required.
3. Run **Refresh conditions and publish Pages** in Actions. A manual run tests, fetches data, commits snapshots, builds and deploys. Confirm a successful deployment and its returned URL before considering the site live.
4. The workflow fetches data at 8 AM and 8 PM in America/New_York, automatically following daylight saving time. Pushes to main build and publish the stored snapshot without an extra fetch; manual runs can refresh on demand. Scheduled runs can be delayed and run only on the default branch. This is not real-time. If scheduling is disabled or fails, run manually. No personal notification automation is created.

The workflow uses the automatic GITHUB_TOKEN: contents write to preserve source snapshots; pages write and id-token write to deploy. No token is embedded in the webpage.

## Data and interpretation

- data/conditions.json stores actual source snapshots with separate report, observation, successful fetch and attempted fetch times. Failures preserve old payloads with an error. No sample live conditions are used.
- Highland Forest: https://onondagacountyparks.com/parks/highland-forest/?ajax=1. Parse the ski section only. Rentals, park hours and base depth do not establish Nordic opening.
- Greek Peak: https://www.greekpeak.net/cross-country-skiing-snowshoeing/. Nordic only. The March 28, 2026 report retrieved during development is outdated; its historical Closed status does not establish today's status.
- Reports older than 36 hours, unknown timestamps, or failed refreshes never establish current opening. Changed source formats retain old reports and mark fetch failure.
- Open-Meteo: individual point forecasts for Ithaca and each destination. Snowfall is cm; rain is mm; modeled snow depth is m. Unix timestamps avoid runner timezone assumptions. Display times use America/New_York.
- NWS: KITH, KSYR, KBGM observations, including missing temperatures. KITH supplies the current Ithaca card when a temperature is available; model fallback is labeled. Stations do not measure trail snow cover.
- web/core.mjs contains simple, uncalibrated 48-hour trend rules. Rain/warmth takes priority over snow. Thin modeled cover, missing hourly values and old/failed forecasts produce Not enough information. Forecasts do not announce opening.
- Hammond Hill has no official daily ski report connected. Map points represent access/visitor locations, not trail boundaries or winter driving advice. Leaflet/OpenStreetMap provide the map; Cayuga Nordic Ski Club provides the local destination directory.
- The Open-Meteo free API is for this personal noncommercial site, with CC BY 4.0 attribution in the footer. Terms: https://open-meteo.com/en/terms. Official pages are summarized, not reproduced in full.

## Publish a field note

The page's **Prepare a visit** form exports a JSON record; it does not upload or publish. Add the exported file to `content/visits/` and commit it. GitHub's web **Add file → Upload files** works without command-line tools. The next push build publishes the note. Edit or delete a record to correct or remove it on the next deployment; Git history may retain previous public content.

Photos are resized to at most 1600px and encoded as JPEG in the record. Canvas re-encoding removes original EXIF metadata. Include only photos/details you want public. Drafts exist only while the page is open. No fake visits are included.

Record fields: id (unique string), place (hammond, greek, highland, bristol or osceola), date (YYYY-MM-DD), text (up to 6000 characters), photo (null or exported JPEG/PNG/WebP data URL). Build validation rejects invalid records. Public browsing has no write endpoint or credentials.

## Structure

- web/: static page, styling and shared rules.
- scripts/fetch-data.mjs: source retrieval and last-success retention.
- scripts/build-static.mjs: produces dist/ and assembles visits.
- tests/: parser, date and trend checks.
- .github/workflows/pages.yml: twice-daily refresh and Pages deployment.


## Additional sources and webcams

- Hammond Hill uses the public **Canaan Institute PWS KNYCAROL6** dashboard at https://www.wunderground.com/dashboard/pws/KNYCAROL6. The fetcher reads only server-rendered public observation fields, not internal API keys or private API endpoints. It stores observation time independently of retrieval time. Fahrenheit, mph and precipitation inches are converted to Celsius, km/h and mm. Daily precipitation is liquid-equivalent precipitation, not snowfall. Disconnected or old readings remain labeled; failures retain the last success. PWS observations are visible in the Hammond Hill row, map detail and weather-station panel. The 48-hour outlook still uses the point forecast and does not claim a calibrated station correction.
- Osceola Ski & Sport (not the nearby Osceola Tug Hill XC Center): https://skiosceola.com/trail-conditions/. Date-only reports are explicitly displayed as date-only; midnight ET is used conservatively for staleness, never shown as an actual update hour. Zero groomed kilometers does not establish closure. The initial retrieved report was dated October 19, 2026 and is outdated.
- Bristol: https://www.bristolmountain.com/conditions/. Only the Nordic/Cross-Country table's Aries and Gemini rows are parsed. Alpine statuses are excluded. A mixed Nordic status is Partial. The timestamp is page-wide, labeled as such; there is no separate Nordic timestamp. The first retrieved page timestamp was April 2, 2026 and is outdated. Marker/forecast point: summit access at 5589 South Hill Road, as described at https://www.bristolmountain.com/nordic-center/; the alpine base is not used as the Nordic location.
- Camera links are in the table, selected-place detail and expandable webcam directory. Seven views: Greek Peak Hope Lake Lodge / Base / Pow-Meter; Osceola Northern Chateau trail camera; Bristol Morning Star / Launching Pad / Rocket. Sources are official resort webcam pages or the camera host directly linked by the resort. No remote media is downloaded, republished or auto-played. Stream availability and frame freshness are not inferred from a working link. Every entry describes its viewpoint, and alpine/stake cameras are not treated as Nordic trail measurements.
- No suitable public webcam was confirmed for Highland Forest or Hammond Hill in this update; no placeholder camera is shown.

## Destination order

Lime Hollow is excluded for now. Destinations, map numbers, visit options and webcam groups use ascending straight-line distance from the Ithaca reference point (42.443, -76.501), calculated with the haversine formula. These distances are not driving distances. Fetchers look up reports by stable place ID, so sorting does not change the source associated with a destination.
The map hides the optional Leaflet prefix (including its flag and homepage link) while preserving OpenStreetMap data attribution. Forecast snapshots remain usable for an outlook for up to 14 hours to cover the 12-hour refresh interval plus a short delay; station observations are still marked old after six hours.
