import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  editPreviews,
  isOfficialIn,
  loadModsFeed,
  readIndex,
  registryEntry,
  mirrorFile,
  mirrorIcon,
  mirrorProjects,
  mirrorScreenshot,
  mirrorSource,
  MODS_INDEX_MAX_BYTES,
  modsMirrorInit,
} from "./mods-feed.ts";
import { githubRepo, isOfficial, matches, modsMirror, screenshotsOf, sorted, starsOf, summarize, type ModProject } from "./mods-logic.ts";

const PAGES = "https://horizon-rust.github.io/horizon-mods/";
const FILES = "https://github.com/horizon-rust/horizon-mods/releases/download/";
const MIRROR = modsMirror("https://dl.example.test/mods/");

function project(id: string): ModProject {
  return {
    id,
    kind: "mod",
    name: id,
    license: "MIT",
    source: `https://github.com/someone/${id}`,
    icon: `${PAGES}icons/${id}.png?v=13ccc9337032`,
    screenshots: [`${PAGES}screenshots/${id}/1.png`, `${PAGES}screenshots/${id}/2.webp`],
    versions: [
      { version: "1.1.0", game: "26.3", file: { name: `${id}-1.1.0.zip`, url: `${FILES}${id}-1.1.0/${id}-1.1.0.zip`, size: 10, sha256: "a" } },
      { version: "1.0.0", game: "26.3", file: { name: `${id}-1.0.0.zip`, url: `${FILES}${id}-1.0.0/${id}-1.0.0.zip`, size: 9, sha256: "b" } },
    ],
  } as ModProject;
}

const INDEX = { schema: 1, generated: "2026-12-01T10:27:31Z", projects: [project("voice_chat"), project("galaxy_sky")] };
const json = (data: unknown) => async () => new Response(JSON.stringify(data), { status: 200 });
const status = (code: number) => async () => new Response(null, { status: code });
const NOW = Date.parse("2026-12-03T12:00:00Z");
const base = { mirrorSource: MIRROR, log: () => {}, now: NOW };

test("GitHub Pages' index is used as it is when it answers, and the mirror isn't read", async () => {
  let read = false;
  const feed = await loadModsFeed({ ...base, github: json(INDEX), mirror: async () => ((read = true), new Response("{}")) });
  assert.equal(feed?.source, "github");
  assert.equal(read, false);
  assert.deepEqual(feed?.projects, INDEX.projects);
  assert.equal(feed?.registry, feed?.projects);
});

test("a 404, a network error or an unreadable index from Pages reads the mirror's copy", async () => {
  const failures: [string, () => Promise<Response>][] = [
    ["404", status(404)],
    ["thrown", async () => Promise.reject(new Error("offline"))],
    ["not JSON", async () => new Response("<html>")],
    ["wrong schema", json({ schema: 9, projects: [] })],
  ];
  for (const [name, github] of failures) {
    let asked = "";
    const feed = await loadModsFeed({ ...base, github, mirror: async (url) => ((asked = url), new Response(JSON.stringify(INDEX))) });
    assert.equal(asked, "https://dl.example.test/mods/pages/index.json", name);
    assert.equal(feed?.source, "mirror", name);
    assert.equal(feed?.generated, "2026-12-01T10:27:31.000Z", name);
    assert.deepEqual(feed?.registry, INDEX.projects, name);
  }
});

test("the mirror's copy links into the mirror: icons, screenshots and every version's file", async () => {
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json(INDEX) });
  const p = feed?.projects[0];
  assert.equal(p?.icon, "https://dl.example.test/mods/pages/icons/voice_chat.png?v=13ccc9337032");
  assert.deepEqual(p?.screenshots, [
    "https://dl.example.test/mods/pages/screenshots/voice_chat/1.png",
    "https://dl.example.test/mods/pages/screenshots/voice_chat/2.webp",
  ]);
  assert.deepEqual(
    p?.versions.map((v) => v.file.url),
    [
      "https://dl.example.test/mods/releases/voice_chat-1.1.0/voice_chat-1.1.0.zip",
      "https://dl.example.test/mods/releases/voice_chat-1.0.0/voice_chat-1.0.0.zip",
    ],
  );
  assert.equal(p?.source, "https://github.com/someone/voice_chat");
  // The registry's own links stay as they were, for the edit form.
  assert.equal(feed?.registry[0].icon, INDEX.projects[0].icon);
  // The default mirror's screenshots pass screenshotsOf, as Pages' do.
  const shown = mirrorProjects([project("voice_chat")]);
  assert.deepEqual(screenshotsOf(shown[0]), ["https://dl.playhorizon.dev/mods/pages/screenshots/voice_chat/1.png", "https://dl.playhorizon.dev/mods/pages/screenshots/voice_chat/2.webp"]);
});

