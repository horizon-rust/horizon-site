import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@/components/github-fresh";
import { githubFetch } from "@/components/github-api";
import { GITHUB_URL } from "@/components/links";
import { loadReleaseFeed, RELEASE_LIMIT, type Release, type ReleaseFeed } from "@/components/release-feed";

const REPO = "horizon-rust/horizon";

export const RELEASES_URL = `${GITHUB_URL}/releases`;

export { RELEASE_LIMIT, type Release, type ReleaseAsset, type ReleaseFeed, type ReleaseKind, type ReleaseSource } from "@/components/release-feed";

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
    // Unauthenticated, as a visitor's browser asks; a redirect to GitHub's file storage counts as a working file.
    probe: (url) => fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(5_000) }),
    // Its own short budget, after GitHub's own timeouts.
    mirror: (url) => fetch(url, { signal: AbortSignal.timeout(8_000) }),
    mirrorBase: mirrorBase(),
  });
  if (feed?.source === "github") cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  else cacheLife("minutes");
  return feed;
}

export async function getReleases(): Promise<Release[] | null> {
  return (await getReleaseFeed())?.releases ?? null;
}

export type DesktopOs = "windows" | "macos" | "linux";
// A system's own launcher build: the OS, or an OS on its other processor (Intel Macs, Windows on ARM).
export type LauncherTarget = DesktopOs | "macos-x64" | "windows-arm64";
export type LauncherBuild = { version: string; files: Partial<Record<LauncherTarget, { name: string; url: string; size: number }>> };

// Windows gets the per-user setup: it installs into %LOCALAPPDATA%, where the launcher can update itself (a copy run
// from inside a ZIP or a protected folder can't, horizon#9287).
const LAUNCHER_FILES: Record<LauncherTarget, RegExp> = {
  windows: /^horizon-launcher-setup\.exe$/i,
  "windows-arm64": /^horizon-launcher-setup-arm64\.exe$/i,
  macos: /macos-arm64\.dmg$/i,
  "macos-x64": /macos-x64\.dmg$/i,
  linux: /linux-x86_64\.tar\.gz$/i,
};

export function launcherBuild(releases: Release[] | null): LauncherBuild | null {
  const release = releases?.find((r) => r.kind === "launcher");
  if (!release) return null;
  const files: LauncherBuild["files"] = {};
  for (const os of Object.keys(LAUNCHER_FILES) as LauncherTarget[]) {
    const asset = release.assets.find((a) => LAUNCHER_FILES[os].test(a.name));
    if (asset) files[os] = { name: asset.name, url: asset.url, size: asset.size };
  }
  return { version: release.tag.replace(/^launcher@/, ""), files };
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
