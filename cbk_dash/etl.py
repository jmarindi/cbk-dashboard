"""Extract tidy monthly series from the CBK Master Economic Datasheet workbook.

Every series is returned as a ``pandas.Series`` indexed by an integer *month index*
(``year * 12 + month - 1``) so the front end can use one cheap, timezone-free time axis.
Quarterly series (GDP) are placed on the quarter-end month.
"""
from __future__ import annotations

import warnings
from pathlib import Path

import numpy as np
import pandas as pd

warnings.filterwarnings("ignore")

MONTHS = {m: i + 1 for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July",
     "August", "September", "October", "November", "December"])}
MONTHS.update({k[:3]: v for k, v in list(MONTHS.items())})


DATA_NOTES: list[str] = []


def midx(year, month) -> float:
    """Month index for (year, month-name-or-number)."""
    try:
        y = int(year)
        m = MONTHS[str(month).strip()] if not isinstance(month, (int, float, np.integer)) else int(month)
    except (KeyError, ValueError, TypeError):
        return np.nan
    return y * 12 + m - 1


def num(s: pd.Series) -> pd.Series:
    """Coerce messy cells ('2,404.7', '—', '…', '-') to floats."""
    return pd.to_numeric(s.astype(str).str.replace(",", "", regex=False).str.strip(), errors="coerce")


def _monthly(df: pd.DataFrame, ycol: str, mcol: str, cols: dict[str, str], scale: dict[str, float] | None = None):
    scale = scale or {}
    idx = [midx(y, m) for y, m in zip(df[ycol], df[mcol])]
    out = {}
    for sid, col in cols.items():
        s = pd.Series(num(df[col]).values, index=idx, dtype=float)
        s = s[~s.index.isna()].dropna()
        s.index = s.index.astype(int)
        s = s[~s.index.duplicated(keep="last")].sort_index() * scale.get(sid, 1.0)
        out[sid] = s
    return out


_FISCAL_DROPS: set[int] = set()


def _fiscal_flows(cum: pd.Series) -> pd.Series:
    """Fiscal-year-to-date cumulatives (reset each July) → monthly flows.

    Early rows (FY1999/00) are quarterly cumulatives; the flow of a gap of k months is spread evenly
    over those k months. Negative flows (restatements in the source) are dropped.
    """
    cum = cum.dropna().sort_index()
    out: dict[int, float] = {}
    prev_m, prev_c, prev_fy = None, 0.0, None
    for m, c in cum.items():
        y, mo = divmod(m, 12)
        fy = y if mo + 1 >= 7 else y - 1
        if fy != prev_fy:
            prev_m, prev_c, prev_fy = fy * 12 + 6 - 1, 0.0, fy   # month index of June before the FY starts
        k = m - prev_m
        flow = (c - prev_c) / k if k > 0 else np.nan
        if flow >= 0:
            for j in range(prev_m + 1, m + 1):
                out[j] = flow
        else:
            _FISCAL_DROPS.add(m)
        prev_m, prev_c = m, c
    return pd.Series(out, dtype=float).sort_index()


def _fiscal_sheet(df: pd.DataFrame, ycol: str, mcol: str, cols: dict[str, str], scale: float = 1e-3):
    idx = [midx(y, int(m)) if pd.notna(m) else np.nan for y, m in zip(df[ycol], df[mcol])]
    res = {}
    for sid, col in cols.items():
        s = pd.Series(num(df[col]).values, index=idx, dtype=float)
        s = s[~s.index.isna()].dropna(); s.index = s.index.astype(int)
        s = s[~s.index.duplicated(keep="last")]
        if len(s):
            res[sid] = _fiscal_flows(s) * scale
    return res