test("only the registry's exact link forms are mapped; anything else is dropped, not left pointing at GitHub", () => {
  const p = project("voice_chat");
  for (const icon of [
    "https://horizon-rust.github.io.evil.test/horizon-mods/icons/voice_chat.png",
    "http://horizon-rust.github.io/horizon-mods/icons/voice_chat.png",
    `${PAGES}icons/other_mod.png`,
    `${PAGES}icons/voice_chat.png?v=1&x=2`,
    `${PAGES}icons/sub/voice_chat.png`,
    `${PAGES}icons/voice_chat.png#x`,
    "https://user:pw@horizon-rust.github.io/horizon-mods/icons/voice_chat.png",
    "https://horizon-rust.github.io/other-repo/icons/voice_chat.png",
    undefined,
  ]) {
    assert.equal(mirrorIcon({ ...p, icon }, MIRROR.pages), undefined, String(icon));
  }
  assert.equal(mirrorIcon({ ...p, icon: `${PAGES}icons/voice_chat.png` }, MIRROR.pages), `${MIRROR.pages}icons/voice_chat.png`);

  for (const shot of [`${PAGES}screenshots/other/1.png`, `${PAGES}screenshots/voice_chat/1.svg`, `${PAGES}screenshots/voice_chat/..%2F1.png`, `${PAGES}screenshots/voice_chat/1.png?x`]) {
    assert.equal(mirrorScreenshot(shot, "voice_chat", MIRROR.pages), null, shot);
  }

  const file = { name: "voice_chat-1.1.0.zip" };
  for (const url of [
    `${FILES}voice_chat-1.1.0/other.zip`,
    `${FILES}voice_chat-1.1.0/voice_chat-1.1.0.zip?x=1`,
    `${FILES}a/b/voice_chat-1.1.0.zip`,
    `${FILES}voice_chat-1.1.0%2Fvoice_chat-1.1.0.zip`,
    "https://github.com/someone-else/horizon-mods/releases/download/voice_chat-1.1.0/voice_chat-1.1.0.zip",
    "https://github.com/horizon-rust/horizon/releases/download/voice_chat-1.1.0/voice_chat-1.1.0.zip",
    "https://objects.githubusercontent.com/voice_chat-1.1.0/voice_chat-1.1.0.zip",
  ]) {
    assert.equal(mirrorFile({ ...file, url }, MIRROR.releases), "", url);
  }
  assert.equal(mirrorFile({ name: "a b.zip", url: `${FILES}t%40x/a%20b.zip` }, MIRROR.releases), `${MIRROR.releases}t%40x/a%20b.zip`);
});

test("both catalogues suppress the revoked rftoolsstorage hash and offer the older version", async () => {
  const hash = "48a860378bfafddcf78e4e5d6fcc2eb055de475bfd91713aa0bcfe4600546776";
  const storage = project("rftoolsstorage");
  storage.versions = [
    { version: "0.2.5", game: "26.3", file: { name: "rftoolsstorage.hmod", url: `${FILES}rftoolsstorage-0.2.5/rftoolsstorage.hmod`, size: 10, sha256: hash } },
    { version: "0.2.1", game: "26.3", file: { name: "rftoolsstorage.hmod", url: `${FILES}rftoolsstorage-0.2.1/rftoolsstorage.hmod`, size: 9, sha256: "32f0505ef59a5eb1aa476578430a024bb02e9913edca853cf342bd5d9320a0f6" } },
  ];
  const other = project("same_bytes");
  other.versions[0].file.sha256 = hash;
  const index = {
    ...INDEX,
    projects: [storage, project("galaxy_sky"), other],
    revoked: [{ id: "rftoolsstorage", sha256: hash.toUpperCase() }, { id: "galaxy_sky" }],
  };

  for (const [source, github, downloadBase] of [
    ["github", json(index), FILES],
    ["mirror", status(404), MIRROR.releases],
  ] as const) {
    const feed = await loadModsFeed({ ...base, github, mirror: json(index) });
    assert.equal(feed?.source, source);
    assert.deepEqual(feed.projects.map((p) => p.id), ["rftoolsstorage", "same_bytes"]);
    assert.deepEqual(feed.projects[0].versions.map((v) => v.version), ["0.2.1"]);
    assert.equal(feed.projects[0].versions[0].file.url, `${downloadBase}rftoolsstorage-0.2.1/rftoolsstorage.hmod`);
    assert.deepEqual(registryEntry(feed, "rftoolsstorage")?.versions.map((v) => v.version), ["0.2.1"]);
    assert.equal(feed.projects[1].versions.length, 2);
    assert.equal(registryEntry(feed, "galaxy_sky"), null);
  }
});

