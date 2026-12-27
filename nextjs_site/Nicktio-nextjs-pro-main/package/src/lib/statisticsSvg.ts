import { kineticsOverviewSvgFragment } from "./kineticsOverviewModel";
import type { CurrentStatisticsSummary } from "./statisticsSummary";

const colors = ["#2f7de1", "#28aa9b", "#538bd1", "#8c7bd6", "#e6a84a", "#46b878", "#72849e"];
const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[ch]!);
const fmt = (value: number) => Number(value ?? 0).toLocaleString("en-US");
export function statisticsSvg(summary: CurrentStatisticsSummary): string {
  const output: string[] = [];
  const text = (x: number, y: number, value: unknown, size = 16, fill = "#172b43", weight = 400, anchor = "start") => output.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${escape(value)}</text>`);
  const wrap = (x: number, y: number, value: string, width = 100, size = 14) => {
    let line = "", offset = 0;
    for (const word of value.split(/\s+/)) {
      if (line && (line + word).length > width) { text(x, y + offset, line, size, "#60758f"); offset += 23; line = ""; }
      line += (line ? " " : "") + word;
    }
    if (line) { text(x, y + offset, line, size, "#60758f"); offset += 23; }
    return offset;
  };
  const section = (y: number, title: string) => { output.push(`<path d="M48 ${y-34}H1392" stroke="#d8e3ef"/>`); text(48, y, title, 23, "#172b43", 700); };
  const bars = (x: number, y: number, rows: { label: string; count: number }[], width = 340) => {
    const max = Math.max(1, ...rows.map(row => row.count));
    rows.forEach((row, i) => {
      text(x, y + i * 40, row.label, 14);
      output.push(`<rect x="${x+190}" y="${y+i*40-11}" width="${width}" height="9" rx="4" fill="#e9eff6"/><rect x="${x+190}" y="${y+i*40-11}" width="${width*row.count/max}" height="9" rx="4" fill="${colors[i%colors.length]}"/>`);
      text(x+190+width+65, y+i*40, fmt(row.count), 14, "#60758f", 600, "end");
    });
  };
  const s = summary.overall;
  text(48, 58, "ReactEnzDB · Data statistics", 32, "#172b43", 700);
  text(48, 90, `Current data revision: ${summary.release.snapshot_id}`, 14, "#60758f");
  text(48, 114, `Data updated: ${summary.release.updated_date} · Historical analysis scopes are listed separately below.`, 14, "#60758f");
  section(180, "Scale and completeness");
  const associations = summary.reaction_enzyme_associations;
  const scale = [["Reactions", s.reactions], ["Enzymes", s.enzymes], ["Reaction–enzyme associations", associations.records], ["Kinetic source annotations", s.kinetic_source_annotations], ["Compounds", s.compounds]] as const;
  const maxScale = Math.max(...scale.map(row => row[1]));
  scale.forEach(([label, count], i) => {
    const x = 48 + (i + 0.5) * 1344 / scale.length, r = 68 * Math.pow(count / maxScale, 1/6);
    output.push(`<circle cx="${x}" cy="280" r="${r}" fill="${colors[[0,1,5,3,4][i]]}"/>`);
    text(x, 382, fmt(count), 24, "#172b43", 700, "middle"); text(x, 408, label, 14, "#60758f", 400, "middle");
  });
  wrap(48, 449, `Kinetic source annotations count entries reported by the source databases. Host models: ${fmt(summary.host_models)} (candidate registry).`, 154);
  const metrics = [
    ["Complete reaction structures",s.structure_complete_reactions,s.reactions], ["Enzyme sequences",s.enzymes_with_sequence,s.enzymes],
    ["UniProt mapping",s.uniprot_mapped_enzymes,s.enzymes], ["AlphaFold mapping",s.alphafold_mapped_enzymes,s.enzymes],
    ["Compound SMILES",s.compounds_with_smiles,s.compounds], ["Compound images",s.compound_images,s.compounds],
  ] as const;
  metrics.forEach(([label,count,total],i) => {
    const x = 95 + (i%3)*460, y = 554 + Math.floor(i/3)*122, pc = total ? count/total*100 : 0;
    output.push(`<circle cx="${x}" cy="${y}" r="37" fill="none" stroke="#e9eff6" stroke-width="9"/><circle cx="${x}" cy="${y}" r="37" fill="none" stroke="${colors[i]}" stroke-width="9" pathLength="100" stroke-dasharray="${pc} 100" transform="rotate(-90 ${x} ${y})"/>`);
    text(x,y+5, `${pc>=99.99 && pc<100 ? pc.toFixed(3) : pc.toFixed(1)}%`, 13, "#172b43",700,"middle");
    text(x+57,y-6,label,15,"#172b43",600); text(x+57,y+20,`${fmt(count)} of ${fmt(total)}`,14,"#60758f");
  });
  text(48,752,`PDB-mapped enzyme records: ${fmt(s.pdb_mapped_enzymes)}. Each coverage fraction uses its corresponding entity layer.`,14,"#60758f");
  section(830,"DNA and enzyme annotations");
  text(48,867,`${fmt(summary.enzyme_annotations?.enzymes_with_annotations)} enzyme records with supplemental annotations`,16);
  text(48,907,"Annotation",14,"#60758f",700); text(1020,907,"Records",14,"#60758f",700,"end");text(1380,907,"Enzyme records",14,"#60758f",700,"end");
  summary.annotation_rows.forEach((row,i)=> {const y=946+i*35;text(48,y,row.label,15);text(1020,y,fmt(row.count),15,"#172b43",600,"end");text(1380,y,row.enzymes==null?"Unavailable":fmt(row.enzymes),15,"#172b43",600,"end");output.push(`<path d="M48 ${y+12}H1392" stroke="#edf1f6"/>`);});
  let y = 972+summary.annotation_rows.length*35;
  y+=wrap(48,y,"Source annotations and construct-specific outcomes; records are not independent experiments. Tag contexts may lack a tag family; solubility includes insoluble and refolded preparations. Molecular weights retain predicted or tagged-construct scope.",153)+66;
  section(y,"Kinetic source annotations");
  y+=42;output.push(`<g transform="translate(48 ${y})">${kineticsOverviewSvgFragment(summary.kinetics)}</g>`);y+=330;
  section(y,"Reaction composition");
  const meanings: Record<string,string>={"=":"Direction unspecified","=>":"Left to right","<=":"Right to left","<=>":"Bidirectional","<-->":"Bidirectional"};
  y+=46;text(48,y,"Reaction direction",17,"#172b43",700);text(760,y,"EC class distribution",17,"#172b43",700);
  const directions = summary.reaction.direction as {label:string;count:number}[];
  directions.forEach((row,i)=>{text(48,y+40+i*34,`${row.label}  ${meanings[row.label]??"Unclassified notation"}`,14);text(650,y+40+i*34,`${fmt(row.count)} · ${(100*row.count/s.reactions).toFixed(1)}%`,14,"#60758f",600,"end");});
  bars(760,y+40,summary.reaction.ec_class as { label: string; count: number }[],340);
  y+=355;
  text(48,y,`ChEBI-complete structure set: ${fmt(s.gold_reactions)} · Structure-capable set (excluding overlap): ${fmt(s.silver_reactions)}`,16,"#172b43",600);
  y+=wrap(48,y+30,"Structure tiers describe compound-structure availability, not catalytic validation. EC classes count reactions assigned to each class; a reaction may belong to more than one class.",153)+63;
  section(y,"Reaction–enzyme associations");
  y+=37;text(48,y,`${fmt(associations.records)} associations · ${fmt(associations.linked_reactions)} of ${fmt(s.reactions)} reactions · ${fmt(associations.linked_enzymes)} of ${fmt(s.enzymes)} enzyme records`,16);
  y+=39;text(48,y,"Linked enzyme records per reaction",17,"#172b43",700);
  y+=45;
  bars(48,y,summary.reaction.linked_enzyme_record_distribution.map((row: {min:number;max:number|null;reactions:number})=>({label:row.max===null?`${row.min}+ enzyme records`:row.min===row.max?`${row.min} enzyme records`:`${row.min}–${row.max} enzyme records`,count:row.reactions})),850);
  y+=226;text(48,y,`Each of ${fmt(s.reactions)} reactions is counted once. Values are reaction counts.`,14,"#60758f");y+=76;
  section(y,"Retained analytical snapshots");y+=43;
  for (const [kind,scope] of Object.entries(summary.analysis_scope)) {
    text(48,y,kind.replaceAll("_"," "),17,"#172b43",700);y+=29;
    const recorded=scope.recorded_summary_generated_at?String(scope.recorded_summary_generated_at).slice(0,10):"unavailable";
    y+=wrap(48,y,`Recorded summary generated: ${recorded}. ${scope.sequence_bearing_input_enzymes!=null?`Input: ${fmt(scope.sequence_bearing_input_enzymes)} sequence-bearing enzymes. `:""}${scope.input_audit_generated_at?`Input audited ${String(scope.input_audit_generated_at).slice(0,10)}; existing memberships retained. `:""}${scope.evidence_refreshed_at?`Evidence refreshed ${String(scope.evidence_refreshed_at).slice(0,10)}. `:""}Later core additions are not automatically included.`,153);
    if(kind==="sequence_clusters") {const levels=summary.supplemental.sequence_clusters.cluster_summary??{};y+=wrap(48,y, ["NR100","NR90","NR70","NR50"].map(key=>`${key}: ${fmt(levels[key]?.clusters??0)} clusters`).join(" · "),153);}
    if(kind==="model_ready") {const t=summary.supplemental.model_ready.tables??{};y+=wrap(48,y,`Trainable reactions: ${fmt(t.model_ready_trainable_reactions)} / ${fmt(t.model_ready_reactions)}. Trainable enzyme candidates: ${fmt(t.model_ready_trainable_enzyme_candidates)} / ${fmt(t.model_ready_enzyme_candidates)}.`,153);}
    if(kind==="candidate_diversity") {const c=summary.supplemental.candidate_diversity.counts??{};y+=wrap(48,y,`Reactions with evidence-supported, structure-covered candidates: ${fmt(c.reactions_with_multimodal_candidates)} / ${fmt(c.reactions)}.`,153);}
    y+=22;
  }
  y+=48;section(y,"Where records are concentrated");y+=42;
  for(const [title,rows,scope] of [["Top source organisms · enzyme records",summary.enzyme.top_organisms,summary.enzyme.top_organisms_scope],["Top chassis annotations · association records",summary.chassis.top_labels,summary.chassis.scope]] as const) {
    text(48,y,title,18,"#172b43",700);y+=32;y+=wrap(48,y,scope,153);
    for(const row of rows){y+=32;text(48,y,row.label,15);text(1380,y,fmt(row.count),15,"#172b43",600,"end");}
    y+=62;
  }
  wrap(48,y,`ReactEnzDB · ${summary.release.snapshot_id} · ${summary.schema_version}. Same summary as /statistics/summary.json.`,153,12);y+=60;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="${y}" viewBox="0 0 1440 ${y}" role="img" aria-labelledby="title desc"><title id="title">ReactEnzDB data statistics</title><desc id="desc">Current counts, coverage, enzyme annotations, kinetic parameters, reaction composition, linked enzyme records, retained analysis snapshots and leading categories.</desc><metadata>${escape(JSON.stringify({revision:summary.release.snapshot_id,schema:summary.schema_version,overall:s,kinetics:summary.kinetics,displayed_sections:summary.displayed_sections}))}</metadata><rect width="1440" height="${y}" fill="#ffffff"/><g font-family="Helvetica Neue,Helvetica,Arial,Liberation Sans,Nimbus Sans,sans-serif">${output.join("")}</g></svg>`;
}
