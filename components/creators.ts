// Who publishes the registry's projects, ranked by downloads, and their downloads by day. Free of Next's APIs and of
// "@/" imports so `npm test` can run it under node.
import { githubRepo, https, owners, safeDownloads, starsOf, type ModProject } from "./mods-logic.ts";

export type CreatorMod = { id: string; name: string; kind: string; icon: string; downloads: number };
export type Creator = { login: string; rank: number; downloads: number; stars: number; mods: CreatorMod[] };

/** Every owner in the index, most downloaded first; the same total is the same rank. */
export function rankCreators(projects: ModProject[]): Creator[] {
  const byLogin = new Map<string, Creator & { repos: Map<string, number> }>();
  for (const p of projects) {
    const mod = { id: p.id, name: p.name, kind: p.kind, icon: https(p.icon), downloads: safeDownloads(p.downloads) };
    // GitHub logins ignore case.
    for (const login of new Map(owners(p).map((o) => [o.toLowerCase(), o])).values()) {
      const key = login.toLowerCase();
      const c: Creator & { repos: Map<string, number> } = byLogin.get(key) ?? { login, rank: 0, downloads: 0, stars: 0, mods: [], repos: new Map() };
      byLogin.set(key, c);
      c.mods.push(mod);
      c.downloads += mod.downloads;
      // Several projects can share a repository: its stars count once.
      const repo = githubRepo(p.source).toLowerCase();
      if (repo) c.repos.set(repo, starsOf(p));
    }
  }
  const list = [...byLogin.values()].sort((a, b) => b.downloads - a.downloads || a.login.localeCompare(b.login));
  let rank = 0;
  return list.map(({ repos, ...c }, i) => {
    if (i === 0 || c.downloads !== list[i - 1].downloads) rank = i + 1;
    return {
      ...c,
      rank,
      stars: [...repos.values()].reduce((n, s) => n + s, 0),
      mods: c.mods.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name)),
    };
  });
}

/** A project's total as the registry gave it on a day (YYYY-MM-DD, UTC). */
export type Sample = { id: string; day: string; total: number };
/** Totals for every day from `from` on, by project. */
export type Downloads = { from: string; days: number; totals: Record<string, number[]> };

const DAY_MS = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);

/**
 * Every day from the first the site counted to the last, for each project: a day the site missed gets its share of
 * what came in around it, and a project listed later starts at 0.
 */
export function everyDay(samples: Sample[], from: string, to: string): Downloads {
  const at = (day: string) => Math.round((Date.parse(day) - Date.parse(from)) / DAY_MS);
  const days = at(to) + 1;
  const known = new Map<string, [number, number][]>();
  for (const s of samples) {
    if (!known.has(s.id)) known.set(s.id, []);
    known.get(s.id)!.push([at(s.day), s.total]);
  }
  const totals: Downloads["totals"] = {};
  for (const [id, points] of known) {
    points.sort((a, b) => a[0] - b[0]);
    const line = new Array<number>(days).fill(0);
    points.forEach(([day, total], i) => {
      const [next, after] = points[i + 1] ?? [days, total];
      for (let d = day; d < next; d++) line[d] = Math.round(total + ((after - total) * (d - day)) / (next - day));
    });
    totals[id] = line;
  }
  return { from, days, totals };
}

/** Downloads made each day after the first; a total that fell (a deleted release) is no download. */
export const perDay = (totals: number[]) => totals.slice(1).map((n, i) => Math.max(0, n - totals[i]));

/** How many days the totals cover from their first download on; all of them when there is none yet. */
export const daysSinceFirst = (totals: number[]) => totals.length - Math.max(0, totals.findIndex((n) => n > 0));
