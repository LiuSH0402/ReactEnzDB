import { kineticTypeLabel, kineticSourceLabel } from "./kineticsSankeyModel";
type Params = Record<string, string | string[] | undefined>;
export type BrowseEntity = "relations" | "reactions" | "enzymes" | "organisms" | "chassis";
export type ActiveFilter = { keys: string[]; label: string; value: string };
const labels: Record<string, string> = {
  reaction: "Reaction", enzyme: "Enzyme", hasSequence: "Sequence",
  kineticType: "Kinetic parameter type", kineticSource: "Recorded kinetic source", q: "Search", organism: "Source organism", organismId: "Source organism ID", chassis: "Chassis annotation", chassisId: "Chassis ID", reactionId: "Reaction", gene: "Gene", taxonomy: "Taxonomy", proteinId: "Protein ID", uniprot: "UniProt", ec: "EC", rhea: "Rhea", kegg: "KEGG", metacyc: "MetaCyc", mnx: "MNXref", dataset: "Structure set", direction: "Direction", complete: "Reaction structures", sequence: "Sequence", hasStructure: "Any structure", hasPdb: "PDB mapping", hasAlphaFold: "AlphaFold mapping", hasKinetics: "Kinetic parameters", hasInterPro: "InterPro/Pfam", hasHighConfidenceStructure: "High-confidence structure", hasCatalyticSiteSupport: "Catalytic-site support", massBalance: "Mass balance", chargeBalance: "Charge balance", stereoStatus: "Stereochemistry", structureStatus: "Standardized structures", exactRhea: "Exact Rhea identity", atomMapped: "Atom mapping", conflictFree: "Conflict-free", label: "Selected chassis annotation",
};
const fields: Record<BrowseEntity, string[]> = {
  relations: ["q", "reaction", "enzyme", "organism", "hasSequence"],
  reactions: ["q", "organismId", "chassisId", "organism", "chassis", "ec", "rhea", "kegg", "metacyc", "mnx", "dataset", "direction", "complete", "massBalance", "chargeBalance", "stereoStatus", "structureStatus", "exactRhea", "atomMapped", "conflictFree"],
  enzymes: ["kineticType", "kineticSource", "q", "organismId", "chassisId", "organism", "chassis", "reactionId", "gene", "taxonomy", "proteinId", "uniprot", "sequence", "hasStructure", "hasPdb", "hasAlphaFold", "hasKinetics", "hasInterPro", "hasHighConfidenceStructure", "hasCatalyticSiteSupport"],
  organisms: ["q", "organism", "hasStructure"], chassis: ["q", "label", "hasStructure"],
};
const ranges: Record<BrowseEntity, string[]> = {
  relations: [],
  reactions: ["Enzymes", "Kinetics", "EvidenceScore", "Participants", "Pairs"],
  enzymes: ["Length", "Reactions", "EvidenceScore", "StructureConfidenceScore", "Pdb", "AlphaFold", "Kinetics", "Chassis"],
  organisms: ["EvidenceScore", "Enzymes", "Reactions", "Relations", "Chassis"], chassis: ["EvidenceScore", "Records", "Reactions", "Enzymes", "Organisms"],
};
const rangeLabels: Record<string,string> = { Enzymes: "Linked enzymes", Kinetics: "Kinetic records", EvidenceScore: "Annotation richness", Participants: "Participants", Pairs: "Association records", Length: "Sequence length (aa)", Reactions: "Linked reactions", StructureConfidenceScore: "Structure confidence", Pdb: "PDB entries", AlphaFold: "AlphaFold models", Chassis: "Chassis annotations", Relations: "Association records", Records: "Association records", Organisms: "Source organisms" };
const single = (params: Params, key: string) => String((Array.isArray(params[key]) ? params[key]?.[0] : params[key]) ?? "").trim();
export function activeBrowseFilters(entity: BrowseEntity, params: Params): ActiveFilter[] {
  const result: ActiveFilter[] = [];
  for (const key of fields[entity]) {
    const raw=single(params,key); if(!raw || raw === "all") continue;
    if(key.startsWith('has')&&!['yes','no'].includes(raw))continue;
    if(['exactRhea','atomMapped','conflictFree','complete'].includes(key)&&!['true','false'].includes(raw))continue;
    if(key==='sequence'&&!['yes','true','no'].includes(raw))continue;
    if(key==='dataset'&&!['gold','silver'].includes(raw))continue;
    let value=raw;
    if(key==="kineticType") value=kineticTypeLabel(raw);
    else if(key==="kineticSource") value=kineticSourceLabel(raw);
    else if(key==="sequence" || key==="hasSequence") value=["yes","true"].includes(raw)?"Available":["no","false"].includes(raw)?"Missing":raw;
    else if(key==="complete") value=raw==="true"?"SMILES-complete":"Unresolved participants";
    else if(key==="direction") value=({"=":"Direction unspecified (=)","=>":"Left to right (=>)","<=":"Right to left (<=)","<=>":"Bidirectional (<=>)","<-->":"Bidirectional (<-->)"}as Record<string,string>)[raw]??raw;
    else if(key==='conflictFree')value=raw==='true'?'No recorded conflicts':'Has recorded conflicts';
    else if(["yes","true","no","false"].includes(raw)) value=["yes","true"].includes(raw)?"Required":"Not available";
    else if(key.endsWith("Status") || key.endsWith("Balance")) value=raw.replaceAll("_"," ");
    result.push({keys:[key],label:labels[key]??key,value});
  }
  for(const name of ranges[entity]) {
    const min=single(params,'min'+name),max=single(params,'max'+name);if(!min&&!max)continue;
    result.push({keys:['min'+name,'max'+name],label:rangeLabels[name],value:min&&max?(Number(min)===Number(max)?min:`${min}–${max}`):min?`≥ ${min}`:`≤ ${max}`});
  }
  return result;
}
export function removeBrowseFilters(pathname: string, params: Params, keys?: string[]): string {
  const next=new URLSearchParams();
  for(const [key,raw]of Object.entries(params))for(const value of Array.isArray(raw)?raw:[raw])if(value!==undefined)next.append(key,value);
  if(keys)for(const key of keys)next.delete(key);
  else for(const key of [...next.keys()])if(!['sort','dir','pageSize'].includes(key))next.delete(key);
  next.set('page','1');return pathname+'?'+next.toString();
}