REAL_SECTOR_ROWS = {  # row number in the sheet → (id, expected label fragment)
    2: ("rs_hort_t", "Horticulture, Exports(tonnes)"), 3: ("rs_veg_t", "Fresh Vegetables"), 4: ("rs_fruit_t", "Fruits"),
    5: ("rs_flower_t", "cut flowers"), 6: ("rs_hort_v", "Horticulture, exports(Ksh"), 7: ("rs_veg_v", "Fresh Vegetables"),
    8: ("rs_fruit_v", "Fruits"), 9: ("rs_flower_v", "Cut flowers"), 10: ("rs_tea", "Tea Production"), 11: ("rs_coffee", "Coffee"),
    12: ("rs_cane", "Cane"), 13: ("rs_milk", "Milk"), 15: ("rs_sugar", "Sugar"), 16: ("rs_softdrinks", "Soft drinks"),
    17: ("rs_sheets", "Galvanised"), 18: ("rs_cement_prod", "Cement production"), 19: ("rs_vehicles", "Assembled"),
    21: ("rs_elec_gen", "Electricity Generation"), 22: ("rs_hydro", "Hydro"), 23: ("rs_geo", "Geo"), 24: ("rs_thermal", "Thermal"),
    25: ("rs_wind", "Wind"), 26: ("rs_solar", "Solar"), 27: ("rs_cogen", "Co-generation"), 29: ("rs_cement_cons", "Cement consumption"),
    30: ("rs_elec_cons", "Electricity Consumption"), 32: ("rs_visitors", "Visitor Arrivals"), 33: ("rs_jkia", "JKIA"),
    34: ("rs_mia", "MIA"), 35: ("rs_borders", "Other Borders"), 37: ("rs_crude", "Crude oil"), 38: ("rs_premium", "Premium"),
    39: ("rs_diesel", "Diesel"), 40: ("rs_kerosene", "Kerosene"), 41: ("rs_lpg", "L.P.G"), 42: ("rs_charcoal", "Charcoal"),
}


