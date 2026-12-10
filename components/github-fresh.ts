import { cacheLife, cacheTag } from "next/cache";
import { firstOk, rawUrl, type CodeHost } from "@/components/code-host";
import { githubFetch } from "@/components/github-api";

// What the site reads from GitHub, by cache tag. Kira calls POST /api/revalidate with these tags when GitHub's
// webhook says they changed (a push to main, an issue or pull request, a release), so the pages follow within a
// minute; without that call each loader keeps its own cacheLife, as before.
export const TAGS = {
  main: "github:horizon:main", // files on the game's main (roadmap.json, docs/api, README), contributors
  issues: "github:horizon:issues", // the game's issues and pull requests (the hub, the journal)
  releases: "github:horizon:releases", // the game's releases
  mods: "github:horizon-mods:main", // horizon-mods' main (the mod policy, the registry index it publishes)
} as const;
export const REVALIDATE_TAGS: readonly string[] = Object.values(TAGS);

const tagOf = (repo: string) => (repo === "horizon-rust/horizon-mods" ? TAGS.mods : TAGS.main);

// The commit a repository's main points at. raw.githubusercontent.com caches a branch's files for five minutes, so
// files are read at this commit instead: once Kira revalidates the tag, the next read gets the files just pushed.
export async function mainSha(repo: string): Promise<string> {
  "use cache";
  cacheTag(tagOf(repo));
  try {
    const res = await githubFetch(`/repos/${repo}/commits/main`);
    const sha = res.ok ? String((await res.json())?.sha ?? "") : "";
    if (!res.ok || !/^[0-9a-f]{40}$/.test(sha)) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    return sha;
  } catch (error) {
    console.error(`Couldn't read main's commit for ${repo}:`, error);
    cacheLife("minutes");
    return "main";
  }
}

// A file of a repository's main on `host` (getCodeHost): raw.githubusercontent.com at main's current commit, or GitLab's
// raw file while GitHub hides Horizon. Each cached loader takes the host as an argument, so it is part of the loader's
// cache key and a file read from one host isn't kept after the switch.
export async function rawMainUrl(repo: string, path: string, host: CodeHost): Promise<string> {
  const name = repo.replace(/^horizon-rust\//, "");
  return rawUrl(name, host === "github" ? await mainSha(repo) : "main", path, host);
}

// A file of a repository's main, read from `host`; when that is GitHub and it fails or doesn't answer, from GitLab's
// mirror instead.
export async function fetchMainFile(repo: string, path: string, host: CodeHost, timeoutMs = 15_000): Promise<Response> {
  const urls = [await rawMainUrl(repo, path, host)];
  if (host === "github") urls.push(await rawMainUrl(repo, path, "gitlab"));
  return firstOk(urls, (url) => fetch(url, { signal: AbortSignal.timeout(timeoutMs) }));
}
