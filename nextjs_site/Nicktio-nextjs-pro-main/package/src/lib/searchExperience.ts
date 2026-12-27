export type RecordCategory = "reactions" | "enzymes" | "hosts";

/** An advisory only: short strings can also be legitimate gene/name queries. */
export function looksLikeSmilesRecordInput(raw: string): boolean {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return false;
  if (/^(?:R\d{3,}|E\d{4,}|REO\d+|EC[:\d]|CHEBI:|CID:|PUBCHEM:|RHEA:|KEGG:|REACTENZDB:|METACYC:|MNXREF:|MNXR\d|PMID:)/i.test(value)) return false;
  if (/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})$/i.test(value)) return false;
  return /^(?:Br|Cl|Si|Na|Li|Mg|Ca|Fe|Zn|Se|[BCNOPSFIconbpsH]|\d|[\[\]().@+\-=#\\/:%])+$/.test(value) && /[BCNOPSFIconbps]/.test(value);
}

export function preferredRecordCategory(kind: string, counts: Record<RecordCategory, number>): RecordCategory {
  if (["enzyme_id", "uniprot", "association_id"].includes(kind) && counts.enzymes) return "enzymes";
  if (["reaction_id", "reactenz_reaction_id", "rhea", "kegg", "metacyc", "mnx", "ec", "chebi"].includes(kind) && counts.reactions) return "reactions";
  if (counts.hosts) return "hosts";
  if (counts.enzymes) return "enzymes";
  return "reactions";
}

export function recordMatchNouns(kind: string): { reactions: [string, string]; enzymes: [string, string] } {
  if (["reaction_id", "reactenz_reaction_id", "rhea", "kegg", "metacyc", "mnx"].includes(kind)) return { reactions: ["reaction ID match", "reaction ID matches"], enzymes: ["reaction-linked enzyme", "reaction-linked enzymes"] };
  if (kind === "ec") return { reactions: ["EC-linked reaction", "EC-linked reactions"], enzymes: ["EC-linked enzyme", "EC-linked enzymes"] };
  if (kind === "chebi") return { reactions: ["ChEBI-linked reaction", "ChEBI-linked reactions"], enzymes: ["ChEBI-linked enzyme", "ChEBI-linked enzymes"] };
  if (kind === "uniprot") return { reactions: ["enzyme-linked reaction", "enzyme-linked reactions"], enzymes: ["UniProt match", "UniProt matches"] };
  if (kind === "enzyme_id") return { reactions: ["enzyme-linked reaction", "enzyme-linked reactions"], enzymes: ["enzyme ID match", "enzyme ID matches"] };
  return { reactions: ["text match", "text matches"], enzymes: ["name or keyword match", "name or keyword matches"] };
}

type HostSearchRecord = { scientific_name: string; strain: string; host_id: string; model_name: string };

/** Expand only abbreviations that identify one scientific name in this registry. */
export function searchHostRecords<T extends HostSearchRecord>(hosts: readonly T[], raw: string): { rows: T[]; recognizedName: string | null } {
  let query = raw.trim().toLocaleLowerCase();
  if (!query) return { rows: [], recognizedName: null };
  let recognizedName: string | null = null;
  const abbreviation = query.match(/^([a-z])(?:\.\s*|\s+)([a-z][a-z-]+)(?=$|\s)/i);
  if (abbreviation) {
    const names = [...new Set(hosts.map(host => host.scientific_name))].filter(name => {
      const words = name.toLocaleLowerCase().split(/\s+/);
      return words[0]?.[0] === abbreviation[1] && words[1] === abbreviation[2];
    });
    if (names.length === 1) {
      recognizedName = names[0];
      query = recognizedName.toLocaleLowerCase() + query.slice(abbreviation[0].length);
    }
  }
  const tokens = query.split(/\s+/).filter(Boolean);
  return { recognizedName, rows: hosts.filter(host => {
    const text = `${host.scientific_name} ${host.strain} ${host.host_id} ${host.model_name}`.toLocaleLowerCase();
    return tokens.every(token => text.includes(token));
  }) };
}

export function boundedStructurePage(requested: number, total: number, pageSize: number): number {
  const maximum = Math.max(1, Math.ceil(total / pageSize));
  return Math.min(Number.isSafeInteger(requested) && requested > 0 ? requested : 1, maximum);
}
