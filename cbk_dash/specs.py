"""Dashboard layout defined in Python: tabs, KPI cards, charts and maps.

The front end (src/app.js) is a generic renderer: it reads these dicts, builds Plotly figures,
and animates them against one shared clock. Edit this file to add/remove cards.

Trace `kind`: line | step | bar | area (stacked area when `stack` set) | dash
`rule` on a trace: band (inflation bars coloured vs the 2.5–7.5% band) | sign (green/red by sign)
"""
from __future__ import annotations

NAVY, EMERALD, CRIMSON, AMBER, SLATE = "#0F2942", "#0B6E4F", "#B91C1C", "#D97706", "#475569"
BLUE, STEEL, PALE = "#3B6EA5", "#7A9CC6", "#B6C4D8"


def T(s, kind="line", name=None, color=NAVY, **kw):
    return dict(s=s, kind=kind, name=name, color=color, **kw)


KPI = dict  # alias for readability

TABS = [
    # ───────────────────────────── 1 · EXECUTIVE OVERVIEW ─────────────────────────────
    dict(
        id="overview", label="Executive Overview", span=["2017-01", "2026-11"], max=["2005-01", "2026-11"],
        blurb="Policy stance, inflation, currency and reserves on one screen.",
        kpis=[
            KPI(id="k_cbr", label="Central Bank Rate", s="cbr", good="down", delta="bps", spark=AMBER),
            KPI(id="k_inf", label="12-month inflation", s="infl_12m", good="down", delta="pp", status="band", spark=AMBER),
            KPI(id="k_fx", label="USD / KES mean rate", s="fx_usd", good="down", delta="pct", spark=CRIMSON),
            KPI(id="k_res", label="Usable official reserves", s="res_official", good="up", delta="pct", status="cover", spark=EMERALD),
        ],
        charts=[
            dict(id="c_infl", span=7, h=380, title="Inflation vs. monetary policy stance",
                 sub="12-month headline inflation (bars) against the CBR (step) and interbank rate (dashed)",
                 unit="%", band=[2.5, 7.5, "Target band 2.5–7.5%"], events="labels", avatar="cbr",
                 traces=[T("infl_12m", "bar", "Inflation", PALE, rule="band"),
                         T("cbr", "step", "CBR", NAVY, width=2.4),
                         T("interbank", "dash", "Interbank", SLATE, width=1.4)],
                 legend=[("sw", PALE, "Inflation in band"), ("sw", CRIMSON, "Above 7.5%"), ("sw", AMBER, "Below 2.5%"),
                         ("ln", NAVY, "CBR"), ("dl", SLATE, "Interbank"), ("bd", "#FBEBD0", "2.5–7.5% target band")]),
            dict(id="c_fx", span=5, h=380, title="Kenya shilling performance",
                 sub="Nominal rate per unit of foreign currency (KSh) with monthly volatility strip", unit="",
                 avatar="main", events="plain",
                 switch=dict(
                     label="Currency", default="usd",
                     options=[dict(id=c.lower(), label=c, traces=[T(f"fx_{c.lower()}", "line", c, NAVY, width=2.4, fill=True)],
                                   sub=T(f"fxvol_{c.lower()}", "bar", "Monthly move", PALE, rule="vol", name_suffix="%"),
                                   note=("KSh per " + c) if c not in ("UGX", "TZS") else f"{c} per KSh")
                              for c in ("USD", "EUR", "GBP", "ZAR", "UGX", "TZS")]),
                 ),
            dict(id="c_tb", span=4, h=290, title="Treasury bill yield curve", sub="Weighted-average rates, % p.a.", unit="%",
                 avatar="tb364", events="plain",
                 traces=[T("tb91", "line", "91-day", AMBER), T("tb182", "line", "182-day", BLUE), T("tb364", "line", "364-day", NAVY)],
                 legend=[("ln", AMBER, "91-day"), ("ln", BLUE, "182-day"), ("ln", NAVY, "364-day")]),
            dict(id="c_rates", span=4, h=290, title="Commercial bank rates", sub="Lending vs. deposit rate, % p.a.", unit="%",
                 avatar="lend", events="plain", cap=True,
                 traces=[T("lend", "line", "Lending", NAVY), T("dep", "line", "Deposit", EMERALD)],
                 legend=[("ln", NAVY, "Lending"), ("ln", EMERALD, "Deposit"), ("bd", "#FBEBD0", "Rate-cap regime")]),
            dict(id="c_nse", span=4, h=290, title="NSE 20 share index", sub="Monthly close, points", unit="pts",
                 avatar="nse20", events="plain",
                 traces=[T("nse20", "line", "NSE 20", NAVY, width=2, fill=True)]),
        ],
    ),
    # ───────────────────────────── 2 · MONETARY POLICY & BANKING ─────────────────────────────
    dict(
        id="policy", label="Monetary Policy & Banking", span=["2017-01", "2026-11"], max=["2017-01", "2026-06"],
        blurb="Yield-curve evolution, rate-cap regime and aftermath, money supply composition.",
        kpis=[
            KPI(id="k_tb91", label="91-day T-bill", s="tb91", good="down", delta="bps", spark=AMBER),
            KPI(id="k_tb364", label="364-day T-bill", s="tb364", good="down", delta="bps", spark=NAVY),
            KPI(id="k_tp", label="Term premium", s="term_prem", good="neutral", delta="pp", spark=EMERALD, status="slope"),
            KPI(id="k_lend", label="Lending rate", s="lend", good="down", delta="bps", spark=NAVY),
            KPI(id="k_cg", label="Private credit growth", s="cred_growth", good="up", delta="pp", spark=EMERALD),
            KPI(id="k_npl", label="Gross NPL ratio", s="bk_npl_ratio", good="down", delta="pp", spark=CRIMSON),
        ],
        charts=[
            dict(id="c_yield", span=8, h=360, title="T-bill yield curve evolution",
                 sub="91-, 182- and 364-day Treasury bill weighted-average rates", unit="%", avatar="tb364", events="labels",
                 switch=dict(label="View", default="rates", options=[
                     dict(id="rates", label="Rates", traces=[T("tb91", "line", "91-day", AMBER), T("tb182", "line", "182-day", BLUE),
                                                              T("tb364", "line", "364-day", NAVY)], avatarS="tb364"),
                     dict(id="spread", label="Spread", traces=[T("term_prem", "area", "364d − 91d", EMERALD, fill=True)],
                          avatarS="term_prem", unit="pp")]),
                 legend=[("ln", AMBER, "91-day"), ("ln", BLUE, "182-day"), ("ln", NAVY, "364-day")]),
            dict(id="c_calc", span=4, h=360, kind="calculator", title="Term-premium calculator",
                 sub="364-day minus 91-day yield — compare any two months"),
            dict(id="c_spread", span=6, h=340, title="Interest-rate spread & credit growth",
                 sub="Commercial lending vs deposit rate, with private-sector credit growth (YoY)", unit="%",
                 avatar="lend", events="plain", cap=True,
                 traces=[T("lend", "line", "Lending rate", NAVY), T("dep", "line", "Deposit rate", EMERALD)],
                 sub_strip=T("cred_growth", "bar", "Private credit growth", EMERALD, name_suffix="%"),
                 legend=[("ln", NAVY, "Lending rate"), ("ln", EMERALD, "Deposit rate"), ("bd", "#FBEBD0", "Rate-cap regime")]),
            dict(id="c_m3", span=6, h=340, title="Money supply (M3) & liquidity",
                 sub="KSh billion — M1, M2−M1 and M3−M2 stacked; net foreign assets overlaid", unit="KSh bn", avatar="m3", events="plain",
                 traces=[T("m1", "bar", "M1 (narrow)", NAVY, stack=True), T("m2_m1", "bar", "M2 − M1", BLUE, stack=True),
                         T("m3_m2", "bar", "M3 − M2", PALE, stack=True), T("nfa", "line", "Net foreign assets", AMBER, width=2)],
                 legend=[("sw", NAVY, "M1"), ("sw", BLUE, "M2 − M1"), ("sw", PALE, "M3 − M2"), ("ln", AMBER, "Net foreign assets")]),
            dict(id="c_npl", span=4, h=270, title="Gross NPL ratio", sub="Non-performing loans, % of gross loans", unit="%",
                 avatar="bk_npl_ratio", events="plain",
                 traces=[T("bk_npl_ratio", "line", "NPL ratio", CRIMSON, width=2.2, fill=True)]),
            dict(id="c_ld", span=4, h=270, title="Loans-to-deposits & liquidity", sub="Per cent", unit="%",
                 avatar="bk_ld", events="plain",
                 traces=[T("bk_ld", "line", "Loans-to-deposits", NAVY), T("bk_liq", "line", "Liquidity ratio", EMERALD)],
                 legend=[("ln", NAVY, "Loans-to-deposits"), ("ln", EMERALD, "Liquidity ratio")]),
            dict(id="c_assets", span=4, h=270, title="Banking-sector balance sheet", sub="KSh billion", unit="KSh bn",
                 avatar="bk_assets", events="plain",
                 traces=[T("bk_assets", "line", "Total assets", NAVY, fill=True), T("bk_deposits", "line", "Deposits", BLUE),
                         T("bk_loans", "line", "Gross loans", AMBER)],
                 legend=[("ln", NAVY, "Total assets"), ("ln", BLUE, "Deposits"), ("ln", AMBER, "Gross loans")]),
        ],
    ),
    # ───────────────────────────── 3 · EXTERNAL SECTOR ─────────────────────────────
    dict(
        id="external", label="External Sector & Trade", span=["2017-01", "2026-11"], max=["1998-01", "2026-10"],
        blurb="Remittances by corridor, reserves adequacy, exports and import origins.",
        kpis=[
            KPI(id="k_rem", label="Remittances (12-month)", s="rem_ttm", good="up", delta="pct", spark=EMERALD),
            KPI(id="k_na", label="North America share", s="rem_na_share", good="neutral", delta="pp", spark=NAVY),
            KPI(id="k_res2", label="Official reserves", s="res_official", good="up", delta="pct", spark=NAVY),
            KPI(id="k_cov", label="Import cover", s="import_cover", good="up", delta="abs", status="cover", spark=EMERALD),
        ],
        charts=[
            dict(id="c_rem", span=8, h=360, title="Diaspora remittance inflows",
                 sub="Monthly, USD million by source region, with 12-month moving average", unit="USD M", avatar="rem_ma12", events="plain",
                 traces=[T("rem_unalloc", "bar", "Unallocated", "#CBD5E1", stack=True),
                         T("rem_na", "bar", "North America", NAVY, stack=True), T("rem_eu", "bar", "Europe", BLUE, stack=True),
                         T("rem_row", "bar", "Rest of World", PALE, stack=True), T("rem_ma12", "line", "12-mo average", AMBER, width=2.4)],
                 legend=[("sw", NAVY, "North America"), ("sw", BLUE, "Europe"), ("sw", PALE, "Rest of World"), ("ln", AMBER, "12-month average")]),
            dict(id="c_cover", span=4, h=360, title="Reserves adequacy", sub="Import cover, months — vs. thresholds", unit="mo",
                 avatar="import_cover", events="plain",
                 hlines=[[4.0, CRIMSON, "4.0 statutory floor"], [4.5, AMBER, "4.5 EAC benchmark"]],
                 traces=[T("import_cover", "line", "Import cover", NAVY, width=2.4, fill=True)]),
            dict(id="m_rem", span=5, h=360, kind="map", map="corridors", title="Remittance corridors",
                 sub="Arc width = 12-month inflows by source region → Nairobi"),
            dict(id="m_imp", span=7, h=360, kind="map", map="origins", title="Where Kenya's imports come from",
                 sub="Bubble size = 12-month direct imports by origin (KSh bn). “Others” not itemised in the CBK sheet."),
            dict(id="c_exp", span=4, h=330, title="Principal exports", sub="Monthly value, KSh billion", unit="KSh bn", avatar="exp_tea", events="plain",
                 traces=[T("exp_hort", "bar", "Horticulture", NAVY, stack=True), T("exp_tea", "bar", "Tea", EMERALD, stack=True),
                         T("exp_coffee", "bar", "Coffee", AMBER, stack=True)],
                 legend=[("sw", NAVY, "Horticulture"), ("sw", EMERALD, "Tea"), ("sw", AMBER, "Coffee")]),
            dict(id="c_race", span=4, h=330, kind="race", title="Imports by origin — live ranking",
                 sub="12-month direct imports, KSh bn (itemised origins)"),
            dict(id="m_eac", span=4, h=330, kind="map", map="eac", title="Shilling vs EAC currencies",
                 sub="Change in units per KSh since the start of the view"),
        ],
    ),
    # ───────────────────────────── 4 · DEBT & MARKETS ─────────────────────────────
    dict(
        id="debt", label="Public Debt & Markets", span=["1999-09", "2026-07"], max=["1999-09", "2026-07"],
        blurb="Debt stock by instrument, equity markets and quarterly GDP growth.",
        kpis=[
            KPI(id="k_debt", label="Total public debt", s="debt_total", good="neutral", delta="pct", spark=NAVY),
            KPI(id="k_ext", label="External share of debt", s="debt_ext_share", good="neutral", delta="pp", spark=AMBER),
            KPI(id="k_nse", label="NSE 20 index", s="nse20", good="up", delta="pct", spark=NAVY),
            KPI(id="k_gdp", label="GDP growth (YoY)", s="gdp_growth", good="up", delta="pp", spark=EMERALD),
        ],
        charts=[
            dict(id="c_debt", span=8, h=380, title="Public debt by instrument",
                 sub="KSh trillion — Treasury bills, Treasury bonds, other domestic and external debt", unit="KSh tn", avatar="debt_total", events="labels",
                 traces=[T("debt_tbills", "area", "Treasury bills", AMBER, stack="d"), T("debt_tbonds", "area", "Treasury bonds", BLUE, stack="d"),
                         T("debt_other_dom", "area", "Other domestic", PALE, stack="d"), T("debt_external", "area", "External", NAVY, stack="d")],
                 legend=[("sw", AMBER, "T-bills"), ("sw", BLUE, "T-bonds"), ("sw", PALE, "Other domestic"), ("sw", NAVY, "External")]),
            dict(id="c_gdp", span=4, h=380, title="Quarterly GDP growth", sub="Year-on-year, %", unit="%", avatar="gdp_growth", events="plain",
                 traces=[T("gdp_growth", "bar", "GDP growth", EMERALD, rule="sign")]),
            dict(id="c_eq", span=6, h=300, title="NSE share indices", sub="Month-end points", unit="pts", avatar="nse20", events="plain",
                 traces=[T("nse25", "line", "NSE 25", BLUE), T("nse20", "line", "NSE 20", NAVY, width=2.2)],
                 legend=[("ln", NAVY, "NSE 20"), ("ln", BLUE, "NSE 25")]),
            dict(id="c_mcap", span=6, h=300, title="Market capitalisation & turnover", sub="Market cap KSh bn; monthly equities turnover (KSh mn) below",
                 unit="KSh bn", avatar="mcap", events="plain",
                 traces=[T("mcap", "line", "Market cap", EMERALD, width=2.2, fill=True)],
                 sub_strip=T("turnover", "bar", "Turnover", PALE, name_suffix=" KSh mn")),
        ],
    ),
]

