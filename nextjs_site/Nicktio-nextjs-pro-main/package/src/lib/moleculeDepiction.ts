import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
const queue: Array<() => void> = [];
let active = 0;

export class DepictionError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export function depictMolecule(smiles: string): Promise<string> {
  const saved = cache.get(smiles);
  if (saved) return Promise.resolve(saved);
  const existing = pending.get(smiles);
  if (existing) return existing;
  if (pending.size >= 32) return Promise.reject(new DepictionError("Structure drawing is busy. Please try again.", 429));
  const job = new Promise<string>((resolve, reject) => {
    queue.push(() => {
      active++;
      void (async () => {
        try {
          const { stdout } = await run(process.env.REACTENZDB_PYTHON ?? "D:\\Anaconda\\envs\\ReactEnzDB\\python.exe", [
            path.resolve(process.cwd(), "scripts/depict_molecule.py"), smiles,
          ], { encoding: "utf8", timeout: 8000, maxBuffer: 1024 * 1024, windowsHide: true });
          const result = JSON.parse(stdout) as { svg?: string; error?: string };
          if (!result.svg || !result.svg.includes("<svg")) throw new DepictionError("Structure diagram unavailable for this SMILES.", 422);
          if (cache.size >= 256) cache.delete(cache.keys().next().value!);
          cache.set(smiles, result.svg);
          resolve(result.svg);
        } catch (error) {
          reject(error instanceof DepictionError ? error : new DepictionError("Structure drawing is temporarily unavailable.", 503));
        } finally {
          active--;
          pending.delete(smiles);
          drain();
        }
      })();
    });
  });
  pending.set(smiles, job);
  drain();
  return job;
}

function drain() {
  while (active < 2 && queue.length) queue.shift()!();
}
