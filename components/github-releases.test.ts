import assert from "node:assert/strict";
import { test } from "node:test";
import { journalFrom, type Roadmap } from "./hub-logic.ts";
import {
  downloadBuild,
  launchersInit,
  loadReleaseFeed,
  mapReleases,
  MIRROR_LAUNCHER_MIN_ID,
  MIRROR_LAUNCHERS_MAX,
  MIRROR_MAX_BYTES,
  mirrorInit,
  mirrorReleases,
  mirrorReleaseUrl,
  probeInit,
  RELEASE_LIMIT,
} from "./release-feed.ts";

const MIRROR = "https://dl.example.test";
const GITHUB_FILES = "https://github.com/horizon-rust/horizon/releases/download";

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

const GITHUB_DATA = [release(1, "launcher@0.2.1", GITHUB_FILES)];
const MIRROR_DATA = [release(2, "launcher@0.2.2", MIRROR)];

const json = (data: unknown) => async () => new Response(JSON.stringify(data), { status: 200 });
const status = (code: number) => async () => new Response(null, { status: code });
const quiet = () => {};
const base = { probe: status(200), mirrorBase: MIRROR, log: quiet };

test("GitHub's answer is used when GitHub answers and its file downloads", async () => {
  let mirrorRead = false;
  let probed = "";
  const feed = await loadReleaseFeed({
    ...base,
    github: json(GITHUB_DATA),
    probe: async (url) => ((probed = url), new Response(null, { status: 302 })),
    mirror: async () => ((mirrorRead = true), new Response("[]")),
  });
  assert.equal(feed?.source, "github");
  assert.equal(feed?.releases[0].url, GITHUB_DATA[0].html_url);
  assert.equal(feed?.releases[0].notesHtml, "<p>notes</p>");
  assert.equal(feed?.releases[0].assets[0].url, GITHUB_DATA[0].assets[0].browser_download_url);
  assert.equal(probed, GITHUB_DATA[0].assets[0].browser_download_url);
  assert.equal(mirrorRead, false);
});

test("a GitHub 404 reads the mirror's releases.json", async () => {
  let asked = "";
  const feed = await loadReleaseFeed({
    ...base,
    github: status(404),
    mirror: async (url) => ((asked = url), new Response(JSON.stringify(MIRROR_DATA))),
    mirrorBase: `${MIRROR}/`,
  });
  assert.equal(asked, `${MIRROR}/releases.json`);
  assert.equal(feed?.source, "mirror");
  assert.equal(feed?.releases[0].kind, "launcher");
  assert.equal(feed?.releases[0].assets[0].url, `${MIRROR}/launcher%400.2.2/horizon-launcher-setup.exe`);
});

test("GitHub's list with a file that 404s for visitors reads the mirror", async () => {
  const feed = await loadReleaseFeed({ ...base, github: json(GITHUB_DATA), probe: status(404), mirror: json(MIRROR_DATA) });
  assert.equal(feed?.source, "mirror");
  assert.equal(feed?.releases[0].tag, "launcher@0.2.2");
  const unreachable = await loadReleaseFeed({
    ...base,
    github: json(GITHUB_DATA),
    probe: async () => {
      throw new Error("timeout");
    },
    mirror: json(MIRROR_DATA),
  });
  assert.equal(unreachable?.source, "mirror");
});

test("GitHub's list is degraded, offering no files, when its file 404s and the mirror fails too", async () => {
  const feed = await loadReleaseFeed({ ...base, github: json(GITHUB_DATA), probe: status(404), mirror: status(503) });
  assert.equal(feed?.source, "github-degraded");
  assert.equal(feed?.releases[0].tag, "launcher@0.2.1");
  assert.equal(downloadBuild(feed), null);
  const ok = await loadReleaseFeed({ ...base, github: json(GITHUB_DATA), mirror: status(503) });
  assert.equal(downloadBuild(ok)?.files.windows?.url, GITHUB_DATA[0].assets[0].browser_download_url);
});

