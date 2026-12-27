import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { cachedReleaseSummary } from "../src/lib/releaseSummaryCache.mjs";

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "reactenz-summary-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const databasePath = path.join(root, "release.sqlite");
  fs.writeFileSync(databasePath, "release v1");
  return { databasePath, cacheDir: path.join(root, "summaries"), namespace: "public-policy-v1", sql: "SELECT COUNT(*) FROM public_records" };
}

test("release summaries survive a fresh module instance without rerunning SQL", async t => {
  const options = fixture(t);
  const rows = [{ reactions: 23598, integrity_failures: 0 }];
  assert.deepEqual(cachedReleaseSummary(options, () => rows), rows);
  const fresh = await import(`../src/lib/releaseSummaryCache.mjs?instance=${Date.now()}`);
  assert.deepEqual(fresh.cachedReleaseSummary(options, () => { throw new Error("Unexpected full scan"); }), rows);
});

test("database, WAL, query and source-policy changes invalidate earlier summaries", t => {
  const options = fixture(t);
  let scans = 0;
  const load = () => [{ generation: ++scans }];
  assert.equal(cachedReleaseSummary(options, load)[0].generation, 1);
  fs.appendFileSync(options.databasePath, " updated");
  assert.equal(cachedReleaseSummary(options, load)[0].generation, 2);
  fs.writeFileSync(`${options.databasePath}-wal`, "new rows");
  assert.equal(cachedReleaseSummary(options, load)[0].generation, 3);
  fs.appendFileSync(`${options.databasePath}-wal`, " more rows");
  assert.equal(cachedReleaseSummary(options, load)[0].generation, 4);
  assert.equal(cachedReleaseSummary({ ...options, namespace: "public-policy-v2" }, load)[0].generation, 5);
  assert.equal(cachedReleaseSummary({ ...options, sql: "SELECT COUNT(*) FROM other_records" }, load)[0].generation, 6);
  fs.unlinkSync(`${options.databasePath}-wal`);
  assert.equal(cachedReleaseSummary(options, load)[0].generation, 2);
});

test("corrupt or unwritable caches fall back to the actual query result", t => {
  const options = fixture(t);
  cachedReleaseSummary(options, () => [{ count: 4 }]);
  const file = path.join(options.cacheDir, fs.readdirSync(options.cacheDir)[0]);
  fs.writeFileSync(file, "incomplete JSON");
  assert.deepEqual(cachedReleaseSummary(options, () => [{ count: 5 }]), [{ count: 5 }]);
  const blocked = path.join(path.dirname(options.databasePath), "regular-file");
  fs.writeFileSync(blocked, "not a directory");
  assert.deepEqual(cachedReleaseSummary({ ...options, cacheDir: blocked }, () => [{ count: 6 }]), [{ count: 6 }]);
});

test("a database update during calculation is not persisted under the earlier signature", t => {
  const options = fixture(t);
  cachedReleaseSummary(options, () => {
    fs.appendFileSync(options.databasePath, " updated during scan");
    return [{ count: 4 }];
  });
  assert.equal(fs.existsSync(options.cacheDir), false);
  assert.deepEqual(cachedReleaseSummary(options, () => [{ count: 5 }]), [{ count: 5 }]);
});
