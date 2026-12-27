import fs from "node:fs";
import path from "node:path";

type Index = {
  species: Record<string, [string, string]>;
  reactions: Record<string, string>;
  routes: Record<string, Record<string, string[][]>>;
};

let cached: Index | undefined;
function index(): Index {
  return cached ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts/data/metquest-ecoli-1.2.json"), "utf8")) as Index;
}

function label(id: string, [name, compartment]: [string, string]) {
  return `${name} (${compartment}) · ${id}`;
}

export function metaboliteOptions() {
  return Object.entries(index().species).map(([id, item]) => label(id, item)).sort();
}

function resolveSpecies(value: string, field: string) {
  const query = value.trim().toLowerCase();
  const matches = Object.entries(index().species).filter(([id, item]) =>
    [id, item[0], label(id, item)].some(key => key.toLowerCase() === query));
  if (matches.length === 1) return { id: matches[0][0], error: null } as const;
  const error = matches.length > 1 ? `Choose a compartment for the ${field} metabolite from the list.`
    : `Choose a ${field} metabolite in the E. coli model, or enter its exact model ID.`;
  return { error, id: null } as const;
}

export function searchMetquest(source: string, target: string, steps: string) {
  if (!["1", "2", "3"].includes(steps)) return { error: "Choose a maximum of 1, 2 or 3 reactions." } as const;
  const from = resolveSpecies(source, "source");
  if (from.id === null) return { error: from.error } as const;
  const to = resolveSpecies(target, "target");
  if (to.id === null) return { error: to.error } as const;
  const data = index();
  const paths = from.id === to.id ? [[]] : (data.routes[from.id]?.[to.id] ?? []).filter(r => r.length <= Number(steps));
  const routes = paths.map(route => route.map(directed => {
    const reverse = directed.startsWith("~");
    const id = reverse ? directed.slice(1) : directed;
    return { id, name: data.reactions[id], direction: reverse ? "reverse" : "forward" };
  }));
  return { source: from.id, target: to.id, maxSteps: Number(steps), network: "e.coli.net 1.2",
    toolVersion: "0.1.34", seedCofactors: ["M_h_c", "M_h2o_c"], count: routes.length, routes } as const;
}