test("a launcher release with only checksums offers no download", async () => {
  const sums = { ...release(2, "launcher@0.2.2", MIRROR), assets: [{ name: "SHA256SUMS", size: 1, browser_download_url: `${MIRROR}/launcher%400.2.2/SHA256SUMS` }] };
  const feed = await loadReleaseFeed({ ...base, github: status(404), mirror: json([sums]) });
  assert.equal(feed?.source, "mirror");
  assert.equal(downloadBuild(feed), null);
});

function withFiles(id: number, tag: string, host: string, names: string[]) {
  return {
    ...release(id, tag, host),
    assets: names.map((name) => ({ name, size: id, browser_download_url: `${host}/${encodeURIComponent(tag)}/${name}` })),
  };
}
const OLDER_FILES = ["horizon-launcher-setup.exe", "horizon-launcher-macos-arm64.dmg", "horizon-launcher-linux-x86_64.tar.gz"];
const NEWER_FILES = ["horizon-launcher-setup.exe", "horizon-launcher-linux-x86_64.tar.gz", "SHA256SUMS"];

test("on the mirror, each system's launcher file comes from the newest launcher release that has one", async () => {
  const older = withFiles(1, "launcher@0.2.108", MIRROR, OLDER_FILES);
  const newer = withFiles(2, "launcher@0.2.109", MIRROR, NEWER_FILES);
  const feed = await loadReleaseFeed({ ...base, github: status(404), mirror: json([older, newer]) });
  const build = downloadBuild(feed);
  assert.equal(build?.version, "0.2.109");
  assert.deepEqual(build?.files.windows, { name: "horizon-launcher-setup.exe", size: 2, url: `${MIRROR}/launcher%400.2.109/horizon-launcher-setup.exe`, version: "0.2.109" });
  assert.equal(build?.files.linux?.version, "0.2.109");
  assert.deepEqual(build?.files.macos, { name: "horizon-launcher-macos-arm64.dmg", size: 1, url: `${MIRROR}/launcher%400.2.108/horizon-launcher-macos-arm64.dmg`, version: "0.2.108" });
  assert.equal(build?.files["macos-x64"], undefined);
});

test("on GitHub, only the newest launcher release's files are offered", async () => {
  const older = withFiles(1, "launcher@0.2.108", GITHUB_FILES, OLDER_FILES);
  const newer = withFiles(2, "launcher@0.2.109", GITHUB_FILES, NEWER_FILES);
  const feed = await loadReleaseFeed({ ...base, github: json([older, newer]), mirror: status(503) });
  assert.equal(feed?.source, "github");
  const build = downloadBuild(feed);
  assert.equal(build?.version, "0.2.109");
  assert.equal(build?.files.windows?.version, "0.2.109");
  assert.equal(build?.files.macos, undefined);
});

test("GitHub's newest launcher release with only checksums reads the mirror, without probing an older file", async () => {
  const older = withFiles(1, "launcher@0.2.108", GITHUB_FILES, OLDER_FILES);
  const sums = withFiles(2, "launcher@0.2.109", GITHUB_FILES, ["SHA256SUMS"]);
  let probed = false;
  const feed = await loadReleaseFeed({
    ...base,
    github: json([older, sums]),
    probe: async () => ((probed = true), new Response(null, { status: 200 })),
    mirror: json(MIRROR_DATA),
  });
  assert.equal(probed, false);
  assert.equal(feed?.source, "mirror");
  assert.equal(downloadBuild(feed)?.version, "0.2.2");
});

test("releases published at the same time are ordered by id, newest first, whatever the input order", () => {
  const a = { ...release(5, "launcher@0.2.5", GITHUB_FILES), published_at: "2026-11-05T12:00:00Z" };
  const b = { ...release(7, "launcher@0.2.7", GITHUB_FILES), published_at: "2026-11-05T12:00:00Z" };
  assert.deepEqual(mapReleases([a, b]).map((r) => r.id), [7, 5]);
  assert.deepEqual(mapReleases([b, a]).map((r) => r.id), [7, 5]);
});

test("GitHub's list without a launcher file reads the mirror, without a probe", async () => {
  let probed = false;
  const probe = async () => ((probed = true), new Response(null, { status: 200 }));
  const nightly = { ...release(1, "nightly", GITHUB_FILES), assets: [{ name: "horizon-windows.zip", size: 1, browser_download_url: `${GITHUB_FILES}/nightly/horizon-windows.zip` }] };
  for (const data of [[], [nightly]]) {
    const feed = await loadReleaseFeed({ ...base, github: json(data), probe, mirror: json(MIRROR_DATA) });
    assert.equal(feed?.source, "mirror");
  }
  assert.equal(probed, false);
});

