// The registry's index has each project's downloads so far, not when they came: the site keeps every project's total
// once a day, for the charts on /mods/creators/<login>. instrumentation.ts starts it.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { everyDay, type Downloads, type Sample } from "./creators.ts";
import { loadModsFeed, modsMirrorInit, type ModsFeed } from "./mods-feed.ts";
import { REGISTRY_PAGES, safeDownloads } from "./mods-logic.ts";

const HOUR_MS = 3_600_000;

export function openDownloads(file: string) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS downloads (id TEXT, day TEXT, total INTEGER NOT NULL, PRIMARY KEY (id, day)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY) WITHOUT ROWID;
  `);
  return db;
}

/** Keeps the feed's totals under the day the index was made, so an old copy never counts as today; the day's last read wins. */
export function recordDownloads(db: DatabaseSync, feed: Pick<ModsFeed, "projects" | "generated">) {
  const day = feed.generated?.slice(0, 10);
  if (!day) return;
  const put = db.prepare("INSERT INTO downloads VALUES (?, ?, ?) ON CONFLICT (id, day) DO UPDATE SET total = excluded.total");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const p of feed.projects) put.run(p.id, day, safeDownloads(p.downloads));
    db.prepare("INSERT OR IGNORE INTO days VALUES (?)").run(day);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/** The projects' totals for every day the site has counted; null before the first. */
export function readDownloads(db: DatabaseSync, ids: string[]): Downloads | null {
  const { first, last } = db.prepare("SELECT min(day) AS first, max(day) AS last FROM days").get() as { first: string | null; last: string | null };
  if (!first || !last) return null;
  const rows = db.prepare("SELECT id, day, total FROM downloads WHERE id IN (SELECT value FROM json_each(?))").all(JSON.stringify(ids));
  return everyDay(rows as Sample[], first, last);
}

let shared: DatabaseSync | null = null;
// Beside the release views, which the host keeps across deploys.
const store = () => (shared ??= openDownloads(join(dirname(process.env.RELEASE_VIEWS_FILE || join(process.cwd(), ".data", "_")), "mod-downloads.sqlite")));

export const downloadsOf = (ids: string[]) => readDownloads(store(), ids);

export function keepCounting() {
  const count = async () => {
    try {
      const feed = await loadModsFeed({
        github: (signal) => fetch(`${REGISTRY_PAGES}index.json`, { cache: "no-store", signal }),
        mirror: (url, signal) => fetch(url, modsMirrorInit(signal)),
      });
      if (feed) recordDownloads(store(), feed);
    } catch (error) {
      console.error("Couldn't keep today's mod downloads:", error);
    }
  };
  void count();
  setInterval(count, HOUR_MS).unref();
}
