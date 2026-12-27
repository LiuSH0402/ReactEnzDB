export const MAX_CHEMICAL_FILE_BYTES = 1024 * 1024;
export type ChemicalRecord = { label: string; input: string };

export function looksLikeSingleSmiles(value: string): boolean {
  const text = value.trim();
  if (!text || /\s/.test(text) || /^(?:PUBCHEM|CHEBI|CID|RHEA|EC|KEGG|PMID):/i.test(text) || /^(?:R\d{3,}|E\d{4,}|REO\d+)$/i.test(text)) return false;
  return /[=#@\\/\[\]()0-9]/.test(text) || /^(?:Cl|Br|[BCNOPSFIconbps])+$/.test(text);
}

export function chemicalFileError(file: { name: string; type: string; size: number }): string | null {
  if (/\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(file.name) || file.type.startsWith("image/")) return "Upload MOL/SDF accepts chemical structure files. For a picture, use Upload image (PNG/JPG/WebP), or draw the structure.";
  if (/\.(cdx|cdxml|skc)$/i.test(file.name)) return "ChemDraw binary files are not read here. Save As MDL Molfile (.mol) or SDF, then upload that file.";
  if (!/\.(mol|sdf|sd|rxn|smi|smiles|jme|txt)$/i.test(file.name) && !["chemical/x-mdl-molfile", "chemical/x-mdl-sdfile"].includes(file.type)) return "Use a MOL, SDF, SMILES, or JME file, or draw the structure.";
  if (!file.size) return "The chemical file was empty.";
  if (file.size > MAX_CHEMICAL_FILE_BYTES) return "Choose a chemical structure file of 1 MB or less.";
  return null;
}

/** Keep SDF records separate: importing a library must never silently discard records. */
export function chemicalFileRecords(name: string, raw: string): ChemicalRecord[] {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!text.trim()) throw new Error("The chemical file was empty.");
  if (/\.(smi|smiles)$/i.test(name) || (/\.txt$/i.test(name) && !/V(?:2000|3000)/.test(text))) {
    const lines = text.split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("#"));
    if (!lines.length) throw new Error("The SMILES file contained no molecule records.");
    return lines.map((line, index) => {
      const [smiles, ...title] = line.split(/\s+/);
      return { input: smiles, label: `Record ${index + 1}${title.length ? ` — ${title.join(" ").slice(0, 70)}` : ""}` };
    });
  }
  if (/\.(sdf|sd)$/i.test(name) || /^\$\$\$\$[ \t]*$/m.test(text)) {
    const records = text.split(/^\$\$\$\$[ \t]*$/m);
    if (!records.at(-1)?.trim()) records.pop();
    if (!records.length) throw new Error("The SDF file contained no molecule records.");
    return records.map((record, index) => {
      // A delimiter consumes its own newline, but the molecule's blank title is significant.
      const input = index > 0 && record.startsWith("\n") ? record.slice(1) : record;
      if (!/V(?:2000|3000)/.test(input) || !/^M\s+END\s*$/m.test(input)) throw new Error(`SDF record ${index + 1} is not a readable MOL record. Export a valid MOL/SDF file and try again.`);
      return { input, label: `Record ${index + 1}${input.split("\n")[0].trim() ? ` — ${input.split("\n")[0].trim().slice(0, 70)}` : ""}` };
    });
  }
  if (/\.mol$/i.test(name) && (!/V(?:2000|3000)/.test(text) || !/^M\s+END\s*$/m.test(text))) throw new Error("This MOL file is incomplete or unreadable. Export a valid MOL file and try again.");
  return [{ label: "Record 1", input: text }];
}
