// The mod registry's index and where it came from, kept free of Next's cache APIs and of "@/" imports so `npm test`
// can run it under node: GitHub Pages first, Horizon's mirror when Pages doesn't answer (as release-feed.ts does for
// the releases).

import { isOfficial, KINDS, modsMirror, REGISTRY_PAGES, REGISTRY_RELEASES, screenshotsOf, type ModProject } from "./mods-logic.ts";
import { readCapped } from "./release-feed.ts";

export type ModsSource = "github" | "mirror";
// `projects` is what the pages show: on the mirror, its links point into the mirror. `registry` is the index as the
// registry wrote it, for the edit form, which sends the registry's own icon and screenshot paths back.
export type ModsFeed = { source: ModsSource; projects: ModProject[]; registry: ModProject[]; generated: string | null };

const SCHEMA = 1;
const KNOWN = new Set<string>(KINDS.map(([k]) => k));
// The index grew past 4 MiB (4.5 MiB, 428 projects) by 2026-12-20; match the launcher's 16 MiB MAX_INDEX.
export const MODS_INDEX_MAX_BYTES = 16 << 20;

export function readIndex(index: unknown): ModProject[] | null {
  if (!index || typeof index !== "object") return null;
  const { schema, projects, revoked } = index as { schema?: number; projects?: unknown; revoked?: unknown };
  if (typeof schema !== "number" || schema > SCHEMA || !Array.isArray(projects)) return null;
  const listed = projects.filter(
    (p): p is ModProject =>
      p &&
      typeof p === "object" &&
      KNOWN.has(p.kind) &&
      typeof p.name === "string" &&
      typeof p.id === "string" &&
      /^[a-z0-9_]{1,64}$/.test(p.id) &&
      Array.isArray(p.versions) &&
      p.versions.length > 0 &&
      typeof p.versions[0]?.file?.name === "string",
  );
  if (!Array.isArray(revoked) || revoked.length === 0) return listed;

  // The registry can retain a taken-down version in a project's history.
  const takenDown = new Map<string, Set<string | null>>();
  for (const entry of revoked) {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string") continue;
    const hash = entry.sha256;
    if (hash != null && (typeof hash !== "string" || !/^[a-f0-9]{64}$/i.test(hash))) continue;
    const hashes = takenDown.get(entry.id) ?? new Set<string | null>();
    hashes.add(hash?.toLowerCase() ?? null);
    takenDown.set(entry.id, hashes);
  }
  return listed.flatMap((project) => {
    const hashes = takenDown.get(project.id);
    if (!hashes) return [project];
    if (hashes.has(null)) return [];
    const versions = project.versions.filter((version) => {
      const hash = version?.file?.sha256;
      return typeof hash !== "string" || !hashes.has(hash.toLowerCase());
    });
    return versions.length ? [{ ...project, versions }] : [];
  });
}

