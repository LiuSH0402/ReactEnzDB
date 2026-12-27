"use client";

import { useId, useState } from "react";

export default function AssociationDataTable({ headings, rows, previewRows = 5 }: {
  headings: string[];
  rows: React.ReactNode[][];
  previewRows?: number;
}) {
  const tableId = useId();
  const [expanded, setExpanded] = useState(false);
  const visibleRows = expanded ? rows : rows.slice(0, previewRows);

  return (
    <div>
      <div className="overflow-x-auto border border-border dark:border-dark_border">
        <table id={tableId} className="w-full min-w-[540px] text-left text-sm">
          <thead className="bg-hero-bg text-xs uppercase tracking-[0.1em] text-muted dark:bg-dark_b">
            <tr>{headings.map(heading => <th scope="col" className="px-4 py-2" key={heading}>{heading}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border dark:divide-dark_border">
            {visibleRows.map((row, index) => (
              <tr className="align-top" key={index}>
                {row.map((cell, column) => <td className="max-w-[440px] break-words px-4 py-2 leading-6" key={column}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > previewRows && (
        <button type="button" aria-expanded={expanded} aria-controls={tableId}
          className="mt-1 py-2 text-sm font-semibold text-primary hover:underline"
          onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show fewer rows" : `Show all ${rows.length} rows`}
        </button>
      )}
    </div>
  );
}
