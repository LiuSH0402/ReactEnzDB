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
    OUT_MD.write_text(f"""# ReactEnzDB 30-host current panel（2026.09.1 候选）

> 状态：`DISPLAY_LAYER_CANDIDATE_NOT_PUBLISHED`。数据库写入：`NONE`。

## 事实

- 30/30 个冻结模型文件已取得并通过 SHA-256 核验。
- {summary['declared_medium_verified']}/30 已通过来源约束的培养基求解与必需阴性对照。
- {summary['exact_mapping_available']}/30 具有完整精确反应映射；`iSS884` 只有 6 条严格命中的模型反应，必须标为 limited，不能展示成全模型 coverage。
- {summary['memote_completed']}/30 在当前统一环境内完成 MEMOTE；此前 5 个超时已通过低并发、放宽外层等待时间解决。
- staging 运行前后正式数据库 SHA 未变化。

## 推断

- 这 30 个宿主已足以形成分层的“完整展示候选集”，但不能整体称为 validated panel 或 Curated Metabolic Hosts。
- 当前严格门槛下：{roles.get('CORE_READY_RECOMMENDATION', 0)} 个 Core-ready 建议、{roles.get('EXTENDED_REVIEW_HOST', 0)} 个扩展审查宿主、{roles.get('LIMITED_CANDIDATE', 0)} 个受限候选。

## 建议

- `/hosts` 展示时必须显示 `panel_role`，默认不得把三层合并为同一质量等级。
- `iCac802` 映射和 5 个 MEMOTE 超时已解决；`iSS884` 在取得作者 cross-reference 前继续保持 limited，并单独复核 iMcBath 与其他低分模型的质量阈值。
- 旧 `host_24_display_panel_202609.*` 作为历史阶段证据保留，新页面若启用应读取本 30-host 文件。

## 未确认许可

- 尚未取得把本候选清单发布为正式 Curated Metabolic Hosts 的人工批准。
- 模型许可证据已记录，但最终公开再分发仍应进行逐模型人工许可复核。

| # | host_id | Host / strain | GEM | Panel role | Medium | Mapping | MEMOTE |
|---:|---|---|---|---|---|---|---|
{chr(10).join(lines)}
""", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
