import { apiError, apiJson, listPaging, requestUrl, textParam } from "@/lib/reactenzdb-api";
import { searchChassisPage } from "@/lib/reactenzdb";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = requestUrl(request);
    const { page, pageSize } = listPaging(url.searchParams);
    const result = searchChassisPage({
      q: textParam(url.searchParams, "q"),
      sort: textParam(url.searchParams, "sort") ?? "completeness",
      dir: textParam(url.searchParams, "dir") ?? "desc",
      minEvidenceScore: textParam(url.searchParams, "minEvidenceScore"),
      maxEvidenceScore: textParam(url.searchParams, "maxEvidenceScore"),
      minRecords: textParam(url.searchParams, "minRecords"),
      maxRecords: textParam(url.searchParams, "maxRecords"),
      minReactions: textParam(url.searchParams, "minReactions"),
      maxReactions: textParam(url.searchParams, "maxReactions"),
      minEnzymes: textParam(url.searchParams, "minEnzymes"),
      maxEnzymes: textParam(url.searchParams, "maxEnzymes"),
      minOrganisms: textParam(url.searchParams, "minOrganisms"),
      maxOrganisms: textParam(url.searchParams, "maxOrganisms"),
      hasStructure: textParam(url.searchParams, "hasStructure"),
      page,
      limit: pageSize,
    });
    return apiJson(result.rows, {
      endpoint: "/api/reactenzdb/chassis",
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: result.totalPages,
      example_detail: result.rows[0] ? `/api/reactenzdb/chassis/${encodeURIComponent(result.rows[0].reactenz_chassis_id)}` : null,
    });
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Chassis-annotation search failed.", 400);
  }
}
