import { getStatisticsSummary } from "@/lib/statisticsSummary";
import { statisticsSvg } from "@/lib/statisticsSvg";
export const dynamic = "force-dynamic";
export function GET() {
  return new Response(statisticsSvg(getStatisticsSummary()), { headers: {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Content-Disposition": 'attachment; filename="reactenzdb_statistics_overview.svg"',
    "Cache-Control": "no-store",
  } });
}
