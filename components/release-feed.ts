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
export type ReleaseSource = "github" | "mirror";
export type ReleaseFeed = { source: ReleaseSource; releases: Release[] };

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
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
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
  if (parsed.protocol !== "https:" || parsed.origin !== base.origin || parsed.search || parsed.hash) return false;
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
async function readCapped(res: Response, cap: number): Promise<string> {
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

// The file a player would download first: the newest launcher's first asset, or else the newest release's.
function probeTarget(releases: Release[]): string | null {
  const release = releases.find((r) => r.kind === "launcher" && r.assets.length) ?? releases.find((r) => r.assets.length);
  return release?.assets[0].url ?? null;
}

// GitHub first. Its list is used only when one of its files also downloads for a visitor (the API can answer through
// Kira's GitHub App while public downloads 404). Otherwise the mirror is read; when the mirror fails too, GitHub's
// list is still better than none. Never throws: null means neither answered.
export async function loadReleaseFeed({
  github,
  probe,
  mirror,
  mirrorBase,
  log = console.error,
}: {
  github: () => Promise<Response>;
  probe: (url: string) => Promise<Response>;
  mirror: (url: string) => Promise<Response>;
  mirrorBase: string;
  log?: (...args: unknown[]) => void;
}): Promise<ReleaseFeed | null> {
  let fromGitHub: ReleaseFeed | null = null;
  try {
    const res = await github();
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    fromGitHub = { source: "github", releases: mapReleases(await res.json()) };
    const target = probeTarget(fromGitHub.releases);
    if (!target) return fromGitHub;
    const head = await probe(target);
    if (head.status >= 200 && head.status < 400) return fromGitHub;
    throw new Error(`GitHub's release file ${target} answered ${head.status}`);
  } catch (error) {
    log("Couldn't use GitHub's releases, reading the download mirror:", error);
  }
  const url = `${mirrorBase.replace(/\/+$/, "")}/releases.json`;
  try {
    const res = await mirror(url);
    if (!res.ok) throw new Error(`The mirror responded ${res.status} ${res.statusText}`);
    const releases = mirrorReleases(JSON.parse(await readCapped(res, MIRROR_MAX_BYTES)), mirrorBase);
    if (!releases) throw new Error("The mirror's releases.json has no usable release");
    return { source: "mirror", releases };
  } catch (error) {
    log(`Couldn't load releases from ${url}:`, error);
    return fromGitHub;
  }
}
