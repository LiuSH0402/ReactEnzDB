#!/usr/bin/env python3
"""Build the public registry for third-party retrosynthesis tools and resources."""

from __future__ import annotations

import os
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = Path(os.environ.get("RETROSYNTHESIS_DATA_ROOT", ROOT / "inputs" / "tools"))
RELEASE_DIR = ROOT / "web_release"


def project_dir(prefix: str, nested: str | None = None) -> Path:
    matches = sorted(path for path in DATA_ROOT.glob(f"{prefix}*") if path.is_dir())
    if not matches:
        return DATA_ROOT / prefix
    return matches[0] / nested if nested else matches[0]


def file_record(path: Path, public_name: str) -> dict[str, object]:
    if not path.is_file():
        return {"file": public_name, "available_in_local_audit": False}
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return {
        "file": public_name,
        "available_in_local_audit": True,
        "size_bytes": path.stat().st_size,
        "sha256": digest.hexdigest(),
        "redistributed_by_reactenzdb": False,
    }


def registry() -> dict[str, object]:
    gse_checkpoint = project_dir("GSETRetro-main", "GSETRetro-main") / "GSETransformer" / "experiments" / "biochem_npl_20xaug" / "model_best_acc_step_355000_avg.pt"
    read_checkpoint = project_dir("READRetro-main") / "g2s" / "saved_models" / "biochem.pt"
    prediction_index = ROOT / "nextjs_site/Nicktio-nextjs-pro-main/package/scripts/data/biog2g-predictions.json"
    biog2g = json.loads(prediction_index.read_text(encoding="utf-8"))["registry"]
    return {
        "registry_version": "1.0",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "release_version": "1.0",
        "policy": {
            "prediction_is_not_evidence": True,
            "score_policy": "Scores and ranks are model-specific and are not calibrated probabilities or comparable across tools.",
            "mapping_policy": "ReactEnzDB assigns enzyme candidates only after a separate exact or explicitly labelled contextual reaction match.",
            "redistribution_policy": "Third-party code and model weights are not included in ReactEnzDB downloads unless their redistribution terms are independently verified.",
            "taxonomy": {
                "indexed_single_step_predictor": "Single-step precursors obtained from verified runs on supported metabolites.",
                "indexed_pathway_search": "Candidate pathways precomputed with MetQuest from a versioned metabolic network.",
                "live_single_step_predictor": "A local CPU adapter executes one upstream single-step model component.",
                "rule_and_activity_resource": "Source-attributed rules or activity records are browsable/downloadable; no upstream planner is executed.",
                "case_study_subnetwork_resource": "Published pathway/subnetwork outputs are browsable/downloadable; no optimization job is executed.",
            },
        },
        "tools": [
            {
                "tool_id": "gsetretro",
                "name": "GSETRetro",
                "capability_class": "live_single_step_predictor",
                "reactenzdb_status": "local_cpu_adapter_verified",
                "reactenzdb_scope": "GSETRetro uses the GSETransformer model to predict single-step precursors for a target molecule.",
                "input": "One target molecule as SMILES.",
                "output": "Ranked precursor SMILES proposed by the upstream single-step model.",
                "upstream_repository": "https://github.com/momozhangcn/GSETRetro",
                "upstream_head_observed": "5bcc0be90dd3ab7c2177c8873db96abdc34395d8",
                "source_snapshot_note": "The local source is an archive without Git metadata; equivalence to the observed upstream HEAD is not claimed.",
                "paper": {
                    "citation": "Cong S, Zhang M, Song Y, et al. Graph-sequence enhanced transformer for template-free prediction of natural product biosynthesis. Patterns. 2025;6:101259.",
                    "doi": "10.1016/j.patter.2025.101259",
                },
                "software_archive": "https://doi.org/10.5281/zenodo.15023160",
                "code_license": {"status": "verified", "spdx": "MIT", "source": "upstream LICENSE"},
                "model_weights_license": {"status": "not_separately_stated", "deployment_action": "confirm upstream model-weight terms before public service deployment"},
                "checkpoint": file_record(gse_checkpoint, "model_best_acc_step_355000_avg.pt"),
                "enzyme_mapping": "Not emitted by the deployed adapter. ReactEnzDB performs a separate reaction match after prediction.",
            },
            {
                "tool_id": "readretro",
                "name": "READRetro",
                "capability_class": "live_single_step_predictor",
                "reactenzdb_status": "local_cpu_adapter_verified",
                "reactenzdb_scope": "Runs only the Graph2SMILES biochemical checkpoint. The full dual-view ensemble, retrievers, and multi-step Retro* workflow are not exposed.",
                "input": "One target molecule as SMILES.",
                "output": "Ranked precursor SMILES proposed by the Graph2SMILES component.",
                "upstream_repository": "https://github.com/SeulLee05/READRetro",
                "upstream_head_observed": "4a5b77c886cb4feb788d97aaa4c1b003b0c388b0",
                "source_snapshot_note": "The local source is an archive without Git metadata; equivalence to the observed upstream HEAD is not claimed.",
                "paper": {
                    "citation": "Kim T, Lee S, Kwak Y, et al. READRetro: natural product biosynthesis predicting with retrieval-augmented dual-view retrosynthesis. New Phytologist. 2024;243:2512-2527.",
                    "doi": "10.1111/nph.20012",
                },
                "data_archive": "https://doi.org/10.5281/zenodo.11485641",
                "code_license": {"status": "verified", "spdx": "MIT", "source": "upstream LICENSE"},
                "model_weights_license": {"status": "not_separately_stated", "deployment_action": "confirm Zenodo checkpoint terms before public service deployment"},
                "checkpoint": file_record(read_checkpoint, "g2s/saved_models/biochem.pt"),
                "enzyme_mapping": "Not emitted by the deployed component. ReactEnzDB performs a separate reaction match after prediction.",
            },
            biog2g,
            {
                "tool_id": "retrobiocat",
                "name": "RetroBioCat",
                "capability_class": "live_rule_based_planner",
                "reactenzdb_status": "bounded_cpu_pathway_planner_verified",
                "reactenzdb_scope": "Executes a bounded one-to-three-step RetroBioCat biocatalytic rule network and returns ranked routes with enzyme classes, cofactors, and purchasable end-material scores. The legacy Flask administration and user-account system, MongoDB activity scoring, and AiZynthFinder chemical policy model are not exposed.",
                "input": "One target molecule as SMILES, a maximum pathway length of one to three steps, and the number of routes to return.",
                "output": "Ranked rule-based biocatalytic pathways with reaction names, precursor SMILES, enzyme classes, cofactors, and starting-material availability scores.",
                "upstream_repository": "https://doi.org/10.6084/m9.figshare.12698072.v7",
                "paper": {
                    "citation": "Finnigan W, Hepworth LJ, Flitsch SL, Turner NJ. RetroBioCat as a computer-aided synthesis planning tool for biocatalytic reactions and cascades. Nature Catalysis. 2021;4:98-104.",
                    "doi": "10.1038/s41929-020-00556-z",
                },
                "code_license": {"status": "verified", "spdx": "MIT", "source": "Figshare software v7"},
                "data_license": {"status": "verified", "spdx": "CC-BY-4.0", "source": "Figshare database files v7", "doi": "10.6084/m9.figshare.12696482.v7"},
                "enzyme_mapping": "Generic assay labels and enzyme types are retained as source metadata and are not forced onto UniProt-level ReactEnzDB enzymes.",
            },
            {
                "tool_id": "metquest",
                "name": "MetQuest",
                "capability_class": "indexed_pathway_search",
                "reactenzdb_status": "precomputed_metquest_index",
                "reactenzdb_scope": "Search candidate pathways in the Escherichia coli (E. coli) metabolic network only, using e.coli.net 1.2 and MetQuest 0.1.34.",
                "input": "Source and target metabolite with compartment, and a limit of one to three reactions.",
                "output": "Acyclic candidate pathways with model reaction IDs, names and directions.",
                "upstream_repository": "https://github.com/RamanLab/metquest",
                "upstream_release": "0.1.34",
                "paper": {
                    "citation": "Ravikrishnan A, Nasre M, Raman K. Enumerating all possible biosynthetic pathways in metabolic networks. Scientific Reports. 2018;8:9932.",
                    "doi": "10.1038/s41598-018-28007-7"
                },
                "code_license": {
                    "status": "verified",
                    "spdx": "GPL-2.0",
                    "source": "LICENSE in the MetQuest 0.1.34 source distribution"
                },
                "data_license": {
                    "status": "verified",
                    "spdx": "CC0-1.0",
                    "source": "https://ecoli.sourceforge.net/"
                },
                "enzyme_mapping": "Results use e.coli.net model reaction identifiers and compartments."
            },
        ],
    }


