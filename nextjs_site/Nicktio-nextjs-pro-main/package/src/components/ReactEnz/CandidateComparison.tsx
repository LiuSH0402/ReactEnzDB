"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import ReactionCandidateEvidence from "./ReactionCandidateEvidence";
import type { ComparableEnzymeCandidate } from "@/lib/reactionCandidateRanking";
import styles from "./CandidateComparison.module.css";

type CandidateComparisonProps = {
  candidates: ComparableEnzymeCandidate[];
  evidenceAvailable: boolean;
  totalCandidates?: number;
};

const MAX_COMPARE = 10;
const DEFAULT_COMPARE = 5;

export default function CandidateComparison({ candidates, evidenceAvailable, totalCandidates }: CandidateComparisonProps) {
  const firstIds = () => candidates.slice(0, DEFAULT_COMPARE).map((row) => row.reactenz_enzyme_id);
  const [selectedIds, setSelectedIds] = useState<string[]>(firstIds);
  const [showDetails, setShowDetails] = useState(false);
  const selected = candidates.filter((row) => selectedIds.includes(row.reactenz_enzyme_id));

  function toggle(id: string) {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id)
      : current.length < MAX_COMPARE ? [...current, id] : current);
  }
  if (!candidates.length) return null;

  const rows: Array<[string, (row: ComparableEnzymeCandidate) => ReactNode]> = [
    ["Enzyme", (row) => row.enzyme_name ?? "Unnamed enzyme"],
    ["Source organism", (row) => row.organism ?? "Not reported"],
    ["Reaction-specific evidence", (row) => <>
      <span className="font-semibold" title={row.priority?.label}>{row.priority?.tier === 6 ? "Annotation only" : row.priority?.label ?? "Annotation only"}</span>
      {row.priority?.flags.map((flag) => <p className="mt-1 font-semibold text-amber-800" key={flag}>{flag}</p>)}
      {row.reaction_evidence_url && (row.reaction_evidence || (row.literature_record_count ?? 0) > 0) ? <div className="mt-1"><ReactionCandidateEvidence available={evidenceAvailable} summary={row.reaction_evidence ?? null} literatureCount={row.literature_record_count ?? 0} url={row.reaction_evidence_url} /></div> : null}
    </>],
    ["Reaction-linked kinetics", (row) => `${row.kinetic_count} records`],
    ["Structure", (row) => `${row.pdb_count} PDB / ${row.alphafold_count} AlphaFold`],
  ];
  const detailRows: typeof rows = [
    ["Gene", (row) => row.gene_name_primary ?? "Not reported"],
    ["UniProt", (row) => row.uniprot_accession ?? "Not mapped"],
    ["Sequence", (row) => row.sequence_length ? `${row.sequence_length} aa` : "Missing"],
    ["Chassis annotations", (row) => row.chassis_labels ? <>{row.chassis_labels.split(",").join(", ")}<p className="text-xs">Legacy annotation; not verified expression.</p></> : "No annotation"],
    ["Annotation richness", (row) => String(row.evidence_score)],
  ];

  return <section className={styles.comparison} aria-label="Enzyme candidate comparison">
    <div className={styles.heading}>
      <h3 className="text-lg font-bold">Enzyme candidates</h3>
      <p aria-live="polite">{selected.length} selected · {candidates.length} available{totalCandidates !== undefined && totalCandidates > candidates.length ? ` of ${totalCandidates.toLocaleString()} linked enzymes` : ""}</p>
    </div>
    <details className={styles.rankingDetails}><summary>Choose enzymes / ranking details</summary>
    <p>Assay evidence first, then reaction-linked kinetics and annotation completeness. Priority is not a predicted activity score. Review assay direction, protein form and conditions. Literature notes retain product-confirmation and independent-review limitations; negative results and discrepancies remain flagged.</p>
    <div className={styles.instructions}>
      <span>Top 5 selected by default. Choose up to 10; scroll the table horizontally to compare.</span>
      <button onClick={() => setSelectedIds(firstIds())} type="button">Reset to top 5</button>
      <button onClick={() => setSelectedIds([])} type="button">Clear selection</button>
    </div>
    <div className={styles.picker} role="group" aria-label="Choose enzyme candidates">
      {candidates.map((row, index) => {
        const checked = selectedIds.includes(row.reactenz_enzyme_id);
        const disabled = !checked && selectedIds.length >= MAX_COMPARE;
        return <label className={`${styles.option} ${checked ? styles.checked : ""} ${disabled ? styles.disabled : ""}`} key={row.reactenz_enzyme_id} title={`${row.enzyme_name ?? row.reactenz_enzyme_id} · ${row.priority?.label ?? "Annotation completeness only"}`}>
          <input aria-label={`Compare ${row.reactenz_enzyme_id}`} checked={checked} disabled={disabled} onChange={() => toggle(row.reactenz_enzyme_id)} type="checkbox" />
          <span className={styles.rank}>{index + 1}</span>{row.reactenz_enzyme_id}
        </label>;
      })}
    </div>
    </details>
    {selected.length ? <div className={styles.scroll} role="region" aria-label="Selected enzyme comparison table" tabIndex={0}>
      <table className={styles.table} style={{ minWidth: `${160 + selected.length * 205}px` }}>
        <thead><tr><th scope="col">Feature</th>{selected.map((row) => <th scope="col" key={row.reactenz_enzyme_id}>
          <Link href={`/enzymes/${row.reactenz_enzyme_id}`}>{row.reactenz_enzyme_id} ↗</Link>
        </th>)}</tr></thead>
        <tbody>{[...rows, ...(showDetails ? detailRows : [])].map(([label, getValue]) => <tr key={label}>
          <th scope="row">{label}</th>{selected.map((row) => <td key={row.reactenz_enzyme_id}>{getValue(row)}</td>)}
        </tr>)}</tbody>
      </table>
    </div> : <p className={styles.empty}>Select an enzyme to view its details and reaction-specific evidence.</p>}
    <button className={styles.detailToggle} aria-expanded={showDetails} onClick={() => setShowDetails((value) => !value)} type="button">{showDetails ? "Fewer enzyme details" : "More enzyme details"}</button>
    {totalCandidates !== undefined && totalCandidates > candidates.length ? <p className={styles.note}>The top {candidates.length} candidates are available here. Open the reaction record for the full linked-enzyme list.</p> : null}
  </section>;
}
