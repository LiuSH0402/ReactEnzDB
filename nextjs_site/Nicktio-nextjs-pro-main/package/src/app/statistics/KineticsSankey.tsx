"use client";
import Link from "next/link";
import { useState } from "react";
import { coverageRows, coverageHref, parameterHref, donutSegments, fmtKinetic as fmt, type KineticsOverview } from "@/lib/kineticsOverviewModel";
import styles from "./kinetics.module.css";
type Row={id:string;label:string;records:number;color:string;href:string};
function Donut({rows,total,label,center,caption,digits=1}:{rows:Row[];total:number;label:string;center:string;caption:string;digits?:number}) {
  const [hover,setHover]=useState<string|null>(null),active=rows.find(row=>row.id===hover);
  const describe=(row:Row)=>`${row.label}: ${fmt(row.records)} (${(100*row.records/Math.max(1,total)).toFixed(digits)}%). View enzyme records.`;
  return <div className={styles.body}>
    <svg className={styles.ring} viewBox="0 0 180 180" role="group" aria-label={label}>
      <title>{label}</title><circle cx="90" cy="90" r="69" fill="none" stroke="var(--stats-line)" strokeWidth="18"/>
      {donutSegments(rows,total).map(segment=><a key={segment.id} href={rows.find(row=>row.id===segment.id)!.href} aria-label={describe(rows.find(row=>row.id===segment.id)!)} data-segment={segment.id} onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(segment.id);}} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(segment.id)} onBlur={()=>setHover(null)}><circle cx="90" cy="90" r="69" fill="none" stroke={segment.color} strokeWidth={hover===segment.id?22:18} pathLength="100" strokeDasharray={`${segment.share} ${100-segment.share}`} strokeDashoffset={-segment.start} transform="rotate(-90 90 90)" className={styles.arc}><title>{describe(rows.find(row=>row.id===segment.id)!)}</title></circle></a>)}
      <text x="90" y="88" textAnchor="middle" className={styles.center}>{active?fmt(active.records):center}</text><text x="90" y="109" textAnchor="middle" className={styles.caption}>{active?`${(100*active.records/Math.max(1,total)).toFixed(digits)}%`:caption}</text>
    </svg>
    <div className={styles.legend}>{rows.map(row=><Link key={row.id} href={row.href} prefetch={false} data-kinetic-link={row.id} className={styles.item} aria-label={describe(row)} onMouseEnter={()=>setHover(row.id)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(row.id)} onBlur={()=>setHover(null)}><i style={{background:row.color}}/><span>{row.label}</span><strong>{fmt(row.records)}</strong><small>{(100*row.records/Math.max(1,total)).toFixed(digits)}%</small></Link>)}</div>
  </div>;
}
export default function KineticsOverviewCharts({data}:{data:KineticsOverview}) {
  return <div data-chart="kinetics-overview">
    <div className={styles.toolbar}><a href="/statistics/kinetics.tsv" className={styles.download}>Download chart data ↓</a></div>
    <div className={styles.grid}>
      <div className="stats-chart-panel" data-chart="kinetic-parameters"><div className="stats-panel-heading"><div><span>Kinetic source annotations</span><h3>Annotations by parameter type</h3></div></div>
        <Donut rows={data.source_annotation_types.map(row=>({...row,href:parameterHref(row.id)}))} total={data.source_annotations} label="Kinetic source annotations by parameter type" center={fmt(data.source_annotations)} caption="annotations"/>
        <p className={styles.note}>Each source annotation is counted once. Select a parameter type to browse enzyme records with that parameter.</p>
      </div>
      <div className="stats-chart-panel" data-chart="kinetic-coverage"><div className="stats-panel-heading"><div><span>Enzyme records</span><h3>Enzyme coverage</h3></div></div>
        <Donut rows={coverageRows(data).map(row=>({...row,href:coverageHref(row.id)}))} total={data.coverage.total} label="Enzyme records with and without published kinetic parameters" center={`${data.coverage.percent.toFixed(2)}%`} caption="with kinetics" digits={2}/>
        <p className={styles.note}>{fmt(data.enzymes)} of {fmt(data.coverage.total)} enzyme records have published parameters. “Without” means none recorded here.</p>
      </div>
    </div>
  </div>;
}