test("the probe asks for the file the download buttons offer", async () => {
  const r = release(1, "launcher@0.2.1", GITHUB_FILES);
  r.assets.unshift({ name: "SHA256SUMS", size: 1, browser_download_url: `${GITHUB_FILES}/launcher%400.2.1/SHA256SUMS` });
  let probed = "";
  await loadReleaseFeed({ ...base, github: json([r]), probe: async (url) => ((probed = url), new Response(null)), mirror: status(503) });
  assert.equal(probed, `${GITHUB_FILES}/launcher%400.2.1/horizon-launcher-setup.exe`);
});

test("the probe and the mirror read bypass Next's fetch cache", () => {
  assert.equal(probeInit().cache, "no-store");
  assert.equal(probeInit().method, "HEAD");
  assert.equal(probeInit().redirect, "manual");
  assert.equal(mirrorInit().cache, "no-store");
});

test("a thrown GitHub request and a failing mirror give null", async () => {
  const failing = await loadReleaseFeed({
    ...base,
    github: async () => {
      throw new Error("offline");
    },
    mirror: status(503),
  });
  assert.equal(failing, null);
  assert.equal(await loadReleaseFeed({ ...base, github: status(404), mirror: json({ releases: [] }) }), null);
  assert.equal(await loadReleaseFeed({ ...base, github: status(404), mirror: async () => new Response("<html>") }), null);
});

test("a mirror answer over the byte cap is unavailable, with or without a length", async () => {
  const big = JSON.stringify([{ ...MIRROR_DATA[0], body: "x".repeat(MIRROR_MAX_BYTES) }]);
  let pulled = 0;
  const streamed = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled++;
      controller.enqueue(new Uint8Array(64 * 1024));
      if (pulled > 100) controller.close();
    },
  });
  assert.equal(await loadReleaseFeed({ ...base, github: status(404), mirror: async () => new Response(streamed) }), null);
  assert.ok(pulled <= 18, `read ${pulled} chunks past the cap`);
  const sized = async () => new Response(big, { headers: { "content-length": String(big.length) } });
  assert.equal(await loadReleaseFeed({ ...base, github: status(404), mirror: sized }), null);
});

test("mirror notes are text: body_html is never kept", () => {
  const r = { ...MIRROR_DATA[0], body: "<script>alert(1)</script>", body_html: "<img src=x onerror=alert(1)>" };
  const [kept] = mirrorReleases([r], MIRROR) ?? [];
  assert.equal(kept.notesHtml, "");
  assert.equal(kept.notes, "<script>alert(1)</script>");
});

test("mirror releases link to their entry on /releases, also from the hub's journal", () => {
  const releases = mirrorReleases(MIRROR_DATA, MIRROR) ?? [];
  assert.equal(releases[0].url, "/releases#release-2");
  const roadmap: Roadmap = { overview: { today_plain: "", today_dev: "", help_plain: "", help_dev: "" }, statuses: [], areas: [], items: [] };
  const entry = journalFrom(releases, [], roadmap).find((e) => e.id === "launcher@0.2.2");
  assert.equal(entry?.url, "/releases#release-2");
});

