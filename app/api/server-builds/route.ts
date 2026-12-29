import { readCapped } from "@/components/release-feed";
import { serverBuilds } from "@/components/server-builds";

const LIST = "https://dl.playhorizon.dev/dist/releases.json";
// The signed list's own size limit (horizon-release-sign's MAX_ENVELOPE).
const MAX_BYTES = 4 << 20;
const HEADERS = { "Cache-Control": "public, max-age=300, s-maxage=300", "X-Content-Type-Options": "nosniff" };

function refuse(error: string) {
  return Response.json({ error }, { status: 502, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function GET() {
  try {
    const res = await fetch(LIST, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return refuse("The releases list doesn't answer right now.");
    const builds = serverBuilds(JSON.parse(await readCapped(res, MAX_BYTES)));
    if (!builds) return refuse("The releases list holds no server build that can be read.");
    return Response.json({ builds }, { headers: HEADERS });
  } catch {
    return refuse("The releases list doesn't answer right now.");
  }
}
