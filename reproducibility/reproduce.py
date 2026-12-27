"""Recompute manuscript counts from archived public TSVs. Python 3.10+, standard library."""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import json
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parent
SUP = ROOT / "supplementary_tables"
csv.field_size_limit(32 * 1024 * 1024)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def rows(path):
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt", encoding="utf-8-sig", newline="") as source:
        yield from csv.DictReader(source, delimiter="\t")


def verify(condition, message):
    if not condition:
        raise ValueError(message)


def write_table(folder, name, header, data):
    with (folder / (name + ".tsv")).open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, delimiter="\t", lineterminator="\n")
        writer.writerow(header)
        writer.writerows(data)


def checked_inputs(folder):
    tables = {}
    for item in read(ROOT / "inputs.json")["files"]:
        path = folder / item["name"]
        verify(path.is_file(), f"Missing {path}")
        verify(hashlib.sha256(path.read_bytes()).hexdigest() == item["sha256"], f"Snapshot mismatch: {path.name}")
        tables[item["name"].split(".")[0]] = path
    return tables


def comparison(out):
    types = list(rows(SUP / "S4A_types.tsv"))
    functions = list(rows(SUP / "S4B_functions.tsv"))
    selected = [r["Resource"] for r in rows(ROOT / "figure1/1D_selection.tsv")]
    resources = {r["Resource"]: r for r in types}
    verify(len(types) == len(resources) == 19 and len(functions) == 10, "Resource count")
    verify(len(set(selected)) == 10, "Figure 1D subset")
    for r in types + functions:
        marks = [v for k, v in r.items() if k not in ("Resource", "n")]
        verify(set(marks) <= {"✓", "-"}, "Unknown matrix mark")
        if "n" in r:
            verify(len(marks) == 13 and marks.count("✓") == int(r["n"]), r["Resource"])
    header = list(types[0])[:-1]
    write_table(out, "Figure_1D", header, ([resources[k][h] for h in header] for k in selected))
    evidence = {r["Resource"].replace("RetroBioCat (database and planner)", "RetroBioCat")
                for r in rows(SUP / "S4_sources.tsv") if r["Primary link"].startswith("http")}
    verify(set(resources) <= evidence, "Missing S4 resource locator")
    verify(len(functions) == len({r["Resource"] for r in functions})
           and {r["Resource"] for r in functions} == set(selected), "S4B resource subset")
    return {k: int(v["n"]) for k, v in resources.items()}


def case(out, archive):
    folder = ROOT / "acetate_case"
    route = read(folder / "route.json")
    checks = list(rows(folder / "model_checks.tsv"))
    steps = route["steps"]
    verify(len(checks) == len({(r["reaction"], r["model"]) for r in checks}) == 60, "S5 grid")
    supported = [{r["model"] for r in checks if r["reaction"] == step["reaction"]
                  and r["status"] == "SUPPORTED_IN_MODEL_RECORD"} for step in steps]
    shared = sorted(set.intersection(*supported))
    verify(shared == sorted(r["Model"] for r in rows(SUP / "S5B_shared_models.tsv")), "S5B models")
    for step in steps:
        verify(step["selected"] in step["candidates"], "Selected enzyme missing")
    if archive:
        with zipfile.ZipFile(archive) as bundle:
            for name, receipt in read(folder / "receipts.json").items():
                verify(hashlib.sha256(bundle.read(name + ".json")).hexdigest() == receipt["sha256"], name)
            planner = json.loads(bundle.read("planner.json"))
            verify(len(planner["pathways"]) == route["n_returned"], "S5 proposal count")
            verify(planner["pathways"][route["rank"] - 1]["rank"] == route["rank"], "S5 route rank")
            raw = json.loads(bundle.read("models.json"))
            names = {m["release_id"]: m["model_name"] for m in raw["summaries"]}
            cells = {(s["reaction_id"], names[h["release_id"]], h["direction_check"]["status"])
                     for s in raw["steps"] for h in s["hosts"]}
            verify(cells == {(r["reaction"], r["model"], r["status"]) for r in checks}, "Raw S5 grid")
    write_table(out, "S5B", ["model"], [[m] for m in shared])
    return [len(s["candidates"]) for s in steps] + [len(a) for a in supported] + [len(shared)]


