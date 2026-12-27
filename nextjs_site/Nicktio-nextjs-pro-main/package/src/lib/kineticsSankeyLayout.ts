import type { KineticsSankey } from "./kineticsSankeyModel";
export type SankeyNode = { id: string; label: string; value: number; x: number; y: number; h: number; color: string; type?: string; source?: string };
export type SankeyRibbon = { id: string; from: string; to: string; value: number; path: string; color: string; type: string; source?: string };
export function kineticsSankeyLayout(data: KineticsSankey) {
  // Keep a consistent ribbon scale as more source labels are displayed. Grow
  // the canvas instead of squeezing records into the gaps between labels.
  const width=1320,nodeWidth=12,top=48,gap=40;
  const height=Math.max(570,48+344+gap*Math.max(0,data.sources.length-1)+22),bottom=height-22;
  const usable=bottom-top,scale=Math.max(0,usable-gap*Math.max(0,data.sources.length-1))/Math.max(1,data.total);
  const nodes: SankeyNode[]=[];const ribbons:SankeyRibbon[]=[];
  const place=(rows:Array<{id:string;label:string;value:number;color:string;type?:string;source?:string}>,x:number)=>{
    let y=top+(usable-rows.reduce((sum,r)=>sum+r.value*scale,0)-gap*Math.max(0,rows.length-1))/2;
    for(const row of rows){nodes.push({...row,x,y,h:row.value*scale});y+=row.value*scale+gap;}
  };
  place([{id:"total",label:"All parameter records",value:data.total,color:"#538bd1"}],20);
  place(data.types.filter(r=>r.records>0).map(r=>({id:`type:${r.id}`,label:r.label,value:r.records,color:r.color,type:r.id})),385);
  place(data.sources.map(r=>({id:`source:${r.id}`,label:r.label,value:r.records,color:"#9aafc6",source:r.id})),920);
  const starts=new Map(nodes.map(r=>[r.id,0]));const ends=new Map(nodes.map(r=>[r.id,0]));
  const connect=(from:SankeyNode,to:SankeyNode,value:number,type:string,source?:string)=>{
    if(!value)return;const y0=from.y+(starts.get(from.id)??0),y1=to.y+(ends.get(to.id)??0),h=value*scale,x0=from.x+nodeWidth,x1=to.x,mid=(x0+x1)/2;
    const path=`M${x0},${y0} C${mid},${y0} ${mid},${y1} ${x1},${y1} L${x1},${y1+h} C${mid},${y1+h} ${mid},${y0+h} ${x0},${y0+h} Z`;
    ribbons.push({id:`${from.id}>${to.id}`,from:from.id,to:to.id,value,path,color:data.types.find(r=>r.id===type)?.color??from.color,type,source});
    starts.set(from.id,(starts.get(from.id)??0)+h);ends.set(to.id,(ends.get(to.id)??0)+h);
  };
  const total=nodes[0];
  for(const type of data.types){const node=nodes.find(r=>r.type===type.id);if(!node)continue;connect(total,node,type.records,type.id);}
  for(const type of data.types)for(const source of data.sources){const flow=data.flows.find(r=>r.type===type.id&&r.source===source.id);if(flow)connect(nodes.find(r=>r.type===type.id)!,nodes.find(r=>r.source===source.id)!,flow.records,type.id,source.id);}
  return {width,height,nodeWidth,nodes,ribbons,scale};
}

export function kineticsSankeySvgFragment(data: KineticsSankey): string {
  const graph=kineticsSankeyLayout(data);
  const esc=(value:string)=>value.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[ch]!);
  const fmt=(value:number)=>value.toLocaleString("en-US");
  return `<g data-chart="kinetics-sankey"><g font-size="11" fill="#60758f" font-weight="700"><text x="20" y="22">PARAMETER RECORDS</text><text x="385" y="22">PARAMETER TYPE</text><text x="920" y="22">RECORDED ENZYME SOURCE</text></g>${graph.ribbons.map(row=>`<path d="${row.path}" fill="${row.color}" fill-opacity="0.22" data-value="${row.value}"/>`).join("")}${graph.nodes.map(node=>`<g data-node="${esc(node.id)}"><rect x="${node.x}" y="${node.y}" width="${graph.nodeWidth}" height="${node.h}" rx="3" fill="${node.color}"/><text x="${node.x+26}" y="${node.y+node.h/2-3}" font-size="13" font-weight="600" fill="#172b43">${esc(node.label)}</text><text x="${node.x+26}" y="${node.y+node.h/2+16}" font-size="12" fill="#60758f">${fmt(node.value)} · ${(100*node.value/Math.max(1,data.total)).toFixed(1)}%</text></g>`).join("")}</g>`;
}
