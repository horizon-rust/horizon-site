import { cacheLife, cacheTag } from "next/cache";
import { githubFetch } from "@/components/github-api";
import { rawMainUrl, TAGS } from "@/components/github-fresh";
import { loadModsFeed, modsMirrorInit, type ModsFeed } from "@/components/mods-feed";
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
  const feed = await loadModsFeed({ github: (signal) => fetch(INDEX_URL, { signal }), mirror: (url, signal) => fetch(url, modsMirrorInit(signal)) });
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

export async function getMod(id: string) {
  const mods = await getMods();
  return mods?.find((p) => p.id === id) ?? null;
}

// The project as the registry wrote it, links unchanged, for the edit form, which sends them back; with the feed, for
// its previews. Only a project the pages list (on the mirror, one whose fields passed wellFormed).
export async function getRegistryMod(id: string) {
  const feed = await getModsFeed();
  const listed = feed?.projects.some((p) => p.id === id);
  const project = listed ? (feed?.registry.find((p) => p.id === id) ?? null) : null;
  return project && feed ? { project, feed } : null;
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
  "use cache";
  cacheTag(TAGS.mods);
  try {
    const res = await fetch(await rawMainUrl("horizon-rust/horizon-mods", "MOD-POLICY.md"), { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    const text = await res.text();
    cacheLife({ stale: 900, revalidate: 3600, expire: 86400 });
    return text;
  } catch (error) {
    console.error("Couldn't load the mod policy:", error);
    cacheLife("minutes");
    return null;
  }
}