# ── Maps ─────────────────────────────────────────────────────────────────────
MAPS = dict(
    nairobi=dict(lat=-1.286, lon=36.817),
    corridors=[
        dict(s="rem_na", name="North America", lat=39.0, lon=-98.0, color=NAVY),
        dict(s="rem_eu", name="Europe", lat=50.0, lon=10.0, color=BLUE),
        dict(s="rem_row", name="Rest of World", lat=24.0, lon=60.0, color=AMBER),
    ],
    origins=[
        dict(s="impttm_uk", name="United Kingdom", iso="GBR", lat=54.0, lon=-2.5),
        dict(s="impttm_usa", name="United States", iso="USA", lat=39.0, lon=-98.0),
        dict(s="impttm_deu", name="Germany", iso="DEU", lat=51.0, lon=10.4),
        dict(s="impttm_ita", name="Italy", iso="ITA", lat=42.8, lon=12.5),
        dict(s="impttm_are", name="UAE", iso="ARE", lat=22.0, lon=57.5),
        dict(s="impttm_sau", name="Saudi Arabia", iso="SAU", lat=25.5, lon=42.5),
        dict(s="impttm_fra", name="France", iso="FRA", lat=46.6, lon=2.5),
        dict(s="impttm_ind", name="India", iso="IND", lat=22.0, lon=79.0),
        dict(s="impttm_zaf", name="South Africa", iso="ZAF", lat=-29.0, lon=24.5),
        dict(s="impttm_jpn", name="Japan", iso="JPN", lat=36.5, lon=138.5),
    ],
    eac=[
        dict(s="fx_ugx", name="Uganda", iso="UGA", cur="UGX", lat=1.4, lon=32.4),
        dict(s="fx_tzs", name="Tanzania", iso="TZA", cur="TZS", lat=-6.3, lon=34.8),
        dict(s="fx_rwf", name="Rwanda", iso="RWA", cur="RWF", lat=-1.95, lon=29.9),
        dict(s="fx_bif", name="Burundi", iso="BDI", cur="BIF", lat=-3.4, lon=29.9),
    ],
)
