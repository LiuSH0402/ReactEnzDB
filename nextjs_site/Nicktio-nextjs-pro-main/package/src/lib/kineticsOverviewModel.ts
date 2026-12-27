export type KineticsOverview = {
  unit:"parameter_records";total:number;enzymes:number;source_annotations:number;
  types:Array<{id:string;label:string;records:number;enzymes:number;color:string}>;
  source_annotation_types:Array<{id:string;label:string;records:number;color:string}>;
  coverage:{unit:"enzyme_records";total:number;with_kinetics:number;without_kinetics:number;percent:number};
  counting_scope:string;
};
export const fmtKinetic=(n:number)=>n.toLocaleString("en-US");
export function donutSegments(rows:Array<{id:string;label:string;records:number;color:string}>,total:number){let start=0;return rows.filter(r=>r.records>0).map(row=>{const share=total?100*row.records/total:0,segment={...row,start,share};start+=share;return segment;});}
export function coverageRows(data:KineticsOverview){return[{id:"yes",label:"With kinetic records",records:data.coverage.with_kinetics,color:"#28aa9b"},{id:"no",label:"Without kinetic records",records:data.coverage.without_kinetics,color:"#dbe5f0"}];}
export const parameterHref=(type:string)=>`/enzymes?kineticType=${encodeURIComponent(type)}`;
export const coverageHref=(value:string)=>`/enzymes?hasKinetics=${encodeURIComponent(value)}`;
export function kineticsOverviewSvgFragment(data:KineticsOverview){
  const text=(x:number,y:number,value:string,size=14,color="#172b43",weight=400,anchor="start")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`;
  const ring=(x:number,rows:ReturnType<typeof donutSegments>,center:string,caption:string)=>`<circle cx="${x}" cy="128" r="68" fill="none" stroke="#edf2f7" stroke-width="18"/>${rows.map(row=>`<circle cx="${x}" cy="128" r="68" fill="none" stroke="${row.color}" stroke-width="18" pathLength="100" stroke-dasharray="${row.share} ${100-row.share}" stroke-dashoffset="${-row.start}" transform="rotate(-90 ${x} 128)"/>`).join("")}${text(x,126,center,24,"#172b43",700,"middle")}${text(x,149,caption,12,"#60758f",400,"middle")}`;
  const legend=(x:number,rows:Array<{label:string;records:number;color:string}>,total:number,digits:number)=>rows.map((row,i)=>`<circle cx="${x}" cy="${82+i*48}" r="4" fill="${row.color}"/>${text(x+15,87+i*48,row.label,14,"#172b43",600)}${text(x+15,106+i*48,`${fmtKinetic(row.records)} · ${(100*row.records/Math.max(1,total)).toFixed(digits)}%`,13,"#60758f")}`).join("");
  return `<g data-chart="kinetics-overview">${text(0,20,"Kinetic source annotations by parameter type",18,"#172b43",700)}${text(700,20,"Enzyme coverage",18,"#172b43",700)}${ring(90,donutSegments(data.source_annotation_types,data.source_annotations),fmtKinetic(data.source_annotations),"annotations")}${legend(200,data.source_annotation_types,data.source_annotations,1)}${ring(790,donutSegments(coverageRows(data),data.coverage.total),`${data.coverage.percent.toFixed(2)}%`,"with kinetics")}${legend(900,coverageRows(data),data.coverage.total,2)}${text(0,245,"Each source annotation is counted once.",12,"#60758f")}${text(700,245,`${fmtKinetic(data.enzymes)} of ${fmtKinetic(data.coverage.total)} enzyme records have published kinetic parameters.`,12,"#60758f")}</g>`;
}
