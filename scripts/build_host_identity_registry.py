#!/usr/bin/env python3
"""Build canonical Host Context identities without mutating legacy artifacts.

Historical QC and mapping artifacts keep their original internal host IDs.  This
registry is the single compatibility layer consumed by the 2026.09.1 staging
schema and current comparison/display reports.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
FREEZE = ROOT / "host_model_freeze_202609.json"
OUT_JSON = ROOT / "host_identity_registry_202609.json"
OUT_TSV = ROOT / "host_identity_registry_202609.tsv"
OUT_MD = ROOT / "HOST_IDENTITY_REGISTRY_202609.md"


OVERRIDES = {
    "aniger_consensus": {
        "host_id": "aniger_atcc1015",
        "scientific_name": "Aspergillus niger",
        "strain": "ATCC 1015",
        "identity_scope": "STRAIN",
        "model_scope": "STRAIN_SPECIFIC",
        "identity_status": "PASS_CANONICAL_STRAIN_IDENTITY",
        "aliases": [
            "aniger_consensus",
            "aspergillus_niger_atcc1015",
            "A. niger ATCC 1015",
        ],
        "related_strains": [],
        "identity_evidence": [
            {
                "type": "PRIMARY_PAPER_SUPPLEMENT",
                "id": "PMID:30275963",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/",
                "note": "Additional file 2 is explicitly the ATCC 1015 SBML; the consensus and CBS 513.88 files are separate releases.",
            }
        ],
    },
    "kphaffii_pichia_pastoris": {
        "host_id": "kphaffii_x33",
        "scientific_name": "Komagataella phaffii",
        "strain": "X-33",
        "identity_scope": "STRAIN_CONTEXT",
        "model_scope": "SPECIES_CONSENSUS_VALIDATED_ON_X33",
        "identity_status": "PASS_WITH_MODEL_SCOPE_WARNING",
        "aliases": [
            "kphaffii_pichia_pastoris",
            "pichia_pastoris_x33",
            "komagataella_phaffii_x33",
            "Pichia pastoris X-33",
        ],
        "related_strains": [
            {
                "strain": "GS115",
                "relation": "PARENT_OF_X33_NOT_ALIAS",
                "note": "X-33 is a revertant of GS115; the two strain names must not be collapsed into one alias.",
            }
        ],
        "identity_evidence": [
            {
                "type": "MODEL_VALIDATION_PAPER",
                "id": "DOI:10.1111/1751-7915.12871",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5743807/",
                "note": "iMT1026v3 is a species-consensus model; its glycerol and methanol validation cultures used wild-type X-33.",
            },
            {
                "type": "STRAIN_RELATION_PAPER",
                "id": "DOI:10.1002/bit.27209",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7003935/",
                "note": "X-33 and GS115 are related but distinct K. phaffii strains.",
            },
        ],
    },
}


def main() -> None:
    freeze = json.loads(FREEZE.read_text(encoding="utf-8"))
    rows = []
    for source in freeze["hosts"]:
        internal_id = source["host_id"]
        default = {
            "host_id": internal_id,
            "scientific_name": source["host"],
            "strain": source["strain"],
            "identity_scope": "STRAIN_OR_DECLARED_MODEL_SCOPE",
            "model_scope": "AS_DECLARED_IN_FREEZE",
            "identity_status": "LOCKED_EXISTING_IDENTITY",
            "aliases": [],
            "related_strains": [],
            "identity_evidence": [],
        }
        default.update(OVERRIDES.get(internal_id, {}))
        rows.append({
            "ordinal": source["ordinal"],
            "internal_source_host_id": internal_id,
            **default,
        })

    if len(rows) != 30 or len({row["host_id"] for row in rows}) != 30:
        raise RuntimeError("canonical identity registry must contain 30 unique hosts")
    payload = {
        "schema_version": "reactenzdb-host-identity-registry-v1",
        "as_of_date": "2026-09-15",
        "release_target": "2026.09.1",
        "database_writes": "NONE",
        "compatibility_policy": "canonical host_id is used by new staging data; internal_source_host_id and aliases preserve historical artifact lookup",
        "rows": rows,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    fields = [
        "ordinal", "host_id", "internal_source_host_id", "scientific_name",
        "strain", "identity_scope", "model_scope", "identity_status",
        "aliases", "related_strains", "identity_evidence",
    ]
    with OUT_TSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, delimiter="\t")
        writer.writeheader()
        for row in rows:
            writer.writerow({
                **row,
                "aliases": json.dumps(row["aliases"], ensure_ascii=False),
                "related_strains": json.dumps(row["related_strains"], ensure_ascii=False),
                "identity_evidence": json.dumps(row["identity_evidence"], ensure_ascii=False),
            })

    special = [row for row in rows if row["internal_source_host_id"] != row["host_id"]]
    table = "\n".join(
        f"| `{row['host_id']}` | `{row['internal_source_host_id']}` | {row['scientific_name']} | {row['strain']} | {row['model_scope']} | {row['identity_status']} |"
        for row in special
    )
    OUT_MD.write_text(f"""# ReactEnzDB Host Identity Registry（2026.09.1）

> 数据库写入：`NONE`。旧 QC/mapping artifact 不重命名；新 staging schema 只使用 canonical `host_id`。

| canonical host_id | historical internal ID | Organism | Strain context | Model scope | Status |
|---|---|---|---|---|---|
{table}

## 关键边界

- `aniger_consensus` 不是当前模型 release 的正式身份；该文件是 ATCC 1015 strain-specific SBML，canonical ID 固定为 `aniger_atcc1015`。
- iMT1026v3 是 species-consensus model，论文用于 glycerol/methanol 验证的是 X-33，不是 GS115。canonical host context 因此固定为 `kphaffii_x33`。
- GS115 是 X-33 的亲本关系记录，不是 X-33 的 alias；不能静默互换。
""", encoding="utf-8")
    print(json.dumps({"identities": len(rows), "canonical_renames": len(special), "database_writes": "NONE"}, ensure_ascii=False))


if __name__ == "__main__":
    main()
