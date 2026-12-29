import { cacheLife, cacheTag } from "next/cache";
import { githubFetch } from "@/components/github-api";
import { TAGS } from "@/components/github-fresh";
import { readCapped } from "@/components/release-feed";
import { serverBuilds, type GitHubNightly } from "@/components/server-builds";

const LIST = "https://dl.playhorizon.dev/dist/releases.json";
// The signed list's own size limit (horizon-release-sign's MAX_ENVELOPE).
const MAX_BYTES = 4 << 20;
const HEADERS = { "Cache-Control": "public, max-age=300, s-maxage=300", "X-Content-Type-Options": "nosniff" };

function refuse(error: string) {
  return Response.json({ error }, { status: 502, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

// The Nightlies and SDK releases on GitHub, over every page of releases. A failure leaves the mirror's builds alone for a while.
async function githubNightlies(): Promise<GitHubNightly[]> {
  "use cache";
  cacheTag(TAGS.releases);
  const nightlies: GitHubNightly[] = [];
  try {
    for (let page = 1; page <= 10; page++) {
      const res = await githubFetch(`/repos/horizon-rust/horizon/releases?per_page=100&page=${page}`);
      if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
      const batch: GitHubNightly[] = await res.json();
      // Only what the list needs: the release notes would fill the cache.
      for (const { tag_name, name, assets } of batch) {
        if (tag_name !== "nightly" && !tag_name.startsWith("nightly-") && !tag_name.startsWith("sdk-")) continue;
        nightlies.push({ tag_name, name, assets: assets.filter(({ name }) => name.endsWith("horizon-server-linux-x86_64.tar.gz")).map(({ name, size, digest, browser_download_url }) => ({ name, size, digest, browser_download_url })) });
      }
      if (batch.length < 100) break;
    }
  } catch (error) {
    console.error("Couldn't read the older Nightlies from GitHub:", error);
    cacheLife("minutes");
    return [];
  }
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  return nightlies;
}

export async function GET() {
  try {
    const res = await fetch(LIST, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return refuse("The releases list doesn't answer right now.");
    const builds = serverBuilds(JSON.parse(await readCapped(res, MAX_BYTES)), await githubNightlies());
    if (!builds) return refuse("The releases list holds no server build that can be read.");
    return Response.json({ builds }, { headers: HEADERS });
  } catch {
    return refuse("The releases list doesn't answer right now.");
  }
}
