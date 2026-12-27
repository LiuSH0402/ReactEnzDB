import fs from "node:fs";
import path from "node:path";
import { reviewedDownloadRoot } from "./reviewedDownloadFiles.mjs";
import type { ReviewedArtifact } from "./reviewedDownloads";

export const publicSnapshotId = "1.0-20261130-public-ids.6";
export const priorPublicSnapshotId = "1.0-20261130-public-ids.1";
export const previousSnapshots = ["1.0-20261130-public-ids.5", "1.0-20261130-public-ids.4", "1.0-20261130-public-ids.3", "1.0-20261130-public-ids.2", priorPublicSnapshotId];
export const publicSnapshotRoot = (revision: string = publicSnapshotId) => {
  if (revision !== publicSnapshotId && !previousSnapshots.includes(revision)) throw new Error("Unknown download snapshot");
  return path.join(reviewedDownloadRoot(), "public-releases", revision);
};
type Catalog = { revision: string; public_release_version: string; data_date: string; source_snapshot: string; files: ReviewedArtifact[] };

export function publicSnapshotCatalog(revision: string = publicSnapshotId): Catalog | null {
  const filename = path.join(publicSnapshotRoot(revision), "catalog.json");
  if (!fs.existsSync(filename)) return null;
  const catalog = JSON.parse(fs.readFileSync(filename, "utf8")) as Catalog;
  if (catalog.revision !== revision) throw new Error("Invalid public-ID snapshot");
  return catalog;
}
export function publicSnapshotHref(file: ReviewedArtifact): string {
  return "/api/reactenzdb/release-file?file=" + encodeURIComponent("v2:" + file.path) + "&v=" + file.sha256 + "&snapshot=" + publicSnapshotId;
}
