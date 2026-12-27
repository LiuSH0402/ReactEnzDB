export function POST() {
  return Response.json({ error: "SubNetX has been retired.", replacement: "/tools/metquest" }, { status: 410 });
}