test("a mirror asset that isn't <mirror>/<tag>/<its name> is dropped", () => {
  const r = release(3, "nightly", MIRROR);
  const asset = (name: string, url: string) => ({ name, size: 1, browser_download_url: url });
  r.assets.push(
    asset("lookalike.exe", "https://dl.example.test.evil.example/nightly/lookalike.exe"),
    asset("github.exe", `${GITHUB_FILES}/nightly/github.exe`),
    asset("plain.exe", "http://dl.example.test/nightly/plain.exe"),
    asset("other-tag.exe", `${MIRROR}/launcher%400.2.2/other-tag.exe`),
    asset("named.exe", `${MIRROR}/nightly/renamed.exe`),
    asset("deep.exe", `${MIRROR}/nightly/x/deep.exe`),
    asset("query.exe", `${MIRROR}/nightly/query.exe?x=1`),
    asset("bad%.exe", `${MIRROR}/nightly/bad%.exe`),
    asset("not a url", "not a url"),
    asset("userinfo.exe", "https://user:pass@dl.example.test/nightly/userinfo.exe"),
    asset("user.exe", "https://user@dl.example.test/nightly/user.exe"),
    asset("emptyquery.exe", `${MIRROR}/nightly/emptyquery.exe?`),
    asset("emptyhash.exe", `${MIRROR}/nightly/emptyhash.exe#`),
  );
  const [kept] = mirrorReleases([r, "junk", { id: 4 }], MIRROR) ?? [];
  assert.deepEqual(
    kept.assets.map((a) => a.name),
    ["horizon-launcher-setup.exe"],
  );
  const spaced = { ...release(4, "v 1", MIRROR), assets: [asset("a b.zip", `${MIRROR}/v%201/a%20b.zip`)] };
  assert.equal(mirrorReleases([spaced], MIRROR)?.[0].assets[0].name, "a b.zip");
});

test("mirror releases with a bad date or no usable asset are dropped; none left is null", () => {
  const badDate = { ...release(5, "nightly-a", MIRROR), published_at: "not a date" };
  const noDate = { ...release(6, "nightly-b", MIRROR), published_at: null };
  const noAssets = { ...release(7, "nightly-c", MIRROR), assets: [] };
  const foreignOnly = release(8, "nightly-d", GITHUB_FILES);
  assert.equal(mirrorReleases([badDate, noDate, noAssets, foreignOnly], MIRROR), null);
  const kept = mirrorReleases([badDate, MIRROR_DATA[0]], MIRROR);
  assert.deepEqual(
    kept?.map((r) => r.id),
    [2],
  );
});

// The mirror's planned launchers.json: the team's own launcher build, for Windows and Linux only.
const MIRROR_BUILD = {
  ...withFiles(1, "launcher@0.2.109-mirror.1", MIRROR, [
    "horizon-launcher-setup.exe",
    "horizon-launcher-windows-x64.zip",
    "horizon-launcher-linux-x86_64.tar.gz",
    "SHA256SUMS",
  ]),
  id: 9000000001,
  name: "Horizon launcher 0.2.109-mirror.1",
  published_at: "2026-12-01T12:00:00Z",
  body: "Installs the game from Horizon's mirror.",
};
const SIGNED = withFiles(3, "launcher@0.2.108", MIRROR, [...OLDER_FILES, "horizon-launcher-setup-arm64.exe"]);
const NIGHTLY = withFiles(4, "nightly-2026-11-04", MIRROR, ["horizon-windows.zip"]);

test("the mirror's launchers.json is added: its build for Windows and Linux, 0.2.108 for the other systems", async () => {
  let asked = "";
  const feed = await loadReleaseFeed({
    ...base,
    github: status(404),
    mirror: json([SIGNED, NIGHTLY]),
    launchers: async (url) => ((asked = url), new Response(JSON.stringify([MIRROR_BUILD]))),
    mirrorBase: `${MIRROR}/`,
  });
  assert.equal(asked, `${MIRROR}/launchers.json`);
  assert.equal(feed?.source, "mirror");
  assert.deepEqual(feed?.releases.map((r) => r.tag), ["launcher@0.2.109-mirror.1", "nightly-2026-11-04", "launcher@0.2.108"]);
  const build = downloadBuild(feed);
  assert.equal(build?.version, "0.2.109-mirror.1");
  assert.equal(build?.files.windows?.url, `${MIRROR}/launcher%400.2.109-mirror.1/horizon-launcher-setup.exe`);
  assert.equal(build?.files.windows?.version, "0.2.109-mirror.1");
  assert.equal(build?.files.linux?.version, "0.2.109-mirror.1");
  assert.equal(build?.files.macos?.version, "0.2.108");
  assert.equal(build?.files["windows-arm64"]?.url, `${MIRROR}/launcher%400.2.108/horizon-launcher-setup-arm64.exe`);
});

