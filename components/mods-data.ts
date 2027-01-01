import { cacheLife, cacheTag } from "next/cache";
import { answeredBy, codeHostName, gitlabFolderFiles, TREE_PAGES, type CodeHost } from "@/components/code-host";
import { getCodeHost } from "@/components/github-releases";
import { rankCreators } from "@/components/creators";
import { githubFetch } from "@/components/github-api";
import { fetchMainFile, TAGS } from "@/components/github-fresh";
import { isOfficialIn, loadModsFeed, modsMirrorInit, registryEntry, type ModsFeed } from "@/components/mods-feed";
import type { ModProject, Ratings } from "@/components/mods-logic";

const INDEX_URL = "https://horizon-rust.github.io/horizon-mods/index.json";
function ratingsUrl() {
  const upstream = process.env.REGISTRY_UPSTREAM;
  if (!upstream) return "https://playhorizon.dev/api/mods/ratings";
  return new URL("/api/mods/ratings", /^https?:\/\//.test(upstream) ? upstream : `http://${upstream}`).toString();
}
const FRESH = { stale: 300, revalidate: 900, expire: 86400 };

// The registry's index and where it came from. The mirror's copy is kept only briefly, so GitHub Pages' index wins
// within a few minutes of Pages answering again: the server asks again after 30 s, and a browser that already has the
// page keeps it for the router's stale time (5 minutes, as the "minutes" profile; a shorter one would take these
// pages out of the prerendered shell, see cacheLife's "Prerendering behavior").
const MIRROR_CACHE = { stale: 300, revalidate: 30, expire: 3600 };

export async function getModsFeed(): Promise<ModsFeed | null> {
  "use cache";
  cacheTag(TAGS.mods);
  // no-store on both: Next's fetch cache would otherwise keep (and buffer) the raw answer before the cap sees it; this
  // function's own cache keeps the checked feed.
  const feed = await loadModsFeed({
    github: (signal) => fetch(INDEX_URL, { cache: "no-store", signal }),
    mirror: (url, signal) => fetch(url, modsMirrorInit(signal)),
  });
  if (feed?.source === "github") cacheLife(FRESH);
  else cacheLife(MIRROR_CACHE);
  return feed;
}

export async function getMods(): Promise<ModProject[] | null> {
  return (await getModsFeed())?.projects ?? null;
}

export async function getModRatings(): Promise<Ratings | null> {
  "use cache";
  try {
    const res = await fetch(ratingsUrl());
    if (!res.ok) throw new Error(`The ratings service responded ${res.status} ${res.statusText}`);
    const json = await res.json();
    if (!json || typeof json.projects !== "object") throw new Error("The ratings came back in an unknown format");
    cacheLife(FRESH);
    return json.projects as Ratings;
  } catch (error) {
    console.error("Couldn't load the mod ratings:", error);
    cacheLife("minutes");
    return null;
  }
}

// One project and what its page says about the list it came from. Cached per project, and the only way a page of one
// project may read the feed: a prerendered page stores the result of every cached function it calls, so one that calls
// getModsFeed or getMods stores the whole index. Over a thousand of those didn't fit in the build's memory (2026-12-26).
// The lifetime and tag come from getModsFeed.
export async function getModEntry(id: string) {
  "use cache";
  const feed = await getModsFeed();
  const project = feed?.projects.find((p) => p.id === id);
  if (!feed || !project) return null;
  return { project, official: isOfficialIn(feed, project), source: feed.source, generated: feed.generated };
}

export async function getMod(id: string) {
  return (await getModEntry(id))?.project ?? null;
}

/** Everyone who publishes on the registry, most downloaded first. Only what the ranking shows of each. */
export async function getCreators() {
  "use cache";
  const feed = await getModsFeed();
  return feed && rankCreators(feed.projects).map(({ mods, ...c }) => ({ ...c, count: mods.length, top: mods.slice(0, 4).map(({ id, icon }) => ({ id, icon })) }));
}
export type CreatorSummary = NonNullable<Awaited<ReturnType<typeof getCreators>>>[number];

/** One creator, how many there are and who is just ahead. Cached per creator, as getModEntry is per project. */
export async function getCreator(login: string) {
  "use cache";
  const feed = await getModsFeed();
  const all = rankCreators(feed?.projects ?? []);
  const creator = all.find((c) => c.login.toLowerCase() === login.toLowerCase());
  if (!creator) return null;
  const ahead = all.findLast((c) => c.rank < creator.rank);
  return { creator, of: all.length, ahead: ahead ? { login: ahead.login, downloads: ahead.downloads } : null };
}

// The project as the registry wrote it (registryEntry), with the feed's source for the edit form's previews. Cached per
// project, as getModEntry is.
export async function getRegistryMod(id: string) {
  "use cache";
  const feed = await getModsFeed();
  const project = registryEntry(feed, id);
  return project && feed ? { project, source: feed.source } : null;
}


/** A pull request the submission form opened for an account, as "Your mods" lists it. */
export type Submission = { number: number; title: string; state: string; merged: boolean; url: string; created: string };

/**
 * The registry pull requests the submission form opened for `login`, newest first: the form writes
 * `<!-- submitted-by: <login> -->` into each one's body. GitHub's search matches words, so the body is checked again.
 */
export async function getSubmissions(login: string): Promise<Submission[] | null> {
  "use cache";
  cacheTag(TAGS.mods);
  const marker = `<!-- submitted-by: ${login.toLowerCase()} -->`;
  const query = `repo:horizon-rust/horizon-mods is:pr in:body "submitted-by: ${login}"`;
  try {
    const res = await githubFetch(`/search/issues?q=${encodeURIComponent(query)}&sort=created&order=desc&per_page=50`);
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    const { items } = (await res.json()) as {
      items?: { number: number; title: string; state: string; html_url: string; created_at: string; body?: string; pull_request?: { merged_at?: string | null } }[];
    };
    cacheLife({ stale: 60, revalidate: 120, expire: 3600 });
    return (items ?? [])
      .filter((i) => (i.body ?? "").toLowerCase().includes(marker))
      .map((i) => ({
        number: i.number,
        title: i.title,
        state: i.state,
        merged: Boolean(i.pull_request?.merged_at),
        url: i.html_url,
        created: i.created_at.slice(0, 10),
      }));
  } catch (error) {
    console.error(`Couldn't load the submissions of ${login}:`, error);
    cacheLife("seconds");
    return null;
  }
}

export async function getModPolicy(): Promise<string | null> {
  return modPolicyFrom(await getCodeHost());
}

async function modPolicyFrom(host: CodeHost): Promise<string | null> {
  "use cache";
  cacheTag(TAGS.mods);
  try {
    const res = await fetchMainFile("horizon-rust/horizon-mods", "MOD-POLICY.md", host);
    if (!res.ok) throw new Error(`${codeHostName(answeredBy(res))} responded ${res.status} ${res.statusText}`);
    const text = await res.text();
    if (answeredBy(res) === host) cacheLife({ stale: 900, revalidate: 3600, expire: 86400 });
    else cacheLife("minutes");
    return text;
  } catch (error) {
    console.error("Couldn't load the mod policy:", error);
    cacheLife("minutes");
    return null;
  }
}

// The registry entries (mods/<id>.toml) on GitLab's horizon-mods main: a mod page links its entry and report form on
// GitLab only when its entry is there. Empty when GitLab doesn't answer or the listing is cut short (TREE_PAGES), which
// leaves those links out.
export async function getGitLabModEntries(): Promise<string[]> {
  "use cache";
  cacheTag(TAGS.mods);
  try {
    const { names, complete } = await gitlabFolderFiles("horizon-mods", "mods");
    cacheLife({ stale: 900, revalidate: 3600, expire: 86400 });
    if (!complete) {
      console.error(`GitLab's registry listing has more than ${TREE_PAGES} pages; mod pages leave out their entry links`);
      return [];
    }
    return names.filter((n) => n.endsWith(".toml")).map((n) => n.slice(0, -5));
  } catch (error) {
    console.error("Couldn't list GitLab's registry entries:", error);
    cacheLife("minutes");
    return [];
  }
}