// The decoded path segments of `url` under `prefix`, or null. The text as written is checked before any URL parser
// normalizes it: it must start with the prefix itself (so no other scheme, host or credentials), with no fragment,
// backslash or whitespace, and no empty, dot or encoded-slash, -backslash or -dot segment. `query` is the only query
// string allowed ("" for none). The parsed URL must then agree on the origin.
function segments(url: unknown, prefix: string, query: RegExp = /^$/): { parts: string[]; search: string } | null {
  if (typeof url !== "string" || !url.startsWith(prefix) || /[#\\\s]/.test(url)) return null;
  const rest = url.slice(prefix.length);
  const at = rest.indexOf("?");
  const search = at < 0 ? "" : rest.slice(at);
  const raw = (at < 0 ? rest : rest.slice(0, at)).split("/");
  if (!query.test(search) || raw.some((s) => !s || s === "." || s === ".." || /%(2f|5c|2e)/i.test(s))) return null;
  try {
    const parts = raw.map(decodeURIComponent);
    if (parts.some((s) => /[/\\]/.test(s))) return null;
    const parsed = new URL(url);
    if (parsed.origin !== new URL(prefix).origin || parsed.username || parsed.password) return null;
    return { parts, search };
  } catch {
    return null;
  }
}

const path = (parts: string[]) => parts.map(encodeURIComponent).join("/");

// Each link the index carries, on the mirror: Pages icons and screenshots under <mirror>/pages/, release files under
// <mirror>/releases/<tag>/<file>; the current index already writes them there, and those pass as they are (the same
// exact forms under the mirror's prefix). Only those exact forms are mapped; anything else is dropped (no icon, no screenshot,
// no download link) rather than left pointing at GitHub. A source inside the registry's GitHub organization is dropped
// too (no source link, no star link), as GitHub doesn't serve it either; sources elsewhere stay.
export function mirrorSource(source: unknown): string | undefined {
  if (typeof source !== "string") return undefined;
  try {
    const url = new URL(source);
    const org = decodeURIComponent(url.pathname.split("/")[1] ?? "").toLowerCase();
    return (url.hostname === "github.com" || url.hostname === "www.github.com") && org === "horizon-rust" ? undefined : source;
  } catch {
    return undefined;
  }
}

export function mirrorIcon(p: ModProject, pages: string): string | undefined {
  const version = /^(\?v=[0-9a-f]{1,64})?$/;
  const s = segments(p.icon, REGISTRY_PAGES, version) ?? segments(p.icon, pages, version);
  return s && s.parts.length === 2 && s.parts[0] === "icons" && s.parts[1] === `${p.id}.png` ? `${pages}${path(s.parts)}${s.search}` : undefined;
}

export function mirrorScreenshot(url: string, id: string, pages: string): string | null {
  const s = segments(url, REGISTRY_PAGES) ?? segments(url, pages);
  return s && s.parts.length === 3 && s.parts[0] === "screenshots" && s.parts[1] === id && /^\d{1,3}\.(png|jpe?g|webp|gif)$/i.test(s.parts[2])
    ? `${pages}${path(s.parts)}`
    : null;
}

export function mirrorFile(file: { name?: unknown; url?: unknown } | undefined, releases: string): string {
  const s = segments(file?.url, REGISTRY_RELEASES) ?? segments(file?.url, releases);
  return s && s.parts.length === 2 && s.parts[1] === file?.name ? `${releases}${path(s.parts)}` : "";
}

const isString = (x: unknown): x is string => typeof x === "string";
const optional = (x: unknown, check: (x: unknown) => boolean) => x === undefined || x === null || check(x);
const strings = (x: unknown) => Array.isArray(x) && x.every(isString);
const count = (x: unknown) => typeof x === "number" && Number.isFinite(x) && x >= 0;

function wellFormedVersion(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  const file = x.file as Record<string, unknown> | undefined;
  return (
    isString(x.version) &&
    isString(x.game) &&
    ["published", "changelog", "api", "side"].every((k) => optional(x[k], isString)) &&
    optional(x.capabilities, strings) &&
    optional(x.hooks, count) &&
    optional(x.requires, (r) => Array.isArray(r) && r.every((q) => q && typeof q === "object" && isString(q.id) && isString(q.version))) &&
    optional(x.broken_on, (b) => Array.isArray(b) && b.every((q) => q && typeof q === "object" && isString(q.horizon) && isString(q.code))) &&
    !!file &&
    typeof file === "object" &&
    isString(file.name) &&
    count(file.size) &&
    optional(file.sha256, isString) &&
    optional(file.url, isString)
  );
}

// Every field the list and the project page read has the type they expect: the mirror's copy is a file on another
// server, so a project that doesn't is skipped rather than breaking the page.
export function wellFormed(p: ModProject): boolean {
  const x = p as unknown as Record<string, unknown>;
  return (
    ["summary", "description", "source", "icon", "key"].every((k) => optional(x[k], isString)) &&
    isString(x.license) &&
    ["authors", "owners", "categories", "tags", "screenshots"].every((k) => optional(x[k], strings)) &&
    optional(x.downloads, count) &&
    optional(x.stars, count) &&
    p.versions.every(wellFormedVersion)
  );
}

export function mirrorProjects(projects: ModProject[], mirror = modsMirror()): ModProject[] {
  return projects.flatMap((p) => {
    if (!wellFormed(p)) return [];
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

// A listed project as the registry wrote it, links unchanged (for the edit form, which sends them back): only one the
// pages list, so on the mirror one whose fields passed wellFormed.
export function registryEntry(feed: Pick<ModsFeed, "projects" | "registry"> | null, id: string): ModProject | null {
  if (!feed?.projects.some((p) => p.id === id)) return null;
  return feed.registry.find((p) => p.id === id) ?? null;
}

// Whether Horizon made it, read from the registry's own entry: the copy shown on the mirror may have lost the source
// that says so (mirrorSource).
export function isOfficialIn(feed: Pick<ModsFeed, "registry"> | null, p: ModProject): boolean {
  return isOfficial(feed?.registry.find((r) => r.id === p.id) ?? p);
}

// What the edit form shows for the registry's own icon and screenshot links while they come from the mirror: their
// mirror copies, or "" (nothing) for a link the mapper rejects. Undefined on GitHub's index: the links themselves.
export function editPreviews(feed: Pick<ModsFeed, "source"> | null, p: ModProject, mirror = modsMirror()) {
  if (feed?.source !== "mirror") return undefined;
  const screenshots = Object.fromEntries(screenshotsOf(p).map((u) => [u, mirrorScreenshot(u, p.id, mirror.pages) ?? ""]));
  return { icon: mirrorIcon(p, mirror.pages) ?? "", screenshots };
}

// When the index says it was made: an ISO date, not in the future.
function generatedAt(index: unknown, now: number): string | null {
  const at = (index as { generated?: unknown } | null)?.generated;
  const ms = typeof at === "string" ? Date.parse(at) : NaN;
  return Number.isFinite(ms) && ms <= now ? new Date(ms).toISOString() : null;
}

// no-store: Next's fetch cache would otherwise keep the whole raw file; getModsFeed's own cache keeps the checked result.
// The deadline comes from loadModsFeed (readWithin), which covers the body too.
export const modsMirrorInit = (signal: AbortSignal): RequestInit => ({ cache: "no-store", signal });

// Each source's whole answer, headers and body, within one deadline and the size cap: a server that stalls part-way
// through the body gives up the source instead of holding the page (and the fallback) back.
export const MODS_DEADLINE_MS = 10_000;
async function readWithin(get: (signal: AbortSignal) => Promise<Response>, ms: number, label: string): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`${label} didn't answer within ${ms} ms`));
    }, ms);
  });
  const read = (async () => {
    const res = await get(controller.signal);
    if (!res.ok) throw new Error(`${label} responded ${res.status} ${res.statusText}`);
    return readCapped(res, MODS_INDEX_MAX_BYTES);
  })();
  read.catch(() => {}); // settles after the deadline when it lost the race
  try {
    return await Promise.race([read, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// The index the registry's list on the mirror names: dist/registry.json's payload (base64 JSON) gives the index's SHA-256
// and size, and the index is objects/<sha256>, checked against both. The list's signature isn't checked here: the site
// only shows the index, as it shows the frozen copy from the same host; the launcher checks the signature before it
// installs anything.
async function currentIndex(
  mirror: (url: string, signal: AbortSignal) => Promise<Response>,
  source: ReturnType<typeof modsMirror>,
  deadlineMs: number,
): Promise<unknown> {
  const list = JSON.parse(await readWithin((signal) => mirror(source.list, signal), deadlineMs, "The registry's list"));
  const payload = JSON.parse(Buffer.from(String(list?.payload ?? ""), "base64").toString("utf8"));
  const sha = payload?.index?.sha256;
  const size = payload?.index?.size;
  if (payload?.role !== "registry" || typeof sha !== "string" || !/^[0-9a-f]{64}$/.test(sha) || !Number.isSafeInteger(size) || size <= 0 || size > MODS_INDEX_MAX_BYTES) {
    throw new Error("the registry's list names no index this site reads");
  }
  const text = await readWithin((signal) => mirror(`${source.objects}${sha}`, signal), deadlineMs, "The registry's index");
  const bytes = new TextEncoder().encode(text);
  const got = Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex");
  if (bytes.length !== size || got !== sha) throw new Error(`the index object isn't the one the list names (${bytes.length} B, ${got})`);
  return JSON.parse(text);
}

// GitHub Pages first, as before; when it fails (an error status, the network, an index this site doesn't read), the
// mirror's copy. Never throws: null when neither answered.
export async function loadModsFeed({
  github,
  mirror,
  mirrorSource = modsMirror(),
  log = console.error,
  now = Date.now(),
  deadlineMs = MODS_DEADLINE_MS,
}: {
  github: (signal: AbortSignal) => Promise<Response>;
  mirror: (url: string, signal: AbortSignal) => Promise<Response>;
  mirrorSource?: ReturnType<typeof modsMirror>;
  log?: (...args: unknown[]) => void;
  now?: number;
  deadlineMs?: number;
}): Promise<ModsFeed | null> {
  try {
    const json: unknown = JSON.parse(await readWithin(github, deadlineMs, "The registry"));
    const projects = readIndex(json);
    if (!projects) throw new Error("The registry's index is in a format this site doesn't read");
    return { source: "github", projects, registry: projects, generated: generatedAt(json, now) };
  } catch (error) {
    log("Couldn't load the mod registry, reading the mirror's copy:", error);
  }
  let current: unknown = null;
  try {
    current = await currentIndex(mirror, mirrorSource, deadlineMs);
  } catch (error) {
    log(`Couldn't load the registry's current index named by ${mirrorSource.list}, reading the frozen copy:`, error);
  }
  try {
    const json: unknown =
      current ?? JSON.parse(await readWithin((signal) => mirror(mirrorSource.index, signal), deadlineMs, "The mirror"));
    // Malformed entries go before anything is derived from the copy (the list, the edit form's entry, the attribution),
    // so one can't shadow a valid entry with the same id.
    const registry = readIndex(json)?.filter(wellFormed);
    if (!registry) throw new Error("The mirror's index is in a format this site doesn't read");
    return { source: "mirror", projects: mirrorProjects(registry, mirrorSource), registry, generated: generatedAt(json, now) };
  } catch (error) {
    log(`Couldn't load the mod registry from ${mirrorSource.index}:`, error);
    return null;
  }
}