test("a missing, failing or unusable launchers.json leaves the mirror feed as releases.json alone", async () => {
  const today = await loadReleaseFeed({ ...base, github: status(404), mirror: json([SIGNED]) });
  const offMirror = { ...MIRROR_BUILD, assets: [{ name: "horizon-launcher-setup.exe", size: 1, browser_download_url: "https://elsewhere.test/launcher%400.2.109-mirror.1/horizon-launcher-setup.exe" }] };
  const cases: [string, () => Promise<Response>, number][] = [
    ["404", status(404), 0],
    ["503", status(503), 1],
    ["thrown", async () => Promise.reject(new Error("timeout")), 1],
    ["not JSON", async () => new Response("<html>"), 1],
    ["no usable release", json([offMirror]), 1],
    ["over the byte cap", async () => new Response("x".repeat(MIRROR_MAX_BYTES + 1)), 1],
  ];
  for (const [name, launchers, logged] of cases) {
    const lines: unknown[][] = [];
    const feed = await loadReleaseFeed({ ...base, github: status(404), mirror: json([SIGNED]), launchers, log: (...args) => lines.push(args) });
    assert.deepEqual(feed, today, name);
    assert.equal(lines.length - 1, logged, name); // GitHub's own failure is always logged once
  }
  // launchers.json alone never makes a mirror feed.
  const degraded = await loadReleaseFeed({ ...base, github: status(404), mirror: status(503), launchers: json([MIRROR_BUILD]) });
  assert.equal(degraded, null);
});

test("launchers.json releases already in releases.json, by id or by tag, or listed twice, are dropped", async () => {
  const listed = { ...withFiles(6, "launcher@0.2.107", MIRROR, ["horizon-launcher-setup.exe"]), id: 9000000006, published_at: "2026-11-02T12:00:00Z" };
  const sameId = { ...MIRROR_BUILD, id: listed.id };
  const sameTag = { ...withFiles(5, SIGNED.tag_name, MIRROR, ["horizon-launcher-setup.exe"]), id: 9000000005, published_at: "2026-12-03T12:00:00Z" };
  const feed = await loadReleaseFeed({
    ...base,
    github: status(404),
    mirror: json([SIGNED, listed]),
    launchers: json([sameId, sameTag, MIRROR_BUILD, { ...MIRROR_BUILD }]),
  });
  assert.deepEqual(feed?.releases.map((r) => [r.id, r.tag]), [
    [9000000001, "launcher@0.2.109-mirror.1"],
    [3, "launcher@0.2.108"],
    [9000000006, "launcher@0.2.107"],
  ]);
  assert.equal(feed?.releases[1].assets.length, 4);
});

const mirrorBuild = (n: number, fields: Record<string, unknown> = {}) => {
  const tag = `launcher@0.2.109-mirror.${n}`;
  return { ...withFiles(1, tag, MIRROR, ["horizon-launcher-setup.exe"]), id: 9000000000 + n, published_at: `2026-11-2${n}T12:00:00Z`, ...fields };
};
const withLaunchers = (data: unknown[], releases: unknown[] = [SIGNED]) =>
  loadReleaseFeed({ ...base, github: status(404), mirror: json(releases), launchers: json(data) });

test("launchers.json adds launcher builds only: its game and nightly entries are dropped", async () => {
  const game = { ...mirrorBuild(2), tag_name: "v0.9.0", assets: [{ name: "horizon.zip", size: 1, browser_download_url: `${MIRROR}/v0.9.0/horizon.zip` }] };
  const nightly = { ...mirrorBuild(3), tag_name: "nightly-x", prerelease: true, assets: [{ name: "horizon.zip", size: 1, browser_download_url: `${MIRROR}/nightly-x/horizon.zip` }] };
  const feed = await withLaunchers([game, nightly, mirrorBuild(1)]);
  assert.deepEqual(feed?.releases.map((r) => r.tag), ["launcher@0.2.109-mirror.1", "launcher@0.2.108"]);
});

