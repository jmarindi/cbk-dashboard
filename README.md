# CBK Macroeconomic Intelligence Dashboard (view-only edition)

Animated trendlines, maps and presidency comparisons built from the CBK Master Economic Datasheet. Lines, bars and areas draw
themselves through time, with the president in office riding the tip of each line.

**Views:** Executive Overview, Monetary Policy & Banking, External Sector & Trade, Public Debt & Markets, Trendline Explorer (any 1 to 4 of
about 175 indicators), Presidency Compare. One shared clock, time-horizon filters, dark mode.

## How the data is protected

| Layer | What it does |
|---|---|
| Public GitHub repo | Code and the page only. No workbook, no CSV, no indicator values. `private/` and `drive_upload/` are git-ignored. |
| Private Google Drive folder | Holds one file, `cbk_series.json`. Never shared. |
| Apps Script web app (`apps_script/Code.gs`) | Runs as you, reads that file, and returns only the series a view asks for (max 40 per call, global request ceiling). No listing, no whole-file download. |
| The dashboard | Fetches the 11 to 26 series each tab needs, when you open it. No Export menu, no CSV, no data table, no PNG download. |

**What this cannot do.** Anything a browser draws can be copied by a determined person (network tab, screenshots). This design keeps the
source files private, removes every export path, and removes the one-click "everything" file; it does not make drawn values un-copyable.
For that, put the dashboard behind a sign-in.

## Layout
- `build.py` reads `private/CBK_Master_Economic_Datasheet.xlsx` and writes `docs/` (public) and `drive_upload/cbk_series.json` (private).
- `docs/config.js` holds your Apps Script URL (`CBK_API`) and optional Google Analytics 4 ID (`CBK_GA`). Rebuilds keep your values.
- `src/` page sources, `cbk_dash/` ETL, catalogue and layout specs, `apps_script/Code.gs` the data service, `tests/`.

## Set up (once)
1. Create a **private** Drive folder, upload `cbk_series.json` into it, copy the folder ID from its URL.
2. script.google.com > New project > paste `apps_script/Code.gs`, set `FOLDER_ID`. Deploy > New deployment > Web app > Execute as **Me**, access **Anyone**. Copy the `/exec` URL.
3. Put the URL in `docs/config.js` (`CBK_API`). Optionally add your GA4 Measurement ID (`CBK_GA`).
4. Push to a **new** GitHub repo, then Settings > Pages > Source: GitHub Actions.

## Update the data
Put the new workbook in `private/`, run `python build.py`, replace `cbk_series.json` in the same Drive folder (same name). Changes show
within an hour (the service caches for 3600 seconds), or raise `CACHE_VERSION` in `Code.gs` and redeploy a new version. Push `docs/` if the layout changed.

## Analytics (optional)
Set `CBK_GA` to a GA4 Measurement ID. Visitors see a short notice; Google Analytics loads only if they accept. Events sent: `tab_view`,
`range_change`, `explorer_select`, `compare_indicator`, `theme_change`, `data_error`. Register the event parameters as custom
dimensions in GA4 to report on them. Leave `CBK_GA` empty to turn analytics off.

## Run locally
```
pip install -r requirements.txt
python build.py
python -m http.server -d docs 8000
python -m pytest -q tests      # data tests skip if private/ has no workbook
```

## Customise
- Add or change a card: `cbk_dash/specs.py`. New indicator: `etl.py` and `catalog.py`.
- If `app.js` ever reads a series by name (like `SER.tb91`), declare it in `build.py` (`KIND_NEEDS` / `STATUS_NEEDS`); a test checks this.
- Portraits: `assets/portraits_src/` (crop boxes in `catalog.py`). Developer photo: `assets/developer/`.

## Warning: old repo history
If an earlier version that contained the workbook was ever pushed, it is still in git history and on the old Pages site. Use a brand-new
repository (or rewrite history) and delete the old one.

## Data notes
- Coverage differs by series (inflation 2005+, rates/FX/banking/NSE 2017+, remittances 2004+, imports/exports 1998+, debt 1999+, GDP 2010+, mobile money 2007+).
- Corrected in the build (logged in the footer): Interest Rates Jun 2026 row shifted one column; Remittances Jan 2008 and Dec 2010 have no regional split.
- Not corrected, worth a look: Direct imports Jan 2002 (KSh 33.6 bn total vs about 14 to 16 bn neighbours). "Others" in the imports sheet is not itemised.
- Presidential terms are shown for context only; a month belongs to whoever held office on its 15th. Outcomes depend on many factors beyond the office-holder.

## Licences
Plotly.js (MIT) is vendored in `vendor/`. Inter is loaded from Google Fonts. Portraits are the images supplied for this project; confirm you have the right to publish them.
