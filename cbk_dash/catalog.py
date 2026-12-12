"""Static metadata: presidents, policy milestones, and the indicator catalogue."""
from __future__ import annotations

# ── Presidents ───────────────────────────────────────────────────────────────
# Terms of office are public record. `start` is inclusive, `end` exclusive (None = incumbent).
# A month is assigned to whoever held office on the 15th of that month.
PRESIDENTS = [
    dict(id="moi", name="Daniel arap Moi", short="Moi", ordinal="2nd President",
         start="1978-10-14", end="2002-12-30", color="#8A6D3B", portrait="moi"),
    dict(id="kibaki", name="Mwai Kibaki", short="Kibaki", ordinal="3rd President",
         start="2002-12-30", end="2013-04-09", color="#0E7490", portrait="kibaki"),
    dict(id="uhuru", name="Uhuru Kenyatta", short="Kenyatta", ordinal="4th President",
         start="2013-04-09", end="2022-09-13", color="#6D28D9", portrait="uhuru"),
    dict(id="ruto", name="William Ruto", short="Ruto", ordinal="5th President",
         start="2022-09-13", end=None, color="#BE185D", portrait="ruto"),
]

# Crop boxes (left, top, size) used to cut square head-and-shoulders avatars.
PORTRAIT_CROPS = {"kibaki": (0, 0, 381), "moi": (133, 15, 320), "ruto": (65, 20, 380), "uhuru": (60, 0, 420)}

# ── Milestones (shown as dashed markers when the "policy milestones" switch is on) ──
# core=True → drawn on every chart; otherwise only on the long-history charts.
EVENTS = [
    dict(d="2007-03", label="M-Pesa launched", core=False),
    dict(d="2007-12", label="General election", core=False),
    dict(d="2010-08", label="New Constitution", core=False),
    dict(d="2011-12", label="Shilling slump · CBR to 18%", core=False),
    dict(d="2013-03", label="General election", core=False),
    dict(d="2016-09", label="Interest-rate cap", core=False),
    dict(d="2017-08", label="General election", core=True),
    dict(d="2019-11", label="Rate-cap repeal", core=True),
    dict(d="2020-03", label="COVID-19 policy cut", core=True),
    dict(d="2022-08", label="General election", core=False),
    dict(d="2024-06", label="Finance Bill protests", core=False),
]
RATE_CAP = dict(start="2016-09", end="2019-11", label="Rate-cap regime")

# ── Indicator catalogue ──────────────────────────────────────────────────────
# id → (label, unit, decimals, group, source sheet, frequency, description)
G_INF, G_RATE, G_FX, G_MON, G_BANK = "Inflation", "Interest rates & policy", "Exchange rates & reserves", "Money & credit", "Banking sector"
G_CAP, G_REM, G_TRADE, G_DEBT, G_REAL = "Capital markets", "Remittances", "Trade", "Public debt", "Growth & mobile money"