test("a full releases.json keeps all its releases, with the launcher build added on top", async () => {
  const full = Array.from({ length: RELEASE_LIMIT }, (_, i) => ({
    ...withFiles(i + 1, `nightly-${i + 1}`, MIRROR, ["horizon.zip"]),
    published_at: new Date(Date.UTC(2026, 10, 1, i)).toISOString(),
  }));
  const feed = await withLaunchers([mirrorBuild(1)], full);
  assert.equal(feed?.releases.length, RELEASE_LIMIT + 1);
  assert.equal(feed?.releases[0].tag, "launcher@0.2.109-mirror.1");
  assert.deepEqual(new Set(feed?.releases.slice(1).map((r) => r.id)), new Set(full.map((r) => r.id)));
});

test("launchers.json builds dated more than five minutes ahead, or with an id below the reserved range, are dropped", async () => {
  const ahead = mirrorBuild(2, { published_at: new Date(Date.now() + 3_600_000).toISOString() });
  const soon = mirrorBuild(3, { published_at: new Date(Date.now() + 2 * 60_000).toISOString() });
  const lowId = mirrorBuild(4, { id: MIRROR_LAUNCHER_MIN_ID - 1 });
  const githubId = mirrorBuild(5, { id: 460_000_000 });
  const feed = await withLaunchers([ahead, soon, lowId, githubId, mirrorBuild(1)]);
  assert.deepEqual(feed?.releases.map((r) => r.tag), ["launcher@0.2.109-mirror.3", "launcher@0.2.109-mirror.1", "launcher@0.2.108"]);
});

test("at most the newest few launchers.json builds are kept", async () => {
  const builds = [1, 2, 3, 4, 5, 6, 7].map((n) => mirrorBuild(n));
  const feed = await withLaunchers(builds);
  const added = feed?.releases.filter((r) => r.id >= MIRROR_LAUNCHER_MIN_ID).map((r) => r.id);
  assert.equal(MIRROR_LAUNCHERS_MAX, 5);
  assert.deepEqual(added, [9000000007, 9000000006, 9000000005, 9000000004, 9000000003]);
});

test("launchers.json is read past Next's fetch cache, with its own timeout", () => {
  const init = launchersInit();
  assert.equal(init.cache, "no-store");
  assert.ok(init.signal instanceof AbortSignal);
  assert.equal(init.signal.aborted, false);
});

test("GitHub mode never reads launchers.json", async () => {
  let read = false;
  const feed = await loadReleaseFeed({
    ...base,
    github: json(GITHUB_DATA),
    mirror: json(MIRROR_DATA),
    launchers: async () => ((read = true), new Response(JSON.stringify([MIRROR_BUILD]))),
  });
  assert.equal(feed?.source, "github");
  assert.equal(read, false);
});

test("launchers.json builds stay out of the hub's journal: no slot taken, no merged pull request hidden", () => {
  const roadmap: Roadmap = { overview: { today_plain: "", today_dev: "", help_plain: "", help_dev: "" }, statuses: [], areas: [], items: [] };
  const entry = (id: number, tag: string, published: string, notes: string) => ({
    id,
    tag,
    title: tag,
    kind: tag.startsWith("launcher@") ? ("launcher" as const) : ("horizon" as const),
    published,
    url: mirrorReleaseUrl(id),
    notes,
    notesHtml: "",
    assets: [],
  });
  const real = Array.from({ length: RELEASE_LIMIT }, (_, i) =>
    entry(i + 1, `v0.${i + 1}.0`, new Date(Date.UTC(2026, 10, 1, i)).toISOString(), "## New\n- A change (#7)"),
  );
  const builds = [1, 2, 3, 4, 5].map((n) =>
    entry(MIRROR_LAUNCHER_MIN_ID + n, `launcher@0.2.109-mirror.${n}`, `2026-11-2${n}T12:00:00Z`, "## Fixed\n- The mirror install (#123)"),
  );
  const merged = { n: 123, title: "Install from the mirror", kind: "pr" as const, state: "merged" as const, draft: false, user: "u", labels: [], assigned: false, fixes: [], at: "2026-11-30T00:00:00Z", url: "" };
  const alone = journalFrom(real, [merged], roadmap);
  assert.ok(alone.some((e) => e.id === "next-release" && e.changes.some((c) => c.refs.some((r) => r.n === 123))));
  assert.deepEqual(journalFrom([...builds, ...real], [merged], roadmap), alone);
});