test("a malformed project or version on the mirror loses its links or is dropped, never the whole list", async () => {
  const broken = { ...project("broken"), screenshots: "nope", versions: [{ version: "1", file: { name: "x.zip" } }, null] };
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: [broken, project("galaxy_sky")] }) });
  assert.equal(feed?.source, "mirror");
  assert.deepEqual(feed?.projects.map((p) => p.id), ["galaxy_sky"]);
  assert.deepEqual(mirrorProjects([{ ...project("ok"), screenshots: "nope" as unknown as string[] }], MIRROR), []);
});

test("mirror projects with a field of the wrong type are skipped, and the list consumer reads the rest", async () => {
  const bad = (id: string, fields: Record<string, unknown>) => ({ ...project(id), ...fields });
  const version = (fields: Record<string, unknown>) => [{ ...project("x").versions[0], ...fields }];
  const fixture = [
    bad("authors_string", { authors: "Horizon" }),
    bad("owners_number", { owners: [1] }),
    bad("tags_object", { tags: { a: 1 } }),
    bad("downloads_text", { downloads: "lots" }),
    bad("stars_negative", { stars: -1 }),
    bad("license_missing", { license: undefined }),
    bad("summary_number", { summary: 5 }),
    bad("size_text", { versions: version({ file: { name: "f.zip", url: `${FILES}t/f.zip`, size: "big", sha256: "a" } }) }),
    bad("requires_string", { versions: version({ requires: "x" }) }),
    bad("capabilities_mixed", { versions: version({ capabilities: ["a", 2] }) }),
    bad("version_number", { versions: version({ version: 2 }) }),
    { ...project("numeric"), id: 123 },
    project("voice_chat"),
    { ...project("galaxy_sky"), authors: ["A", "B"], downloads: 12, stars: 3, categories: ["utility"], tags: ["sky"] },
  ];
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: fixture }) });
  assert.deepEqual(feed?.projects.map((p) => p.id), ["voice_chat", "galaxy_sky"]);
  const list = feed!.projects.map(summarize);
  assert.deepEqual(sorted(list, "name", null).map((p) => p.id), ["galaxy_sky", "voice_chat"]);
  assert.deepEqual(list.filter((p) => matches(p, "all", "a")).map((p) => p.id), ["voice_chat", "galaxy_sky"]);
  assert.deepEqual(list[1].authors, ["A", "B"]);
});

test("a malformed entry can't shadow a valid one with the same id: list, edit form and attribution use the valid one", async () => {
  const official = { ...project("zoom"), authors: ["Horizon"], source: "https://github.com/horizon-rust/horizon-mods/tree/main/mods/zoom" };
  const malformed = { ...official, authors: "Horizon" };
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: [malformed, official] }) });
  assert.deepEqual(feed?.registry.map((p) => p.id), ["zoom"]);
  assert.deepEqual(feed?.projects.map((p) => p.id), ["zoom"]);
  const entry = registryEntry(feed, "zoom");
  assert.deepEqual(entry?.authors, ["Horizon"]);
  assert.equal(entry?.authors?.join(", "), "Horizon"); // what the edit page does with it
  assert.equal(entry?.source, official.source);
  assert.equal(isOfficialIn(feed, feed!.projects[0]), true);
  assert.equal(registryEntry(feed, "missing"), null);
});

test("a Pages answer that stalls part-way through its body gives way to the mirror at the deadline", async () => {
  let aborted = false;
  const stalled = async (signal: AbortSignal) => {
    signal.addEventListener("abort", () => (aborted = true));
    const body = new ReadableStream({ start: (c) => c.enqueue(new TextEncoder().encode('{"schema":1,"projects":[')) });
    return new Response(body, { status: 200 });
  };
  const started = Date.now();
  const feed = await loadModsFeed({ ...base, deadlineMs: 50, github: stalled, mirror: json(INDEX) });
  assert.equal(feed?.source, "mirror");
  assert.ok(Date.now() - started < 2_000);
  assert.equal(aborted, true);
  // The cap holds for Pages too.
  const oversized = JSON.stringify({ ...INDEX, padding: "x".repeat(MODS_INDEX_MAX_BYTES) });
  assert.equal(readIndex(JSON.parse(oversized))?.length, 2); // valid: only its size sends it away
  const big = await loadModsFeed({ ...base, github: async () => new Response(oversized), mirror: json(INDEX) });
  assert.equal(big?.source, "mirror");
  // A stalled mirror too gives null, not a hang.
  assert.equal(await loadModsFeed({ ...base, deadlineMs: 50, github: status(404), mirror: (_url, signal) => stalled(signal) }), null);
});