_M, _Q = "M", "Q"
CATALOG = {
    # Inflation
    "infl_12m": ("12-month inflation", "%", 2, G_INF, "Inflation", _M, "Headline CPI, change on same month a year earlier."),
    "infl_avg": ("Annual average inflation", "%", 2, G_INF, "Inflation", _M, "Average of the last 12 monthly inflation rates."),
    "infl_food": ("Food inflation", "%", 2, G_INF, "Inflation", _M, "Food & non-alcoholic beverages."),
    "infl_fuel": ("Fuel inflation", "%", 2, G_INF, "Inflation", _M, "Fuel and energy component."),
    "infl_nfnf": ("Non-food non-fuel inflation", "%", 2, G_INF, "Inflation", _M, "Underlying (core-type) inflation."),
    # Rates
    "cbr": ("Central Bank Rate (CBR)", "%", 2, G_RATE, "Interest Rates", _M, "CBK policy rate."),
    "interbank": ("Interbank rate", "%", 2, G_RATE, "Interest Rates", _M, "Overnight interbank lending rate."),
    "tb91": ("91-day T-bill", "%", 2, G_RATE, "Interest Rates", _M, "Weighted-average yield."),
    "tb182": ("182-day T-bill", "%", 2, G_RATE, "Interest Rates", _M, "Weighted-average yield."),
    "tb364": ("364-day T-bill", "%", 2, G_RATE, "Interest Rates", _M, "Weighted-average yield."),
    "term_prem": ("Term premium (364d − 91d)", "pp", 2, G_RATE, "Interest Rates", _M, "364-day minus 91-day T-bill yield."),
    "lend": ("Commercial lending rate", "%", 2, G_RATE, "Interest Rates", _M, "Weighted-average commercial bank lending rate."),
    "dep": ("Deposit rate", "%", 2, G_RATE, "Interest Rates", _M, "Weighted-average deposit rate."),
    "save": ("Savings rate", "%", 2, G_RATE, "Interest Rates", _M, "Average savings deposit rate."),
    "overdraft": ("Overdraft rate", "%", 2, G_RATE, "Interest Rates", _M, "Average overdraft rate."),
    "spread": ("Lending–deposit spread", "pp", 2, G_RATE, "Interest Rates", _M, "Lending rate minus deposit rate."),
    # FX & reserves
    "fx_usd": ("USD / KES", "KSh", 2, G_FX, "FX & Reserves", _M, "Shillings per US dollar (monthly mean)."),
    "fx_eur": ("EUR / KES", "KSh", 2, G_FX, "FX & Reserves", _M, "Shillings per euro."),
    "fx_gbp": ("GBP / KES", "KSh", 2, G_FX, "FX & Reserves", _M, "Shillings per pound sterling."),
    "fx_zar": ("ZAR / KES", "KSh", 2, G_FX, "FX & Reserves", _M, "Shillings per South African rand."),
    "fx_ugx": ("UGX per KSh", "UGX", 2, G_FX, "FX & Reserves", _M, "Ugandan shillings per Kenyan shilling."),
    "fx_tzs": ("TZS per KSh", "TZS", 2, G_FX, "FX & Reserves", _M, "Tanzanian shillings per Kenyan shilling."),
    "fx_rwf": ("RWF per KSh", "RWF", 2, G_FX, "FX & Reserves", _M, "Rwandan francs per Kenyan shilling."),
    "fx_bif": ("BIF per KSh", "BIF", 2, G_FX, "FX & Reserves", _M, "Burundian francs per Kenyan shilling."),
    "res_official": ("Usable official reserves", "USD M", 0, G_FX, "FX & Reserves", _M, "CBK official foreign-exchange reserves."),
    "res_gross": ("Gross reserves", "USD M", 0, G_FX, "FX & Reserves", _M, "Official plus commercial-bank reserves."),
    "import_cover": ("Import cover", "months", 1, G_FX, "FX & Reserves", _M, "Months of imports covered by usable reserves."),
    # Money & credit
    "m1": ("Money supply M1", "KSh bn", 0, G_MON, "Money & Credit", _M, "Currency + demand deposits."),
    "m2": ("Money supply M2", "KSh bn", 0, G_MON, "Money & Credit", _M, "M1 + time and savings deposits."),
    "m3": ("Money supply M3", "KSh bn", 0, G_MON, "Money & Credit", _M, "M2 + foreign-currency deposits."),
    "nfa": ("Net foreign assets", "KSh bn", 0, G_MON, "Money & Credit", _M, "Banking-system net foreign assets."),
    "priv_credit": ("Private-sector credit", "KSh bn", 0, G_MON, "Money & Credit", _M, "Domestic credit to the private sector."),
    "cred_growth": ("Private-credit growth (YoY)", "%", 1, G_MON, "Money & Credit", _M, "Year-on-year growth of private-sector credit."),
    "reserve_money": ("Reserve money", "KSh bn", 0, G_MON, "Money & Credit", _M, "Monetary base."),
    # Banking
    "bk_assets": ("Bank total assets", "KSh bn", 0, G_BANK, "Banking Sector", _M, "Banking-sector total assets."),
    "bk_loans": ("Gross loans", "KSh bn", 0, G_BANK, "Banking Sector", _M, "Gross loans and advances."),
    "bk_deposits": ("Gross deposits", "KSh bn", 0, G_BANK, "Banking Sector", _M, "Customer deposits."),
    "bk_npl_ratio": ("Gross NPL ratio", "%", 1, G_BANK, "Banking Sector", _M, "Gross non-performing loans ÷ gross loans."),
    "bk_ld": ("Loans-to-deposits", "%", 1, G_BANK, "Banking Sector", _M, "Gross loans ÷ gross deposits."),
    "bk_liq": ("Liquidity ratio", "%", 1, G_BANK, "Banking Sector", _M, "Statutory minimum is 20%."),
    # Capital markets
    "nse20": ("NSE 20 share index", "pts", 0, G_CAP, "CapitalMarkets", _M, "Nairobi Securities Exchange 20-share index."),
    "nse25": ("NSE 25 share index", "pts", 0, G_CAP, "CapitalMarkets", _M, "Nairobi Securities Exchange 25-share index."),
    "nasi": ("NASI", "pts", 1, G_CAP, "CapitalMarkets", _M, "NSE All-Share Index."),
    "mcap": ("Market capitalisation", "KSh bn", 0, G_CAP, "CapitalMarkets", _M, "Total NSE equity market value."),
    "turnover": ("Equities turnover", "KSh mn", 0, G_CAP, "CapitalMarkets", _M, "Value of equities traded in the month."),
    # Remittances
    "rem_total": ("Diaspora remittances (monthly)", "USD M", 0, G_REM, "Diaspora Remittances", _M, "Total monthly inflows."),
    "rem_ttm": ("Remittances (12-month total)", "USD bn", 2, G_REM, "Diaspora Remittances", _M, "Rolling 12-month sum."),
    "rem_na": ("Remittances · North America", "USD M", 0, G_REM, "Diaspora Remittances", _M, "Monthly inflows from North America."),
    "rem_eu": ("Remittances · Europe", "USD M", 0, G_REM, "Diaspora Remittances", _M, "Monthly inflows from Europe."),
    "rem_row": ("Remittances · Rest of World", "USD M", 0, G_REM, "Diaspora Remittances", _M, "Monthly inflows from all other regions."),
    "rem_na_share": ("North America share", "%", 1, G_REM, "Diaspora Remittances", _M, "North America ÷ total inflows."),
    # Trade
    "imp_tot": ("Direct imports (total)", "KSh bn", 1, G_TRADE, "Value of Direct Imports", _M, "Value of direct imports, all origins."),
    "impttm_tot": ("Direct imports (12-month total)", "KSh bn", 0, G_TRADE, "Value of Direct Imports", _M, "Rolling 12-month sum."),
    "exp_coffee": ("Coffee exports", "KSh bn", 2, G_TRADE, "Principal_Exports", _M, "Export value."),
    "exp_tea": ("Tea exports", "KSh bn", 2, G_TRADE, "Principal_Exports", _M, "Export value."),
    "exp_hort": ("Horticulture exports", "KSh bn", 2, G_TRADE, "Principal_Exports", _M, "Export value."),
    # Debt
    "debt_total": ("Total public debt", "KSh tn", 2, G_DEBT, "Public Debt", _M, "Domestic + external debt stock."),
    "debt_domestic": ("Domestic debt", "KSh tn", 2, G_DEBT, "Public Debt", _M, "Total domestic debt."),
    "debt_external": ("External debt", "KSh tn", 2, G_DEBT, "Public Debt", _M, "Total external debt."),
    "debt_tbills": ("Treasury bills outstanding", "KSh tn", 2, G_DEBT, "Public Debt", _M, "Domestic T-bill stock."),
    "debt_tbonds": ("Treasury bonds outstanding", "KSh tn", 2, G_DEBT, "Public Debt", _M, "Domestic T-bond stock."),
    "debt_ext_share": ("External share of debt", "%", 1, G_DEBT, "Public Debt", _M, "External ÷ total public debt."),
    # Real & digital
    "gdp_growth": ("GDP growth (YoY)", "%", 2, G_REAL, "GDP", _Q, "Quarterly real GDP growth."),
    "gdp_level": ("GDP at market prices (quarterly)", "KSh tn", 2, G_REAL, "GDP", _Q, "Quarterly GDP at market prices."),
    "mm_accounts": ("Mobile-money accounts", "M", 1, G_REAL, "Mobile_Payments", _M, "Registered mobile-money accounts."),
    "mm_agents": ("Active mobile-money agents", "'000", 0, G_REAL, "Mobile_Payments", _M, "Active agents, thousands."),
    "mm_value": ("Agent cash-in / cash-out value", "KSh bn", 0, G_REAL, "Mobile_Payments", _M, "Monthly value through agents."),
}

