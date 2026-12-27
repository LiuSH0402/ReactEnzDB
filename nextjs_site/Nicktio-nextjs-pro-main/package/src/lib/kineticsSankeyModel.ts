export const kineticTypes = [
  { id: "km", label: "Km", color: "#2f7de1" },
  { id: "kcat", label: "kcat", color: "#28aa9b" },
  { id: "kcat_km", label: "kcat/Km", color: "#8c7bd6" },
] as const;
export type KineticType = typeof kineticTypes[number]["id"];
export type KineticSelection = { type?: string; source?: string };
export type KineticCount = { records: number; enzymes: number };
export type KineticSource = KineticCount & { id: string; label: string };
export type KineticsSankey = {
  unit: "parameter_records"; total: number; enzymes: number; source_annotations: number;
  types: Array<KineticCount & { id: string; label: string; color: string }>;
  sources: KineticSource[];
  flows: Array<KineticCount & { type: string; source: string }>;
  counting_scope: string;
};
export function kineticTypeLabel(value?: string): string {
  return kineticTypes.find(row => row.id === value)?.label ?? "All parameter types";
}
export function kineticSourceLabel(value?: string): string {
  return value === "other" ? "Other recorded sources" : value === "unspecified" ? "Source name not recorded" : value?.startsWith("organism:") ? value.slice(9) : "All recorded sources";
}
export function selectedKineticCounts(data: KineticsSankey, selection: KineticSelection): KineticCount {
  const row = selection.type && selection.source ? data.flows.find(row => row.type === selection.type && row.source === selection.source)
    : selection.type ? data.types.find(row => row.id === selection.type)
    : selection.source ? data.sources.find(row => row.id === selection.source)
    : { records: data.total, enzymes: data.enzymes };
  return { records: row?.records ?? 0, enzymes: row?.enzymes ?? 0 };
}
export function kineticEnzymeHref(selection: KineticSelection): string {
  const q = new URLSearchParams({ kineticType: selection.type || "any" });
  if (selection.source) q.set("kineticSource", selection.source);
  return `/enzymes?${q}`;
}
