import { searchMetquest } from "@/lib/metquest";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const result = searchMetquest(query.get("source") ?? "", query.get("target") ?? "", query.get("steps") ?? "3");
  return Response.json(result, { status: "error" in result ? 400 : 200 });
}