# ── Added indicator families (sector inflation, fiscal, money detail, GDP by activity, real sector) ──
G_REV, G_EXP, G_GDPA, G_RS = "Government revenue", "Government expenditure", "GDP by sector", "Real sector"


def _add(group, sheet, freq, rows, unit=None, dec=1):
    for sid, row in rows.items():
        label, u, d, desc = (row + (None, None))[:4] if len(row) < 4 else row
        CATALOG[sid] = (label, u or unit, d if d is not None else dec, group, sheet, freq, desc or label)


_add(G_INF, "Sector_inflation", _M, {
    "si_overall": ("Overall inflation (sector sheet)", "%", 2, "Headline inflation as reported in the sector sheet."),
    "si_food": ("Food & non-alcoholic beverages", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_alc": ("Alcohol, tobacco & narcotics", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_cloth": ("Clothing & footwear", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_housing": ("Housing, water, electricity, gas & fuels", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_furn": ("Furnishings & household maintenance", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_health": ("Health", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_transport": ("Transport", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_ict": ("Information & communication", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_recr": ("Recreation, sports & culture", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_educ": ("Education services", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_rest": ("Restaurants & accommodation", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_fin": ("Insurance & financial services", "%", 2, "Inflation of this CPI division, year-on-year."),
    "si_misc": ("Personal care & miscellaneous", "%", 2, "Inflation of this CPI division, year-on-year."),
})
_add(G_REV, "Government Revenue_composition", _M, {
    "rev_total": ("Total revenue (monthly)", "KSh bn", 1, "Total ordinary revenue collected in the month."),
    "rev_tax": ("Tax revenue", "KSh bn", 1, "Total tax revenue in the month."),
    "rev_income": ("Income tax", "KSh bn", 1, "Monthly collections."),
    "rev_vat": ("VAT", "KSh bn", 1, "Monthly collections."),
    "rev_excise": ("Excise duty", "KSh bn", 1, "Monthly collections."),
    "rev_import": ("Import duty", "KSh bn", 1, "Monthly collections."),
    "rev_othertax": ("Other tax income", "KSh bn", 1, "Monthly collections (reported from FY2014/15)."),
    "rev_nontax": ("Non-tax revenue", "KSh bn", 1, "Monthly collections."),
    "rev_grants": ("Total grants", "KSh bn", 1, "Programme + project grants."),
    "rev_ttm": ("Total revenue (12-month total)", "KSh bn", 0, "Rolling 12-month sum of ordinary revenue."),
})
_add(G_EXP, "Government_Expenditure Composit", _M, {
    "exp_total": ("Total expenditure (monthly)", "KSh bn", 1, "Recurrent + development + transfers, in the month."),
    "exp_recurrent": ("Recurrent expenditure", "KSh bn", 1, "Total recurrent spending in the month."),
    "exp_dom_int": ("Domestic interest", "KSh bn", 1, "Interest on domestic debt."),
    "exp_for_int": ("Foreign interest", "KSh bn", 1, "Interest on external debt."),
    "exp_wages": ("Wages & salaries", "KSh bn", 1, "Public-sector wage bill."),
    "exp_pensions": ("Pensions", "KSh bn", 1, "Pension payments."),
    "exp_other": ("Other recurrent", "KSh bn", 1, "All other recurrent spending."),
    "exp_county": ("County transfers", "KSh bn", 1, "Transfers to county governments."),
    "exp_dev": ("Development expenditure", "KSh bn", 1, "Capital spending in the month."),
    "exp_ttm": ("Total expenditure (12-month total)", "KSh bn", 0, "Rolling 12-month sum."),
    "fiscal_balance": ("Fiscal balance incl. grants (monthly)", "KSh bn", 1, "Revenue + grants − expenditure."),
    "int_share": ("Interest as % of revenue", "%", 1, "(Domestic + foreign interest) ÷ ordinary revenue."),
})
_add(G_MON, "Money & Credit", _M, {
    "mc_currency": ("Currency outside banks", "KSh bn", 0, "Component of M1."),
    "mc_demand": ("Demand deposits", "KSh bn", 0, "Component of M1."),
    "mc_cbk_dep": ("Other deposits at CBK", "KSh bn", 0, "Component of M1."),
    "mc_timesav": ("Time & savings deposits", "KSh bn", 0, "Component of M2."),
    "mc_fcd": ("Foreign-currency deposits", "KSh bn", 0, "Component of M3."),
    "mc_nfa_cbk": ("Net foreign assets · Central Bank", "KSh bn", 0, "Source of M3."),
    "mc_nfa_banks": ("Net foreign assets · Banks", "KSh bn", 0, "Source of M3."),
    "mc_nda": ("Net domestic assets", "KSh bn", 0, "Source of M3."),
    "mc_domcredit": ("Domestic credit", "KSh bn", 0, "Government + private + other public."),
    "mc_gov": ("Credit to government (net)", "KSh bn", 0, "Net claims on government."),
    "mc_ops": ("Credit to other public sector", "KSh bn", 0, "Reported to May 2025."),
    "mc_ofc": ("Credit to other financial corporations", "KSh bn", 0, "Reported from Jun 2025."),
    "mc_county": ("Credit to county governments", "KSh bn", 1, "Reported from Jun 2025."),
    "mc_pnfs": ("Credit to public non-financial sector", "KSh bn", 1, "Reported from Jun 2025."),
    "mc_otherassets": ("Other assets (net)", "KSh bn", 0, "Residual item."),
    "mc_bankres": ("Bank reserves at CBK", "KSh bn", 0, "Memorandum item."),
    "mc_liquidity": ("Overall liquidity (L)", "KSh bn", 0, "Reported to May 2025."),
    "mc_nonbank_sec": ("Non-bank holdings of govt securities", "KSh bn", 0, "Reported to May 2025."),
})
_gd = "Quarterly value added, at constant prices as published."
_add(G_GDPA, "GDP", _Q, {
    "gdpa_sa": ("GDP (seasonally adjusted)", "KSh bn", 0, "Seasonally adjusted GDP."),
    "gdpa_basic": ("All industries (basic prices)", "KSh bn", 0, _gd),
    "gdpa_agri": ("Agriculture", "KSh bn", 0, _gd), "gdpa_mining": ("Mining & quarrying", "KSh bn", 1, _gd),
    "gdpa_manuf": ("Manufacturing", "KSh bn", 0, _gd), "gdpa_elec": ("Electricity & water supply", "KSh bn", 1, _gd),
    "gdpa_constr": ("Construction", "KSh bn", 0, _gd), "gdpa_trade": ("Wholesale & retail trade", "KSh bn", 0, _gd),
    "gdpa_hotels": ("Accommodation & restaurants", "KSh bn", 1, _gd), "gdpa_transport": ("Transport & storage", "KSh bn", 0, _gd),
    "gdpa_ict": ("Information & communication", "KSh bn", 1, _gd), "gdpa_fin": ("Financial & insurance", "KSh bn", 0, _gd),
    "gdpa_public": ("Public administration", "KSh bn", 0, _gd), "gdpa_prof": ("Professional & support services", "KSh bn", 1, _gd),
    "gdpa_realestate": ("Real estate", "KSh bn", 0, _gd), "gdpa_educ": ("Education", "KSh bn", 0, _gd),
    "gdpa_health": ("Health", "KSh bn", 1, _gd), "gdpa_other": ("Other services", "KSh bn", 1, _gd),
    "gdpa_fisim": ("FISIM (adjustment)", "KSh bn", 1, _gd), "gdpa_taxes": ("Taxes on products", "KSh bn", 0, _gd),
})
_rs = "Real_Sector _indicators"
_add(G_RS, _rs, _M, {
    "rs_tea": ("Tea production", "tonnes", 0, "Monthly production."), "rs_coffee": ("Coffee sales", "tonnes", 0, "Monthly sales."),
    "rs_cane": ("Cane deliveries", "'000 t", 0, "Monthly deliveries."), "rs_milk": ("Milk intake (formal)", "m litres", 0, "Monthly intake."),
    "rs_sugar": ("Sugar production", "tonnes", 0, "Monthly production."),
    "rs_hort_t": ("Horticulture exports (volume)", "tonnes", 0, "Total horticulture export volume."),
    "rs_veg_t": ("Fresh vegetables exports (volume)", "tonnes", 0, "Volume."), "rs_fruit_t": ("Fruit & nut exports (volume)", "tonnes", 0, "Volume."),
    "rs_flower_t": ("Cut-flower exports (volume)", "tonnes", 0, "Volume."),
    "rs_hort_v": ("Horticulture exports (value)", "KSh mn", 0, "Total horticulture export value."),
    "rs_veg_v": ("Fresh vegetables exports (value)", "KSh mn", 0, "Value."), "rs_fruit_v": ("Fruit & nut exports (value)", "KSh mn", 0, "Value."),
    "rs_flower_v": ("Cut-flower exports (value)", "KSh mn", 0, "Value."),
    "rs_softdrinks": ("Soft drinks production", "'000 litres", 0, "Monthly production."),
    "rs_sheets": ("Galvanised sheets production", "tonnes", 0, "Monthly production."),
    "rs_cement_prod": ("Cement production", "tonnes", 0, "Monthly production."),
    "rs_cement_cons": ("Cement consumption", "tonnes", 0, "Monthly consumption."),
    "rs_vehicles": ("Assembled vehicles", "units", 0, "Monthly production."),
    "rs_elec_gen": ("Electricity generation", "m kWh", 0, "Total generation."),
    "rs_hydro": ("Generation · hydro", "m kWh", 0, "Monthly."), "rs_geo": ("Generation · geothermal", "m kWh", 0, "Monthly."),
    "rs_thermal": ("Generation · thermal", "m kWh", 0, "Monthly."), "rs_wind": ("Generation · wind", "m kWh", 0, "Monthly."),
    "rs_solar": ("Generation · solar", "m kWh", 0, "Monthly."), "rs_cogen": ("Generation · co-generation", "m kWh", 0, "Monthly."),
    "rs_elec_cons": ("Electricity consumption", "m kWh", 0, "Monthly."),
    "rs_visitors": ("Visitor arrivals (total)", "persons", 0, "JKIA + MIA + other borders."),
    "rs_jkia": ("Visitor arrivals · JKIA", "persons", 0, "Monthly."), "rs_mia": ("Visitor arrivals · MIA", "persons", 0, "Monthly."),
    "rs_borders": ("Visitor arrivals · other borders", "persons", 0, "Reported from Nov 2024."),
    "rs_crude": ("Murban crude oil", "US$/bbl", 1, "Monthly average."), "rs_premium": ("Pump price · premium petrol", "KSh/l", 1, "Monthly."),
    "rs_diesel": ("Pump price · diesel", "KSh/l", 1, "Monthly."), "rs_kerosene": ("Pump price · kerosene", "KSh/l", 1, "Monthly."),
    "rs_lpg": ("LPG (13 kg cylinder)", "KSh", 0, "Monthly."), "rs_charcoal": ("Charcoal (4 kg tin)", "KSh", 0, "Monthly."),
})
CATALOG["si_overall"] = CATALOG["si_overall"][:5] + (_M, "Headline inflation as shown in the sector-inflation sheet.")

# Derived / helper series that need display metadata but are not in the explorer list
HELPERS = {
    "fxvol_usd": ("USD/KES monthly move", "%", 2), "fxvol_eur": ("EUR/KES monthly move", "%", 2),
    "fxvol_gbp": ("GBP/KES monthly move", "%", 2), "fxvol_zar": ("ZAR/KES monthly move", "%", 2),
    "fxvol_ugx": ("UGX/KSh monthly move", "%", 2), "fxvol_tzs": ("TZS/KSh monthly move", "%", 2),
    "rem_ma12": ("12-month average inflow", "USD M", 0), "rem_unalloc": ("Remittances · unallocated", "USD M", 0),
    "debt_other_dom": ("Other domestic debt", "KSh tn", 2),
    "m2_m1": ("M2 − M1 (time & savings)", "KSh bn", 0), "m3_m2": ("M3 − M2 (FX deposits)", "KSh bn", 0),
}
for _o, _n in dict(uk="UK", usa="USA", deu="Germany", ita="Italy", are="UAE", sau="Saudi Arabia",
                   fra="France", ind="India", zaf="South Africa", jpn="Japan", oth="Others").items():
    HELPERS[f"imp_{_o}"] = (f"Imports from {_n}", "KSh bn", 1)
    HELPERS[f"impttm_{_o}"] = (f"Imports from {_n} (12-month)", "KSh bn", 0)
HELPERS["imp_tot"] = ("Direct imports (total)", "KSh bn", 1)

# Explorer quick views
PRESETS = [
    dict(id="p1", label="Inflation & the policy rate", series=["infl_12m", "cbr"], mode="overlay"),
    dict(id="p2", label="The shilling", series=["fx_usd", "fx_eur", "fx_gbp"], mode="indexed"),
    dict(id="p3", label="Debt build-up", series=["debt_domestic", "debt_external"], mode="overlay"),
    dict(id="p4", label="Remittances", series=["rem_ttm"], mode="overlay"),
    dict(id="p5", label="Mobile-money boom", series=["mm_accounts", "mm_value"], mode="overlay"),
    dict(id="p6", label="Equities", series=["nse20", "nse25", "nasi"], mode="indexed"),
]
