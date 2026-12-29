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
