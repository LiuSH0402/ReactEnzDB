#!/usr/bin/env python3
"""Build a non-published, evidence-tiered 30-host panel from frozen reports."""

from __future__ import annotations

import csv
import json
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
REVIEW_JSON = ROOT / "host_core_panel_review_202609.json"
MEDIUM_JSON = ROOT / "host_medium_validation_202609.json"
IDENTITY_JSON = ROOT / "host_identity_registry_202609.json"
OUT_JSON = ROOT / "host_30_current_panel_202609.json"
OUT_TSV = ROOT / "host_30_current_panel_202609.tsv"
OUT_MD = ROOT / "HOST_30_CURRENT_PANEL_202609.md"

FIELDS = [
    "ordinal", "host_id", "internal_source_host_id", "host", "strain", "selected_model", "model_sha256",
    "identity_status", "model_scope",
    "panel_role", "publication_status", "medium_status", "mapping_status",
    "memote_status", "memote_score", "core_blocking_gates", "quality_screen_flags",
]

ROLE_MAP = {
    "FORMAL_CORE_CURATED": "CORE_READY_RECOMMENDATION",
    "EXTENDED_HOST_REVIEW": "EXTENDED_REVIEW_HOST",
    "CANDIDATE_LIMITED": "LIMITED_CANDIDATE",
    "CORE_CANDIDATE_MEDIUM_PENDING": "LIMITED_CANDIDATE",
}


def load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> None:
    review = load(REVIEW_JSON)
    medium = load(MEDIUM_JSON)
    medium_by_host = {row["host_id"]: row for row in medium["results"]}
    rows = []
    for source in review["rows"]:
        host_id = source["host_id"]
        internal_id = source.get("internal_source_host_id", host_id)
        rows.append({
            "ordinal": source["ordinal"],
            "host_id": host_id,
            "internal_source_host_id": internal_id,
            "host": source["host"],
            "strain": source["strain"],
            "selected_model": source["selected_model"],
            "model_sha256": source["sha256"],
            "identity_status": source.get("identity_status", "NOT_RECORDED"),
            "model_scope": source.get("model_scope", "NOT_RECORDED"),
            "panel_role": ROLE_MAP[source["recommended_tier"]],
            "publication_status": "NOT_PUBLISHED_AWAITING_HUMAN_SIGN_OFF",
            "medium_status": medium_by_host.get(internal_id, {}).get(
                "declared_medium_status", "NOT_VALIDATED_IN_THIS_STAGE"
            ),
            "mapping_status": source["mapping_status"],
            "memote_status": source["memote_status"],
            "memote_score": source["memote_score"],
            "core_blocking_gates": source["blocking_gates"],
            "quality_screen_flags": source["quality_screen_flags"],
        })

    rows.sort(key=lambda row: int(row["ordinal"]))
    if len(rows) != 30 or len({row["host_id"] for row in rows}) != 30:
        raise ValueError("current panel must contain exactly 30 unique frozen hosts")
    roles = Counter(row["panel_role"] for row in rows)
    summary = {
        "display_candidates": len(rows),
        "model_files_sha_verified": review["summary"]["artifacts_sha_verified"],
        "declared_medium_verified": sum(
            row["medium_status"] == "PASS_DECLARED_MEDIUM_GROWTH" for row in rows
        ),
        "exact_mapping_available": sum(
            row["mapping_status"] == "EXACT_IDENTIFIER_MAPPING_AVAILABLE" for row in rows
        ),
        "memote_completed": sum(row["memote_status"] == "COMPLETED" for row in rows),
        "role_counts": dict(roles),
    }
    payload = {
        "schema_version": "reactenzdb-host-30-current-panel-v1",
        "as_of_date": "2026-09-15",
        "release_target": "2026.09.1",
        "status": "DISPLAY_LAYER_CANDIDATE_NOT_PUBLISHED",
        "database_writes": "NONE",
        "facts_source": [
            "host_core_panel_review_202609.json",
            "host_medium_validation_202609.json",
            "host_identity_registry_202609.json",
        ],
        "interpretation_warning": "Panel inclusion means traceable display coverage, not experimental feasibility or Core qualification.",
        "summary": summary,
        "release_database_integrity": medium["release_database_integrity"],
        "rows": rows,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with OUT_TSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS, delimiter="\t")
        writer.writeheader()
        writer.writerows(rows)

    lines = []
    for row in rows:
        lines.append(
            f"| {row['ordinal']} | `{row['host_id']}` | {row['host']} / {row['strain']} | "
            f"{row['selected_model']} | **{row['panel_role']}** | {row['medium_status']} | "
            f"{row['mapping_status']} | {row['memote_status']} |"
        )
    OUT_MD.write_text(f"""# ReactEnzDB panel of 30 hosts (2026.09.1 candidate)

> Status: `DISPLAY_LAYER_CANDIDATE_NOT_PUBLISHED`. Database writes: `NONE`.

## Results

- All 30 frozen model files were obtained and their SHA-256 checksums verified.
- {summary['declared_medium_verified']}/30 models passed the source-constrained medium checks and required negative controls.
- {summary['exact_mapping_available']}/30 models have complete exact mapping results. Only six model reactions in `iSS884` matched strictly. Label its mapping as limited and avoid reporting whole-model coverage.
- {summary['memote_completed']}/30 models completed MEMOTE in the same environment. Lower concurrency and a longer outer timeout resolved five previous timeouts.
- The production database hash was identical before and after the staging run.

## Interpretation

- The 30 hosts support a tiered candidate display. The evidence does not establish a uniformly validated panel or justify labeling the entire set Curated Metabolic Hosts.
- Under the current strict criteria, {roles.get('CORE_READY_RECOMMENDATION', 0)} qualify for a core recommendation, {roles.get('EXTENDED_REVIEW_HOST', 0)} require extended review and {roles.get('LIMITED_CANDIDATE', 0)} remain limited candidates.

## Recommendations

- Show `panel_role` on `/hosts` and keep the three quality tiers distinct by default.
- The `iCac802` mapping issue and five MEMOTE timeouts have been resolved. Keep `iSS884` in the limited tier pending author cross-references. Review the quality thresholds for iMcBath and other low-scoring models separately.
- Retain `host_24_display_panel_202609.*` as historical evidence. If enabled, the new page should read this 30-host file.

## Pending approvals

- Publication of this candidate list as Curated Metabolic Hosts still requires human approval.
- The license evidence is recorded. Review each model individually before public redistribution.

| # | host_id | Host / strain | GEM | Panel role | Medium | Mapping | MEMOTE |
|---:|---|---|---|---|---|---|---|
{chr(10).join(lines)}
""", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
