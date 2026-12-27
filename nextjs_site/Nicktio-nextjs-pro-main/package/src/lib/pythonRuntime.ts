import fs from "node:fs";
import path from "node:path";

/** The isolated local chemistry runtime is pinned to the released lookup index. */
export function getPythonRuntime(): string {
  if (process.env.REACTENZDB_PYTHON) return process.env.REACTENZDB_PYTHON;
  const root = path.resolve(process.cwd(), "../../../");
  const python = path.join(root, ".runtime-venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  if (fs.existsSync(python)) return python;
  return process.platform === "win32" ? "D:\\Anaconda\\envs\\ReactEnzDB\\python.exe" : "python3";
}
