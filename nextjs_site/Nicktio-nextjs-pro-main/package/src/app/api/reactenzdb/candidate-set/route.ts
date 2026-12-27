import { apiRecordValues, historicalRecordIds } from "@/lib/apiRecordValues";
import { analysisProvenance } from "@/lib/analysisProvenance";
import { NextRequest, NextResponse } from "next/server";
import {
  candidateModes,
  candidateSetTsv,
  getCandidateReactionSummary,
  getCandidateSet,
  type CandidateMode,
} from "@/lib/candidateSelection";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const reactionId = request.nextUrl.searchParams.get("reactionId")?.trim() ?? "";
  const requestedMode = request.nextUrl.searchParams.get("mode") ?? "best-supported";
  const mode: CandidateMode = candidateModes.includes(requestedMode as CandidateMode)
    ? requestedMode as CandidateMode
    : "best-supported";
  const limit = Math.min(Math.max(Number(request.nextUrl.searchParams.get("limit")) || 100, 1), 500);

  if (!reactionId) {
    return NextResponse.json({ error: "reactionId is required" }, { status: 400 });
  }
  const summary = getCandidateReactionSummary(reactionId);
  if (!summary) {
    return NextResponse.json({ error: "No sequence-bearing candidates were found for this reaction." }, { status: 404 });
  }
  const analysis_scope = analysisProvenance("advanced_selection");
  const rows = getCandidateSet(reactionId, mode, limit);
  if (request.nextUrl.searchParams.get("format") === "tsv") {
    const filename = `${summary.reactenz_reaction_id}_${mode}_enzyme_candidates.tsv`;
    return new NextResponse(candidateSetTsv(await apiRecordValues(rows), mode, !(await historicalRecordIds()) || request.nextUrl.searchParams.get("idScheme") === "public"), {
      headers: {
        "content-type": "text/tab-separated-values; charset=utf-8",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store",
        "X-Analysis-Snapshot": analysis_scope.public_scope_revision ?? "unavailable",
        "X-Analysis-Generated-At": analysis_scope.recorded_summary_generated_at ?? "unavailable",
      },
    });
  }
  return NextResponse.json(await apiRecordValues({ analysis_scope, summary, mode, count: rows.length, rows }));
}
