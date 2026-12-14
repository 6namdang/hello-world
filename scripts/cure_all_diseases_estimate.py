#!/usr/bin/env python3
"""Back-of-the-envelope: what would it take to cure all diseases?

Every numeric default below is either sourced (see SOURCES) or marked ASSUMPTION in
SOURCES. Run: python3 scripts/cure_all_diseases_estimate.py

Outputs baseline estimates and a sensitivity table for AI/automation levers.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Iterable

# ---------------------------------------------------------------------------
# Inputs (edit here). Values marked # ASSUMPTION are not from cited literature.
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class Inputs:
    # Disease inventory
    n_rare_diseases: int = 10_000  # FDA order-of-magnitude count
    n_major_common_diseases: int = 250  # ASSUMPTION: distinct high-burden conditions
    # Share of catalog with an FDA-approved disease-modifying or curative therapy
    frac_rare_with_approved_therapy: float = 0.05  # ~5% of rare diseases (FDA 40y orphan study)
    frac_common_with_approved_therapy: float = 0.40  # ASSUMPTION: common diseases better served

    # Drug development economics (per new approved drug, US-centric)
    cost_capitalized_per_approval_usd: float = 879.3e6  # 2018 USD, failures + capital included
    cost_low_usd: float = 515.8e6  # expected cost, failures only (same study)
    cost_high_usd: float = 2.6e9  # PhRMA / Tufts industry figure, 2013 USD context

    composite_success_phase1_to_approval: float = 0.07  # IQVIA 2024 end-to-end program success
    years_discovery_to_approval: float = 10.5  # mid of PhRMA 10+ years and Innovation.org 10–15

    # Global R&D throughput
    annual_global_pharma_rd_usd: float = 288e9  # Evaluate Pharma via BioSpace preview 2024
    novel_active_substances_per_year: int = 65  # IQVIA 2024 global NAS launches

    # Optional: US public biomedical spend (not all is drug development)
    us_nih_program_level_usd: float = 47.311e9  # CRS FY2024 enacted

    # ASSUMPTION for converting money into researcher-years at fully loaded cost
    fully_loaded_cost_per_researcher_year_usd: float = 350_000  # ASSUMPTION


SOURCES: dict[str, str] = {
    "n_rare_diseases": "FDA: 10,000+ rare diseases — https://www.fda.gov/patients/rare-diseases-fda",
    "n_rare_orphanet": "Orphanet July 2025: 6,527 disorder-level rare diseases — https://pmc.ncbi.nlm.nih.gov/articles/PMC13392525/",
    "frac_rare_with_approved_therapy": "Fermaglich & Miller 2023: ~5% of rare diseases with ≥1 FDA-approved orphan drug — https://pmc.ncbi.nlm.nih.gov/articles/PMC10290406/",
    "cost_capitalized_per_approval_usd": "Sertkaya et al. 2024 expected capitalized cost $879.3M (2018$) — https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2820562",
    "cost_high_usd": "PhRMA: ~$2.6B average development cost — https://phrma.org/policy-issues/research-development/clinical-trials",
    "composite_success": "IQVIA Institute 2025: 7% composite Phase I→approval in 2024 — https://www.iqvia.com/newsroom/2025/04/stabilization-and-improvement-seen-in-multiple-key-biopharma",
    "years": "PhRMA ≥10 years; Innovation.org 10–15 years — https://phrma.org/... and https://www.innovation.org/drug-development/",
    "annual_global_pharma_rd_usd": "Evaluate Pharma ~$288B global pharma R&D 2024 — https://www.biospace.com/business/undeterred-by-political-economic-headwinds-pharma-ups-r-d-investment-in-2024-and-beyond",
    "nas_per_year": "IQVIA Institute 2025: 65 NAS launched globally in 2024 — same IQVIA report/newsroom",
    "us_nih": "CRS NIH funding FY2024 $47.311B — https://www.congress.gov/crs-product/R43341",
    "n_major_common_diseases": "ASSUMPTION — see blog post (not a published disease tally)",
    "frac_common_with_approved_therapy": "ASSUMPTION — qualitative; no single authoritative fraction",
    "fully_loaded_cost_per_researcher_year_usd": "ASSUMPTION — order-of-magnitude for FTE conversion",
}


@dataclass(frozen=True)
class Results:
    n_catalog: int
    n_without_therapy: int
    programs_per_approval: float
    total_capitalized_cost_usd: float
    calendar_years_at_rd_pace: float
    calendar_years_at_nas_pace: float
    researcher_years: float
    sequential_discovery_years: float


def compute(
    inp: Inputs,
    *,
    baseline_success: float | None = None,
) -> Results:
    """If baseline_success is set, scale capitalized cost with success rate.

    Sertkaya-style capitalized costs embed trial failure at a historic aggregate
    success rate. Holding other levers fixed, expected spend scales roughly with
    1 / P(success).
    """
    n_catalog = inp.n_rare_diseases + inp.n_major_common_diseases
    n_treated = (
        inp.n_rare_diseases * inp.frac_rare_with_approved_therapy
        + inp.n_major_common_diseases * inp.frac_common_with_approved_therapy
    )
    n_without = int(round(n_catalog - n_treated))

    programs_per = 1.0 / inp.composite_success_phase1_to_approval
    cost_per = inp.cost_capitalized_per_approval_usd
    if baseline_success and inp.composite_success_phase1_to_approval > 0:
        cost_per *= baseline_success / inp.composite_success_phase1_to_approval
    total_cost = n_without * cost_per

    years_rd = total_cost / inp.annual_global_pharma_rd_usd
    years_nas = n_without / inp.novel_active_substances_per_year
    researcher_years = total_cost / inp.fully_loaded_cost_per_researcher_year_usd
    sequential_years = n_without * inp.years_discovery_to_approval

    return Results(
        n_catalog=n_catalog,
        n_without_therapy=n_without,
        programs_per_approval=programs_per,
        total_capitalized_cost_usd=total_cost,
        calendar_years_at_rd_pace=years_rd,
        calendar_years_at_nas_pace=years_nas,
        researcher_years=researcher_years,
        sequential_discovery_years=sequential_years,
    )


def billions(x: float) -> str:
    return f"${x / 1e9:,.1f}B"


def trillions(x: float) -> str:
    return f"${x / 1e12:,.2f}T"


def human_int(x: float) -> str:
    return f"{x:,.0f}"


def sensitivity_rows(inp: Inputs) -> Iterable[tuple[str, float, float, float, Results]]:
    """Rows: label, cost_mult, success_mult, time_mult, results."""
    scenarios = [
        ("Status quo", 1.0, 1.0, 1.0),
        ("AI: 2× success only", 1.0, 2.0, 1.0),
        ("AI: ½ cost only", 0.5, 1.0, 1.0),
        ("AI: ½ calendar time only", 1.0, 1.0, 0.5),
        ("AI: 2× success, ½ cost, ½ time", 0.5, 2.0, 0.5),
        ("Optimistic AI (3× success, ¼ cost, ⅓ time)", 0.25, 3.0, 1 / 3),
    ]
    for label, cost_m, succ_m, time_m in scenarios:
        eff_success = min(0.95, inp.composite_success_phase1_to_approval * succ_m)
        adj = Inputs(
            n_rare_diseases=inp.n_rare_diseases,
            n_major_common_diseases=inp.n_major_common_diseases,
            frac_rare_with_approved_therapy=inp.frac_rare_with_approved_therapy,
            frac_common_with_approved_therapy=inp.frac_common_with_approved_therapy,
            cost_capitalized_per_approval_usd=inp.cost_capitalized_per_approval_usd * cost_m,
            cost_low_usd=inp.cost_low_usd * cost_m,
            cost_high_usd=inp.cost_high_usd * cost_m,
            composite_success_phase1_to_approval=eff_success,
            years_discovery_to_approval=inp.years_discovery_to_approval * time_m,
            annual_global_pharma_rd_usd=inp.annual_global_pharma_rd_usd,
            novel_active_substances_per_year=inp.novel_active_substances_per_year,
            us_nih_program_level_usd=inp.us_nih_program_level_usd,
            fully_loaded_cost_per_researcher_year_usd=inp.fully_loaded_cost_per_researcher_year_usd,
        )
        yield label, cost_m, succ_m, time_m, compute(
            adj, baseline_success=inp.composite_success_phase1_to_approval
        )


def main() -> None:
    inp = Inputs()
    base = compute(inp)

    print("What would it take to cure all diseases? — model output\n")
    print("=== Baseline inputs ===")
    print(f"  Rare diseases in catalog:              {inp.n_rare_diseases:,}")
    print(f"  Major common diseases (ASSUMPTION):      {inp.n_major_common_diseases:,}")
    print(f"  Rare w/ approved therapy:                {inp.frac_rare_with_approved_therapy:.0%}")
    print(f"  Common w/ approved therapy (ASSUMPTION): {inp.frac_common_with_approved_therapy:.0%}")
    print(f"  Capitalized cost / approval:             {billions(inp.cost_capitalized_per_approval_usd)}")
    print(f"  Composite success Phase I→approval:      {inp.composite_success_phase1_to_approval:.0%}")
    print(f"  Years discovery→approval (mid estimate): {inp.years_discovery_to_approval:.1f}")
    print(f"  Global pharma R&D / year:                {billions(inp.annual_global_pharma_rd_usd)}")
    print(f"  Novel active substances / year (2024):   {inp.novel_active_substances_per_year}")
    print()

    print("=== Headline estimates (baseline) ===")
    print(f"  Disease entities in catalog:             {base.n_catalog:,}")
    print(f"  Entities still missing adequate therapy:   {base.n_without_therapy:,}")
    print(f"  Phase I programs needed per approval:      ~{base.programs_per_approval:.1f}")
    print(f"  Total capitalized R&D (1:1 disease:drug):  {trillions(base.total_capitalized_cost_usd)}")
    print(
        f"  Calendar years if all global pharma R&D were reallocated "
        f"at today's efficiency: ~{base.calendar_years_at_rd_pace:.0f}"
    )
    print(
        f"  Calendar years at 2024 global approval throughput "
        f"({inp.novel_active_substances_per_year} NAS/yr, 1 drug per entity): "
        f"~{base.calendar_years_at_nas_pace:.0f}"
    )
    print(
        f"  Researcher-years (ASSUMPTION ${inp.fully_loaded_cost_per_researcher_year_usd:,.0f}/yr): "
        f"{human_int(base.researcher_years)}"
    )
    print(
        f"  Purely serial discovery clock (no parallelism): "
        f"~{human_int(base.sequential_discovery_years)} years"
    )
    print()

    # Cost range using low/high per-drug figures
    low_total = base.n_without_therapy * inp.cost_low_usd
    high_total = base.n_without_therapy * inp.cost_high_usd
    print("=== Cost range (same entity count, different $/drug studies) ===")
    print(f"  Sertkaya expected (failures, no capital): {trillions(low_total)}")
    print(f"  Sertkaya capitalized (baseline):            {trillions(base.total_capitalized_cost_usd)}")
    print(f"  PhRMA / Tufts-style $2.6B:                  {trillions(high_total)}")
    print()

    print("=== Sensitivity (AI / automation levers) ===")
    header = (
        f"{'Scenario':<42} {'Total cost':>12} {'Yrs@R&D$':>10} {'Yrs@NAS':>10} {'Res-Yrs':>14}"
    )
    print(header)
    print("-" * len(header))
    for label, _, _, _, res in sensitivity_rows(inp):
        print(
            f"{label:<42} {trillions(res.total_capitalized_cost_usd):>12} "
            f"{res.calendar_years_at_rd_pace:>10.0f} {res.calendar_years_at_nas_pace:>10.0f} "
            f"{human_int(res.researcher_years):>14}"
        )
    print()
    print("=== Source keys (see SOURCES in script) ===")
    for key in (
        "n_rare_diseases",
        "frac_rare_with_approved_therapy",
        "cost_capitalized_per_approval_usd",
        "composite_success",
        "annual_global_pharma_rd_usd",
        "nas_per_year",
    ):
        print(f"  {key}: {SOURCES[key]}")


if __name__ == "__main__":
    main()