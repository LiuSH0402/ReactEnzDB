import { NextRequest, NextResponse } from "next/server";
import { rateLimitClientKey } from "@/lib/rateLimitClientKey.mjs";

type Bucket = { count: number; resetAt: number };

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 120;
const buckets = new Map<string, Bucket>();

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/reactenzdb/release-file") return NextResponse.next();

  const now = Date.now();
  const key = rateLimitClientKey(request);
  const current = buckets.get(key);
  const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + WINDOW_MS } : current;
  bucket.count += 1;
  buckets.set(key, bucket);

  if (buckets.size > 10_000) {
    for (const [bucketKey, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const remaining = Math.max(0, MAX_REQUESTS - bucket.count);
  if (bucket.count > MAX_REQUESTS) {
    return NextResponse.json(
      { meta: { status: 429, error: "rate_limit_exceeded" }, data: null },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
          "X-RateLimit-Limit": String(MAX_REQUESTS),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(bucket.resetAt / 1000)),
        },
      },
    );
  }

  const prefix = "/api/reactenzdb/historical/";
  const historical = request.nextUrl.pathname.startsWith(prefix);
  const forwarded = new Headers(request.headers);
  forwarded.set("x-reactenzdb-record-ids", historical ? "historical" : "public");
  const options = { request: { headers: forwarded } };
  const target = request.nextUrl.clone();
  if (historical) {
    const resource = target.pathname.slice(prefix.length);
    if (!/^(?:reactions|enzymes|relations|organisms|chassis|hosts|pathway|candidate-set|candidate-diversity|sequence-clusters|expression-evidence|model-ready|export|pathway-export|host-context-preview)(?:\/|$)/.test(resource)) {
      return NextResponse.json({ error: "Unknown historical endpoint." }, { status: 404 });
    }
    target.pathname = "/api/reactenzdb/" + resource;
  }
  const response = historical ? NextResponse.rewrite(target, options) : NextResponse.next(options);
  response.headers.set("X-RateLimit-Limit", String(MAX_REQUESTS));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));
  return response;
}

export const config = {
  matcher: ["/api/reactenzdb/:path*", "/api/retrosynthesis/:path*"],
};
