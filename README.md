# CBK Macroeconomic Intelligence Dashboard

An interactive, animated view of Kenya's macroeconomic indicators, built from the CBK Master Economic Datasheet. Lines, bars and areas draw
themselves through time, with the president in office shown at the tip of every line.

**Live dashboard:** https://jmarindi.github.io/cbk-dashboard/

## What you can explore

| View | What it shows |
|---|---|
| Executive Overview | Policy stance, inflation, the shilling and reserves on one screen |
| Monetary Policy & Banking | Yield-curve evolution, the interest-rate cap regime and its aftermath, money supply composition |
| External Sector & Trade | Remittances by corridor, reserves adequacy, exports, import origins and the shilling against EAC currencies |
| Public Debt & Markets | Debt stock by instrument, equity markets and quarterly GDP growth |
| Trendline Explorer | Pick any 1 to 4 of about 175 indicators and view them overlaid, indexed to 100, or in separate panels |
| Presidency Compare | One indicator, each presidency lined up from its first reading, with per-term averages |

**Features**
- Play, pause, replay and skip, with 0.5x to 4x speed and a draggable timeline
- Time horizon filters: core window, all data, by president, or custom years
- Per-term averages, and the change in each average against the previous leader
- Policy milestones you can switch on and off
- Hover for a synchronised crosshair across charts
- Light and dark themes

## About the data

**Source:** CBK Master Economic Datasheet (Monthly Economic Indicators, NSE, KNBS and CBK bulletins). The footer shows the latest month available.

Coverage differs by series: inflation from 2005, interest rates, exchange rates, banking and NSE from 2017, remittances from 2004, imports and
exports from 1998, public debt from 1999, GDP from 2010 and mobile money from 2007.

**Corrections applied** (also noted in the dashboard footer):
- The June 2026 interest-rate row was shifted by one column in the source; it was re-aligned, and the 364-day T-bill left blank for that month.
- Remittances for January 2008 and December 2010 have no regional split in the source and are shown as "unallocated".
- Government revenue and expenditure are published as fiscal-year-to-date totals; these were converted to monthly flows.

**Worth knowing**
- Direct imports for January 2002 look unusually high against neighbouring months and have not been adjusted.
- "Others" in the imports data is not itemised, so countries such as China do not appear on the imports map.
- Presidential terms are shown for context only. A month is assigned to whoever held office on its 15th. Macroeconomic outcomes reflect global
  conditions, policy mix and many other factors, not a single office-holder.

This is a view-only dashboard; the underlying datasheet is not published here.

## Privacy

The dashboard may use Google Analytics to count visits (approximate location, device and pages used). It only loads after you accept the notice
shown on the site, and you can change your choice from the link in the footer. No names or email addresses are collected.

## Credits and licences

- Charts and maps use [Plotly.js](https://plotly.com/javascript/) (MIT licence).
- Typeface: Inter (SIL Open Font License).

## Developer

Developed by **Joseph Marindi** · [LinkedIn](https://www.linkedin.com/in/joseph-marindi-a6b79825/)
