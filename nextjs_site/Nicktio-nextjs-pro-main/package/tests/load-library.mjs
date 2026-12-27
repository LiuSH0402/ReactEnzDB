// Tests use the same alias and module resolution as the Next.js application.
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import path from "node:path";
export const load = createRequire(import.meta.url);
const ts = load("typescript");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) {
  if (name === "next/headers") return path.resolve("tests", "fixture-headers.cjs");
  return resolve.call(this, name.startsWith("@/") ? path.resolve("src", name.slice(2)) : name, ...args);
};
load.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, "utf8"),
  {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true}}).outputText, file);
