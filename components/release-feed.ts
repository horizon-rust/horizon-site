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

// The mirror's releases.json, checked field by field: a release whose shape is wrong is dropped, and so is any asset
// that would send a download anywhere but the mirror itself.
export function mirrorReleases(data: unknown, base: string): GitHubRelease[] | null {
  if (!Array.isArray(data)) return null;
  const prefix = `${base.replace(/\/+$/, "")}/`;
  const releases: GitHubRelease[] = [];
  for (const r of data) {
    if (!isObject(r) || typeof r.id !== "number" || typeof r.tag_name !== "string" || !Array.isArray(r.assets)) continue;
    if (typeof r.html_url !== "string" || !r.html_url.startsWith("https://")) continue;
    const assets = r.assets.filter(
      (a): a is GitHubRelease["assets"][number] =>
        isObject(a) &&
        typeof a.name === "string" &&
        typeof a.size === "number" &&
        typeof a.browser_download_url === "string" &&
        a.browser_download_url.startsWith(prefix),
    );
    releases.push({
      id: r.id,
      tag_name: r.tag_name,
      name: typeof r.name === "string" ? r.name : null,
      draft: r.draft === true,
      prerelease: r.prerelease === true,
      published_at: typeof r.published_at === "string" ? r.published_at : null,
      html_url: r.html_url,
      body: typeof r.body === "string" ? r.body : null,
      body_html: typeof r.body_html === "string" ? r.body_html : undefined,
      assets,
    });
  }
  return releases;
}

// GitHub first; its answer is used as it is. Only when GitHub fails is the mirror read. Never throws: null means
// neither answered.
export async function loadReleaseFeed({
  github,
  mirror,
  mirrorBase,
  log = console.error,
}: {
  github: () => Promise<Response>;
  mirror: (url: string) => Promise<Response>;
  mirrorBase: string;
  log?: (...args: unknown[]) => void;
}): Promise<ReleaseFeed | null> {
  try {
    const res = await github();
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    return { source: "github", releases: mapReleases(await res.json()) };
  } catch (error) {
    log("Couldn't load releases from GitHub, reading the download mirror:", error);
  }
  const url = `${mirrorBase.replace(/\/+$/, "")}/releases.json`;
  try {
    const res = await mirror(url);
    if (!res.ok) throw new Error(`The mirror responded ${res.status} ${res.statusText}`);
    const releases = mirrorReleases(await res.json(), mirrorBase);
    if (!releases) throw new Error("The mirror's releases.json is not a list");
    return { source: "mirror", releases: mapReleases(releases) };
  } catch (error) {
    log(`Couldn't load releases from ${url}:`, error);
    return null;
  }
}
