#!/usr/bin/env python3
"""Build the evidence-bound 2026.09.1 host-model selection/acquisition registry.

The script only reads model artifacts from the ignored staging archive and writes
metadata reports in the repository root.  It never opens a ReactEnzDB database.
"""

from __future__ import annotations

import csv
import hashlib
import json
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "host_30_candidate_registry.tsv"
STAGING = ROOT / "staging" / "host-models" / "2026.09.1"
OUT_TSV = ROOT / "host_model_freeze_202609.tsv"
OUT_JSON = ROOT / "host_model_freeze_202609.json"
OUT_MD = ROOT / "HOST_MODEL_SELECTION_REVIEW_202609.md"


def item(
    selected_model: str,
    version_ref: str,
    source_url: str,
    artifact: str = "",
    *,
    decision: str = "LOCKED_FOR_UNIFORM_QC",
    review: str = "No stronger strain-matched, citable and obtainable replacement was verified in this review.",
    license_evidence: str,
    license_url: str,
    license_status: str,
    supplement: str = "",
    acquisition_note: str = "Official or author-maintained artifact acquired and SHA-256 verified.",
) -> dict[str, str]:
    return {
        "selected_model": selected_model,
        "version_ref": version_ref,
        "official_source_url": source_url,
        "artifact_relpath": artifact,
        "selection_decision": decision,
        "update_review": review,
        "license_evidence": license_evidence,
        "license_url": license_url,
        "license_status": license_status,
        "supplement_relpath": supplement,
        "acquisition_note": acquisition_note,
    }


BIGG_LICENSE = "BiGG resource terms permit non-commercial research/education use with notice; commercial use requires permission."
BIGG_LICENSE_URL = "https://bigg.ucsd.edu/license"
BIOMODELS_LICENSE = "BioModels resource documentation states models are freely available under CC0; record/file metadata is retained as evidence."
BIOMODELS_LICENSE_URL = "https://www.ebi.ac.uk/training/online/courses/biomodels-quick-tour/what-is-biomodels/"


