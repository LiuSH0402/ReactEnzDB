/** The date encoded by the published revision is its data date, not a deployment timestamp. */
export function revisionDate(revision: string, fallback: string): string {
  const match = revision.match(/(?:^|-)(\d{4})(\d{2})(\d{2})(?:$|-)/);
  if (match) {
    const date = `${match[1]}-${match[2]}-${match[3]}`;
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date) return date;
  }
  return fallback.slice(0, 10);
}

/** Public version assigned to this exact data snapshot. */
export function publicReleaseVersion(snapshotId: string): string | undefined {
  if (snapshotId === "2026.09.1-rdbsb-first-coverage-20261130-v14" || /^1\.0-20261130-public-ids\.[123456]$/.test(snapshotId)) return "1.0";
}
