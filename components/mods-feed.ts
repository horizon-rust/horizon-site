// The mod registry's index and where it came from, kept free of Next's cache APIs and of "@/" imports so `npm test`
// can run it under node: GitHub Pages first, Horizon's mirror when Pages doesn't answer (as release-feed.ts does for
// the releases).

import { KINDS, modsMirror, REGISTRY_PAGES, REGISTRY_RELEASES, type ModProject } from "./mods-logic.ts";
import { readCapped } from "./release-feed.ts";

export type ModsSource = "github" | "mirror";
// `projects` is what the pages show: on the mirror, its links point into the mirror. `registry` is the index as the
// registry wrote it, for the edit form, which sends the registry's own icon and screenshot paths back.
export type ModsFeed = { source: ModsSource; projects: ModProject[]; registry: ModProject[]; generated: string | null };

const SCHEMA = 1;
const KNOWN = new Set<string>(KINDS.map(([k]) => k));
// The index was 1.29 MB on 2026-12-01.
export const MODS_INDEX_MAX_BYTES = 4 << 20;

export function readIndex(index: unknown): ModProject[] | null {
  if (!index || typeof index !== "object") return null;
  const { schema, projects } = index as { schema?: number; projects?: unknown };
  if (typeof schema !== "number" || schema > SCHEMA || !Array.isArray(projects)) return null;
  return projects.filter(
    (p): p is ModProject =>
      p &&
      typeof p === "object" &&
      KNOWN.has(p.kind) &&
      typeof p.name === "string" &&
      /^[a-z0-9_]{1,64}$/.test(p.id) &&
      Array.isArray(p.versions) &&
      p.versions.length > 0 &&
      typeof p.versions[0]?.file?.name === "string",
  );
}

// The decoded path segments of `url` under `prefix`, or null unless it is https on the prefix's own origin, with no
// credentials, fragment or empty, dot or slash-carrying segment. `query` is the only query string allowed ("" for none).
function segments(url: unknown, prefix: string, query: RegExp = /^$/): { parts: string[]; search: string } | null {
  if (typeof url !== "string" || url.includes("#")) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const base = new URL(prefix);
  if (parsed.protocol !== "https:" || parsed.origin !== base.origin || parsed.username || parsed.password) return null;
  if (!parsed.pathname.startsWith(base.pathname) || !query.test(parsed.search)) return null;
  try {
    const parts = parsed.pathname.slice(base.pathname.length).split("/").map(decodeURIComponent);
    if (parts.some((s) => !s || s === "." || s === ".." || /[/\\]/.test(s))) return null;
    return { parts, search: parsed.search };
  } catch {
    return null;
  }
}

const path = (parts: string[]) => parts.map(encodeURIComponent).join("/");

// Each link the index carries, on the mirror: Pages icons and screenshots under <mirror>/pages/, release files under
// <mirror>/releases/<tag>/<file>. Only those exact forms are mapped; anything else is dropped (no icon, no screenshot,
// no download link) rather than left pointing at GitHub. A source inside the registry's GitHub organization is dropped
// too (no source link, no star link), as GitHub doesn't serve it either; sources elsewhere stay.
const REGISTRY_ORG = "https://github.com/horizon-rust/";
export const mirrorSource = (source: unknown) =>
  typeof source === "string" && !source.toLowerCase().startsWith(REGISTRY_ORG) ? source : undefined;

export function mirrorIcon(p: ModProject, pages: string): string | undefined {
  const s = segments(p.icon, REGISTRY_PAGES, /^(\?v=[0-9a-f]{1,64})?$/);
  return s && s.parts.length === 2 && s.parts[0] === "icons" && s.parts[1] === `${p.id}.png` ? `${pages}${path(s.parts)}${s.search}` : undefined;
}

export function mirrorScreenshot(url: string, id: string, pages: string): string | null {
  const s = segments(url, REGISTRY_PAGES);
  return s && s.parts.length === 3 && s.parts[0] === "screenshots" && s.parts[1] === id && /^\d{1,3}\.(png|jpe?g|webp|gif)$/i.test(s.parts[2])
    ? `${pages}${path(s.parts)}`
    : null;
}

export function mirrorFile(file: { name?: unknown; url?: unknown } | undefined, releases: string): string {
  const s = segments(file?.url, REGISTRY_RELEASES);
  return s && s.parts.length === 2 && s.parts[1] === file?.name ? `${releases}${path(s.parts)}` : "";
}

export function mirrorProjects(projects: ModProject[], mirror = modsMirror()): ModProject[] {
  return projects.flatMap((p) => {
    try {
      return [
        {
          ...p,
          source: mirrorSource(p.source),
          icon: mirrorIcon(p, mirror.pages),
          screenshots: (Array.isArray(p.screenshots) ? p.screenshots : []).flatMap((u) => mirrorScreenshot(u, p.id, mirror.pages) ?? []),
          versions: p.versions.map((v) => ({ ...v, file: { ...v.file, url: mirrorFile(v.file, mirror.releases) } })),
        },
      ];
    } catch {
      return [];
    }
  });
}

// When the index says it was made: an ISO date, not in the future.
function generatedAt(index: unknown, now: number): string | null {
  const at = (index as { generated?: unknown } | null)?.generated;
  const ms = typeof at === "string" ? Date.parse(at) : NaN;
  return Number.isFinite(ms) && ms <= now ? new Date(ms).toISOString() : null;
}

// no-store: Next's fetch cache would otherwise keep the whole raw file; getModsFeed's own cache keeps the checked result.
export const modsMirrorInit = (): RequestInit => ({ cache: "no-store", signal: AbortSignal.timeout(10_000) });

// GitHub Pages first, as before; when it fails (an error status, the network, an index this site doesn't read), the
// mirror's copy. Never throws: null when neither answered.
export async function loadModsFeed({
  github,
  mirror,
  mirrorSource = modsMirror(),
  log = console.error,
  now = Date.now(),
}: {
  github: () => Promise<Response>;
  mirror: (url: string) => Promise<Response>;
  mirrorSource?: ReturnType<typeof modsMirror>;
  log?: (...args: unknown[]) => void;
  now?: number;
}): Promise<ModsFeed | null> {
  try {
    const res = await github();
    if (!res.ok) throw new Error(`The registry responded ${res.status} ${res.statusText}`);
    const json: unknown = await res.json();
    const projects = readIndex(json);
    if (!projects) throw new Error("The registry's index is in a format this site doesn't read");
    return { source: "github", projects, registry: projects, generated: generatedAt(json, now) };
  } catch (error) {
    log("Couldn't load the mod registry, reading the mirror's copy:", error);
  }
  try {
    const res = await mirror(mirrorSource.index);
    if (!res.ok) throw new Error(`The mirror responded ${res.status} ${res.statusText}`);
    const json: unknown = JSON.parse(await readCapped(res, MODS_INDEX_MAX_BYTES));
    const registry = readIndex(json);
    if (!registry) throw new Error("The mirror's index is in a format this site doesn't read");
    return { source: "mirror", projects: mirrorProjects(registry, mirrorSource), registry, generated: generatedAt(json, now) };
  } catch (error) {
    log(`Couldn't load the mod registry from ${mirrorSource.index}:`, error);
    return null;
  }
}
