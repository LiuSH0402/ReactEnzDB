import { getEnzyme } from "@/lib/reactenzdb";
import { annotationFasta, getEnzymeAnnotationPage } from "@/lib/enzymeAnnotations";
import { apiError, apiJson } from "@/lib/reactenzdb-api";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ enzymeId: string }> }) {
  try {
    const { enzymeId } = await context.params; const enzyme = getEnzyme(enzymeId);
    if (!enzyme) return apiError("Enzyme not found.", 404);
    const url = new URL(request.url);
    if (url.searchParams.get("format") === "fasta") {
      const text = annotationFasta(enzyme.biopart_id);
      if (!text) return apiError("No verified coding DNA is available for this enzyme.", 404);
      return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${enzyme.reactenz_enzyme_id}_coding_DNA.fasta"` } });
    }
    const page = getEnzymeAnnotationPage(enzyme.biopart_id, { kind: url.searchParams.get("kind") || "all", offset: Number(url.searchParams.get("offset") ?? 0), limit: Number(url.searchParams.get("limit") ?? 25) });
    return apiJson({ enzyme_id: enzyme.reactenz_enzyme_id, ...page }, { endpoint: "/api/reactenzdb/enzymes/{id}/annotations", id: enzyme.reactenz_enzyme_id });
  } catch (error) { return apiError(error instanceof Error ? error.message : "Annotation retrieval failed.", 400); }
}
