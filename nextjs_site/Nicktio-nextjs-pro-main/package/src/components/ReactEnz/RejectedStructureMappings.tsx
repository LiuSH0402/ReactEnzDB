import type { AlphaFoldRow } from "@/lib/reactenzdb";

export default function RejectedStructureMappings({ rows }: { rows: AlphaFoldRow[] }) {
  if (!rows.length) return null;
  return <div className="mt-5 border-t border-border pt-4 text-sm leading-6" data-rejected-structures>
    <h3 className="font-semibold text-midnight_text dark:text-white">AlphaFold matches not used</h3>
    <p className="mt-2 text-muted">These attempts are excluded from structure counts, the viewer, and AlphaFold site coverage.</p>
    <ul className="mt-2 space-y-2 text-muted">{rows.map(row => <li key={row.uniprot_accession}><span className="font-semibold">{row.uniprot_accession}</span>: {row.status === "sequence_mismatch" ? "Sequence does not match this enzyme; model not used." : `${row.status.replaceAll("_", " ")}; no accepted model with coordinate files.`}</li>)}</ul>
  </div>;
}
