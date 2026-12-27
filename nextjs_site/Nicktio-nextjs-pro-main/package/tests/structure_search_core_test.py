import hashlib
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/reaction_smiles_search.py"


class StructureSearchCoreTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="reactenz-structure-", dir=os.environ.get("REACTENZDB_TEST_TMP"))
        self.folder = Path(self.temporary.name)
        self.db = self.folder / "release.sqlite"
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.executescript("""
                CREATE TABLE web_reaction_compounds (reaction_id TEXT, compound_id TEXT, compound_name TEXT, chebi_id TEXT, pubchem_id TEXT, smiles TEXT, side TEXT, stoichiometry TEXT);
                CREATE TABLE web_reaction_ids (reaction_id TEXT, reactenz_reaction_id TEXT);
                CREATE TABLE web_reactions (reaction_id TEXT, reaction_direction TEXT, reaction_equation_display TEXT, enzyme_count INTEGER, kinetics_count INTEGER, all_participants_have_smiles INTEGER, ec_number TEXT, rhea_id TEXT, kegg_reaction_id TEXT, metacyc_reaction_id TEXT);
            """)
        for number, left, right, name in [
            (1, "CCO", "[H]C(C)=O", "ethanol"),
            (2, "OCC", "O=CC", "ethanol"),
            (3, "CCCO", "CC=O", "propanol"),
            (4, "CC=O", "CCO", "acetaldehyde"),
            (5, "N[C@H](C)C(=O)O", "CC=O", "alanine A"),
            (6, "N[C@@H](C)C(=O)O", "CC=O", "alanine B"),
            (7, "[13CH3]CO", "CC=O", "isotope ethanol"),
            (8, "CC[O-]", "CC=O", "ethoxide"),
            (9, "[CH3:5][CH2:4][OH:3]", "CC=O", "ethanol"),
        ]:
            self.add_reaction(number, left, right, name)

    def tearDown(self):
        self.temporary.cleanup()

    def add_reaction(self, number, left, right, name="ethanol"):
        id = f"R{number:05d}"
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("INSERT INTO web_reaction_ids VALUES (?, ?)", (id, id))
            conn.execute("INSERT INTO web_reactions VALUES (?, '=>', '', 1, 0, 1, NULL, NULL, NULL, NULL)", (id,))
            right_name = "ethanol" if right == "CCO" else "acetaldehyde"
            for index, (smiles, side, label) in enumerate([(left, "left", name), (right, "right", right_name)]):
                chebi = "CHEBI:16236" if name == "ethanol" and side == "left" else None
                conn.execute("INSERT INTO web_reaction_compounds VALUES (?, ?, ?, ?, NULL, ?, ?, NULL)", (id, f"compound-{id}-{index}", label, chebi, smiles, side))

    def search(self, substrates, products="", mode="complete", offset=0, limit=50):
        env = {**os.environ, "REACTENZDB_STRUCTURE_CACHE": str(self.folder / "cache")}
        lookup = self.folder / "retrosynthesis_reaction_lookup.sqlite"
        build = subprocess.run([sys.executable, str(SCRIPT.with_name("retrosynthesis_mapping.py")), "--build", "--db", str(self.db), "--index", str(lookup)], env=env, capture_output=True, text=True, encoding="utf8", timeout=20)
        self.assertEqual(build.returncode,0,build.stderr)
        run = subprocess.run([sys.executable, str(SCRIPT), "--db", str(self.db), "--substrates", substrates, "--products", products, "--match-mode", mode, "--offset", str(offset), "--limit", str(limit)], env=env, capture_output=True, text=True, encoding="utf8", timeout=20)
        self.assertEqual(run.returncode, 0, run.stderr)
        return json.loads(run.stdout)

    def ids(self, result):
        return {row["reactenz_reaction_id"] for row in result["rows"]}

    def test_equivalent_smiles_names_and_mapped_atoms_match_the_same_population(self):
        expected = {"R00001", "R00002", "R00008", "R00009"}
        for left, right in [("CCO", "CC=O"), ("OCC", "[H]C(C)=O"), ("ethanol", "acetaldehyde")]:
            self.assertEqual(self.ids(self.search(left, right)), expected)

    def test_identity_keeps_stereochemistry_isotopes_charge_and_side(self):
        self.assertEqual(self.ids(self.search("N[C@H](C)C(=O)O")), {"R00005"})
        self.assertEqual(self.ids(self.search("N[C@@H](C)C(=O)O")), {"R00006"})
        self.assertEqual(self.ids(self.search("[13CH3]CO")), {"R00007"})
        self.assertEqual(self.ids(self.search("CC[O-]")), {"R00008"})
        self.assertNotIn("R00004", self.ids(self.search("CCO", "CC=O")))
        self.assertEqual(self.ids(self.search("N[C@H](C)C(=O)O", "CC=O")), {"R00005"})
        self.assertEqual(self.ids(self.search("N[C@@H](C)C(=O)O", "CC=O")), {"R00006"})
        self.assertEqual(self.ids(self.search("[13CH3]CO", "CC=O")), {"R00007"})
        self.assertEqual(self.search("NC(C)C(=O)O", "CC=O")["total"], 0)
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("UPDATE web_reactions SET reaction_direction='<= ' WHERE reaction_id='R00004'")
            conn.execute("UPDATE web_reactions SET reaction_direction=trim(reaction_direction)")
        reversed_row = next(row for row in self.search("CCO", "CC=O")["rows"] if row["reactenz_reaction_id"] == "R00004")
        self.assertEqual(reversed_row["structure_match"]["orientation"], "reversed")
        self.assertEqual(reversed_row["structure_match"]["direction_status"], "supported_by_reference")


    def test_similar_candidates_are_found_even_when_exact_matches_exist(self):
        complete = self.search("CCO", "CC=O")
        related = self.search("CCO", "CC=O", "related")
        self.assertIn("R00003", self.ids(related))
        self.assertTrue(self.ids(complete).isdisjoint(self.ids(related)))
        propanol = next(row for row in related["rows"] if row["reactenz_reaction_id"] == "R00003")
        self.assertIn("fingerprint", propanol["match_methods"])
        self.assertEqual(self.ids(related), self.ids(self.search("ethanol", "acetaldehyde", "related")))
        self.assertIn("R00003", self.ids(self.search("CHEBI:16236", mode="related")))

    def test_derived_index_is_reused_and_invalidated_without_writing_release(self):
        before = hashlib.sha256(self.db.read_bytes()).hexdigest()
        self.search("CCO")
        indexes = list((self.folder / "cache").glob("structures-*.sqlite"))
        self.assertEqual(len(indexes), 1)
        first_mtime = indexes[0].stat().st_mtime_ns
        self.search("OCC")
        self.assertEqual(indexes[0].stat().st_mtime_ns, first_mtime)
        self.assertEqual(hashlib.sha256(self.db.read_bytes()).hexdigest(), before)
        self.add_reaction(10, "CCO", "CC=O")
        self.assertIn("R00010", self.ids(self.search("CCO", "CC=O")))
        self.assertEqual(len(list((self.folder / "cache").glob("structures-*.sqlite"))), 2)

    def test_pagination_does_not_change_the_population(self):
        first = self.search("CCO", "CC=O", limit=2)
        second = self.search("CCO", "CC=O", offset=2, limit=2)
        self.assertEqual(first["total"], 4)
        self.assertEqual(second["total"], 4)
        self.assertTrue(self.ids(first).isdisjoint(self.ids(second)))
        self.assertEqual(len(self.ids(first) | self.ids(second)), 4)

    def test_invalid_and_unrecognized_inputs_are_distinguished_from_valid_zero_matches(self):
        invalid = self.search("CC(", "CC=O")
        self.assertEqual(invalid["status"], "invalid_input")
        self.assertEqual(invalid["invalid_terms"][0]["reason"], "invalid_smiles")
        unknown = self.search("not a known compound", "CC=O")
        self.assertEqual(unknown["status"], "unrecognized_input")
        named = self.search("(2S)-unreported-lactate", "CC=O")
        self.assertEqual(named["status"], "unrecognized_input")
        valid = self.search("C#CCN", "CC=O")
        self.assertEqual(valid["total"], 0)
        self.assertFalse(valid.get("invalid_terms"))


if __name__ == "__main__":
    unittest.main()
