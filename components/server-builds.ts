// The game server's builds as /api/server-builds lists them, for hosting panels and listing sites: plain JSON taken
// from the signed releases list on the download mirror. The signature is not checked here; each file's SHA-256 is
// passed on. A build GitHub still has links there; only one it doesn't (or all, when GitHub can't be read) links to the
// mirror. Kept free of imports so `npm test` can run it under node.

export const SERVER_FILE = "horizon-server-linux-x86_64.tar.gz";

export type ServerBuild = {
  // The Nightly's place in the signed list, which keeps an entry for every one: the oldest is 1, each new one adds 1.
  build: number;
  version: string;
  minecraft: string;
  date: string;
  platform: "linux-x86_64";
  url: string;
  size: number;
  sha256: string;
};

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export type GitHubNightly = {
  tag_name: string;
  name: string | null;
  assets: { name: string; size: number; digest?: string | null; browser_download_url: string }[];
};

const GITHUB_FILES = "https://github.com/horizon-rust/horizon/releases/download/";

// GitHub's copy of a build: the release `nightly-<date>` whose title names the same commit (a day's second Nightly
// replaces the first there, so an earlier one of that day has none). The newest is still the rolling `nightly` release,
// whose link serves the next build once that is out. A build with neither may still be in the SDK release of its commit,
// as `game-<hash>-<file>`.
function githubFile(releases: GitHubNightly[], date: string, commit: string) {
  const release = releases.find(
    (r) => (r.tag_name === `nightly-${date}` && r.name?.endsWith(` ${commit}`)) || (r.tag_name === "nightly" && r.name === `Nightly ${date} · ${commit}`),
  );
  const asset =
    release?.assets.find((a) => a.name === SERVER_FILE) ??
    releases
      .find((r) => r.tag_name.startsWith(`sdk-${commit}`))
      ?.assets.find((a) => a.name.startsWith("game-") && a.name.endsWith(`-${SERVER_FILE}`));
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? "")?.[1];
  if (!asset || !sha256 || !asset.browser_download_url.startsWith(GITHUB_FILES)) return null;
  return { url: asset.browser_download_url, size: asset.size, sha256 };
}

// The signed list is {"payload": <base64 JSON>, "signatures": [...]}. Its order (newest first) is kept. Releases
// without a server file on the mirror or GitHub are left out. Null when the list can't be read or holds no server build.
export function serverBuilds(envelope: unknown, github: GitHubNightly[] = []): ServerBuild[] | null {
  if (!isObject(envelope) || typeof envelope.payload !== "string") return null;
  let list: unknown;
  try {
    const bytes = Uint8Array.from(atob(envelope.payload), (c) => c.charCodeAt(0));
    list = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (!isObject(list) || !Array.isArray(list.bases) || !Array.isArray(list.tags)) return null;
  const base: unknown = list.bases[0];
  if (typeof base !== "string" || !base.startsWith("https://")) return null;
  const builds: ServerBuild[] = [];
  // Every listed Nightly counts, served or not, so a build keeps its number when others lose their files.
  const nightlies = list.tags.flatMap((release: unknown) => {
    if (!isObject(release) || typeof release.tag !== "string") return [];
    const [, date, commit] = /^nightly-(\d{4}-\d{2}-\d{2})-([0-9a-f]+)$/.exec(release.tag) ?? [];
    return date ? [{ release, tag: release.tag, date, commit }] : [];
  });
  for (const [index, { release, tag, date, commit }] of nightlies.entries()) {
    if (typeof release.minecraft !== "string" || !Array.isArray(release.files)) continue;
    const listed = release.files.find((f: unknown) => isObject(f) && f.name === SERVER_FILE);
    const mirrored =
      isObject(listed) && typeof listed.size === "number" && typeof listed.sha256 === "string"
        ? { url: base.replace("{tag}", tag).replace("{file}", SERVER_FILE), size: listed.size, sha256: listed.sha256 }
        : null;
    const file = githubFile(github, date, commit) ?? mirrored;
    if (!file) continue;
    builds.push({ build: nightlies.length - index, version: tag, minecraft: release.minecraft, date, platform: "linux-x86_64", ...file });
  }
  return builds.length ? builds : null;
}
