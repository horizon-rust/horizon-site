// The release list's pure part, kept free of Next's cache APIs and of "@/" imports so `npm test` can run it under
// node: the mapping of GitHub's release objects, and the choice between GitHub and Horizon's download mirror.

export const RELEASE_LIMIT = 40;

export type ReleaseKind = "horizon" | "launcher" | "nightly";
export type ReleaseAsset = { name: string; size: number; url: string };
export type Release = {
  id: number;
  tag: string;
  title: string;
  kind: ReleaseKind;
  published: string;
  url: string;
  notes: string;
  notesHtml: string;
  assets: ReleaseAsset[];
};
// github-degraded: GitHub's list, whose files didn't download, while the mirror failed too. Its notes are still shown;
// its files are not offered (downloadBuild).
export type ReleaseSource = "github" | "mirror" | "github-degraded";
export type ReleaseFeed = { source: ReleaseSource; releases: Release[] };

// Where /download and /releases send visitors for release files: GitHub's release pages while the feed reads GitHub,
// the site's own /releases list while it reads the mirror, only the release notes on /releases while GitHub lists
// releases whose files don't download and the mirror is down (github-degraded: /releases shows no files then), and the
// community when there is no feed at all: then /download and /releases would only point at each other.
export type ReleasePages = "github" | "site" | "notes" | "none";
export const releasePagesOf = (feed: Pick<ReleaseFeed, "source"> | null | undefined): ReleasePages =>
  !feed ? "none" : feed.source === "github" ? "github" : feed.source === "mirror" ? "site" : "notes";

export type DesktopOs = "windows" | "macos" | "linux";
// A system's own launcher build: the OS, or an OS on its other processor (Intel Macs, Windows on ARM).
export type LauncherTarget = DesktopOs | "macos-x64" | "windows-arm64";
// `version` is the newest launcher release that offers a file; each file names its own release, which is older when
// the newest launcher release has no file for that system.
export type LauncherFile = { name: string; url: string; size: number; version: string };
export type LauncherBuild = { version: string; files: Partial<Record<LauncherTarget, LauncherFile>> };

// Windows gets the per-user setup: it installs into %LOCALAPPDATA%, where the launcher can update itself (a copy run
// from inside a ZIP or a protected folder can't, horizon#9287).
const LAUNCHER_FILES: Record<LauncherTarget, RegExp> = {
  windows: /^horizon-launcher-setup\.exe$/i,
  "windows-arm64": /^horizon-launcher-setup-arm64\.exe$/i,
  macos: /macos-arm64\.dmg$/i,
  "macos-x64": /macos-x64\.dmg$/i,
  linux: /linux-x86_64\.tar\.gz$/i,
};

const launcherVersion = (release: Release) => release.tag.replace(/^launcher@/, "");

// The newest launcher release's files. With `perTarget` (the mirror), each system's file comes from the newest launcher
// release that has one instead, so a release built for some systems only (Windows and Linux, say) leaves the others on
// their last build. GitHub's list never falls back: only the newest release's file is probed (loadReleaseFeed), and a
// newest release without files sends the site to the mirror. Releases are newest first (mapReleases).
export function launcherBuild(releases: Release[] | null, { perTarget = false } = {}): LauncherBuild | null {
  const files: LauncherBuild["files"] = {};
  let newest: Release | null = null;
  const launchers = releases?.filter((r) => r.kind === "launcher") ?? [];
  for (const release of perTarget ? launchers : launchers.slice(0, 1)) {
    for (const os of Object.keys(LAUNCHER_FILES) as LauncherTarget[]) {
      if (files[os]) continue;
      const asset = release.assets.find((a) => LAUNCHER_FILES[os].test(a.name));
      if (!asset) continue;
      files[os] = { name: asset.name, url: asset.url, size: asset.size, version: launcherVersion(release) };
      newest ??= release;
    }
  }
  // Launcher releases without any of these files (only checksums, say) offer nothing to download.
  return newest ? { version: launcherVersion(newest), files } : null;
}

// The launcher build the download buttons offer: none while GitHub's files don't download.
export function downloadBuild(feed: ReleaseFeed | null): LauncherBuild | null {
  return feed && feed.source !== "github-degraded" ? launcherBuild(feed.releases, { perTarget: feed.source === "mirror" }) : null;
}

type GitHubRelease = {
  id: number;
  tag_name: string;
  name: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  html_url: string;
  body?: string | null;
  body_html?: string;
  assets: { name: string; size: number; browser_download_url: string }[];
};

const kindOf = (r: GitHubRelease): ReleaseKind =>
  r.tag_name.startsWith("launcher@") ? "launcher" : r.prerelease || r.tag_name.startsWith("nightly") ? "nightly" : "horizon";

