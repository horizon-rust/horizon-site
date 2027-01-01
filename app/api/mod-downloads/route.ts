import { NextResponse, type NextRequest } from "next/server";
import { downloadsOf } from "@/components/mod-downloads";
import { getCreator } from "@/components/mods-data";

/** The downloads by day of the projects `login` publishes, for the chart on /mods/creators/<login>. */
export async function GET(request: NextRequest) {
  const found = await getCreator(request.nextUrl.searchParams.get("login") ?? "");
  if (!found) return NextResponse.json({ error: "Nobody with that login publishes on the registry." }, { status: 404 });
  return NextResponse.json(downloadsOf(found.creator.mods.map((m) => m.id)), { headers: { "Cache-Control": "public, max-age=300" } });
}
