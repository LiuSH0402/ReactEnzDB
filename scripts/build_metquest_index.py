"""Build the public 1–3 reaction index with upstream MetQuest 0.1.34.

Usage: python build_metquest_index.py ecoli_1.2.zip metquest-0.1.34.tar.gz OUTPUT.json
Requires NetworkX and NumPy. The SBML model and algorithm archives are pinned below.
"""
import contextlib
import hashlib
import io
import json
from collections import defaultdict
from pathlib import Path
import sys
import tarfile
import tempfile
import xml.etree.ElementTree as ET
import zipfile

import networkx as nx

COFACTORS = {"M_h_c", "M_h2o_c"}
MAX_STEPS = 3


def verify(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected archive checksum: {path.name}")


def load_model(archive):
    with zipfile.ZipFile(archive) as bundle:
        root = ET.fromstring(bundle.read("ecoli_1.2/ecoli_1.2_cobra.xml"))
    compartments = {e.get("id"): e.get("name") for e in root.findall("{*}model/{*}listOfCompartments/{*}compartment")}
    species = {e.get("id"): [e.get("name"), compartments[e.get("compartment")]]
               for e in root.findall("{*}model/{*}listOfSpecies/{*}species")
               if e.get("compartment") != "b" and e.get("boundaryCondition") != "true"}
    reactions = {}
    for e in root.findall("{*}model/{*}listOfReactions/{*}reaction"):
        rid = e.get("id")
        if not rid or rid.startswith(("R_EX_", "R_DM_", "R_SK_")) or "biomass" in rid.lower():
            continue
        sides = [frozenset(x.get("species") for x in e.findall(f"{{*}}{side}/{{*}}speciesReference"))
                 for side in ("listOfReactants", "listOfProducts")]
        left, right = sides
        if not left or not right or not (left | right).issubset(species):
            continue
        bounds = {x.get("id"): float(x.get("value")) for x in e.findall(".//{*}parameter")}
        if bounds["UPPER_BOUND"] > 0:
            reactions[rid] = (left, right, e.get("name"))
        if bounds["LOWER_BOUND"] < 0:
            reactions["~" + rid] = (right, left, e.get("name"))
    return species, reactions


def pathways(source, reactions, consumers, find_pathways):
    seeds = COFACTORS | {source}
    available = seeds.copy()
    frontier = seeds.copy()
    graph = nx.DiGraph()
    # Each admitted reaction needs all substrates. At most n rounds can
    # contribute a reaction to an acyclic route of at most n reactions.
    for _ in range(MAX_STEPS):
        produced = set()
        for rid in sorted({r for s in frontier for r in consumers[s]}):
            substrates, products, _ = reactions[rid]
            if rid in graph or not substrates <= available:
                continue
            graph.add_node(rid, bipartite=1)
            for met in sorted(substrates | products):
                graph.add_node(met, bipartite=0)
            graph.add_edges_from((s, rid) for s in sorted(substrates))
            graph.add_edges_from((rid, p) for p in sorted(products))
            produced.update(products)
        frontier = produced - available
        available.update(frontier)
        if not frontier:
            break
    if graph.number_of_nodes() == 0:
        return {}
    with contextlib.redirect_stdout(io.StringIO()):
        table, _, _ = find_pathways(graph, seeds, MAX_STEPS)
    results = {}
    for target, groups in table.items():
        if target in seeds:
            continue
        unique = set()
        for paths in groups.values():
            for path in paths:
                if not 1 <= len(path) <= MAX_STEPS:
                    continue
                # Require an actual contribution from the chosen source.
                # Drop paths that run one reaction in both directions.
                if not any(source in reactions[r][0] - reactions[r][1] for r in path):
                    continue
                if len({r.lstrip("~") for r in path}) != len(path):
                    continue
                # Reject incidental source consumption on a side branch. If
                # cofactors alone can reach the target using this same set,
                # the displayed route would misrepresent the selected source.
                reached = set(COFACTORS)
                for _ in path:
                    for rid in sorted(path):
                        if reactions[rid][0] <= reached:
                            reached.update(reactions[rid][1])
                if target in reached:
                    continue
                ordered = []
                reached = seeds.copy()
                for _ in path:
                    ready = sorted(r for r in path - set(ordered) if reactions[r][0] <= reached)
                    if not ready:
                        break
                    ordered.extend(ready)
                    for rid in ready:
                        reached.update(reactions[rid][1])
                if len(ordered) == len(path) and target in reached:
                    unique.add(tuple(ordered))
        if unique:
            results[target] = sorted(unique, key=lambda route: (len(route), route))
    return results


def main():
    model, code, output = map(Path, sys.argv[1:])
    verify(model, "cad1de850b0a83c9ba581635eede1d6b6c3e7385fb3af1030bac4e48ff103cfd")
    verify(code, "3f5522c183160fc8a8ffa34c542f72dc0440725f0f15c29ee4218acd5eb3773b")
    species, reactions = load_model(model)
    consumers = defaultdict(list)
    for rid, (substrates, _, _) in reactions.items():
        for s in substrates:
            consumers[s].append(rid)
    with tempfile.TemporaryDirectory() as tmp, tarfile.open(code) as archive:
        pkg = Path(tmp) / "metquest"
        pkg.mkdir()
        (pkg / "__init__.py").touch()
        for module in ("pathway_assembler", "guided_bfs", "generate_partitions"):
            filename = module + ".py"
            (pkg / filename).write_bytes(archive.extractfile("metquest-0.1.34/metquest/" + filename).read())
        sys.path.insert(0, tmp)
        from metquest.pathway_assembler import find_pathways
        routes = {}
        for source in sorted(species.keys() - COFACTORS):
            targets = pathways(source, reactions, consumers, find_pathways)
            if targets:
                routes[source] = targets
    names = {r.lstrip("~"): v[2] for r, v in reactions.items()}
    for seed in COFACTORS:
        del species[seed]
    data = dict(species=species, reactions=names, routes=routes)
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix(".tmp")
    temp.write_text(json.dumps(data, sort_keys=True, separators=(",", ":")), encoding="utf-8")
    temp.replace(output)
    print(len(species), "selectable metabolites;", sum(map(len, routes.values())), "connected pairs")


if __name__ == "__main__":
    main()
