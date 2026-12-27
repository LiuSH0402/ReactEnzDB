"use client";

import { useState } from "react";
import styles from "./charts.module.css";

const format = new Intl.NumberFormat("en-US").format;
type Row = { label: string; value: number };
type Direction = Row & { symbol: string; color: string };

export function DirectionChart({ rows, total }: { rows: Direction[]; total: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const current = hovered ?? selected;
  const chosen = current === null ? undefined : rows[current];
  if (!total || !rows.length) return <p>No reaction directions recorded.</p>;
  let count = 0;
  const segments = rows.map(row => {
    const start = count;
    count += row.value;
    return `${row.color} ${360 * start / total}deg ${360 * count / total}deg`;
  });
  return <div className="stats-donut-layout" data-chart="directions">
    <div className="stats-donut" style={{ background: `conic-gradient(${segments.join(",")})` }}>
      <div aria-live="polite"><strong>{format(chosen?.value ?? total)}</strong><span>{chosen?.symbol ?? "reactions"}</span></div>
    </div>
    <div className={styles.legend} role="group" aria-label="Recorded equation directions">
      {rows.map((row, index) => <button type="button" key={row.symbol}
        aria-pressed={selected === index}
        onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(index); }}
        onPointerLeave={() => setHovered(null)}
        onClick={() => { setHovered(null); setSelected(selected === index ? null : index); }}>
        <i style={{ backgroundColor: row.color }} />
        <span><code>{row.symbol}</code> {row.label}</span>
        <strong>{(100 * row.value / total).toFixed(1)}%</strong>
      </button>)}
    </div>
  </div>;
}

const ecNames: Record<string,string> = {
  "EC 1":"Oxidoreductases","EC 2":"Transferases","EC 3":"Hydrolases","EC 4":"Lyases",
  "EC 5":"Isomerases","EC 6":"Ligases","EC 7":"Translocases",
};

export function ECChart({rows}: {rows:Row[]}) {
  const [byCount,setByCount]=useState(false);
  const sorted=byCount ? [...rows].sort((a,b)=>b.value-a.value) : rows;
  const max=Math.max(1,...rows.map(row=>row.value));
  return <div className={styles.ec} data-chart="ec">
    <div className={styles.sort} role="group" aria-label="EC display order">
      <button type="button" aria-pressed={!byCount} onClick={()=>setByCount(false)}>EC number</button>
      <button type="button" aria-pressed={byCount} onClick={()=>setByCount(true)}>Rank by count</button>
    </div>
    <ol>{sorted.map(row=><li key={row.label}><span>{row.label} · {ecNames[row.label] ?? "Other"}</span>
      <div aria-hidden="true"><i style={{width:`${100*row.value/max}%`}}/></div><b>{format(row.value)}</b></li>)}</ol>
  </div>;
}
