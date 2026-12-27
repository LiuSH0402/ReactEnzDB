/**
 * Public ingress proxies overwrite X-Real-IP with the peer address. The web
 * container has no public port. Never use client-supplied forwarding chains
 * for rate limits; requests without a trusted address share one bucket.
 * @param {{ headers: Headers }} request
 */
export function rateLimitClientKey(request) {
  return request.headers.get("x-real-ip")?.trim() || "unattributed";
}