test("link checks read the text as written, before a URL parser normalizes dot segments or encoded slashes", () => {
  const p = project("voice_chat");
  for (const icon of [
    `${PAGES}x/../icons/voice_chat.png`,
    `${PAGES}icons/./voice_chat.png`,
    `${PAGES}icons/%2e%2e/icons/voice_chat.png`,
    `${PAGES}icons%2Fvoice_chat.png`,
    `${PAGES}icons\\voice_chat.png`,
    `${PAGES}icons//voice_chat.png`,
    "https://horizon-rust.github.io:443/horizon-mods/icons/voice_chat.png",
    "HTTPS://horizon-rust.github.io/horizon-mods/icons/voice_chat.png",
  ]) {
    assert.equal(mirrorIcon({ ...p, icon }, MIRROR.pages), undefined, icon);
  }
  assert.equal(mirrorScreenshot(`${PAGES}screenshots/other/../voice_chat/1.png`, "voice_chat", MIRROR.pages), null);
  for (const url of [`${FILES}../download/t/f.zip`, `${FILES}t/%2e%2e/f.zip`, `${FILES}t%5Cx/f.zip`, `${FILES}t/./f.zip`]) {
    assert.equal(mirrorFile({ name: "f.zip", url }, MIRROR.releases), "", url);
  }
});

test("a source in the registry's GitHub organization is recognized by its parsed host and organization", () => {
  for (const source of [
    "https://github.com/horizon-rust/horizon-mods/tree/main/mods/zoom",
    "HTTPS://GitHub.com/Horizon-Rust/horizon-mods",
    "https://www.github.com/horizon-rust/x",
    "https://github.com/%68orizon-rust/x",
    "https://github.com:443/horizon-rust/x",
  ]) {
    assert.equal(mirrorSource(source), undefined, source);
  }
  for (const source of ["https://github.com/horizon-rustacean/x", "https://gitlab.com/horizon-rust/x", "https://github.com/someone/horizon-rust"]) {
    assert.equal(mirrorSource(source), source, source);
  }
});

test("Horizon's own mods stay attributed to Horizon on the mirror, from the registry's entry", async () => {
  const official = { ...project("zoom"), authors: ["Horizon"], source: "https://github.com/horizon-rust/horizon-mods/tree/main/mods/zoom" };
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: [official, project("voice_chat")] }) });
  const [shown, other] = feed!.projects;
  assert.equal(isOfficial(shown), false); // its source is gone from the copy shown
  assert.equal(isOfficialIn(feed, shown), true);
  assert.equal(isOfficialIn(feed, other), false);
});

test("the edit form shows the mirror's copies of the registry's icon and screenshots, and nothing for a rejected link", async () => {
  const p = { ...project("voice_chat"), screenshots: [`${PAGES}screenshots/voice_chat/1.png`, `${PAGES}screenshots/voice_chat/x.svg`] };
  assert.equal(editPreviews({ source: "github" }, p), undefined);
  assert.deepEqual(editPreviews({ source: "mirror" }, p, MIRROR), {
    icon: "https://dl.example.test/mods/pages/icons/voice_chat.png?v=13ccc9337032",
    screenshots: {
      [`${PAGES}screenshots/voice_chat/1.png`]: "https://dl.example.test/mods/pages/screenshots/voice_chat/1.png",
      [`${PAGES}screenshots/voice_chat/x.svg`]: "",
    },
  });
  assert.equal(editPreviews({ source: "mirror" }, { ...p, icon: "https://elsewhere.test/i.png" }, MIRROR)?.icon, "");
});

test("the mirror's date is dropped when it is missing, unreadable or in the future", async () => {
  for (const generated of [undefined, "yesterday", "2026-12-04T00:00:00Z"]) {
    const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, generated }) });
    assert.equal(feed?.source, "mirror");
    assert.equal(feed?.generated, null, String(generated));
  }
});

