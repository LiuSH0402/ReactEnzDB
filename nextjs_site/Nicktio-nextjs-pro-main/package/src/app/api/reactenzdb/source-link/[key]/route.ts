import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { publicSnapshotRoot } from "@/lib/publicSnapshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const missing = () => Response.json({ error: "Source record not found." }, { status: 404 });
  if (!/^[a-f0-9]{32}$/.test(key)) return missing();
  const db = new DatabaseSync(path.join(publicSnapshotRoot(), "source_links.sqlite"), { readOnly: true });
  try {
    const row = db.prepare("SELECT url FROM links WHERE key = ?").get(key);
    if (!row || typeof row !== "object" || !("url" in row) || typeof row.url !== "string") return missing();
    const target = new URL(row.url);
    if (!["https:", "http:"].includes(target.protocol) || !["www.biosino.org", "biosino.org"].includes(target.hostname)
        || !target.pathname.toLowerCase().startsWith("/rdbsb/") || target.username || target.password || target.port) return missing();
    return Response.redirect(target.href, 307);
  } finally {
    db.close();
  }
}
