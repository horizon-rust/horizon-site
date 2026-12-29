// The game server's builds as /api/server-builds lists them, for hosting panels and listing sites: plain JSON taken
// from the signed releases list on the download mirror. The signature is not checked here; each file's SHA-256 is
// passed on. Kept free of imports so `npm test` can run it under node.

export const SERVER_FILE = "horizon-server-linux-x86_64.tar.gz";

export type ServerBuild = {
  version: string;
  minecraft: string;
  date: string;
  platform: "linux-x86_64";
  url: string;
  size: number;
  sha256: string;
};

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

// The signed list is {"payload": <base64 JSON>, "signatures": [...]}. Its order (newest first) is kept. Releases
// without a server file are left out. Null when the list can't be read or holds no server build.
export function serverBuilds(envelope: unknown): ServerBuild[] | null {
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
  for (const release of list.tags) {
    if (!isObject(release) || typeof release.tag !== "string" || typeof release.minecraft !== "string") continue;
    const date = /^nightly-(\d{4}-\d{2}-\d{2})-[0-9a-f]+$/.exec(release.tag)?.[1];
    if (!date || !Array.isArray(release.files)) continue;
    const file = release.files.find((f: unknown) => isObject(f) && f.name === SERVER_FILE);
    if (!isObject(file) || typeof file.size !== "number" || typeof file.sha256 !== "string") continue;
    builds.push({
      version: release.tag,
      minecraft: release.minecraft,
      date,
      platform: "linux-x86_64",
      url: base.replace("{tag}", release.tag).replace("{file}", SERVER_FILE),
      size: file.size,
      sha256: file.sha256,
    });
  }
  return builds.length ? builds : null;
}
