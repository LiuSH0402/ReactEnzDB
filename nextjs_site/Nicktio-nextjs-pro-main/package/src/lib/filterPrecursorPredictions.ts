import { execFile } from "node:child_process";
import path from "node:path";
import { getPythonRuntime } from "./pythonRuntime";

export async function filterPrecursorPredictions(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const child = execFile(getPythonRuntime(), [path.join(process.cwd(), "scripts/filter_precursor_predictions.py")], {
      encoding: "utf8", timeout: 15000, maxBuffer: 2 * 1024 * 1024, windowsHide: true,
    }, (error, stdout) => {
      if (error) { reject(error); return; }
      try { resolve(JSON.parse(stdout)); } catch (cause) { reject(cause); }
    });
    child.stdin?.on("error", reject);
    child.stdin?.end(JSON.stringify(payload));
  });
}
