"""Sanity tests: workbook values match the design proposal, specs only reference real series."""
from pathlib import Path

from cbk_dash import etl
from cbk_dash.catalog import PRESIDENTS
from cbk_dash.specs import TABS

import re

import pytest

ROOT = Path(__file__).parent.parent
XLSX = ROOT / "private" / "CBK_Master_Economic_Datasheet.xlsx"   # git-ignored; tests that need it skip without it
S = etl.load_series(XLSX) if XLSX.exists() else {}
needs_xlsx = pytest.mark.skipif(not XLSX.exists(), reason="private workbook not present")


def at(sid, y, m):
    return S[sid][y * 12 + m - 1]


@needs_xlsx
def test_dec_2021_values_match_proposal():
    assert at("cbr", 2021, 12) == 7.00
    assert at("infl_12m", 2021, 12) == 5.73
    assert at("fx_usd", 2021, 12) == 112.91
    assert round(at("res_official", 2021, 12)) == 9491
    assert at("import_cover", 2021, 12) == 5.6


def test_presidents_assigned_by_month():
    who = lambda y, m: etl.presidents_in_charge(y * 12 + m - 1, PRESIDENTS)
    assert who(2002, 12) == "moi"       # Kibaki sworn in 30 Dec 2002 → Moi in office on the 15th
    assert who(2003, 1) == "kibaki"
    assert who(2013, 4) == "uhuru"      # 9 Apr 2013
    assert who(2022, 9) == "ruto"       # 13 Sep 2022


@needs_xlsx
def test_specs_reference_existing_series():
    for tab in TABS:
        for k in tab["kpis"]:
            assert k["s"] in S, k
        for ch in tab["charts"]:
            for t in ch.get("traces", []):
                assert t["s"] in S, t
            for o in ch.get("switch", {}).get("options", []):
                for t in o["traces"]:
                    assert t["s"] in S, t


@needs_xlsx
def test_source_glitch_is_corrected():
    # Jun 2026 row in the workbook was shifted one column; savings rate must be < lending rate
    assert at("save", 2026, 6) < at("lend", 2026, 6)
    assert (2026 * 12 + 5) not in S["tb364"].index


@needs_xlsx
def test_new_sheets_ingested():
    from cbk_dash.catalog import CATALOG
    assert all(k in S for k in CATALOG), [k for k in CATALOG if k not in S]
    assert any(k.startswith("si_") for k in S) and any(k.startswith("rs_") for k in S) and any(k.startswith("gdpa_") for k in S)


@needs_xlsx
def test_fiscal_cumulatives_become_monthly_flows():
    # Jul 2025 cumulative == the July flow; monthly revenue must be far below a full-year total
    assert 0 < S["rev_total"].iloc[-1] < 600
    assert S["rev_ttm"].iloc[-1] > 10 * S["rev_total"].iloc[-1] * 0.5


@needs_xlsx
def test_real_sector_dates_decoded():
    assert S["rs_tea"].index.min() == 2017 * 12 + 11   # Dec 2017


def test_app_js_by_name_series_reads_are_declared_as_needs():
    """app.js reads a few series by name (SER.tb91, SER.import_cover ...). Each must be listed in build.py,
    otherwise the tab that needs it would draw before that series has been fetched."""
    from build import KIND_NEEDS, STATUS_NEEDS
    declared = {s for v in list(KIND_NEEDS.values()) + list(STATUS_NEEDS.values()) for s in v}
    from cbk_dash.specs import MAPS
    declared |= {o["s"] for o in MAPS["origins"]} | {x for m in MAPS.values() if isinstance(m, (list, dict)) for x in re.findall(r"fx_[a-z]+", str(m))}
    used = set(re.findall(r"SER\.([a-z_0-9]+)", (ROOT / "src" / "app.js").read_text(encoding="utf-8")))
    assert used <= declared, used - declared


def test_public_site_contains_no_indicator_data():
    docs = ROOT / "docs"
    if not (docs / "index.html").exists():
        pytest.skip("run build.py first")
    assert not [p for p in docs.rglob("*") if p.suffix.lower() in {".csv", ".xlsx", ".xls", ".json"}]
    html = (docs / "index.html").read_text(encoding="utf-8")
    assert '"t":[' not in html and '"v":[' not in html   # no time/value arrays anywhere in the page
