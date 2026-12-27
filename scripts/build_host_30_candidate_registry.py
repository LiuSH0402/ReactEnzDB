#!/usr/bin/env python3
"""Build the read-only 30-host candidate registry.

This script reads the Phase-0 local registry for the existing 12 model snapshots
and appends publication-level metadata for 18 candidates.  It does not open or
write any SQLite database and does not download model files.
"""

from __future__ import annotations

import csv
import json
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LOCAL_REGISTRY = ROOT / "host_model_registry.tsv"
OUT_TSV = ROOT / "host_30_candidate_registry.tsv"
OUT_JSON = ROOT / "host_30_candidate_registry.json"
OUT_MD = ROOT / "HOST_30_CANDIDATE_REGISTRY_202609.md"


LOCAL_META = {
    "ecoli_k12_mg1655": dict(host="Escherichia coli", strain="K-12 MG1655", gem="iML1515", year=2017, year_basis="primary publication", publication_id="PMID:29020004", source_qc="Publication/model metadata; local uniform MEMOTE and flux QC not run"),
    "ecoli_bl21_de3": dict(host="Escherichia coli", strain="BL21(DE3)", gem="iEC1356_Bl21DE3", year=2016, year_basis="primary publication", publication_id="PMID:27667363", source_qc="Publication/model metadata; local uniform MEMOTE and flux QC not run"),
    "ecoli_w": dict(host="Escherichia coli", strain="W", gem="iECW_1372", year=2014, year_basis="primary publication", publication_id="PMID:24277855", source_qc="Publication/model metadata; local uniform MEMOTE and flux QC not run"),
    "ecoli_nissle_1917": dict(host="Escherichia coli", strain="Nissle 1917", gem="iDK1463", year=2021, year_basis="primary publication", publication_id="PMID:33672760", source_qc="Phenome analysis reported; local uniform MEMOTE and flux QC not run"),
    "scerevisiae_s288c": dict(host="Saccharomyces cerevisiae", strain="S288C", gem="iMM904", year=2009, year_basis="primary publication", publication_id="PMID:19321003", source_qc="Publication/model metadata; local uniform MEMOTE and flux QC not run"),
    "bsubtilis_168": dict(host="Bacillus subtilis subsp. subtilis", strain="168", gem="iYO844", year=2007, year_basis="primary publication", publication_id="PMID:17573341", source_qc="Publication/model metadata; local uniform MEMOTE and flux QC not run"),
    "cglutamicum_atcc13032": dict(host="Corynebacterium glutamicum", strain="ATCC 13032", gem="iCW773", year=2017, year_basis="primary publication", publication_id="PMID:28680478", source_qc="Mass/charge balance and flux agreement reported; local uniform MEMOTE and flux QC not run"),
    "pputida_kt2440": dict(host="Pseudomonas putida", strain="KT2440", gem="iJN1463", year=2020, year_basis="primary publication issue year", publication_id="PMID:31657101", source_qc="Publication/model metadata; local snapshot differs from current upstream counts; uniform local QC not run"),
    "kphaffii_pichia_pastoris": dict(host="Komagataella phaffii / Pichia pastoris", strain="GS115 lineage (record identity requires pinning)", gem="iLC915 / MODEL1507180065", year=2012, year_basis="model publication/catalog lineage", publication_id="PMID:22472172", source_qc="Local static parse passed; ReactEnzDB reaction mapping unavailable; uniform local QC not run"),
    "scoelicolor_a3_2": dict(host="Streptomyces coelicolor", strain="A3(2)", gem="Sco4 / Sco", year=2018, year_basis="primary publication", publication_id="DOI:10.1371/journal.pcbi.1006541", source_qc="Local static parse passed; source URL is not release-pinned; uniform local QC not run"),
    "ylipolytica": dict(host="Yarrowia lipolytica", strain="species model / local record not strain-pinned", gem="iMK735 / MODEL1510060001", year=2012, year_basis="public model-catalog date; publication identity unresolved", publication_id="PMID:20587024;PMID:26503450", source_qc="Local static parse passed but FBC gene products were not detected; mapping is positive-match-only; uniform local QC not run"),
    "cnecator_h16": dict(host="Cupriavidus necator / Ralstonia eutropha", strain="H16", gem="RehMBEL1391 (updated snapshot)", year=2021, year_basis="revised-model-associated publication", publication_id="PMID:21711532;PMID:34723797", source_qc="Local static parse passed; source URL is not release-pinned; uniform local QC not run"),
}


