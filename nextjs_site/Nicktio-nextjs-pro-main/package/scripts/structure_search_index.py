"""Derived, versioned structure keys. The source release remains read-only."""
import hashlib
import os
from pathlib import Path
import sqlite3
import tempfile
from contextlib import closing

from rdkit import Chem, DataStructs, rdBase

INDEX_VERSION = "isomeric-map-free-morgan2-2048-v1"


def canonicalize(term):
    if not isinstance(term, str) or not term:
        return None
    mol = Chem.MolFromSmiles(term)
    if mol is None:
        return None
    for atom in mol.GetAtoms():
        atom.SetAtomMapNum(0)
    return Chem.MolToSmiles(mol, canonical=True, isomericSmiles=True)


def index_path(db_path):
    source = Path(db_path).resolve()
    stat = source.stat()
    signature = repr((str(source), stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns,
                      stat.st_ino, rdBase.rdkitVersion, INDEX_VERSION))
    key = hashlib.sha256(signature.encode()).hexdigest()[:24]
    runtime = Path("/app/runtime")
    default = runtime / "structure-search" if runtime.is_dir() else Path(tempfile.gettempdir()) / "reactenzdb-structure-search"
    folder = Path(os.environ.get("REACTENZDB_STRUCTURE_CACHE", default)).expanduser().resolve()
    folder.mkdir(parents=True, exist_ok=True)
    return folder / f"structures-{key}.sqlite"


def readable_index(path):
    if not path.is_file():
        return False
    try:
        with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as cached:
            return cached.execute("SELECT version FROM metadata").fetchone() == (INDEX_VERSION,)
    except sqlite3.Error:
        return False


def attach_index(conn, db_path, generator, common_smiles):
    target = index_path(db_path)
    if not readable_index(target):
        # Concurrent cold requests build separate temporary files; readers only see
        # a completed transaction after atomic replacement.
        handle = tempfile.NamedTemporaryFile(prefix="building-", suffix=".sqlite", dir=target.parent, delete=False)
        temporary = Path(handle.name)
        handle.close()
        try:
            common = {canonicalize(value) for value in common_smiles}
            with closing(sqlite3.connect(temporary)) as cached, cached:
                cached.executescript("""
                    CREATE TABLE metadata (version TEXT NOT NULL);
                    CREATE TABLE structures (
                        raw_smiles TEXT PRIMARY KEY, canonical TEXT NOT NULL,
                        fingerprint BLOB NOT NULL, is_currency INTEGER NOT NULL
                    );
                    CREATE INDEX structures_canonical ON structures(canonical);
                """)
                cached.execute("INSERT INTO metadata VALUES (?)", (INDEX_VERSION,))
                rows = []
                for (raw,) in conn.execute("SELECT DISTINCT smiles FROM web_reaction_compounds WHERE smiles IS NOT NULL AND trim(smiles) <> ''"):
                    canonical = canonicalize(raw)
                    if not canonical:
                        continue
                    mol = Chem.MolFromSmiles(canonical)
                    fingerprint = DataStructs.BitVectToBinaryText(generator.GetFingerprint(mol))
                    rows.append((raw, canonical, fingerprint, int(canonical in common)))
                cached.executemany("INSERT INTO structures VALUES (?, ?, ?, ?)", rows)
            try:
                os.replace(temporary, target)
            except PermissionError:
                if not readable_index(target):
                    raise
        finally:
            temporary.unlink(missing_ok=True)
    conn.execute("ATTACH DATABASE ? AS structure_search", (target.as_uri() + "?mode=ro",))
    return target
