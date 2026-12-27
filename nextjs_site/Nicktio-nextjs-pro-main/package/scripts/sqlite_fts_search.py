#!/usr/bin/env python3
"""Search a derived FTS5 index of the final release rows."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3
import tempfile

TABLES = {"web_reactions_fts": "web_reactions", "web_enzymes_fts": "web_enzymes"}


def signature(path):
    wal = Path(str(path) + "-wal")
    files = [path, wal] if wal.exists() else [path]
    return json.dumps([(s.st_ino, s.st_size, s.st_mtime_ns) for s in map(Path.stat, files)])


def search(path, table, query, limit=None):
    # One private cache per release path. Only derived tokens and rowids are stored.
    key = hashlib.sha256(str(path).encode()).hexdigest()
    folder = Path(tempfile.gettempdir()) / "reactenzdb-search-v1"
    folder.mkdir(mode=0o700, exist_ok=True)
    with sqlite3.connect(folder / (key + ".sqlite"), timeout=45, uri=True) as db:
        db.execute("ATTACH DATABASE ? AS release", (path.as_uri() + "?mode=ro",))
        db.execute("CREATE TABLE IF NOT EXISTS versions (name TEXT PRIMARY KEY, signature TEXT NOT NULL)")
        db.execute("BEGIN IMMEDIATE")
        version = signature(path)
        if db.execute("SELECT signature FROM versions WHERE name=?", (table,)).fetchone() != (version,):
            columns = ", ".join('"' + row[1].replace('"', '""') + '"' for row in
                                db.execute(f"PRAGMA release.table_info({table})"))
            if not columns:
                raise ValueError(f"Missing search columns for {table}")
            db.execute(f"DROP TABLE IF EXISTS main.{table}")
            db.execute(f"CREATE VIRTUAL TABLE main.{table} USING fts5({columns},content='')")
            db.execute(f"INSERT INTO main.{table}(rowid,{columns}) SELECT rowid,{columns} FROM release.{TABLES[table]}")
            if signature(path) != version:
                raise RuntimeError("Release changed while preparing search index")
            db.execute("INSERT OR REPLACE INTO versions VALUES (?,?)", (table, version))
        db.commit()
        sql = f"SELECT rowid FROM main.{table} WHERE {table} MATCH ?"
        params = [query]
        if limit is not None:
            sql += " LIMIT ?"
            params.append(max(0, limit))
        return [row[0] for row in db.execute(sql, params)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", required=True, type=Path)
    parser.add_argument("--table", choices=TABLES, required=True)
    parser.add_argument("--query", required=True)
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()
    print(json.dumps({"rowids": search(args.db.resolve(), args.table, args.query, args.limit)}, separators=(",", ":")))
