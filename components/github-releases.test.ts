import assert from "node:assert/strict";
import { test } from "node:test";
import { loadReleaseFeed, mirrorReleases } from "./release-feed.ts";

const MIRROR = "https://dl.example.test";

function release(id: number, tag: string, host: string) {
  return {
    id,
    tag_name: tag,
    name: tag,
    draft: false,
    prerelease: false,
    published_at: `2026-11-0${id}T12:00:00Z`,
    html_url: `https://github.com/horizon-rust/horizon/releases/tag/${tag}`,
    body: "notes",
    body_html: "<p>notes</p>",
    assets: [{ name: "horizon-launcher-setup.exe", size: 10, browser_download_url: `${host}/${encodeURIComponent(tag)}/horizon-launcher-setup.exe` }],
  };
}

const GITHUB_DATA = [release(1, "launcher@0.2.1", "https://github.com/horizon-rust/horizon/releases/download")];
const MIRROR_DATA = [release(2, "launcher@0.2.2", MIRROR)];

const json = (data: unknown) => async () => new Response(JSON.stringify(data), { status: 200 });
const status = (code: number) => async () => new Response("", { status: code });
const quiet = () => {};

test("GitHub's answer is used when GitHub answers", async () => {
  let mirrorRead = false;
  const feed = await loadReleaseFeed({
    github: json(GITHUB_DATA),
    mirror: async () => ((mirrorRead = true), new Response("[]")),
    mirrorBase: MIRROR,
    log: quiet,
  });
  assert.equal(feed?.source, "github");
  assert.equal(feed?.releases[0].tag, "launcher@0.2.1");
  assert.equal(feed?.releases[0].assets[0].url, GITHUB_DATA[0].assets[0].browser_download_url);
  assert.equal(mirrorRead, false);
});

test("a GitHub 404 reads the mirror's releases.json", async () => {
  let asked = "";
  const feed = await loadReleaseFeed({
    github: status(404),
    mirror: async (url) => ((asked = url), new Response(JSON.stringify(MIRROR_DATA))),
    mirrorBase: `${MIRROR}/`,
    log: quiet,
  });
  assert.equal(asked, `${MIRROR}/releases.json`);
  assert.equal(feed?.source, "mirror");
  assert.equal(feed?.releases[0].kind, "launcher");
  assert.equal(feed?.releases[0].assets[0].url, `${MIRROR}/launcher%400.2.2/horizon-launcher-setup.exe`);
});

test("a thrown GitHub request and a failing mirror give null", async () => {
  const failing = await loadReleaseFeed({
    github: async () => {
      throw new Error("offline");
    },
    mirror: status(503),
    mirrorBase: MIRROR,
    log: quiet,
  });
  assert.equal(failing, null);
  const notAList = await loadReleaseFeed({ github: status(404), mirror: json({ releases: [] }), mirrorBase: MIRROR, log: quiet });
  assert.equal(notAList, null);
  const notJson = await loadReleaseFeed({ github: status(404), mirror: async () => new Response("<html>"), mirrorBase: MIRROR, log: quiet });
  assert.equal(notJson, null);
});

test("a mirror asset outside the mirror is dropped", () => {
  const r = release(3, "nightly", MIRROR);
  r.assets.push(
    { name: "other.exe", size: 1, browser_download_url: "https://dl.example.test.evil.example/nightly/other.exe" },
    { name: "github.exe", size: 1, browser_download_url: "https://github.com/horizon-rust/horizon/releases/download/nightly/github.exe" },
  );
  const [kept] = mirrorReleases([r, "junk", { id: 4 }], MIRROR) ?? [];
  assert.deepEqual(
    kept.assets.map((a) => a.name),
    ["horizon-launcher-setup.exe"],
  );
  assert.equal(mirrorReleases([r, "junk", { id: 4 }], MIRROR)?.length, 1);
});
