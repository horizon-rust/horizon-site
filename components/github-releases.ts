import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@/components/github-fresh";
import { githubFetch } from "@/components/github-api";
import { REPO_URL, type CodeHost } from "@/components/code-host";
import { downloadBuild, launchersInit, loadReleaseFeed, mirrorInit, probeInit, RELEASE_LIMIT, type LauncherBuild, type Release, type ReleaseFeed } from "@/components/release-feed";

const REPO = "horizon-rust/horizon";

export const RELEASES_URL = `${REPO_URL}/releases`;

export {
  downloadBuild,
  launcherBuild,
  RELEASE_LIMIT,
  type DesktopOs,
  type LauncherBuild,
  type LauncherFile,
  type LauncherTarget,
  type Release,
  type ReleaseAsset,
  type ReleaseFeed,
  type ReleaseKind,
  type ReleaseSource,
} from "@/components/release-feed";

// Horizon's own copy of the release files (the same signed files, in GitHub's <tag>/<file> layout), with a releases.json
// in GitHub's shape. It is read only when GitHub doesn't answer.
const mirrorBase = () => process.env.RELEASE_MIRROR_URL?.trim() || "https://dl.playhorizon.dev";

// The releases and where they came from. The mirror's answer is kept for minutes only, so the site goes back to GitHub
// soon after GitHub answers again.
export async function getReleaseFeed(): Promise<ReleaseFeed | null> {
  "use cache";
  cacheTag(TAGS.releases);
  const feed = await loadReleaseFeed({
    github: () => githubFetch(`/repos/${REPO}/releases?per_page=${RELEASE_LIMIT + 10}`, { full: true }),
    probe: (url) => fetch(url, probeInit()),
    mirror: (url) => fetch(url, mirrorInit()),
    launchers: (url) => fetch(url, launchersInit()),
    mirrorBase: mirrorBase(),
  });
  if (feed?.source === "github") cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  else cacheLife("minutes");
  return feed;
}

// Where links to Horizon's repositories go: GitHub, Horizon's home again since 2026-12-10 (GitLab now only mirrors
// main). The pages still take a host, so codeUrl's GitLab rewrite stays at hand should GitHub hide the organisation again.
export async function getCodeHost(): Promise<CodeHost> {
  return "github";
}

export async function getReleases(): Promise<Release[] | null> {
  return (await getReleaseFeed())?.releases ?? null;
}

// The launcher files the download buttons link to; null when they wouldn't download.
export async function getLauncherBuild(): Promise<LauncherBuild | null> {
  return downloadBuild(await getReleaseFeed());
}

// The launcher's files, as published on every release (its own launcher@ releases, and the game releases that carried
// it before them); not the game's files, SHA256SUMS or signatures.
const LAUNCHER_ASSET = /^horizon-launcher-((windows|linux|macos)-[\w.-]+\.(zip|tar\.gz|dmg|AppImage)|setup(-arm64)?\.exe)$/;
const MAX_RELEASE_PAGES = 10;

// The launcher's downloads over all releases (GitHub's download counts, so self-updates count too), or null when
// GitHub can't be read: callers hide the number then. Every page of releases is read on the server, through Kira's
// proxy (components/github-api.ts), and kept half an hour; a release refreshes it through the releases tag.
export async function getLauncherDownloads(): Promise<number | null> {
  "use cache";
  cacheTag(TAGS.releases);
  let total = 0;
  try {
    for (let page = 1; page <= MAX_RELEASE_PAGES; page++) {
      const res = await githubFetch(`/repos/${REPO}/releases?per_page=100&page=${page}`);
      if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
      const batch: { assets: { name: string; download_count: number }[] }[] = await res.json();
      for (const r of batch) for (const a of r.assets) if (LAUNCHER_ASSET.test(a.name)) total += a.download_count;
      if (batch.length < 100) break;
    }
  } catch (error) {
    console.error(`Couldn't count the launcher's downloads for ${REPO}:`, error);
    cacheLife("minutes");
    return null;
  }
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  return total > 0 ? total : null;
}
