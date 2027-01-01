import assert from "node:assert/strict";
import { test } from "node:test";
import { daysSinceFirst, everyDay, perDay, rankCreators } from "./creators.ts";
import { openDownloads, readDownloads, recordDownloads } from "./mod-downloads.ts";
import type { ModProject } from "./mods-logic.ts";

const project = (id: string, owners: string[], downloads?: number, more: Partial<ModProject> = {}): ModProject => ({
  id,
  kind: "mod",
  name: id,
  owners,
  license: "MIT",
  versions: [{ version: "1", game: "26.4.1", file: { name: `${id}.hmod`, url: "", size: 1, sha256: "" } }],
  downloads,
  ...more,
});

test("creators are ranked by all their projects, whatever the case of their login, and equal totals share a rank", () => {
  const ranked = rankCreators([
    project("a", ["Ana"], 10),
    project("b", ["ana"], 5),
    project("c", ["Bo", "Cy"], 12),
    project("d", ["Di"]),
  ]);
  assert.deepEqual(
    ranked.map((c) => [c.rank, c.login, c.downloads, c.mods.map((m) => m.id)]),
    [
      [1, "Ana", 15, ["a", "b"]],
      [2, "Bo", 12, ["c"]],
      [2, "Cy", 12, ["c"]],
      [4, "Di", 0, ["d"]],
    ],
  );
});

test("the stars of a repository several projects share count once", () => {
  const source = "https://github.com/ana/mods";
  const [ana] = rankCreators([
    project("a", ["Ana"], 1, { source, stars: 7 }),
    project("b", ["Ana"], 1, { source: `${source}/tree/main/b`, stars: 7 }),
    project("c", ["Ana"], 1, { source: "https://github.com/ana/other", stars: 2 }),
  ]);
  assert.equal(ana.stars, 9);
});

test("a day the counter missed shares what came in around it, and a project listed later starts at 0", () => {
  const { days, totals } = everyDay(
    [
      { id: "a", day: "2026-12-30", total: 100 },
      { id: "a", day: "2027-01-02", total: 130 },
      { id: "b", day: "2027-01-01", total: 4 },
    ],
    "2026-12-30",
    "2027-01-02",
  );
  assert.equal(days, 4);
  assert.deepEqual(totals, { a: [100, 110, 120, 130], b: [0, 0, 4, 4] });
  assert.deepEqual(perDay(totals.a), [10, 10, 10]);
});

test("a total that falls when a release is deleted is no download", () => {
  assert.deepEqual(perDay([50, 60, 20, 25]), [10, 0, 5]);
});

test("everything shown starts with the first download", () => {
  assert.equal(daysSinceFirst([0, 0, 0, 4, 4, 9]), 3);
  assert.equal(daysSinceFirst([7, 8]), 2);
  assert.equal(daysSinceFirst([0, 0]), 2);
});

test("the counter keeps a day's last totals under the day the index was made", () => {
  const db = openDownloads(":memory:");
  assert.equal(readDownloads(db, ["a"]), null);
  const read = (generated: string | null, downloads: number) => recordDownloads(db, { generated, projects: [project("a", ["Ana"], downloads), project("z", ["Zed"], 9)] });
  read("2026-12-28T09:00:00.000Z", 10);
  read("2026-12-28T23:00:00.000Z", 14);
  read("2026-12-29T01:00:00.000Z", 15);
  read(null, 999);
  assert.deepEqual(readDownloads(db, ["a"]), { from: "2026-12-28", days: 2, totals: { a: [14, 15] } });
});
