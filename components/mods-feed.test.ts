import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModsFeed, mirrorFile, mirrorIcon, mirrorProjects, mirrorScreenshot, MODS_INDEX_MAX_BYTES, modsMirrorInit } from "./mods-feed.ts";
import { githubRepo, modsMirror, screenshotsOf, starsOf, summarize, type ModProject } from "./mods-logic.ts";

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

test("a malformed project or version on the mirror loses its links or is dropped, never the whole list", async () => {
  const broken = { ...project("broken"), screenshots: "nope", versions: [{ version: "1", file: { name: "x.zip" } }, null] };
  const feed = await loadModsFeed({ ...base, github: status(404), mirror: json({ ...INDEX, projects: [broken, project("galaxy_sky")] }) });
  assert.equal(feed?.source, "mirror");
  assert.deepEqual(feed?.projects.map((p) => p.id), ["galaxy_sky"]);
  const noShots = mirrorProjects([{ ...project("ok"), screenshots: "nope" as unknown as string[] }], MIRROR);
  assert.deepEqual(noShots[0].screenshots, []);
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

test("the mirror is read past Next's fetch cache, with a timeout", () => {
  const init = modsMirrorInit();
  assert.equal(init.cache, "no-store");
  assert.ok(init.signal instanceof AbortSignal);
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