def markdown(data: dict[str, object]) -> str:
    lines = [
        "# ReactEnzDB retrosynthesis tool registry",
        "",
        "This registry separates live single-step adapters, bounded pathway and subnetwork services, and published resources.",
        "Model output is not experimental evidence, model scores are not comparable across tools, and third-party",
        "weights are not redistributed by ReactEnzDB.",
        "",
        "| Tool | ReactEnzDB role | Current scope | Code license | Public deployment |",
        "|---|---|---|---|---|",
    ]
    for tool in data["tools"]:
        license_name = tool.get("code_license", {}).get("spdx") or "not specified"
        lines.append(
            f"| {tool['name']} | {tool['capability_class']} | {tool['reactenzdb_scope']} | "
            f"{license_name} | {tool['reactenzdb_status']} |"
        )
    lines.extend(["", "See the JSON registry for checkpoint hashes, citations, source versions, and detailed restrictions.", ""])
    return "\n".join(lines)


def main() -> None:
    data = registry()
    RELEASE_DIR.mkdir(parents=True, exist_ok=True)
    (RELEASE_DIR / "RETROSYNTHESIS_TOOL_REGISTRY.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (RELEASE_DIR / "RETROSYNTHESIS_TOOL_REGISTRY.md").write_text(markdown(data), encoding="utf-8")
    print(json.dumps({"tools": len(data["tools"]), "output": str(RELEASE_DIR / "RETROSYNTHESIS_TOOL_REGISTRY.json")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