export function mapReleases(releases: GitHubRelease[]): Release[] {
  return releases
    .filter((r): r is GitHubRelease & { published_at: string } => !r.draft && r.published_at !== null)
    .sort((a, b) => b.published_at.localeCompare(a.published_at) || b.id - a.id)
    .slice(0, RELEASE_LIMIT)
    .map((r) => ({
      id: r.id,
      tag: r.tag_name,
      title: r.name || r.tag_name,
      kind: kindOf(r),
      published: r.published_at,
      url: r.html_url,
      notes: r.body ?? "",
      notesHtml: r.body_html ?? "",
      assets: r.assets.map((a) => ({ name: a.name, size: a.size, url: a.browser_download_url })),
    }));
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export const MIRROR_MAX_BYTES = 1 << 20;

// Mirror releases link to their entry on /releases (ReleaseItem's anchor): the mirror has no release pages.
export const mirrorReleaseUrl = (id: number) => `/releases#release-${id}`;

// An asset link is kept only when it is <mirror>/<tag>/<file> on the mirror's own https origin, with the file part
// naming this asset, so the name shown is the file the link downloads.
function mirrorAssetOk(url: string, tag: string, name: string, base: URL): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (url.includes("?") || url.includes("#")) return false;
  if (parsed.protocol !== "https:" || parsed.origin !== base.origin || parsed.username || parsed.password) return false;
  const root = base.pathname.replace(/\/+$/, "");
  if (!parsed.pathname.startsWith(`${root}/`)) return false;
  const parts = parsed.pathname.slice(root.length + 1).split("/");
  if (parts.length !== 2) return false;
  try {
    return decodeURIComponent(parts[0]) === tag && decodeURIComponent(parts[1]) === name;
  } catch {
    return false;
  }
}

// The mirror's releases.json, checked field by field. A release whose shape or date is wrong is dropped, and so is
// one left without assets. Its raw body_html is never used: the notes are shown as text. Null when nothing is usable.
export function mirrorReleases(data: unknown, mirrorBase: string): Release[] | null {
  if (!Array.isArray(data)) return null;
  let base: URL;
  try {
    base = new URL(mirrorBase);
  } catch {
    return null;
  }
  if (base.protocol !== "https:") return null;
  const releases: GitHubRelease[] = [];
  for (const r of data) {
    if (!isObject(r) || !Number.isSafeInteger(r.id) || typeof r.tag_name !== "string" || !r.tag_name) continue;
    if (typeof r.published_at !== "string" || !Number.isFinite(Date.parse(r.published_at)) || !Array.isArray(r.assets)) continue;
    const tag = r.tag_name;
    const assets = r.assets.filter(
      (a): a is GitHubRelease["assets"][number] =>
        isObject(a) &&
        typeof a.name === "string" &&
        a.name !== "" &&
        typeof a.size === "number" &&
        Number.isFinite(a.size) &&
        a.size >= 0 &&
        typeof a.browser_download_url === "string" &&
        mirrorAssetOk(a.browser_download_url, tag, a.name, base),
    );
    if (!assets.length) continue;
    const id = r.id as number;
    releases.push({
      id,
      tag_name: tag,
      name: typeof r.name === "string" ? r.name : null,
      draft: r.draft === true,
      prerelease: r.prerelease === true,
      published_at: new Date(r.published_at).toISOString(),
      html_url: mirrorReleaseUrl(id),
      body: typeof r.body === "string" ? r.body : null,
      assets,
    });
  }
  const mapped = mapReleases(releases);
  return mapped.length ? mapped : null;
}

