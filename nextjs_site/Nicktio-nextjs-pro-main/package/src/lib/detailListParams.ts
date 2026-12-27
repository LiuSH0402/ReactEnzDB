export type DetailSearchParams = Record<string, string | string[] | undefined>;

export function evidenceRecordRole(record: { is_canonical: number; duplicate_group_member_count: number }): "representative" | "same_group_source" | "source_record" {
  return record.is_canonical === 1 ? "representative" : record.duplicate_group_member_count > 1 ? "same_group_source" : "source_record";
}

export function detailValue(params: DetailSearchParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] ?? "" : value ?? "").trim();
}

export function detailPage(params: DetailSearchParams, key: string): number {
  const page = Number(detailValue(params, key));
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function detailHref(path: string, params: DetailSearchParams, patch: Record<string, string | number | null>, anchor: string): string {
  const query = new URLSearchParams();
  for (const key of Object.keys(params)) {
    const value = detailValue(params, key);
    if (value) query.set(key, value);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === "") query.delete(key);
    else query.set(key, String(value));
  }
  return `${path}${query.size ? `?${query}` : ""}#${anchor}`;
}