CANDIDATES = [
    dict(host_id="vnatriegens_atcc14048", host="Vibrio natriegens", strain="ATCC 14048", gem="iLC858", source="journal supplementary / author GitHub", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10090949/", year=2023, year_basis="primary publication", publication_id="DOI:10.15252/msb.202110523", reactions=982, metabolites=1096, genes=858, counts_definition="Publication reports cytoplasmic reactions excluding exchange/transport and unique metabolites; not total SBML object counts", memote_qc="SOURCE_REPORTED_MEMOTE_90_PERCENT", qc_evidence_scope="Publication Dataset EV2; no local rerun and candidate file not acquired", license="NOT_CONFIRMED", license_url="", license_status="MODEL_FILE_LICENSE_NOT_CONFIRMED", status_reason="Strong synthetic-biology host candidate; source file, release SHA, total-object counts and license still need acquisition verification", notes="Do not compare 982/1096 directly with total counts in other rows."),
    dict(host_id="zmobilis_zm4", host="Zymomonas mobilis", strain="ZM4 / ATCC 31821", gem="iZM4_478", source="PLOS Computational Biology article supplement", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC7451989/", year=2020, year_basis="primary publication", publication_id="DOI:10.1371/journal.pcbi.1008137", reactions=747, metabolites=616, genes=478, counts_definition="Publication reports metabolic/transport reactions excluding biomass and exchange, unique metabolites, and genes; local SBML object counts are recorded by uniform QC", memote_qc="SOURCE_REPORTED_GROWTH_AND_SUBSTRATE_VALIDATION; MEMOTE_NOT_REPORTED", qc_evidence_scope="Primary publication plus local file acquisition; uniform local QC pending", license="CC BY 4.0 article and supporting information", license_url="https://creativecommons.org/licenses/by/4.0/", license_status="MODEL_SUPPLEMENT_LICENSE_VERIFIED_CC_BY_4_0", status_reason="Open, strain-matched industrial ethanologen replacement selected because the preferred iZM516 machine-readable artifact was not obtainable", notes="This is a deliberate model replacement, not an assertion that iZM4_478 is newer or biologically superior to iZM516."),
    dict(host_id="cljungdahlii_dsm13528", host="Clostridium ljungdahlii", strain="DSM 13528 / ATCC 55383", gem="iHN637", source="BioModels MODEL2406270003 / primary publication", source_url="https://www.ebi.ac.uk/biomodels/MODEL2406270003", year=2013, year_basis="primary publication", publication_id="PMID:24274140", reactions=785, metabolites=698, genes=637, counts_definition="Primary publication and acquired model counts", memote_qc="SOURCE_REPORTED_PHYSIOLOGICAL_TRANSCRIPTOMIC_AND_PERTURBATION_VALIDATION", qc_evidence_scope="Primary publication plus BioModels FROG artifacts; uniform local QC pending", license="BioModels resource files are provided under CC0", license_url="https://www.ebi.ac.uk/training/online/courses/biomodels-quick-tour/what-is-biomodels/", license_status="BIOMODELS_CC0_RESOURCE_EVIDENCE", status_reason="Open gas-fermenting acetogen replacement for the unlicensed and variant-ambiguous MetaCLAU artifact", notes="Host identity changes from C. autoethanogenum to C. ljungdahlii; the two are functionally adjacent, not interchangeable strains."),
    dict(host_id="cacetobutylicum_atcc824", host="Clostridium acetobutylicum", strain="ATCC 824", gem="iCac802", source="Biotechnology for Biofuels article supplement", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC4207355/", year=2014, year_basis="primary publication", publication_id="PMID:25379054;DOI:10.1186/s13068-014-0144-4", reactions=1462, metabolites=1137, genes=802, counts_definition="Primary publication counts; local SBML contains compartment-specific metabolite objects and two additional parsed gene objects", memote_qc="SOURCE_REPORTED_13C_MFA_GENE_DELETION_AND_ENVIRONMENT_VALIDATION", qc_evidence_scope="Primary publication plus local file acquisition; uniform local QC pending", license="CC BY 4.0 article; CC0 applies to article data unless otherwise stated", license_url="https://creativecommons.org/licenses/by/4.0/", license_status="MODEL_SUPPLEMENT_LICENSE_VERIFIED_CC_BY_4_0_DATA_WAIVER", status_reason="Open, directly loadable, strain-matched fallback selected because iCac967 requires an unverified spreadsheet-to-model conversion", notes="Older than iCac967 but reproducibly obtainable as the authors' SBML supplement."),
    dict(host_id="synechocystis_pcc6803", host="Synechocystis sp.", strain="PCC 6803", gem="iJN678", source="BiGG Models / PNAS publication", source_url="https://bigg.ucsd.edu/models/iJN678", year=2012, year_basis="primary publication", publication_id="PMID:22308420", reactions=863, metabolites=795, genes=678, counts_definition="Published/BiGG model counts", memote_qc="SOURCE_PUBLICATION_VALIDATION; UNIFORM_LOCAL_QC_NOT_RUN", qc_evidence_scope="Primary publication; model supports autotrophic, mixotrophic and heterotrophic biomass formulations", license="BiGG resource terms: non-commercial/research/education with notice; commercial permission required", license_url="https://bigg.ucsd.edu/license", license_status="RESOURCE_TERMS_VERIFIED_MODEL_SPECIFIC_REDISTRIBUTION_NOT_CONFIRMED", status_reason="Core photosynthetic host candidate; acquire exact BiGG release and rerun uniform QC", notes="A later paper incorrectly reports 622 genes; the named reconstruction is iJN678 with 678 genes."),
    dict(host_id="ropacus_pd630", host="Rhodococcus opacus", strain="PD630", gem="iGR1773", source="LBLQMM/RhodococcusGSM GitHub / ACS Synthetic Biology", source_url="https://github.com/LBLQMM/RhodococcusGSM", year=2023, year_basis="primary publication", publication_id="PMID:37186551", reactions=3025, metabolites=1956, genes=1773, counts_definition="Publication total model counts", memote_qc="SOURCE_REPORTED_MEMOTE_EVALUATED_SCORE_NOT_TRANSCRIBED", qc_evidence_scope="Publication plus 44 central-carbon 13C-MFA fluxes; no local rerun", license="NOT_CONFIRMED", license_url="", license_status="GITHUB_NOASSERTION_MODEL_LICENSE_NOT_CONFIRMED", status_reason="Oleaginous/aromatic-compound host candidate; pin release and license", notes="Repository exists but GitHub did not identify an SPDX license during this audit."),
    dict(host_id="mcapsulatus_bath", host="Methylococcus capsulatus", strain="Bath", gem="iMcBath", source="ChristianLieven/memote-m-capsulatus pinned GitHub / Frontiers in Microbiology", source_url="https://github.com/ChristianLieven/memote-m-capsulatus", year=2018, year_basis="primary publication", publication_id="DOI:10.3389/fmicb.2018.02947", reactions=913, metabolites=879, genes=730, counts_definition="Pinned repository and parsed model counts", memote_qc="SOURCE_REPOSITORY_MEMOTE_WORKFLOW_AND_PUBLICATION_VALIDATION", qc_evidence_scope="Pinned repository artifact; uniform local QC pending", license="ISC", license_url="https://github.com/ChristianLieven/memote-m-capsulatus/blob/f3ab4c6bf5d78d8c2f0daeaf40e843fe458c8160/LICENSE", license_status="REPOSITORY_LICENSE_VERIFIED_ISC", status_reason="Open C1-assimilation replacement selected for reproducibility and explicit licensing", notes="Methane-oxidizing M. capsulatus is not a biological equivalent of methanol-growing Methylorubrum extorquens AM1; this replacement changes the C1 host capability represented."),
    dict(host_id="aniger_consensus", host="Aspergillus niger", strain="consensus with ATCC 1015 and CBS 513.88 strain-specific variants", gem="iJB1325", source="Fungal Biology and Biotechnology article supplementary", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/", year=2018, year_basis="primary publication", publication_id="PMID:30275963", reactions=2320, metabolites=1818, genes=1325, counts_definition="Published consensus-model counts", memote_qc="SOURCE_REPORTED_373_OF_471_TEST_CASES_PASS", qc_evidence_scope="Publication regression-test suite; no local MEMOTE rerun", license="Publication is open access; model-file license not separately confirmed", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/", license_status="MODEL_FILE_LICENSE_NOT_CONFIRMED", status_reason="Important filamentous-fungus host candidate; choose consensus versus strain-specific artifact explicitly", notes="The host row must not imply that one model is simultaneously both production strains."),
    dict(host_id="kmarxianus_dmku3_1042", host="Kluyveromyces marxianus", strain="DMKU3-1042", gem="iSM996 / Kluyveromyces_marxianus-GEM v1.0.0", source="SysBioChalmers GitHub", source_url="https://github.com/SysBioChalmers/Kluyveromyces_marxianus-GEM", year=2019, year_basis="primary publication", publication_id="PMID:31694544", reactions=1913, metabolites=1531, genes=996, counts_definition="Repository/publication total model counts", memote_qc="SOURCE_MEMOTE_REPORT_AVAILABLE_SCORE_NOT_TRANSCRIBED", qc_evidence_scope="Publication supplement plus carbon/nitrogen/growth validation; no local rerun", license="CC-BY-4.0", license_url="https://github.com/SysBioChalmers/Kluyveromyces_marxianus-GEM/blob/master/LICENSE.md", license_status="REPOSITORY_LICENSE_VERIFIED_RELEASE_SCOPE_TO_CONFIRM", status_reason="Thermotolerant yeast candidate with explicit repository license; acquire and pin v1.0.0 SHA", notes="Species-consensus repository is based on DMKU3-1042 genome/proteome."),
    dict(host_id="opolymorpha_ncyc495", host="Ogataea polymorpha", strain="NCYC 495 leu1.1", gem="iUL909", source="iAMB-RWTH-Aachen/Opol-GSMM support repository / article", source_url="https://github.com/iAMB-RWTH-Aachen/Opol-GSMM", year=2021, year_basis="primary publication", publication_id="DOI:10.1186/s12864-021-07434-3", reactions=2263, metabolites=1639, genes=909, counts_definition="Primary publication Table 1", memote_qc="SOURCE_REPORTED_MEMOTE_45_PERCENT_AND_SBML_VALIDATOR_PASS", qc_evidence_scope="Publication/repository report; no local rerun", license="NOT_CONFIRMED", license_url="", license_status="GITHUB_NOASSERTION_AND_ARTICLE_SAYS_MODEL_ON_REQUEST", status_reason="Methylotrophic/thermotolerant yeast candidate; model access and redistribution permission need confirmation", notes="Repository contains supporting materials, while the article states the model is available from the corresponding author on request."),
    dict(host_id="sstipitis_cbs6054", host="Scheffersomyces stipitis", strain="CBS 6054 (ATCC 58785 / NRRL Y-11545)", gem="iSS884", source="openCOBRA model collection snapshot / primary publication", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3364918/", year=2012, year_basis="primary publication", publication_id="PMID:22663972", reactions=1332, metabolites=922, genes=884, counts_definition="Primary publication counts; local snapshot's SBML object counts are recorded by uniform QC", memote_qc="SOURCE_REPORTED_GLUSCOSE_XYLOSE_ETHANOL_AND_KNOCKOUT_VALIDATION", qc_evidence_scope="Primary publication plus pinned openCOBRA snapshot; uniform local QC pending", license="Primary article and supplied model published under CC BY 2.0; redistribution snapshot is from openCOBRA", license_url="https://creativecommons.org/licenses/by/2.0/", license_status="ORIGINAL_MODEL_PUBLICATION_CC_BY_2_0_SNAPSHOT_PROVENANCE_REVIEW", status_reason="Open machine-readable same-strain fallback selected because iDH814 was not obtainable as a loadable artifact", notes="The snapshot is not an author-maintained release; provenance remains weaker than an official model repository."),
    dict(host_id="llactis_mg1363", host="Lactococcus lactis subsp. cremoris", strain="MG1363", gem="iNF517", source="BiGG Models / Applied Microbiology and Biotechnology", source_url="https://bigg.ucsd.edu/models/iNF517", year=2013, year_basis="primary publication", publication_id="PMID:23974365", reactions=754, metabolites=650, genes=518, counts_definition="Primary publication reports 518 genes although the model identifier is iNF517", memote_qc="SOURCE_REPORTED_EXPERIMENTAL_VALIDATION; UNIFORM_LOCAL_QC_NOT_RUN", qc_evidence_scope="Primary publication; no local rerun", license="BiGG resource terms: non-commercial/research/education with notice; commercial permission required", license_url="https://bigg.ucsd.edu/license", license_status="RESOURCE_TERMS_VERIFIED_MODEL_SPECIFIC_REDISTRIBUTION_NOT_CONFIRMED", status_reason="Food/industrial lactic-acid bacterium candidate; acquire exact BiGG release", notes="The 517-versus-518 gene discrepancy must be checked on the acquired file."),
    dict(host_id="blicheniformis_wx02", host="Bacillus licheniformis", strain="WX-02", gem="iWX1009", source="Research in Microbiology article supplementary", source_url="https://www.sciencedirect.com/science/article/pii/S0923250816000024", year=2016, year_basis="primary publication", publication_id="PMID:26776566", reactions=1762, metabolites=1141, genes=1009, counts_definition="Primary publication total model counts", memote_qc="SOURCE_REPORTED_PHENOTYPE_MICROARRAY_AGREEMENT_76_8_PERCENT", qc_evidence_scope="Primary publication; no MEMOTE/local rerun", license="NOT_CONFIRMED", license_url="", license_status="MODEL_FILE_LICENSE_NOT_CONFIRMED", status_reason="Industrial Bacillus candidate; model file availability and license need verification", notes="Phenotype agreement is not a MEMOTE score."),
    dict(host_id="bmegaterium_dsm319", host="Bacillus megaterium", strain="DSM 319", gem="iJA1121", source="Scientific Reports article supplementary", source_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6904757/", year=2019, year_basis="primary publication", publication_id="DOI:10.1038/s41598-019-55041-w", reactions=1709, metabolites=1349, genes=1121, counts_definition="Primary publication total model counts", memote_qc="SOURCE_REPORTED_CARBON_SOURCE_AGREEMENT_96_PERCENT", qc_evidence_scope="Primary publication; no MEMOTE/local rerun", license="Publication open-access terms; model-specific scope to confirm", license_url="https://pmc.ncbi.nlm.nih.gov/articles/PMC6904757/", license_status="PUBLICATION_TERMS_VISIBLE_MODEL_SCOPE_NEEDS_CONFIRMATION", status_reason="Industrial Bacillus candidate; acquire supplementary artifact and pin version", notes="Selected over older iMZ1055 because iJA1121 is newer and more extensively validated."),
    dict(host_id="lplantarum_wcfs1", host="Lactiplantibacillus plantarum (Lactobacillus plantarum)", strain="WCFS1", gem="iBT721", source="Journal of Biological Chemistry article supplementary / BioModels lineage", source_url="https://www.sciencedirect.com/science/article/pii/S0021925820768390", year=2006, year_basis="primary publication", publication_id="DOI:10.1074/jbc.M606263200", reactions=643, metabolites=531, genes=721, counts_definition="Primary publication total model counts", memote_qc="SOURCE_REPORTED_COMPLEX_MEDIUM_AND_FERMENTATION_VALIDATION; MEMOTE_NOT_REPORTED", qc_evidence_scope="Primary publication; no local rerun", license="Publication CC terms visible; model-record terms not confirmed", license_url="https://www.sciencedirect.com/science/article/pii/S0021925820768390", license_status="MODEL_RECORD_AND_REDISTRIBUTION_TERMS_NEED_CONFIRMATION", status_reason="Common food/probiotic candidate; identify authoritative machine-readable record before acquisition", notes="Modern taxonomy is Lactiplantibacillus; retain Lactobacillus synonym for search compatibility."),
    dict(host_id="salbidoflavus_j1074", host="Streptomyces albidoflavus (Streptomyces albus)", strain="J1074", gem="Salb-GEM", source="SysBioChalmers/Salb-GEM GitHub", source_url="https://github.com/SysBioChalmers/Salb-GEM", year=2021, year_basis="primary publication", publication_id="DOI:10.3390/metabo11050304", reactions=2231, metabolites=1872, genes=1381, counts_definition="Repository/publication total model counts", memote_qc="SOURCE_REPOSITORY_STANDARD_GEM_TESTS_PRESENT_SCORE_NOT_TRANSCRIBED", qc_evidence_scope="Repository/publication; no local rerun", license="CC-BY-4.0", license_url="https://github.com/SysBioChalmers/Salb-GEM/blob/master/LICENSE.md", license_status="REPOSITORY_LICENSE_VERIFIED_RELEASE_SCOPE_TO_CONFIRM", status_reason="Natural-product heterologous-expression host candidate; acquire and release-pin", notes="Current accepted species name differs from the historically common S. albus J1074 label."),
    dict(host_id="cthermocellum_dsm1313", host="Clostridium thermocellum (Acetivibrio thermocellus)", strain="DSM 1313", gem="iCTH669", source="maranasgroup/iCTH669 GitHub / Metabolic Engineering Communications", source_url="https://github.com/maranasgroup/iCTH669", year=2023, year_basis="primary publication", publication_id="PMID:37085141", reactions=913, metabolites=837, genes=669, counts_definition="Primary publication Table 2; prose elsewhere in the paper gives 914/916 reactions, so acquired file must arbitrate", memote_qc="SOURCE_REPORTED_MEMOTE_94_PERCENT", qc_evidence_scope="Primary publication; no local rerun", license="NOT_CONFIRMED", license_url="", license_status="REPOSITORY_HAS_NO_DETECTED_LICENSE", status_reason="Lignocellulose host candidate; exact file counts and permission must be resolved before ingestion", notes="Selected newer iCTH669/DSM1313 instead of the older ATCC27405 models."),
    dict(host_id="creinhardtii", host="Chlamydomonas reinhardtii", strain="CC-503 / genome-reference lineage", gem="iRC1080", source="BioModels MODEL1106200000 / primary publication", source_url="https://www.ebi.ac.uk/biomodels/MODEL1106200000", year=2011, year_basis="primary publication", publication_id="PMID:21811229;DOI:10.1038/msb.2011.52", reactions=2190, metabolites=1068, genes=1080, counts_definition="Publication reports reactions, unique metabolites and named gene scope; BioModels SBML object counts differ and are recorded by uniform QC", memote_qc="SOURCE_REPORTED_TRANSCRIPT_PHYSIOLOGY_AND_LIGHT_GROWTH_VALIDATION", qc_evidence_scope="Primary publication plus BioModels artifact; uniform local QC pending", license="BioModels resource files are provided under CC0", license_url="https://www.ebi.ac.uk/training/online/courses/biomodels-quick-tour/what-is-biomodels/", license_status="BIOMODELS_CC0_RESOURCE_EVIDENCE", status_reason="Open, archived, experimentally validated photosynthetic model selected because iCre1355 repository has no detected model license", notes="Older and smaller than iCre1355; selected for release identity and redistribution clarity, not recency."),
]


FIELDS = [
    "ordinal", "host_id", "host", "strain", "gem", "source", "source_url",
    "year", "year_basis", "publication_id", "reactions", "metabolites",
    "genes", "counts_definition", "memote_qc", "qc_evidence_scope",
    "license", "license_url", "license_status", "current_status",
    "status_reason", "local_snapshot", "model_file_sha256",
    "verification_level", "notes",
]


def read_local_rows() -> list[dict[str, str]]:
    with LOCAL_REGISTRY.open(encoding="utf-8", newline="") as handle:
        source_rows = {row["host_id"]: row for row in csv.DictReader(handle, delimiter="\t")}

    rows = []
    for host_id, meta in LOCAL_META.items():
        src = source_rows[host_id]
        if src["mapping_readiness"] == "available":
            current_status = "LOCAL_MAPPING_READY_UNIFORM_QC_PENDING"
        elif src["mapping_readiness"] == "limited_identifier_coverage":
            current_status = "LOCAL_MAPPING_LIMITED_UNIFORM_QC_PENDING"
        else:
            current_status = "LOCAL_MAPPING_UNAVAILABLE_UNIFORM_QC_PENDING"
        rows.append({
            "host_id": host_id,
            **meta,
            "source": src["model_source"],
            "source_url": src["source_url"],
            "reactions": int(src["reaction_count"]),
            "metabolites": int(src["metabolite_count"]),
            "genes": int(src["gene_count"]),
            "counts_definition": "Locally parsed snapshot object counts from Phase-0 audit",
            "memote_qc": src["uniform_qc_status"],
            "qc_evidence_scope": meta["source_qc"],
            "license": src["license_claim"],
            "license_url": src["license_url"],
            "license_status": src["license_status"],
            "current_status": current_status,
            "status_reason": src["current_mapping_use_tier"],
            "local_snapshot": True,
            "model_file_sha256": src["cache_sha256"],
            "verification_level": "LOCAL_FILE_SHA_AND_STATIC_PARSE_VERIFIED",
            "notes": src["key_risks"],
        })
    return rows


def build_rows() -> list[dict]:
    rows = read_local_rows()
    for item in CANDIDATES:
        rows.append({
            **item,
            "current_status": "CANDIDATE_SELECTION_INPUT_SEE_FREEZE_AND_QC",
            "local_snapshot": False,
            "model_file_sha256": "",
            "verification_level": "PUBLICATION_OR_OFFICIAL_REPOSITORY_METADATA_VERIFIED",
        })
    for ordinal, row in enumerate(rows, start=1):
        row["ordinal"] = ordinal
    return rows


def write_tsv(rows: list[dict]) -> None:
    with OUT_TSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS, delimiter="\t", extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def write_json(rows: list[dict]) -> None:
    payload = {
        "schema_version": "2026.09.1-candidate-registry-v1",
        "as_of_date": "2026-09-13",
        "scope": "30-host candidate registry; no database or webpage changes",
        "count_semantics": "Counts retain the source definition and are not comparable until the exact files are parsed under one toolchain.",
        "hosts": rows,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def md_cell(value) -> str:
    if value in (None, ""):
        return "—"
    if isinstance(value, int):
        return f"{value:,}"
    return str(value).replace("|", "\\|")


def write_md(rows: list[dict]) -> None:
    statuses = Counter(row["current_status"] for row in rows)
    license_counts = Counter(row["license_status"] for row in rows)
    lines = [
        "# ReactEnzDB candidate registry for 30 hosts (2026-09)",
        "",
        "> Updated 13 September 2026. This registry fixes the candidate set and defines the sources. See `host_model_freeze_202609.*` and the QC reports for file acquisition, checksums, uniform quality control and subsequent status changes. Generating this registry leaves the database and website unchanged.",
        "",
        "## Findings",
        "",
        f"- **Registry.** The 30 rows have 30 distinct `host_id` values. They cover 12 local snapshots and 18 additional candidates.",
        f"- **Initial status.** Among the local models, {statuses['LOCAL_MAPPING_READY_UNIFORM_QC_PENDING']} were ready for mapping, one had limited mapping and one had no mapping available. The freeze and QC reports track acquisition and review of the 18 additional candidates.",
        "- **Counting conventions.** Reaction, metabolite and gene counts come from local objects, published totals or published counts of unique entities or counts excluding exchange and transport. These differences preclude ranking the 30 models by size.",
        "- **Interpretation.** The proposed panel spans bacteria, yeasts, filamentous fungi, actinomycetes, cyanobacteria and microalgae. It also covers methylotrophy, gas fermentation and lignocellulose applications. This breadth supports an initial candidate panel. Inclusion depends on file availability, license terms, uniform quality checks and ReactEnzDB mapping coverage.",
        "- **Recommendation.** Work in batches. Confirm licenses and pin sources, obtain and hash files, parse and check them consistently, map reactions and then load a staging copy. Keep the 18 candidates out of production pending review.",
        "- **Licensing.** `NOT_CONFIRMED`, an open article license or general resource terms alone do not establish permission to redistribute model files. Review each selected release separately.",
        "",
        "## Core registry fields",
        "",
        "| # | Host | Strain | GEM | Source | Year | Reactions | Metabolites | Genes | MEMOTE/QC | License | Current status |",
        "|---:|---|---|---|---|---:|---:|---:|---:|---|---|---|",
    ]
    for row in rows:
        values = [
            row["ordinal"], row["host"], row["strain"], row["gem"], row["source"],
            str(row["year"]), row["reactions"], row["metabolites"], row["genes"],
            row["memote_qc"], row["license"], row["current_status"],
        ]
        lines.append("| " + " | ".join(md_cell(value) for value in values) + " |")

    lines += [
        "",
        "## Counting conventions and open questions",
        "",
        "1. **Curation status.** The 10 local `mapping_ready` entries have an exact mapping layer available. Reserve `curated` for later review. All 12 local models still require uniform COBRA, libSBML and MEMOTE checks, growth tests in declared media, and review of blocked reactions, mass and charge balance and objectives.",
        "2. **iLC858.** The publication lists 982 cytoplasmic reactions excluding exchange and transport, and 1,096 unique metabolites. Record total SBML object counts when the file becomes available before comparing model sizes.",
        "3. **Host identity.** Two substitutions changed the host. `iHN637 / C. ljungdahlii` replaced `MetaCLAU / C. autoethanogenum`, and `iMcBath / M. capsulatus Bath` replaced `iRP911 / M. extorquens AM1`. The replacements have related functions but represent different hosts.",
        "4. **iNF517.** The abstract reports 518 genes, a count that differs from the number in the model name. Retain the published value alongside the count parsed from the BiGG file.",
        "5. **iCTH669.** Table 2 reports 913 reactions, while the text reports 914 or 916. Use the table value provisionally and the parsed count from the pinned file for the final release.",
        "6. **Species and strain scope.** iJB1325 is a consensus model with ATCC 1015 and CBS 513.88 variants. The K. marxianus repository describes a species consensus based on DMKU3-1042. Display these distinctions explicitly.",
        "",
        "## Checks before freezing the panel",
        "",
        "Advance a `candidate` only when all of the following conditions hold. Restrict SQLite writes to staging copies.",
        "",
        "- Pin the release, tag or commit and original download URL, and record the SHA-256 checksum of the model file.",
        "- Confirm that the license covers caching, conversion and redistribution as intended. Open access to the paper or a repository marked `NOASSERTION` is insufficient.",
        "- Use a common version-pinned COBRApy, libSBML and MEMOTE environment to check parsing, objectives, growth in declared media, blocked reactions, mass and charge balance, gene–protein–reaction rules and annotation coverage.",
        "- Preserve original IDs, standardized IDs, exact mappings and EC-based context separately. Unmatched entries do not establish biological absence.",
        "- Distinguish `candidate`, `mapping_ready_qc_pending`, `qc_passed_mapping_pending`, `eligible_for_curated_review` and `curated` in the interface.",
        "- Verify staging row counts, unique keys, sources, licenses, hashes, QC reports and recovery points before requesting approval for migration to production.",
        "",
        "## Primary sources for review",
        "",
        "- BiGG Models license: https://bigg.ucsd.edu/license",
        "- V. natriegens iLC858: https://pmc.ncbi.nlm.nih.gov/articles/PMC10090949/",
        "- Z. mobilis iZM4_478: https://pmc.ncbi.nlm.nih.gov/articles/PMC7451989/",
        "- C. ljungdahlii iHN637: https://pmc.ncbi.nlm.nih.gov/articles/PMC4222884/",
        "- C. acetobutylicum iCac802: https://pmc.ncbi.nlm.nih.gov/articles/PMC4207355/",
        "- Synechocystis iJN678: https://pmc.ncbi.nlm.nih.gov/articles/PMC3289291/",
        "- R. opacus iGR1773: https://pubmed.ncbi.nlm.nih.gov/37186551/",
        "- M. capsulatus iMcBath: https://github.com/ChristianLieven/memote-m-capsulatus",
        "- A. niger iJB1325: https://pmc.ncbi.nlm.nih.gov/articles/PMC6158834/",
        "- K. marxianus iSM996: https://github.com/SysBioChalmers/Kluyveromyces_marxianus-GEM",
        "- O. polymorpha iUL909: https://pmc.ncbi.nlm.nih.gov/articles/PMC7962355/",
        "- S. stipitis iSS884: https://pmc.ncbi.nlm.nih.gov/articles/PMC3364918/",
        "- L. lactis iNF517: https://pubmed.ncbi.nlm.nih.gov/23974365/",
        "- B. licheniformis iWX1009: https://pubmed.ncbi.nlm.nih.gov/26776566/",
        "- B. megaterium iJA1121: https://pmc.ncbi.nlm.nih.gov/articles/PMC6904757/",
        "- L. plantarum iBT721: https://www.sciencedirect.com/science/article/pii/S0021925820768390",
        "- Salb-GEM: https://github.com/SysBioChalmers/Salb-GEM",
        "- C. thermocellum iCTH669: https://www.sciencedirect.com/science/article/pii/S1096717623000551",
        "- C. reinhardtii iRC1080: https://pmc.ncbi.nlm.nih.gov/articles/PMC3202792/",
        "",
        "The files `host_30_candidate_registry.tsv` and `host_30_candidate_registry.json` provide record-level evidence, count definitions, license status, checksums and risks. Check licensing for each release.",
        "",
        "## Automated checks",
        "",
        f"- Rows: {len(rows)}",
        f"- Unique host IDs: {len({row['host_id'] for row in rows})}",
        f"- Local snapshots with recorded checksums: {sum(bool(row['model_file_sha256']) for row in rows)}",
        f"- New candidates awaiting file acquisition: {sum(not row['local_snapshot'] for row in rows)}",
        f"- Distinct license status categories: {len(license_counts)}. This counts categories, not approvals.",
    ]
    OUT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def validate(rows: list[dict]) -> None:
    assert len(rows) == 30, len(rows)
    ids = [row["host_id"] for row in rows]
    assert len(ids) == len(set(ids)), "duplicate host_id"
    assert [row["ordinal"] for row in rows] == list(range(1, 31))
    for row in rows:
        for key in FIELDS:
            assert key in row, (row["host_id"], key)
        for key in ("reactions", "metabolites", "genes"):
            assert isinstance(row[key], int) and row[key] >= 0, (row["host_id"], key)
        if row["local_snapshot"]:
            assert len(row["model_file_sha256"]) == 64, row["host_id"]
        else:
            assert not row["model_file_sha256"], row["host_id"]


def main() -> None:
    rows = build_rows()
    validate(rows)
    write_tsv(rows)
    write_json(rows)
    write_md(rows)
    print(json.dumps({
        "rows": len(rows),
        "unique_host_ids": len({row['host_id'] for row in rows}),
        "local_snapshots": sum(row["local_snapshot"] for row in rows),
        "extended_candidate_rows": sum(not row["local_snapshot"] for row in rows),
        "statuses": Counter(row["current_status"] for row in rows),
        "outputs": [str(OUT_MD), str(OUT_TSV), str(OUT_JSON)],
    }, ensure_ascii=False, default=dict, indent=2))


if __name__ == "__main__":
    main()