// The body as text, at most `cap` bytes; a longer answer is an error, read no further than the cap.
export async function readCapped(res: Response, cap: number): Promise<string> {
  if (Number(res.headers.get("content-length")) > cap) throw new Error(`The answer is larger than ${cap} bytes`);
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > cap) {
      await reader.cancel();
      throw new Error(`The answer is larger than ${cap} bytes`);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

// no-store on both: Next's fetch cache would otherwise keep the raw answers (the whole mirror file, past the byte cap);
// getReleaseFeed's own cache keeps only the checked result.
// The probe asks unauthenticated, as a visitor's browser does; a redirect to GitHub's file storage counts as working.
export const probeInit = (): RequestInit => ({ method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(5_000) });
// The mirror has its own short budget, after GitHub's own timeouts.
export const mirrorInit = (): RequestInit => ({ cache: "no-store", signal: AbortSignal.timeout(8_000) });
// launchers.json is optional, read alongside releases.json, and gives up sooner.
export const launchersInit = (): RequestInit => ({ cache: "no-store", signal: AbortSignal.timeout(5_000) });

// A file the download buttons would offer from GitHub's list (launcherBuild's choice), Windows first.
function probeTarget(releases: Release[]): string | null {
  const files = launcherBuild(releases, { perTarget: false })?.files ?? {};
  return Object.values(files)[0]?.url ?? null;
}

// A mirror file's checked releases (mirrorReleases); throws when it can't be read or holds nothing usable.
async function readMirrorFile(fetchFile: (url: string) => Promise<Response>, url: string, mirrorBase: string): Promise<Release[]> {
  const res = await fetchFile(url);
  if (!res.ok) throw new Error(`The mirror responded ${res.status} ${res.statusText}`);
  const releases = mirrorReleases(JSON.parse(await readCapped(res, MIRROR_MAX_BYTES)), mirrorBase);
  if (!releases) throw new Error(`The mirror's ${url} has no usable release`);
  return releases;
}

// launchers.json may only add launcher builds, on top of releases.json's own cut (mapReleases): never a game or nightly
// release, never one that pushes a real release out. Its ids come from a range far above GitHub's (around 4.6e8), so
// view counts and seen marks, kept by id, are never shared with a GitHub release.
export const MIRROR_LAUNCHER_MIN_ID = 9_000_000_000;
export const MIRROR_LAUNCHERS_MAX = 5;
// Clock skew only: a later date would become the newest date on the site (the sitemap's lastModified, say).
const MAX_AHEAD_MS = 5 * 60_000;

// releases.json with launchers.json's accepted builds added, newest first, as mapReleases orders them. A build whose id
// or tag is already listed, or that is dated more than a few minutes ahead, is dropped; at most the newest few are kept.
function mergeMirrorReleases(releases: Release[], extra: Release[], now = Date.now()): Release[] {
  const ids = new Set(releases.map((r) => r.id));
  const tags = new Set(releases.map((r) => r.tag));
  const added: Release[] = [];
  for (const r of extra) {
    if (added.length === MIRROR_LAUNCHERS_MAX) break;
    if (r.kind !== "launcher" || !Number.isSafeInteger(r.id) || r.id < MIRROR_LAUNCHER_MIN_ID) continue;
    if (Date.parse(r.published) > now + MAX_AHEAD_MS) continue;
    if (ids.has(r.id) || tags.has(r.tag)) continue;
    ids.add(r.id);
    tags.add(r.tag);
    added.push(r);
  }
  if (!added.length) return releases;
  return [...releases, ...added].sort((a, b) => b.published.localeCompare(a.published) || b.id - a.id);
}

// GitHub first. Its list is used only when it offers a launcher file that also downloads for a visitor (the API can
// answer through Kira's GitHub App while public downloads 404). Otherwise the mirror is read; when the mirror fails
// too, GitHub's list is kept as github-degraded, for its notes only. Never throws: null means neither answered.
// The mirror's launchers.json lists launcher builds the site offers but launchers don't read (built without GitHub's
// release signature, so they stay out of releases.json). It is optional: when it is missing, fails or holds nothing
// usable, the mirror feed is releases.json alone.
export async function loadReleaseFeed({
  github,
  probe,
  mirror,
  launchers,
  mirrorBase,
  log = console.error,
}: {
  github: () => Promise<Response>;
  probe: (url: string) => Promise<Response>;
  mirror: (url: string) => Promise<Response>;
  launchers?: (url: string) => Promise<Response>;
  mirrorBase: string;
  log?: (...args: unknown[]) => void;
}): Promise<ReleaseFeed | null> {
  let fromGitHub: ReleaseFeed | null = null;
  try {
    const res = await github();
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    fromGitHub = { source: "github", releases: mapReleases(await res.json()) };
    const target = probeTarget(fromGitHub.releases);
    if (!target) throw new Error("GitHub's releases offer no launcher file");
    const head = await probe(target);
    if (head.status >= 200 && head.status < 400) return fromGitHub;
    throw new Error(`GitHub's release file ${target} answered ${head.status}`);
  } catch (error) {
    log("Couldn't use GitHub's releases, reading the download mirror:", error);
  }
  const root = mirrorBase.replace(/\/+$/, "");
  const url = `${root}/releases.json`;
  const launchersUrl = `${root}/launchers.json`;
  // Read alongside releases.json; a failure here only leaves the extra builds out. A 404 is the usual "none".
  const extra = launchers
    ? readMirrorFile(launchers, launchersUrl, mirrorBase).catch((error: unknown) => {
        if (!(error instanceof Error && error.message.startsWith("The mirror responded 404"))) log(`Couldn't read ${launchersUrl}:`, error);
        return [];
      })
    : Promise.resolve([]);
  try {
    const releases = await readMirrorFile(mirror, url, mirrorBase);
    return { source: "mirror", releases: mergeMirrorReleases(releases, await extra) };
  } catch (error) {
    log(`Couldn't load releases from ${url}:`, error);
    return fromGitHub && { source: "github-degraded", releases: fromGitHub.releases };
  }
}