test("both failing gives null, as do an over-cap or unreadable mirror copy", async () => {
  assert.equal(await loadModsFeed({ ...base, github: status(404), mirror: status(503) }), null);
  assert.equal(await loadModsFeed({ ...base, github: status(404), mirror: async () => new Response("x".repeat(MODS_INDEX_MAX_BYTES + 1)) }), null);
  assert.equal(
    await loadModsFeed({
      ...base,
      github: status(404),
      mirror: async () => new Response("[]", { headers: { "content-length": String(MODS_INDEX_MAX_BYTES + 1) } }),
    }),
    null,
  );
  assert.equal(await loadModsFeed({ ...base, github: status(404), mirror: json({ schema: 1, projects: "x" }) }), null);
  // 1.3 MB, the copy's size, fits.
  assert.ok(MODS_INDEX_MAX_BYTES > 1_300_000 * 2);
});

test("the mirror is read past Next's fetch cache, with the deadline's signal", () => {
  const signal = new AbortController().signal;
  const init = modsMirrorInit(signal);
  assert.equal(init.cache, "no-store");
  assert.equal(init.signal, signal);
});

test("on the mirror, a source inside the registry's GitHub organization is dropped: no source or star link", async () => {
  const inOrg = { ...project("ender_undertow"), source: "https://github.com/horizon-rust/horizon-mods/tree/main/mods/ender_undertow", stars: 12 };
  const elsewhere = { ...project("galaxy_sky"), source: "https://github.com/someone/galaxy_sky", stars: 7 };
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: [inOrg, elsewhere] }) });
  const [shownInOrg, shownElsewhere] = feed?.projects ?? [];
  assert.equal(shownInOrg.source, undefined);
  assert.equal(githubRepo(shownInOrg.source), "");
  assert.equal(starsOf(shownInOrg), 0);
  assert.equal(summarize(shownInOrg).stars, 0);
  assert.equal(shownElsewhere.source, "https://github.com/someone/galaxy_sky");
  assert.equal(starsOf(shownElsewhere), 7);
  // The edit form still gets the registry's own source, and Pages' index keeps it.
  assert.equal(feed?.registry[0].source, inOrg.source);
  const fromPages = await loadModsFeed({ ...base, github: json({ ...INDEX, projects: [inOrg] }), mirror: status(503) });
  assert.equal(starsOf(fromPages!.projects[0]), 12);
});

test("the mirror serves the current index its signed list names, links on the mirror kept; a mismatch reads the frozen copy", async () => {
  const onMirror = (p: ModProject): ModProject => ({
    ...p,
    icon: `${MIRROR.pages}icons/${p.id}.png?v=13ccc9337032`,
    screenshots: [`${MIRROR.pages}screenshots/${p.id}/1.png`],
    versions: p.versions.map((v) => ({ ...v, file: { ...v.file, url: `${MIRROR.releases}${p.id}-${v.version}/${v.file.name}` } })),
  });
  const current = JSON.stringify({ schema: 1, generated: "2026-12-02T12:00:00Z", projects: [onMirror(project("voice_chat"))] });
  const sha = createHash("sha256").update(current).digest("hex");
  const list = (index: { sha256: string; size: number }) =>
    JSON.stringify({ payload: Buffer.from(JSON.stringify({ role: "registry", index })).toString("base64"), signatures: [] });
  const serve = (files: Record<string, string>) => async (url: string) => (url in files ? new Response(files[url]) : new Response(null, { status: 404 }));

  const feed = await loadModsFeed({
    ...base,
    github: status(503),
    mirror: serve({ "https://dl.example.test/dist/registry.json": list({ sha256: sha, size: current.length }), [`${MIRROR.objects}${sha}`]: current, [MIRROR.index]: JSON.stringify(INDEX) }),
  });
  assert.equal(feed?.source, "mirror");
  assert.equal(feed?.generated, "2026-12-02T12:00:00.000Z");
  const p = feed?.projects[0];
  assert.equal(p?.icon, `${MIRROR.pages}icons/voice_chat.png?v=13ccc9337032`);
  assert.deepEqual(p?.screenshots, [`${MIRROR.pages}screenshots/voice_chat/1.png`]);
  assert.equal(p?.versions[0].file.url, `${MIRROR.releases}voice_chat-1.1.0/voice_chat-1.1.0.zip`);

  const tampered = current.replace("voice_chat-1.1.0.zip", "voice_chat-1.1.1.zip");
  for (const files of [
    { "https://dl.example.test/dist/registry.json": list({ sha256: sha, size: current.length }), [`${MIRROR.objects}${sha}`]: tampered },
    { "https://dl.example.test/dist/registry.json": "{}" },
    {},
  ] as Record<string, string>[]) {
    const frozen = await loadModsFeed({ ...base, github: status(503), mirror: serve({ ...files, [MIRROR.index]: JSON.stringify(INDEX) }) });
    assert.equal(frozen?.generated, "2026-12-01T10:27:31.000Z");
    assert.equal(frozen?.projects.length, 2);
  }
});
