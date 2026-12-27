import { createHash } from "node:crypto";
import { publicIdMap } from "./reactenzdb";

const accession = /OEN[AC]\d+/gi;
const part = /https?:\/\/[^\s"'<>\[\]{}\\]+|OEN[AC]\d+/gi;
const rdbsbRecord = /^https?:\/\/(?:www\.)?biosino\.org\/rdbsb\//i;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

/** Convert output values after all database lookups and joins have completed. */
export function publicRecordValues<T>(input: T): T {
  const reactions = new Set<string>();
  const enzymes = new Set<string>();
  function collect(value: unknown) {
    if (typeof value === "string") {
      for (const match of value.matchAll(accession)) {
        const key = match[0].toUpperCase();
        (key.startsWith("OENA") ? reactions : enzymes).add(key);
      }
    } else if (Array.isArray(value)) {
      value.forEach(collect);
    } else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) { collect(key); collect(item); }
    }
  }
  collect(input);
  if (!reactions.size && !enzymes.size) return input;
  const reactionIds = publicIdMap(reactions, "reaction");
  const enzymeIds = publicIdMap(enzymes, "enzyme");
  function localId(raw: string) {
    const key = raw.toUpperCase();
    return reactionIds.get(key) ?? enzymeIds.get(key) ?? "SRC-" + digest(key).slice(0, 20);
  }
  function text(value: string): string {
    if (!/OEN[AC]\d/i.test(value)) return value;
    return value.replace(part, token => {
      if (rdbsbRecord.test(token) && /OEN[AC]\d/i.test(token)) {
        const url = token.replace(/[.,);]+$/, "");
        return "http://reactenzdb.lin-group.cn/api/reactenzdb/source-link/" + digest(url).slice(0, 32) + token.slice(url.length);
      }
      return token.replace(accession, localId);
    });
  }
  function visit(value: unknown): unknown {
    if (typeof value === "string") return text(value);
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key,v]) => {
      if (typeof v === "string" && /^OEN[AC]\d+$/i.test(v) && key === "xref_value") return [key, ""];
      if (typeof v === "string" && /^OENC\d+(?:\.p)?$/i.test(v) && key === "protein_id") return [key, null];
      return [text(key),visit(v)];
    }));
    return value;
  }
  return visit(input) as T;
}
