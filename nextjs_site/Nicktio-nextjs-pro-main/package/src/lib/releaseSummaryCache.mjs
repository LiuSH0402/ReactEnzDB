import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";

function fileSignature(file) {
  try {
    const stat = fs.statSync(file);
    return [stat.size, stat.mtimeMs, stat.ctimeMs, stat.ino];
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/**
 * Persist small release aggregates outside the read-only scientific databases.
 * Both the database/WAL signatures and the exact public projection/query form
 * the key, so a data or policy update cannot reuse an earlier release's rows.
 * @template T
 * @param {{ databasePath: string, namespace: string, sql: string, cacheDir: string }} options
 * @param {() => T[]} load
 * @returns {T[]}
 */
export function cachedReleaseSummary(options, load) {
  const databasePath = path.resolve(options.databasePath);
  const keyForCurrentData = () => createHash("sha256").update(JSON.stringify({
    version: 1,
    databasePath,
    database: fileSignature(databasePath),
    wal: fileSignature(`${databasePath}-wal`),
    namespace: options.namespace,
    sql: options.sql,
  })).digest("hex");
  const key = keyForCurrentData();
  const file = path.join(options.cacheDir, `${key}.json`);
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    if (saved.key === key && Array.isArray(saved.rows)
      && saved.rows.every(row => row !== null && typeof row === "object" && !Array.isArray(row))) {
      return saved.rows;
    }
  } catch {
    // A missing or incomplete cache is rebuilt from the public SQL projection.
  }

  const rows = load();
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    // Do not publish a result if an external update happened during the query.
    if (keyForCurrentData() !== key) return rows;
    fs.mkdirSync(options.cacheDir, { recursive: true });
    fs.writeFileSync(temporary, JSON.stringify({ key, rows }), { flag: "wx", mode: 0o600 });
    fs.renameSync(temporary, file);
  } catch {
    // Cache availability must never change the result or break a public page.
  } finally {
    try { fs.unlinkSync(temporary); } catch { /* Already renamed or not written. */ }
  }
  return rows;
}
