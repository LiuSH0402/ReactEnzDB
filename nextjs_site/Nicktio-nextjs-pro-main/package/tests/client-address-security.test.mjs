import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import test from "node:test";
import { rateLimitClientKey } from "../src/lib/rateLimitClientKey.mjs";

test("forwarding chains cannot choose rate-limit buckets", () => {
  const request = (real, forwarded) => new Request("http://local", { headers: { ...(real ? { "x-real-ip": real } : {}), "x-forwarded-for": forwarded } });
  assert.equal(rateLimitClientKey(request("198.51.100.7", "192.0.2.1")), "198.51.100.7");
  assert.equal(rateLimitClientKey(request("198.51.100.7", "192.0.2.2, 192.0.2.3")), "198.51.100.7");
  assert.equal(rateLimitClientKey(request(null, "192.0.2.1")), rateLimitClientKey(request(null, "192.0.2.2")));
});

test("prediction requests retain their limit when forwarding headers change", async () => {
  const require = createRequire(import.meta.url), ts = require("typescript"), original = Module._resolveFilename;
  Module._resolveFilename = function(r, p, ...args) { return original.call(this, r.startsWith("@/") ? path.resolve("src", r.slice(2)) : r, p, ...args); };
  for (const ext of [".ts", ".tsx"]) require.extensions[ext] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, f);
  const { POST } = require("../src/app/api/retrosynthesis/predict/route.ts");
  const send = (real, i) => POST(new Request("http://local/api/retrosynthesis/predict", { method: "POST", headers: { "Content-Type": "application/json", "x-real-ip": real, "x-forwarded-for": `192.0.2.${i}` }, body: JSON.stringify({ tool: "invalid-audit-tool", target: "CCO" }) }));
  for (let i = 1; i <= 3; i++) assert.equal((await send("198.51.100.71", i)).status, 400);
  assert.equal((await send("198.51.100.71", 4)).status, 429);
  assert.equal((await send("198.51.100.72", 5)).status, 400);
});

test("ingress template overwrites forwarded addresses and keeps the app private", () => {
  const nginx = fs.readFileSync("../../../deploy/nginx/default.conf", "utf8");
  assert.doesNotMatch(nginx, /\$proxy_add_x_forwarded_for/);
  assert.equal((nginx.match(/proxy_set_header X-Forwarded-For \$remote_addr;/g) || []).length, 3);
  assert.equal((nginx.match(/proxy_set_header X-Real-IP \$remote_addr;/g) || []).length, 3);
});
