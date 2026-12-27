import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { publicSnapshotCatalog, publicSnapshotId, publicSnapshotRoot } from "@/lib/publicSnapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const endpoints = {
  reactions: { table: "web_reactions", key: "reaction_id", pattern: /^R\d{5,}$/, fields: "reaction_id AS reactenz_reaction_id, reaction_equation_display, reaction_direction, ec_number, rhea_id, evidence_level" },
  enzymes: { table: "web_enzymes", key: "biopart_id", pattern: /^E\d{6,}$/, fields: "biopart_id AS reactenz_enzyme_id, enzyme_name, gene_name_primary, organism, taxonomy_id, sequence_length, evidence_label" },
  relations: { table: "web_reaction_enzymes", key: "reo_id", pattern: /^REO\d{6,}$/, fields: "reo_id, reaction_id AS reactenz_reaction_id, biopart_id AS reactenz_enzyme_id, enzyme_name, organism, evidence_level" },
} as const;
const filters = { reaction_id: /^R\d{5,}$/, enzyme_id: /^E\d{6,}$/ };
const invalid = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET(request: Request, {params}: {params: Promise<{segments?: string[]}>}) {
  const segments = (await params).segments ?? [];
  const catalog = publicSnapshotCatalog();
  if (!catalog) return invalid("Snapshot unavailable", 503);
  const meta = { api_version: "2", database_version: catalog.public_release_version, data_date: catalog.data_date, snapshot_id: publicSnapshotId };
  if (!segments.length) return Response.json({ meta, resources: Object.keys(endpoints),
    examples: ["/api/reactenzdb/v2/relations/REO010273", "/api/reactenzdb/v2/relations?reaction_id=R02074&enzyme_id=E103002"],
    catalog: "/api/reactenzdb/release-file?file=v2:catalog" });
  const [entity, rawId] = segments;
  if (!Object.hasOwn(endpoints, entity) || segments.length > 2) return invalid("Unknown endpoint", 404);
  const endpoint = endpoints[entity as keyof typeof endpoints];
  const id = rawId?.toUpperCase();
  const query = new URL(request.url).searchParams;
  if (id && !endpoint.pattern.test(id)) return invalid("Invalid ReactEnzDB identifier");
  const limit = Number(query.get("limit") ?? 20), offset = Number(query.get("offset") ?? 0);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0) return invalid("Use limit 1–100 and a nonnegative offset");
  const args: string[] = [], conditions: string[] = [];
  if (id) { conditions.push(endpoint.key + " = ?"); args.push(id); }
  for (const [name, value] of query) {
    if (name === "limit" || name === "offset") continue;
    if (entity !== "relations" || !Object.hasOwn(filters, name)) return invalid("Unknown query parameter");
    const normalized = value.toUpperCase();
    if (!filters[name as keyof typeof filters].test(normalized)) return invalid("Invalid association filter");
    conditions.push((name === "reaction_id" ? "reaction_id" : "biopart_id") + " = ?");
    args.push(normalized);
  }
  const db = new DatabaseSync(path.join(publicSnapshotRoot(), "download_bundle/sqlite/reactenzdb_web.db"), {readOnly: true});
  try {
    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    const rows = db.prepare(`SELECT ${endpoint.fields} FROM ${endpoint.table}${where} ORDER BY ${endpoint.key} LIMIT ? OFFSET ?`).all(...args, id ? 1 : limit, id ? 0 : offset);
    if (id && !rows.length) return invalid("Record not found", 404);
    return Response.json({ meta, data: id ? rows[0] : rows });
  } finally { db.close(); }
}
