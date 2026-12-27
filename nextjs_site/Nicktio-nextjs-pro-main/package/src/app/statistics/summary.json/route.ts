import { getStatisticsSummary } from "@/lib/statisticsSummary";
export const dynamic = "force-dynamic";
export function GET() {
  const summary = getStatisticsSummary();
  return Response.json(summary, { headers: { "Content-Disposition": 'attachment; filename="statistics_summary.json"', "Cache-Control": "no-store" } });
}