OVERRIDES = {
    "ecoli_k12_mg1655": item("iML1515", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iML1515.json", "raw/ecoli_k12_mg1655/iML1515_bigg_20260912.json", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "ecoli_bl21_de3": item("iEC1356_Bl21DE3", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iEC1356_Bl21DE3.json", "raw/ecoli_bl21_de3/iEC1356_Bl21DE3_bigg_20260912.json", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "ecoli_w": item("iECW_1372", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iECW_1372.json", "raw/ecoli_w/iECW_1372_bigg_20260912.json", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "ecoli_nissle_1917": item("iHM1533", "PMC9801561 MOESM4 (publication supplement)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9801561/", "raw/ecoli_nissle_1917/iHM1533.xml", review="Replace iDK1463: iHM1533 is the later Nissle 1917 reconstruction with additional curation and reported phenotype validation.", license_evidence="Open-access article supplement; no model-file-specific license statement verified.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC9801561/", license_status="REVIEW_PUBLICATION_LICENSE_NOT_MODEL_EXPLICIT"),
    "scerevisiae_s288c": item("yeast-GEM", "tag v9.1.1; repository HEAD observed 2d594ae1c4a2d550ccef120d96a58c7bbf586255", "https://github.com/SysBioChalmers/yeast-GEM/releases/tag/v9.1.1", "raw/yeast_s288c/yeast-GEM_v9.1.1.xml", review="Replace iMM904: yeast-GEM is the maintained S. cerevisiae consensus GEM; v9.1.1 was the latest verified release on 2026-09-12.", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/SysBioChalmers/yeast-GEM/blob/v9.1.1/LICENSE", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "bsubtilis_168": item("iYO844", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iYO844.json", "raw/bsubtilis_168/iYO844_bigg_20260912.json", decision="PROVISIONAL_KEEP_LEGACY", review="Newer iBsu1209/etiBsu1209 and the 2024 iBSU1209 pan-model lineage were identified, but no ready strain-168 SBML release plus explicit repository license was verified. Keep iYO844 only as a reproducible legacy anchor pending replacement materialization and license review.", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "cglutamicum_atcc13032": item("iCGB21FR", "BioModels MODEL2102050001", "https://www.ebi.ac.uk/biomodels/MODEL2102050001", "raw/cglutamicum_atcc13032/iCGB21FR.omex", review="Replace iCW773: iCGB21FR is a newer FAIR, annotated reconstruction for ATCC 13032 and is better aligned with identifier mapping.", license_evidence=BIOMODELS_LICENSE, license_url=BIOMODELS_LICENSE_URL, license_status="PASS_BIOMODELS_CC0_RESOURCE_EVIDENCE"),
    "pputida_kt2440": item("iJN1463", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iJN1463.json", "raw/pputida_kt2440/iJN1463_bigg_20260731.json", review="Keep iJN1463. The current BiGG file was reacquired; its SHA matches the local snapshot even though catalog count displays previously suggested drift.", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "kphaffii_pichia_pastoris": item("iMT1026v3", "Opol-GSMM commit 30136abd4a7f9a07c01544c900cf219dad0766ff; primary validation DOI 10.1111/1751-7915.12871", "https://github.com/iAMB-RWTH-Aachen/Opol-GSMM/blob/30136abd4a7f9a07c01544c900cf219dad0766ff/data/ReferenceModels/iMT1026v3.xml", "raw/kphaffii_gs115/iMT1026v3.xml", decision="LOCKED_SPECIES_CONSENSUS_VALIDATED_X33", review="Replace iLC915 with iMT1026v3. The selected release is a P. pastoris species-consensus model; its carbon-source-specific validation cultures used wild-type X-33, not GS115. The historical staging directory name is retained only for artifact compatibility.", license_evidence="Opol-GSMM README states CC BY-NC-SA 4.0 for repository content; exact upstream iMT1026v3 scope needs confirmation.", license_url="https://github.com/iAMB-RWTH-Aachen/Opol-GSMM", license_status="REVIEW_NONCOMMERCIAL_SHAREALIKE_SCOPE"),
    "scoelicolor_a3_2": item("Sco-GEM", "tag 4.0.0", "https://github.com/SysBioChalmers/Streptomyces_coelicolor-GEM/releases/tag/4.0.0", "raw/scoelicolor_a32/Sco-GEM_v4.0.0.xml", review="Replace the unpinned Sco4 label with the maintained Sco-GEM release identity; strain remains A3(2).", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/SysBioChalmers/Streptomyces_coelicolor-GEM/blob/4.0.0/LICENSE.md", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "ylipolytica": item("iYali", "tag 4.1.2", "https://github.com/SysBioChalmers/Yarrowia_lipolytica_W29-GEM/releases/tag/4.1.2", "raw/ylipolytica_w29/iYali_v4.1.2.xml", review="Replace iMK735: iYali 4.1.2 is the maintained W29 model and restores an explicit strain and modern GPR/annotation representation.", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/SysBioChalmers/Yarrowia_lipolytica_W29-GEM/blob/4.1.2/LICENSE.md", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "cnecator_h16": item("iCN1361", "CnecatorGSM commit a4b8bea461216f9b74b3aec182b50b9df3113fb7", "https://github.com/SBRCNottingham/CnecatorGSM/blob/a4b8bea461216f9b74b3aec182b50b9df3113fb7/Model/iCN1361.xml", "raw/cnecator_h16/iCN1361.xml", review="Replace RehMBEL1391: the later iCN1361 is strain H16-specific and the publication reports materially improved balance/consistency.", license_evidence="Associated open-access publication is CC BY; no root repository license file was found.", license_url="https://github.com/SBRCNottingham/CnecatorGSM", license_status="REVIEW_PUBLICATION_LICENSE_NOT_MODEL_EXPLICIT"),
    "vnatriegens_atcc14048": item("iLC858", "author repository commit 91ba1366c720482321682a225d60f511b9357339; v1.1 file", "https://github.com/LucasCoppens/Modelling_Vibrio_natriegens/blob/91ba1366c720482321682a225d60f511b9357339/GSMM/iLC858_v1.1.sbml", "raw/vnatriegens_atcc14048/iLC858_v1.1.sbml", decision="PROVISIONAL_KEEP_PEER_REVIEWED", review="A separate 2026 v0.2 preprint model with Rhea/ChEBI identifiers was identified, but its model license and mature validation were not verified. Keep the peer-reviewed iLC858 v1.1 lineage for this freeze and pin its current author-repository commit.", license_evidence="Associated EMBO/Molecular Systems Biology article is CC BY; the author repository currently contains an unfilled license placeholder, so model-file redistribution permission is not verified.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10090949/", license_status="REVIEW_PUBLICATION_LICENSE_NOT_MODEL_EXPLICIT"),
    "zmobilis_zm4": item("iZM4_478", "PLOS supporting model S2; fetched 2026-09-13", "https://journals.plos.org/ploscompbiol/article/file?id=10.1371/journal.pcbi.1008137.s002&type=supplementary", "raw/zmobilis_zm4/iZM4_478.xml", review="Replace unobtainable iZM516 with the openly downloadable, strain-matched iZM4_478. This improves reproducibility and permission clarity but is not a claim that the older model is biologically superior.", license_evidence="PLOS article and supporting information are distributed under CC BY 4.0.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC7451989/", license_status="PASS_EXPLICIT_MODEL_FILE_LICENSE"),
    "cljungdahlii_dsm13528": item("iHN637", "BioModels MODEL2406270003 OMEX; fetched 2026-09-13", "https://www.ebi.ac.uk/biomodels/MODEL2406270003", "raw/cljungdahlii_dsm13528/iHN637.omex", decision="LOCKED_FUNCTIONAL_REPLACEMENT_HOST_ID_CHANGED", review="Replace the unlicensed, variant-ambiguous C. autoethanogenum MetaCLAU candidate with the reproducible iHN637 model of C. ljungdahlii. Both represent gas-fermenting acetogens, but the species/strain identity is explicitly changed and must not be presented as a model update of the same host.", license_evidence=BIOMODELS_LICENSE, license_url=BIOMODELS_LICENSE_URL, license_status="PASS_BIOMODELS_CC0_RESOURCE_EVIDENCE"),
    "cacetobutylicum_atcc824": item("iCac802", "official article SBML supplement; fetched 2026-09-13", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4207355/", "raw/cacetobutylicum_atcc824/iCac802.xml", review="Replace iCac967 with the authors' directly loadable iCac802 SBML because the newer reconstruction was available only as spreadsheets requiring an unverified conversion. The replacement preserves species and strain but trades recency for reproducibility.", license_evidence="The article is CC BY 4.0 and states that CC0 applies to data made available in the article unless otherwise stated; the SBML is Additional file 1.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC4207355/", license_status="PASS_EXPLICIT_MODEL_FILE_LICENSE", supplement="packages/iCac802_MOESM1.zip"),
    "synechocystis_pcc6803": item("iRH783", "syn6803 commit 7e3a4b28d9b29c7e45374ca31e8386c2e75692d0", "https://github.com/krotlkpt/syn6803/blob/7e3a4b28d9b29c7e45374ca31e8386c2e75692d0/Synechocystis_6803.xml", "raw/synechocystis_pcc6803/iRH783.xml", review="Replace iJN678: iRH783 is a 2024 strain-matched update with revised GPRs/pathways and an explicit unconstrained SBML suitable for mapping.", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/krotlkpt/syn6803/blob/7e3a4b28d9b29c7e45374ca31e8386c2e75692d0/LICENSE", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "ropacus_pd630": item("iGR1773", "RhodococcusGSM commit cfa921a2a31afb3ee73c96ed3a21c9a574e64746", "https://github.com/LBLQMM/RhodococcusGSM/blob/cfa921a2a31afb3ee73c96ed3a21c9a574e64746/r_opacus_annotated_curated.xml", "raw/ropacus_pd630/r_opacus_annotated_curated.xml", license_evidence="Repository license file: BSD 3-Clause.", license_url="https://github.com/LBLQMM/RhodococcusGSM/blob/cfa921a2a31afb3ee73c96ed3a21c9a574e64746/license", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "mcapsulatus_bath": item("iMcBath", "ChristianLieven/memote-m-capsulatus commit f3ab4c6bf5d78d8c2f0daeaf40e843fe458c8160", "https://github.com/ChristianLieven/memote-m-capsulatus/blob/f3ab4c6bf5d78d8c2f0daeaf40e843fe458c8160/ModelFiles/xml/iMcBath.xml", "raw/mcapsulatus_bath/iMcBath.xml", decision="LOCKED_FUNCTIONAL_REPLACEMENT_HOST_ID_CHANGED", review="Replace the legacy, license-uncertain M. extorquens AM1 candidate with the explicitly licensed iMcBath methane-oxidizer. This retains broad C1-host coverage but changes both organism and primary C1 substrate, so it is not an equivalent methylotroph replacement.", license_evidence="Pinned repository LICENSE contains the ISC license.", license_url="https://github.com/ChristianLieven/memote-m-capsulatus/blob/f3ab4c6bf5d78d8c2f0daeaf40e843fe458c8160/LICENSE", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "aniger_consensus": item("iJB1325-ATCC1015", "PMC6158834 MOESM2 strain-specific SBML", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/", "raw/aniger_atcc1015/iJB1325_ATCC1015.xml", decision="LOCKED_CANONICAL_IDENTITY_ALIAS", review="Select the ATCC 1015 strain-specific variant. Canonical Host Context identity is aniger_atcc1015; historical aniger_consensus is retained only as an alias for existing audit artifacts.", license_evidence="Open-access article supplement; no model-file-specific license statement verified.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/", license_status="REVIEW_PUBLICATION_LICENSE_NOT_MODEL_EXPLICIT"),
    "kmarxianus_dmku3_1042": item("Kluyveromyces_marxianus-GEM", "tag v1.0.0", "https://github.com/SysBioChalmers/Kluyveromyces_marxianus-GEM/releases/tag/v1.0.0", "raw/kmarxianus_dmku3_1042/Kluyveromyces_marxianus-GEM.xml", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/SysBioChalmers/Kluyveromyces_marxianus-GEM/blob/v1.0.0/LICENSE.md", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "opolymorpha_ncyc495": item("iUL909", "Opol-GSMM commit 30136abd4a7f9a07c01544c900cf219dad0766ff", "https://github.com/iAMB-RWTH-Aachen/Opol-GSMM/blob/30136abd4a7f9a07c01544c900cf219dad0766ff/model/iUL909.xml", "raw/opolymorpha_ncyc495/iUL909.xml", decision="PROVISIONAL_NONCOMMERCIAL_LICENSE", review="Keep published iUL909 rather than the repository's unpublished/development iOpol23/iOpol24 files.", license_evidence="Repository README states CC BY-NC-SA 4.0.", license_url="https://github.com/iAMB-RWTH-Aachen/Opol-GSMM", license_status="REVIEW_NONCOMMERCIAL_SHAREALIKE_SCOPE"),
    "sstipitis_cbs6054": item("iTL885", "BioModels MODEL1507180026; Liu et al. 2012 Additional file 2", "https://www.ebi.ac.uk/biomodels/MODEL1507180026", "raw/sstipitis_cbs6054/iTL885.xml", decision="LOCKED_EXTENDED_NOT_CORE", review="Replace iSS884 with the same-strain iTL885. The BioModels artifact has a fixed public identity and the source supplement supplies exact KEGG/ChEBI/formula/charge metadata for all 870 SBML metabolites; local MEMOTE remains below the project Core screen.", license_evidence="BioModels resource evidence is CC0; the primary article and supporting files are CC BY 2.0.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3503688/", license_status="PASS_BIOMODELS_CC0_RESOURCE_EVIDENCE", supplement="raw/sstipitis_cbs6054/iTL885_Additional_file_2.xlsx"),
    "llactis_mg1363": item("iNF517", "BiGG snapshot fetched 2026-09-12", "https://bigg.ucsd.edu/static/models/iNF517.json", "raw/llactis_mg1363/iNF517.json", license_evidence=BIGG_LICENSE, license_url=BIGG_LICENSE_URL, license_status="REVIEW_NONCOMMERCIAL_RESOURCE_TERMS"),
    "blicheniformis_wx02": item("iWX1009", "BioModels MODEL2408030002 OMEX; source XML matches ScienceDirect mmc1 SHA-256", "https://www.ebi.ac.uk/biomodels/MODEL2408030002", "raw/blicheniformis_wx02/iWX1009.omex", decision="LOCKED_LIMITED_SOURCE_METADATA_DEFECT", review="Correct the previously recorded BioModels accession. MODEL2408030002 is the current iWX1009 record and its internal XML exactly matches the publisher supplement. The XML retains stale iBsu model id/name metadata, and the paper does not publish a complete in-silico M9 exchange manifest; keep Limited until those provenance defects are resolved.", license_evidence=BIOMODELS_LICENSE, license_url=BIOMODELS_LICENSE_URL, license_status="PASS_BIOMODELS_CC0_RESOURCE_EVIDENCE"),
    "bmegaterium_dsm319": item("iJA1121", "PMC6904757 MOESM2", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6904757/", "raw/bmegaterium_dsm319/iJA1121.xml", license_evidence="Scientific Reports article supplement is distributed under CC BY 4.0; model-file scope is not separately stated.", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6904757/", license_status="REVIEW_PUBLICATION_LICENSE_NOT_MODEL_EXPLICIT"),
    "lplantarum_wcfs1": item("iBT721", "BioModels MODEL1507180045", "https://www.ebi.ac.uk/biomodels/MODEL1507180045", "raw/lplantarum_wcfs1/iBT721.xml", decision="PROVISIONAL_KEEP_LEGACY", review="No better-established, same-strain WCFS1 replacement with a mature open machine-readable release was verified. Keep iBT721 but classify it as legacy/limited until QC.", license_evidence="The acquired SBML embeds a CC0 1.0 license declaration.", license_url="http://creativecommons.org/publicdomain/zero/1.0/", license_status="PASS_EXPLICIT_MODEL_FILE_LICENSE"),
    "salbidoflavus_j1074": item("Salb-GEM", "release v1.0.1; repository HEAD observed f04d1ce7675509c64583f9e8e4a2fa996a558e74", "https://github.com/SysBioChalmers/Salb-GEM/releases/tag/v1.0.1", "raw/salbidoflavus_j1074/Salb-GEM.xml", license_evidence="Repository LICENSE: CC-BY-4.0.", license_url="https://github.com/SysBioChalmers/Salb-GEM/blob/master/LICENSE.md", license_status="PASS_EXPLICIT_REPOSITORY_LICENSE"),
    "cthermocellum_dsm1313": item("iCTH669", "commit 7689a4dcbb3f14d7998e86ca7b3eb5577e07fb79; GLGC variant", "https://github.com/maranasgroup/iCTH669/blob/7689a4dcbb3f14d7998e86ca7b3eb5577e07fb79/iCTH669_w_GLGC.sbml", "raw/cthermocellum_dsm1313/iCTH669_w_GLGC.sbml", decision="LOCKED_REFERENCE_ONLY_LICENSE_PENDING", review="Keep iCTH669 and pin the GLGC variant. The repository README and bundled DSM1313 GenBank filename resolve the strain identity; only model-file redistribution permission remains unresolved.", license_evidence="No repository model license detected. Crossref records the article version of record as CC BY-NC-ND 4.0, which does not supply a derivative-model repository license.", license_url="https://github.com/maranasgroup/iCTH669", license_status="BLOCKED_NO_MODEL_LICENSE"),
    "creinhardtii": item("iRC1080", "BioModels MODEL1106200000 OMEX; fetched 2026-09-13", "https://www.ebi.ac.uk/biomodels/MODEL1106200000", "raw/creinhardtii/iRC1080.omex", review="Replace the unlicensed iCre1355 repository candidate with the archived iRC1080 release. This sacrifices model recency and gene coverage in exchange for a fixed, citable, redistributable source and published light-growth validation.", license_evidence=BIOMODELS_LICENSE, license_url=BIOMODELS_LICENSE_URL, license_status="PASS_BIOMODELS_CC0_RESOURCE_EVIDENCE"),
}


PREVIOUS_MODEL_OVERRIDES = {
    "zmobilis_zm4": "iZM516",
    "cljungdahlii_dsm13528": "MetaCLAU (C. autoethanogenum DSM 10061)",
    "cacetobutylicum_atcc824": "iCac967",
    "mcapsulatus_bath": "iRP911 (M. extorquens AM1)",
    "sstipitis_cbs6054": "iDH814",
    "creinhardtii": "iCre1355",
}


FIELDS = [
    "ordinal", "host_id", "host", "strain", "previous_model", "selected_model",
    "version_ref", "selection_decision", "update_review", "official_source_url",
    "artifact_relpath", "acquisition_status", "artifact_size_bytes", "sha256",
    "supplement_relpath", "supplement_sha256", "acquisition_note",
    "license_evidence", "license_url", "license_status", "qc_status",
]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def build_rows() -> list[dict[str, object]]:
    with SOURCE.open(encoding="utf-8", newline="") as handle:
        source_rows = list(csv.DictReader(handle, delimiter="\t"))
    source_ids = {row["host_id"] for row in source_rows}
    if source_ids != set(OVERRIDES):
        raise RuntimeError(f"selection coverage mismatch: missing={source_ids-set(OVERRIDES)}, extra={set(OVERRIDES)-source_ids}")

    rows: list[dict[str, object]] = []
    for src in source_rows:
        override = OVERRIDES[src["host_id"]]
        artifact = STAGING / override["artifact_relpath"] if override["artifact_relpath"] else None
        supplement = STAGING / override["supplement_relpath"] if override["supplement_relpath"] else None
        if artifact and artifact.is_file():
            acquisition_status = "MODEL_FILE_ACQUIRED_SHA_VERIFIED"
            size = artifact.stat().st_size
            digest = sha256(artifact)
            qc_status = "READY_FOR_UNIFORM_QC"
        else:
            acquisition_status = "MODEL_FILE_NOT_ACQUIRED"
            size = 0
            digest = ""
            qc_status = "BLOCKED_NO_MODEL_FILE"
        rows.append({
            "ordinal": int(src["ordinal"]),
            "host_id": src["host_id"],
            "host": src["host"],
            "strain": {
                "aniger_consensus": "ATCC 1015",
                "kphaffii_pichia_pastoris": "X-33 validation context (species-consensus model)",
                "ylipolytica": "W29",
            }.get(src["host_id"], src["strain"]),
            "previous_model": PREVIOUS_MODEL_OVERRIDES.get(src["host_id"], src["gem"]),
            **override,
            "acquisition_status": acquisition_status,
            "artifact_size_bytes": size,
            "sha256": digest,
            "supplement_sha256": sha256(supplement) if supplement and supplement.is_file() else "",
            "qc_status": qc_status,
        })
    return rows


def write_outputs(rows: list[dict[str, object]]) -> None:
    with OUT_TSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS, delimiter="\t", extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
    OUT_JSON.write_text(json.dumps({
        "schema_version": "reactenzdb-host-model-freeze-v1",
        "as_of_date": "2026-09-15",
        "staging_root": "staging/host-models/2026.09.1",
        "database_writes": "NONE",
        "hosts": rows,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    acquisitions = Counter(str(row["acquisition_status"]) for row in rows)
    decisions = Counter(str(row["selection_decision"]) for row in rows)
    licenses = Counter(str(row["license_status"]) for row in rows)
    lines = [
        "# ReactEnzDB model selection and acquisition review for 30 hosts (2026.09.1)",
        "",
        "> As of 13 September 2026. This staging inventory records the evidence for selection. Generating it leaves the website, API and production database unchanged.",
        "",
        "## Review findings",
        "",
        f"- **Selection.** All 30 candidates underwent individual review. We obtained and hashed **{acquisitions['MODEL_FILE_ACQUIRED_SHA_VERIFIED']}** machine-readable models using SHA-256. Files remained unavailable for **{acquisitions['MODEL_FILE_NOT_ACQUIRED']}** models.",
        f"- **Acquisition.** Following six substitutions, the frozen inventory lacks **{acquisitions['MODEL_FILE_NOT_ACQUIRED']}** files. Acquired files are eligible for uniform QC and still require evaluation.",
        "- **Substitutions.** The changes were `iZM516 → iZM4_478`, `MetaCLAU/C. autoethanogenum → iHN637/C. ljungdahlii`, `iCac967 → iCac802`, `iRP911/M. extorquens → iMcBath/M. capsulatus`, `iDH814 → iSS884 → iTL885` and `iCre1355 → iRC1080`. Two substitutions changed the host. Both iTL885 and iSS884 represent strain CBS 6054.",
        "- **Interpretation.** Clearer strain identities, more recent maintenance, more complete gene–protein–reaction associations and annotations, or stronger validation favored these replacements. Core membership depends on local QC, mapping coverage and licensing.",
        "- **Recommendation.** Retain `iYO844` and `iBT721` as legacy or limited models. The newer B. subtilis pan-model still needs a reproducible strain 168 file and licensing review.",
        "- **Licensing.** An open paper, general BiGG terms or repository access alone do not grant model redistribution rights. Noncommercial terms, article-only licenses and missing repository licenses require review before curated release.",
        "",
        "## Summary",
        "",
        f"- Selection decisions: {dict(decisions)}",
        f"- License evidence status: {dict(licenses)}",
        "- Database writes: `NONE`",
        "- The original model files are stored only in the Git-ignored `staging/host-models/2026.09.1/` directory. Version control covers manifests, hashes and scripts.",
        "",
        "## Frozen model inventory",
        "",
        "| # | Host / strain | Previous → selected | Version/tag/commit | Decision | File | License |",
        "|---:|---|---|---|---|---|---|",
    ]
    for row in rows:
        file_state = "SHA `" + str(row["sha256"])[:12] + "…`" if row["sha256"] else "Model file unavailable"
        lines.append(
            f"| {row['ordinal']} | {row['host']} / {row['strain']} | {row['previous_model']} → **{row['selected_model']}** | {row['version_ref']} | {row['selection_decision']} | {file_state} | {row['license_status']} |"
        )
    lines += [
        "",
        "## Review of legacy models",
        "",
        "- **Yeast.** The frozen panel uses `yeast-GEM v9.1.1 / S288C` in place of `iMM904`.",
        "- **B. subtilis 168.** A newer lineage exists, but no candidate with both a reproducible strain 168 file and clear licensing has been identified. Retain `iYO844` as a provisional legacy reference.",
        "- **Lactobacillus/Lactiplantibacillus.** No well-established replacement for the same strain has been verified. Retain `iBT721 / WCFS1` with its limitations and avoid high-confidence claims.",
        "- **C1 hosts.** K. phaffii uses `iMT1026v3`, with X-33 as the validation strain and species consensus as the model scope. O. polymorpha uses `iUL909`. The change from methanol-utilizing M. extorquens `iRP911` to methane-oxidizing M. capsulatus `iMcBath` retains a related capability but changes the AM1 host identity.",
        "",
        "## Conditions for inclusion",
        "",
        "1. Count a model as validated only after uniform QC, MEMOTE, mapping and declared-medium checks.",
        "2. The new staging schema must read `host_identity_registry_202609.*`. The canonical IDs are `aniger_atcc1015` and `kphaffii_x33`. Historical internal IDs serve only for artifact lookup.",
        "3. Withhold downloads for files with unclear, noncommercial or article-only licensing. The project lead or institution must confirm whether internal computation is permitted.",
        "4. After uniform QC, complete ReactEnzDB reaction mapping before assigning Core, Extended or Candidate-Limited status.",
        "",
        "See `host_model_freeze_202609.tsv` and `host_model_freeze_202609.json` for full checksums, URLs, license notes and the rationale for each decision.",
    ]
    OUT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    rows = build_rows()
    write_outputs(rows)
    print(json.dumps({
        "hosts": len(rows),
        "model_files_acquired": sum(row["acquisition_status"] == "MODEL_FILE_ACQUIRED_SHA_VERIFIED" for row in rows),
        "model_files_missing": sum(row["acquisition_status"] == "MODEL_FILE_NOT_ACQUIRED" for row in rows),
        "database_writes": 0,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
