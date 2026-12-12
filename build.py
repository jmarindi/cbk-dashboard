#!/usr/bin/env python3
"""Build the CBK dashboard.

    python build.py                         # uses private/CBK_Master_Economic_Datasheet.xlsx
    python build.py --xlsx path/to.xlsx     # a refreshed workbook
    python build.py --serve                 # build, then preview on http://localhost:8000

Two outputs:
  docs/          the PUBLIC site (GitHub Pages). Contains no indicator data at all.
  drive_upload/  cbk_series.json, the data. Upload it to a PRIVATE Google Drive folder; the Apps Script
                 in apps_script/Code.gs serves the few series each view needs. Git-ignored.
The workbook lives in private/ (git-ignored) and is never published.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import shutil
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader

from cbk_dash import etl
from cbk_dash.catalog import (CATALOG, EVENTS, HELPERS, PRESETS, PRESIDENTS, RATE_CAP)
from cbk_dash.portraits import build_portraits
from cbk_dash.specs import MAPS, TABS

ROOT = Path(__file__).parent
DRIVE = ROOT / "drive_upload"
DEFAULT_XLSX = ROOT / "private" / "CBK_Master_Economic_Datasheet.xlsx"
# Series that app.js reads by name rather than through a spec (see buildCalc, the compare tab).
KIND_NEEDS = {"calculator": ["tb91", "tb182", "tb364"]}
STATUS_NEEDS = {"cover": ["import_cover"]}   # KPI status pills that read a second series


def month_str_to_idx(s: str) -> int:
    y, m = s.split("-")
    return int(y) * 12 + int(m) - 1


def ids_in(obj, known: set) -> set:
    """Every series id mentioned anywhere inside a spec (as a value or a dict key)."""
    found = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in known:
                found.add(k)
            found |= ids_in(v, known)
    elif isinstance(obj, (list, tuple)):
        for v in obj:
            found |= ids_in(v, known)
    elif isinstance(obj, str) and obj in known:
        found.add(obj)
    return found


def tab_needs(tab: dict, known: set) -> list:
    """Series a standard tab must have before it can draw: its own spec, plus its maps and named-series cards."""
    need = ids_in(tab, known)
    for k in tab["kpis"]:
        need |= set(STATUS_NEEDS.get(k.get("status"), [])) & known
    for ch in tab["charts"]:
        if ch.get("kind") == "map":
            need |= ids_in(MAPS[ch["map"]], known)
        if ch.get("kind") == "race":
            need |= ids_in(MAPS["origins"], known)
        need |= set(KIND_NEEDS.get(ch.get("kind"), [])) & known
    return sorted(need)


def build(xlsx: Path, out: Path) -> dict:
    series = etl.load_series(xlsx)

    # ── series payload ────────────────────────────────────────────────────
    meta, data = {}, {}
    for sid, s in series.items():
        s = s.dropna().sort_index()
        if sid in CATALOG:
            label, unit, dec, group, src, freq, desc = CATALOG[sid]
            meta[sid] = dict(label=label, unit=unit, dec=dec, group=group, src=src, freq=freq, desc=desc, explore=True)
        elif sid in HELPERS:
            label, unit, dec = HELPERS[sid]
            meta[sid] = dict(label=label, unit=unit, dec=dec, group="Derived", src="", freq="M", desc="", explore=False)
        else:
            continue
        data[sid] = dict(t=[int(i) for i in s.index], v=[round(float(x), 4) for x in s.values])
        meta[sid].update(first=int(s.index[0]), last=int(s.index[-1]), n=len(s))   # public: coverage only, not values

    missing = [t["s"] for tab in TABS for ch in tab["charts"] for t in ch.get("traces", []) if t["s"] not in data]
    if missing:
        raise SystemExit(f"Specs reference series that are not in the workbook: {sorted(set(missing))}")

    known = set(data)
    for tab in TABS:  # indices for the front end
        tab["needs"] = tab_needs(tab, known)
        tab["span_idx"] = [month_str_to_idx(x) for x in tab["span"]]
        tab["max_idx"] = [month_str_to_idx(x) for x in tab["max"]]

    payload = dict(
        built=dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        presidents=PRESIDENTS,
        events=[dict(e, m=month_str_to_idx(e["d"])) for e in EVENTS],
        rate_cap=dict(RATE_CAP, m0=month_str_to_idx(RATE_CAP["start"]), m1=month_str_to_idx(RATE_CAP["end"])),
        meta=meta, tabs=TABS, maps=MAPS, presets=PRESETS, notes=etl.DATA_NOTES,
        groups=list(dict.fromkeys(v[3] for v in CATALOG.values())),
    )

    # ── site files ────────────────────────────────────────────────────────
    old_cfg = (out / "config.js").read_text(encoding="utf-8") if (out / "config.js").exists() else None
    if out.exists():
        shutil.rmtree(out)   # nothing from an older build (CSV, data file) can survive
    (out / "assets").mkdir(parents=True)
    # config.js holds your Apps Script URL and GA4 ID. It is kept across rebuilds so you only edit it once.
    (out / "config.js").write_text(old_cfg if old_cfg else (ROOT / "src" / "config.js").read_text(encoding="utf-8"), encoding="utf-8")
    shutil.copy(ROOT / "src" / "analytics.js", out / "assets" / "analytics.js")
    build_portraits(ROOT / "assets" / "portraits_src", out / "assets" / "portraits")
    # optional developer photo for the footer: drop assets/developer/<any image> and it is cropped to a square avatar
    dev_dir = ROOT / "assets" / "developer"
    pics = sorted(p for p in dev_dir.glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}) if dev_dir.exists() else []
    if pics:
        from PIL import Image
        im = Image.open(pics[0]).convert("RGB"); w, h = im.size; sq = min(w, h)
        im = im.crop(((w - sq) // 2, 0 if h > w else (h - sq) // 2, (w - sq) // 2 + sq, (0 if h > w else (h - sq) // 2) + sq)).resize((240, 240))
        im.save(out / "assets" / "developer.jpg", quality=88)
    shutil.copy(ROOT / "vendor" / "plotly.min.js", out / "assets" / "plotly.min.js")
    # Plotly looks for window.PlotlyGeoAssets.topojson[...] before fetching from a CDN → works offline / file://
    topo = {n: json.loads((ROOT / "vendor" / f"{n}.json").read_text()) for n in ("world_110m", "africa_50m")}
    (out / "assets" / "geo.js").write_text(
        "window.PlotlyGeoAssets={topojson:" + json.dumps(topo, separators=(",", ":")) + "};")
    shutil.copy(ROOT / "src" / "app.js", out / "assets" / "app.js")
    shutil.copy(ROOT / "src" / "style.css", out / "assets" / "style.css")
    (out / ".nojekyll").write_text("")

    env = Environment(loader=FileSystemLoader(ROOT / "src"), autoescape=False)
    html = env.get_template("index.html.j2").render(
        data_json=json.dumps(payload, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/"),
        built=payload["built"], tabs=TABS)
    (out / "index.html").write_text(html, encoding="utf-8")

    # ── private data file for Google Drive ───────────────────────────────
    if DRIVE.exists():
        shutil.rmtree(DRIVE)
    DRIVE.mkdir()
    (DRIVE / "cbk_series.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    payload["_series"] = data   # for tests and the summary only; never written to docs/
    return payload


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--xlsx", default=str(DEFAULT_XLSX))
    ap.add_argument("--out", default=str(ROOT / "docs"))
    ap.add_argument("--serve", action="store_true")
    a = ap.parse_args()
    p = build(Path(a.xlsx), Path(a.out))
    kb = (DRIVE / "cbk_series.json").stat().st_size / 1e3
    print(f"✓ built {a.out} (public, no data)  ·  {len(p['_series'])} series  ·  notes: {len(p['notes'])}")
    print(f"✓ built {DRIVE / 'cbk_series.json'} ({kb:.0f} KB): upload this one file to the private Drive folder")
    for n in p["notes"]:
        print("  data note:", n)
    if a.serve:
        import functools, http.server, socketserver
        h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=a.out)
        with socketserver.TCPServer(("", 8000), h) as srv:
            print("Serving on http://localhost:8000  (Ctrl-C to stop)")
            try:
                srv.serve_forever()
            except KeyboardInterrupt:
                sys.exit(0)


if __name__ == "__main__":
    main()
