import fs from "node:fs";
import { publicSnapshotCatalog } from "./publicSnapshot";
import { getReviewedCatalog } from "./reviewedDownloads";
import { revisionDate, publicReleaseVersion } from "./releaseDate";
import { REACTENZDB_RELEASE } from "@/lib/release";
import path from "node:path";
import { getReleaseGovernance } from "@/lib/releaseGovernance";

export function getLocalReleaseRevision(): { revision: string; date: string; published: boolean } | null {
  const edition = publicSnapshotCatalog();
  if (edition) return {revision: edition.revision, date: edition.data_date, published: true};
  const catalog = getReviewedCatalog();
  if (catalog) return { revision: catalog.revision, date: revisionDate(catalog.revision, catalog.release_date), published: true };
  const governance = getReleaseGovernance();
  if (governance?.data_revision) {
    return {
      revision: governance.data_revision,
      date: revisionDate(governance.data_revision, String(governance.generated_at_utc ?? "")),
      published: governance.snapshot_state === "server_frozen_public_bytes",
    };
  }
  try {
    const file = path.resolve(process.cwd(), "../../../web_release/data_repair_manifest.json");
    const data = JSON.parse(fs.readFileSync(file, "utf-8"));
    if (!["local_data_repair_not_published", "published_data_repair"].includes(data.status) || typeof data.working_revision !== "string") return null;
    return { revision: data.working_revision, date: String(data.generated_at_utc ?? "").slice(0, 10), published: data.status === "published_data_repair" };
  } catch {
    return null;
  }
}

export function dataReleaseLabel(revision: ReturnType<typeof getLocalReleaseRevision>): string {
  if (!revision) return `Base release ${REACTENZDB_RELEASE.version}`;
  const label = revision.published ? "Data updated" : "Local data updated";
  const version = publicReleaseVersion(revision.revision);
  return [version && `Version ${version}`, `${label} ${revision.date}`].filter(Boolean).join(" · ");
}