def core(files, out):
    def table(name):
        return rows(files[name])

    reactions = {r["reaction_id"] for r in table("web_reactions")}
    sequences = {r["biopart_id"]: r["has_sequence"] == "1" for r in table("web_enzymes")}
    links = defaultdict(set)
    enzymes = set()
    for r in table("web_reaction_enzymes"):
        rid, eid = r["reaction_id"], r["biopart_id"]
        verify(rid in reactions and eid in sequences, "Dangling association")
        links[rid].add(eid)
        enzymes.add(eid)
    distribution = Counter(len(links.get(r, ())) for r in reactions)
    bins = [distribution[0], distribution[1], sum(distribution[i] for i in range(2, 6)),
            sum(distribution[i] for i in range(6, 11)), sum(n for i, n in distribution.items() if i > 10)]
    labels = ["0", "1", "2–5", "6–10", "≥11"]
    write_table(out, "Figure_1B", ["enzymes", "reactions", "percent"],
                ([k, v, round(100 * v / len(reactions), 2)] for k, v in zip(labels, bins)))
    compounds, smiles, pairs = set(), set(), set()
    for r in table("web_reaction_compounds"):
        cid = r["compound_id"]
        compounds.add(cid)
        pairs.add((r["reaction_id"], cid))
        if r["smiles"].strip():
            smiles.add(cid)
    parameters, measured, assigned = set(), set(), set()
    for r in table("web_kinetics"):
        parameters.add(r["kinetic_id"])
        measured.add(r["biopart_id"])
        if r["reaction_id"].strip():
            assigned.add(r["kinetic_id"])
    # The website uses the exact lowercase key. Other namespaces include secondary identifiers.
    uni = {r["entity_id"] for r in table("web_xrefs") if r["entity_type"] == "enzyme" and r["xref_db"] == "uniprot"}
    pdb = {r["biopart_id"] for r in table("web_pdb_mappings")}
    af = {r["biopart_id"] for r in table("web_alphafold_mappings") if r["status"] == "found"}
    counts = {"Reactions": len(reactions), "Enzyme records": len(sequences),
              "Reaction–enzyme associations": sum(map(len, links.values())), "Compounds": len(compounds),
              "Compound–reaction associations": len(pairs), "Reactions linked to at least one enzyme": len(links),
              "Enzyme records linked to at least one reaction": len(enzymes), "Compounds with SMILES": len(smiles),
              "Enzyme records with sequences": sum(sequences.values()), "Enzyme records mapped to UniProt": len(uni),
              "Enzyme records mapped to PDB": len(pdb), "Enzyme records mapped to AlphaFold": len(af),
              "Kinetic parameter records": len(parameters), "Enzyme records with kinetic parameters": len(measured)}
    counts.update({f"Reactions with {label} linked " + ("enzyme" if label == "1" else "enzymes"): n
                   for label, n in zip(labels, bins)})
    result = {"S1": counts, "kinetics_by_scope": [len(assigned), len(parameters) - len(assigned)]}
    fields = dict(zip(["Expression host", "Strain or cell line", "Vector", "Promoter", "Tag", "Inducer",
                       "Expression temperature", "Expression time", "Cofactor supplementation", "Expression detected",
                       "Solubility", "Activity", "Purification", "Yield text", "Negative-result text"],
                      "host_name strain_or_cell_line vector promoter tag inducer expression_temperature_c expression_time_text cofactor_supplementation expression_detected solubility activity purification yield_text negative_result_text".split()))
    candidates, pubs, proteins = {}, set(), set()
    row_count = 0
    for r in table("experimental_expression_candidates"):
        row_count += 1
        key = r["candidate_id"]
        flags = [r[k].strip().lower() not in ("", "not_reported") for k in fields.values()]
        verify(key and candidates.setdefault(key, flags) == flags, "Inconsistent candidate coverage")
        if r["pmid"]:
            pubs.add(r["pmid"])
        if r["biopart_id"]:
            proteins.add(r["biopart_id"])
    coverage = dict(zip(fields, map(sum, zip(*candidates.values()))))
    counts["Distinct expression candidate records"] = len(candidates)
    result.update(S2=coverage, expression_rows=row_count, expression_publications=len(pubs), expression_enzymes=len(proteins))
    write_table(out, "S2", ["field", "candidates", "coverage_percent"],
                ([k, v, round(100 * v / len(candidates), 2)] for k, v in coverage.items()))
    models = {r["model"]: int(r["mapped"].replace(",", "")) for r in rows(SUP / "S3_models.tsv")}
    counts["Host model versions"] = len(models)
    mapped = {k: set() for k in models}
    evidence = defaultdict(set)
    total = 0
    for r in table("host_model_reaction_matches"):
        total += 1
        model, rid = r["model_name"], r["reactenz_reaction_id"]
        mapped[model].add(rid)
        if 1 in json.loads(r["model_allowed_display_directions_json"]):
            evidence[rid].add(model)
    write_table(out, "S3", ["model", "mapped_reactions"], ([k, len(v)] for k, v in mapped.items()))
    verify({k: len(v) for k, v in mapped.items()} == models, "Model counts differ from S3")
    result.update(host_matches=total, mapped_reactions=len(set.union(*mapped.values())),
                  mapped_models=sum(bool(v) for v in mapped.values()))
    write_table(out, "S1B", ["item", "count"], counts.items())
    steps = read(ROOT / "acetate_case/route.json")["steps"]
    cells = list(rows(ROOT / "acetate_case/model_checks.tsv"))
    for step in steps:
        rid = step["reaction"]
        verify(set(step["candidates"]) == links[rid], f"S5 enzyme set: {rid}")
        allowed = {c["model"] for c in cells if c["reaction"] == rid and c["status"] == "SUPPORTED_IN_MODEL_RECORD"}
        verify(step["direction"] == "forward" and evidence[rid] == allowed, f"S5 model set: {rid}")
    first = ["Compounds", "Reactions", "Enzyme records", "Compound–reaction associations",
             "Reaction–enzyme associations"]
    write_table(out, "Figure_1A", ["entity", "count"], ([k, counts[k]] for k in first))
    group_map = {r["model"]: r["group"] for r in rows(ROOT / "figure1/1C_model_groups.tsv")}
    verify(group_map.keys() == models.keys(), "Figure 1C roster")
    groups = Counter(group_map.values())
    verify(groups == {"Bacteria": 22, "Yeasts": 6, "Filamentous fungi": 1, "Green algae": 1}, "Figure 1C groups")
    displayed = ["Expression host", "Strain or cell line", "Vector", "Purification",
                 "Expression time", "Tag", "Expression temperature"]
    write_table(out, "Figure_1C", ["section", "item", "count", "denominator"],
                [["expression", k, coverage[k], len(candidates)] for k in displayed] +
                [["model version", k, v, len(models)] for k, v in groups.items()])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tables", type=Path, help="Directory containing the ten pinned public TSV.GZ files")
    parser.add_argument("--receipts", type=Path, help="Optional original Table S5 receipt ZIP")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    expected = read(ROOT / "expected_results/manuscript.json")
    actual = {"S5_counts": case(args.out, args.receipts)}
    types = comparison(args.out)
    if args.tables:
        actual.update(core(checked_inputs(args.tables), args.out))
    else:
        print("Summary-only check. Public table recomputation skipped.")
    report = dict(results=actual, documented_types=types, public_tables_checked=bool(args.tables),
                  raw_receipts_checked=bool(args.receipts))
    (args.out / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for k, value in actual.items():
        verify(value == expected[k], f"Mismatch in {k}. Compare results.json to expected_results/manuscript.json")
    print("PASS", ", ".join(actual))


if __name__ == "__main__":
    main()