def load_series(xlsx: str | Path) -> dict[str, pd.Series]:
    x = pd.ExcelFile(xlsx)
    DATA_NOTES.clear(); _FISCAL_DROPS.clear()
    S: dict[str, pd.Series] = {}

    # ── Inflation ────────────────────────────────────────────────────────────
    d = pd.read_excel(x, "Inflation", header=3)
    S.update(_monthly(d, "YEAR", "MONTH", {
        "infl_12m": "12 Month Inflation", "infl_avg": "Annual Average Inflation",
        "infl_food": "Food Inflation (%)", "infl_fuel": "Fuel Inflation (%)",
        "infl_nfnf": "NFNF Inflation (%)"}))

    # ── Interest rates ───────────────────────────────────────────────────────
    d = pd.read_excel(x, "Interest Rates", header=3)
    S.update(_monthly(d, "Year", "Month", {
        "cbr": "CBR (%)", "interbank": "Interbank (%)", "tb91": "91-Day T-Bill (%)",
        "tb182": "182-Day T-Bill (%)", "tb364": "364-Day T-Bill (%)", "dep": "Deposit Rate (%)",
        "save": "Savings Rate (%)", "lend": "Lending Rate (%)", "overdraft": "Overdraft Rate (%)",
        "spread": "Lending-Deposit Spread (% pts)"}))
    # Data-quality guard: in the source workbook the last row (Jun 2026) is shifted one column
    # left from the 364-day column onward (savings rate > lending rate is impossible).
    # The 364-day yield is missing for that month; later columns are re-aligned.
    for m in sorted(set(S["save"].index) & set(S["lend"].index)):
        if S["save"][m] > S["lend"][m]:
            DATA_NOTES.append(f"Interest Rates {m // 12}-{m % 12 + 1:02d}: row was shifted one column; "
                              "re-aligned deposit/savings/lending/overdraft and left the 364-day T-bill blank.")
            dep, sav, lend, od = S["tb364"][m], S["dep"][m], S["save"][m], S["lend"][m]
            S["tb364"] = S["tb364"].drop(m)
            S["dep"][m], S["save"][m], S["lend"][m], S["overdraft"][m] = dep, sav, lend, od
            S["spread"][m] = lend - dep
    S["term_prem"] = (S["tb364"] - S["tb91"]).dropna()

    # ── FX & reserves ────────────────────────────────────────────────────────
    d = pd.read_excel(x, "FX & Reserves", header=3)
    S.update(_monthly(d, "Year", "Month", {
        "fx_usd": "USD / KSh", "fx_gbp": "GBP / KSh", "fx_eur": "EUR / KSh", "fx_zar": "ZAR / KSh",
        "fx_ugx": "UGX per KSh", "fx_tzs": "TZS per KSh", "fx_rwf": "RWF per KSh", "fx_bif": "BIF per KSh",
        "res_gross": "Gross Reserves (US$M)", "res_official": "Official Reserves (US$M)",
        "import_cover": "Import Cover (Months)", "res_comm": "Comm. Bank Reserves (US$M)"}))
    for c in ("usd", "eur", "gbp", "zar", "ugx", "tzs"):
        S[f"fxvol_{c}"] = (S[f"fx_{c}"].pct_change(fill_method=None).abs() * 100).dropna()

    # ── Money & credit (wide sheet: rows = components, columns = months) ─────
    d = pd.read_excel(x, "Money & Credit", header=3)
    d = d.rename(columns={d.columns[0]: "label"})
    d["label"] = d["label"].astype(str).str.strip()
    dates = {c: c for c in d.columns[1:] if isinstance(c, (pd.Timestamp, ) ) or hasattr(c, "year")}

    def row(label_startswith: str):
        r = d[d["label"].str.startswith(label_startswith)].iloc[0]
        s = pd.Series({midx(c.year, c.month): v for c, v in r.items() if c in dates}, dtype=float)
        return pd.to_numeric(s, errors="coerce").dropna().sort_index()

    S["m1"] = row("1. Money supply, M1")
    S["m2"] = row("2. Money supply, M2")
    S["m3"] = row("3. Money supply, M3")
    S["m2_m1"] = (S["m2"] - S["m1"]).dropna()
    S["m3_m2"] = (S["m3"] - S["m2"]).dropna()
    S["nfa"] = row("1. Net foreign assets")
    S["priv_credit"] = row("2.1.2 Private sector")
    S["reserve_money"] = row("1. Reserve money")
    extra = {"mc_currency": 2, "mc_demand": 3, "mc_cbk_dep": 4, "mc_timesav": 6, "mc_fcd": 8, "mc_nfa_cbk": 11,
             "mc_nfa_banks": 12, "mc_nda": 13, "mc_domcredit": 14, "mc_gov": 15, "mc_ops": 17, "mc_ofc": 18,
             "mc_county": 19, "mc_pnfs": 20, "mc_otherassets": 21, "mc_bankres": 24, "mc_liquidity": 25,
             "mc_nonbank_sec": 26}
    for sid, i in extra.items():
        r = d.iloc[i]
        sr = pd.Series({midx(c.year, c.month): v for c, v in r.items() if c in dates}, dtype=float)
        sr = pd.to_numeric(sr, errors="coerce").dropna().sort_index()
        if len(sr):
            S[sid] = sr
    pc = S["priv_credit"]
    yoy = (pc / pc.shift(12) - 1) * 100
    # shift by index, not position, in case of gaps
    pc_full = pc.reindex(range(pc.index.min(), pc.index.max() + 1))
    S["cred_growth"] = ((pc_full / pc_full.shift(12) - 1) * 100).dropna()

    # ── Banking sector ───────────────────────────────────────────────────────
    d = pd.read_excel(x, "Banking Sector", header=3)
    S.update(_monthly(d, "Year", "Month", {
        "bk_assets": "Total Assets", "bk_loans": "Gross Loans", "bk_npl": "Gross NPLs",
        "bk_deposits": "Gross Deposits", "bk_liq": "Liquidity Ratio (%)",
        "bk_npl_ratio": "Gross NPL Ratio (%)", "bk_ld": "Loans-to-Deposits (%)",
        "bk_pbt": "Profit Before Tax (YTD)", "bk_equity": "Shareholders' Funds"}))

    # ── Capital markets ──────────────────────────────────────────────────────
    d = pd.read_excel(x, "CapitalMarkets", header=3)
    S.update(_monthly(d, "Year", "Month", {
        "nasi": "NASI (Points)", "nse25": "NSE 25 Index", "nse20": "NSE 20 Index",
        "shares": "Shares Traded (Mn)", "turnover": "Equities Turnover (KSh Mn)",
        "mcap": "Market Cap (KSh Bn)"}))

    # ── Diaspora remittances (USD '000 → USD million) ───────────────────────
    d = pd.read_excel(x, "Diaspora Remittances", header=1)
    r = _monthly(d, "Year", "Month", {
        "rem_total": "Total Remittances (USD 000)", "rem_na": "North America",
        "rem_eu": "Europe", "rem_row": "Rest of World"},
        scale={k: 1e-3 for k in ("rem_total", "rem_na", "rem_eu", "rem_row")})
    reg = (r["rem_na"].add(r["rem_eu"], fill_value=0).add(r["rem_row"], fill_value=0))
    has_regions = reg[reg > 0].index
    first_reg = has_regions.min()
    for k in ("rem_na", "rem_eu", "rem_row"):
        r[k] = r[k][r[k].index >= first_reg]
    # Months before the regional split exist only as a total ("unallocated").
    unalloc = r["rem_total"].copy()
    unalloc[unalloc.index >= first_reg] = np.nan
    r["rem_unalloc"] = unalloc.dropna()
    # Months where the regional split was not published (all regions 0 but the total > 0)
    miss = [m for m in r["rem_total"].index
            if m >= first_reg and r["rem_total"][m] > 0
            and sum(r[k].get(m, 0) for k in ("rem_na", "rem_eu", "rem_row")) == 0]
    for k in ("rem_na", "rem_eu", "rem_row"):
        r[k] = r[k].drop([m for m in miss if m in r[k].index])
    for m in miss:
        r["rem_unalloc"].loc[m] = r["rem_total"][m]
        DATA_NOTES.append(f"Remittances {m // 12}-{m % 12 + 1:02d}: regional split missing in source; shown as 'unallocated'.")
    r["rem_unalloc"] = r["rem_unalloc"].sort_index()
    S.update(r)
    tot = S["rem_total"].reindex(range(S["rem_total"].index.min(), S["rem_total"].index.max() + 1))
    S["rem_ma12"] = tot.rolling(12, min_periods=12).mean().dropna()
    S["rem_ttm"] = (tot.rolling(12, min_periods=12).sum() / 1000).dropna()  # USD bn
    S["rem_na_share"] = (S["rem_na"] / S["rem_total"] * 100).dropna()

    # ── Imports by origin (KSh million → KSh billion) ───────────────────────
    d = pd.read_excel(x, "Value of Direct Imports", header=1)
    origins = {"uk": "UK", "usa": "USA", "deu": "Germany", "ita": "Italy", "are": "UAE",
               "sau": "Saudi Arabia", "fra": "France", "ind": "India", "zaf": "South Africa",
               "jpn": "Japan", "oth": "Others", "tot": "Total"}
    imp = _monthly(d, "Year", "Month", {f"imp_{k}": v for k, v in origins.items()},
                   scale={f"imp_{k}": 1e-3 for k in origins})
    S.update(imp)
    for k in origins:
        s = S[f"imp_{k}"]
        full = s.reindex(range(s.index.min(), s.index.max() + 1))
        S[f"impttm_{k}"] = full.rolling(12, min_periods=12).sum().dropna()

    # ── Principal exports ────────────────────────────────────────────────────
    d = pd.read_excel(x, "Principal_Exports", header=1)
    S.update(_monthly(d, "Year", "Month", {
        "exp_coffee": "Value Coffee (Kshs. Millions)", "exp_tea": "Value Tea (Kshs. Millions)",
        "exp_hort": "Value Horticulture (Kshs. Millions)",
        "expvol_coffee": "Volume Coffee (Tonnes)", "expvol_tea": "Volume Tea (Tonnes)",
        "expvol_hort": "Volume Horticulture (Tonnes)"},
        scale={"exp_coffee": 1e-3, "exp_tea": 1e-3, "exp_hort": 1e-3}))

    # ── Public debt (KSh million → KSh trillion) ─────────────────────────────
    d = pd.read_excel(x, "Public Debt", header=2)
    d = d.rename(columns={c: str(c).strip() for c in d.columns})
    dt = pd.to_datetime(d["FISCAL YEAR"], errors="coerce")
    idx = [t.year * 12 + t.month - 1 if pd.notna(t) else np.nan for t in dt]
    def dser(col):
        s = pd.Series(num(d[col]).values, index=idx, dtype=float)
        s = s[~s.index.isna()].dropna(); s.index = s.index.astype(int)
        return (s[~s.index.duplicated(keep="last")].sort_index()) / 1e6
    S["debt_total"] = dser("Total Kenya Debt")
    S["debt_domestic"] = dser("Total Domestic Debt***")
    S["debt_external"] = dser("External Debt")
    S["debt_tbills"] = dser("Treasury Bills*")
    S["debt_tbonds"] = dser("Treasury Bonds")
    S["debt_other_dom"] = (S["debt_domestic"] - S["debt_tbills"] - S["debt_tbonds"]).dropna()
    S["debt_ext_share"] = (S["debt_external"] / S["debt_total"] * 100).dropna()

    # ── GDP (quarterly, placed on quarter-end month) ─────────────────────────
    d = pd.read_excel(x, "GDP", header=1)
    q = d["Quarter"].astype(str).str.extract(r"Q(\d)")[0].astype(float) * 3
    gi = [int(y) * 12 + int(m) - 1 if pd.notna(m) else np.nan for y, m in zip(d["Year"], q)]
    def gser(col, scale=1.0):
        s = pd.Series(num(d[col]).values, index=gi, dtype=float)
        s = s[~s.index.isna()].dropna(); s.index = s.index.astype(int)
        return s.sort_index() * scale
    S["gdp_growth"] = gser("GDP Growth (%)")
    S["gdp_level"] = gser("GDP at Market Prices", 1e-6)  # KSh trillion per quarter

    # ── Mobile payments ──────────────────────────────────────────────────────
    d = pd.read_excel(x, "Mobile_Payments", header=2)
    S.update(_monthly(d, "Year", "Month", {
        "mm_agents": "Active Agents",
        "mm_accounts": "Total Registered Mobile Money Accounts (Millions)",
        "mm_volume": "Total Agent Cash in Cash Out (Volume Million)",
        "mm_value": "Total Agent Cash in Cash Out (Value KSh billions)"}))
    S["mm_agents"] = S["mm_agents"] / 1000.0  # thousands

    # ── Sector inflation (contribution of each CPI division to headline inflation, pp) ──
    d = pd.read_excel(x, "Sector_inflation", header=0)
    sect = {"si_food": "Food & Non-Alcoholic Beverages", "si_alc": "Alcoholic Beverages, Tobacco & Narcotics",
            "si_cloth": "Clothing & Footwear", "si_housing": "Housing, Water, Electricity, Gas and Other Fuels",
            "si_furn": "Furnishings, Household Equipment and Routine Household Maintenance", "si_health": "Health",
            "si_transport": "Transport", "si_ict": "Information & Communication", "si_recr": "Recreation, Sports & Culture",
            "si_educ": "Education Services", "si_rest": "Restaurants & Accommodation Services",
            "si_fin": "Insurance and Financial Services",
            "si_misc": "Personal Care, Social Protection and Miscellaneous Goods & Services", "si_overall": "Overall Inflation"}
    S.update(_monthly(d, "Year", "Month", sect))

    # ── Government revenue & expenditure (fiscal-YTD cumulatives → monthly flows, KSh bn) ──
    d = pd.read_excel(x, "Government Revenue_composition", header=3)
    d.columns = [str(c).strip() for c in d.columns]
    S.update(_fiscal_sheet(d, "YEAR", "MONTH", {
        "rev_import": "Import Duty", "rev_excise": "Excise Duty", "rev_income": "Income Tax", "rev_vat": "VAT",
        "rev_othertax": "OTHER TAX Income", "rev_tax": "Total TAX Revenue", "rev_nontax": "NON TAX REVENUE",
        "rev_total": "TOTAL REVENUE", "rev_prog_grants": "Programme Grants", "rev_proj_grants": "Project Grants",
        "rev_grants": "Total Grants"}))
    d = pd.read_excel(x, "Government_Expenditure Composit", header=3)
    d.columns = [str(c).strip() for c in d.columns]
    S.update(_fiscal_sheet(d, "YEAR", "MONTH", {
        "exp_dom_int": "Domestic Interest", "exp_for_int": "Foreign Interest", "exp_wages": "Wages & Salaries",
        "exp_pensions": "Pensions", "exp_other": "Other", "exp_recurrent": "TOTAL RECURRENT EXPENDITURE",
        "exp_county": "County Transfer", "exp_dev": "DEVELOPMENT EXPENDITURE", "exp_total": "TOTAL EXPENDITURE"}))
    if "rev_total" in S and "rev_grants" in S and "exp_total" in S:
        inflow = S["rev_total"].add(S["rev_grants"], fill_value=0)
        S["fiscal_balance"] = (inflow - S["exp_total"]).dropna()
        for k, src in (("rev_ttm", "rev_total"), ("exp_ttm", "exp_total")):
            full = S[src].reindex(range(S[src].index.min(), S[src].index.max() + 1))
            S[k] = (full.rolling(12, min_periods=12).sum()).dropna()
        S["int_share"] = ((S["exp_dom_int"].add(S["exp_for_int"], fill_value=0)) / S["rev_total"] * 100).dropna()

    if _FISCAL_DROPS:
        DATA_NOTES.append(f"Revenue/expenditure sheets are fiscal-year-to-date cumulatives; they were differenced into monthly flows "
                          f"(early FY1999/00 quarters spread evenly). {len(_FISCAL_DROPS)} months where the cumulative fell "
                          f"(source restatements) were left blank.")

    # ── GDP by activity (KSh million → KSh billion, quarterly) ───────────────
    d = pd.read_excel(x, "GDP", header=1)
    q = d["Quarter"].astype(str).str.extract(r"Q(\d)")[0].astype(float) * 3
    gi = [int(y) * 12 + int(m) - 1 if pd.notna(m) else np.nan for y, m in zip(d["Year"], q)]
    gcols = {"gdpa_sa": "GDP (Seasonally Adjusted)", "gdpa_agri": "Agriculture", "gdpa_mining": "Mining and Quarrying",
             "gdpa_manuf": "Manufacturing", "gdpa_elec": "Electricity and Water Supply", "gdpa_constr": "Construction",
             "gdpa_trade": "Wholesale and Retail Trade", "gdpa_hotels": "Accommodation and Restaurant",
             "gdpa_transport": "Transport and Storage", "gdpa_ict": "Information and Communication",
             "gdpa_fin": "Financial and Insurance", "gdpa_public": "Public Administration",
             "gdpa_prof": "Professional, Administration and Support Services", "gdpa_realestate": "Real Estate",
             "gdpa_educ": "Education", "gdpa_health": "Health", "gdpa_other": "Other Services", "gdpa_fisim": "FISIM",
             "gdpa_basic": "All Industries at Basic Prices", "gdpa_taxes": "Taxes on Products"}
    for sid, col in gcols.items():
        sr = pd.Series(num(d[col]).values, index=gi, dtype=float)
        sr = sr[~sr.index.isna()].dropna(); sr.index = sr.index.astype(int)
        S[sid] = sr.sort_index() * 1e-3

    # ── Real-sector indicators (wide; header dates were mangled by Excel: "Dec-17" → 17 Dec) ──
    rs = pd.read_excel(x, "Real_Sector _indicators", header=None)
    cols = {}
    for j in range(2, rs.shape[1]):
        v = rs.iloc[0, j]
        if hasattr(v, "month"):
            cols[j] = (2000 + v.day) * 12 + v.month - 1 if v.day < 100 and v.year == 2026 else v.year * 12 + v.month - 1
    for r, (sid, frag) in REAL_SECTOR_ROWS.items():
        label = str(rs.iloc[r, 1]).strip()
        if frag.lower() not in label.lower():
            DATA_NOTES.append(f"Real sector row {r}: expected '{frag}' but found '{label}'.")
            continue
        sr = pd.Series({m: v for j, m in cols.items() for v in [pd.to_numeric(rs.iloc[r, j], errors="coerce")]}, dtype=float).dropna().sort_index()
        if len(sr):
            S[sid] = sr

    return {k: v for k, v in S.items() if len(v)}


def presidents_in_charge(m: int, presidents: list[dict]) -> str:
    """President in office for a month index (judged on the 15th of the month)."""
    y, mo = divmod(m, 12)
    key = f"{y:04d}-{mo + 1:02d}-15"
    who = presidents[0]["id"]
    for p in presidents:
        if key >= p["start"] and (p["end"] is None or key < p["end"]):
            who = p["id"]
    return who
