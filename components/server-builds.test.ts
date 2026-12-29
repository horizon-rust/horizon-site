import assert from "node:assert/strict";
import { test } from "node:test";
import { serverBuilds } from "./server-builds.ts";

const envelope = (list: unknown) => ({ payload: Buffer.from(JSON.stringify(list)).toString("base64"), signatures: [] });
const server = { name: "horizon-server-linux-x86_64.tar.gz", size: 7, sha256: "ab" };

test("the server builds come out of the signed list, without the other releases", () => {
  const builds = serverBuilds(
    envelope({
      bases: ["https://dl.example/{tag}/{file}"],
      tags: [
        { tag: "launcher@1.0.0", title: "Horizon launcher 1.0.0 · new", files: [server] },
        { tag: "nightly-2026-12-29-fbf1ec3", minecraft: "26.4.1", files: [{ name: "other.zip", size: 1, sha256: "cd" }, server] },
        { tag: "nightly-2026-12-27-32847fd", minecraft: "26.4.1", files: [] },
      ],
    }),
  );
  assert.deepEqual(builds, [
    {
      build: 2,
      version: "nightly-2026-12-29-fbf1ec3",
      minecraft: "26.4.1",
      date: "2026-12-29",
      platform: "linux-x86_64",
      url: "https://dl.example/nightly-2026-12-29-fbf1ec3/horizon-server-linux-x86_64.tar.gz",
      size: 7,
      sha256: "ab",
    },
  ]);
  assert.equal(serverBuilds({ payload: "not base64!" }), null);
});

test("a build with a dated release on GitHub of the same commit links there", () => {
  const url = "https://github.com/horizon-rust/horizon/releases/download/nightly-2026-12-27/horizon-server-linux-x86_64.tar.gz";
  const sha = "a".repeat(64);
  const list = envelope({
    bases: ["https://dl.example/{tag}/{file}"],
    tags: [
      { tag: "nightly-2026-12-27-32847fd", minecraft: "26.4.1", files: [server] },
      { tag: "nightly-2026-12-27-050b304", minecraft: "26.4.1", files: [] },
    ],
  });
  const builds = serverBuilds(list, [
    { tag_name: "nightly-2026-12-27", name: "Nightly 2026-12-27 · 32847fd", assets: [{ ...server, digest: `sha256:${sha}`, browser_download_url: url }] },
  ]);
  assert.deepEqual(builds?.map((b) => [b.build, b.version, b.url, b.sha256]), [[2, "nightly-2026-12-27-32847fd", url, sha]]);
});

test("the newest build links to GitHub's rolling nightly release", () => {
  const url = "https://github.com/horizon-rust/horizon/releases/download/nightly/horizon-server-linux-x86_64.tar.gz";
  const list = envelope({
    bases: ["https://dl.example/{tag}/{file}"],
    tags: [{ tag: "nightly-2026-12-29-fbf1ec3", minecraft: "26.4.1", files: [server] }],
  });
  const builds = serverBuilds(list, [
    { tag_name: "nightly", name: "Nightly 2026-12-29 · fbf1ec3", assets: [{ ...server, digest: `sha256:${"a".repeat(64)}`, browser_download_url: url }] },
  ]);
  assert.equal(builds?.[0].url, url);
});

test("a build GitHub only keeps in its commit's SDK release links there", () => {
  const url = "https://github.com/horizon-rust/horizon/releases/download/sdk-f1bb66f353/game-bb09-horizon-server-linux-x86_64.tar.gz";
  const list = envelope({
    bases: ["https://dl.example/{tag}/{file}"],
    tags: [{ tag: "nightly-2026-11-22-f1bb66f", minecraft: "26.3", files: [server] }],
  });
  const builds = serverBuilds(list, [
    { tag_name: "sdk-f1bb66f353", name: null, assets: [{ ...server, name: `game-bb09-${server.name}`, digest: `sha256:${"a".repeat(64)}`, browser_download_url: url }] },
  ]);
  assert.equal(builds?.[0].url, url);
});
