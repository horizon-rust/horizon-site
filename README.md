# Horizon's website

Live at **https://playhorizon.dev**. The game, the launcher and their developer docs are in
[horizon-rust/horizon](https://github.com/horizon-rust/horizon); this repository is only the site.

The site is a Next.js 16 app (App Router with Cache Components, React 19, Tailwind CSS 4), designed and developed by
Anthony S of [DezerX](https://dezerx.com).

## Working on it

You need Node 22 or newer.

```sh
git clone https://github.com/horizon-rust/horizon-site && cd horizon-site
npm ci
npm run dev                      # http://localhost:3000
npm run build && npm start       # the production build, as the host runs it
npm run lint
node scripts/site-routes-test.mjs http://localhost:3000  # against the running production build
```

- **A merge doesn't go live by itself.** Since 30 November the site runs on Horizon's VPS, published by a Cloudflare
  Tunnel, and someone deploys `main` from their own clone (see Deploy in `CLAUDE.md`):
  `git fetch origin && git archive origin/main | ssh horizon@<vps> deploy-site YourName`. The VPS builds it, restarts
  the site and checks it; if the build or the check fails, the previous version stays online. For anything bigger
  than a typo, push a branch and open a pull request first.

## Layout

```
app/                    /, /download, /mods, /mods/<id>, /mods/submit, /mods/mine, /mods/creators,
                        /mods/creators/<login>, /mods/policy, /releases, /benchmarks, /stats, /docs, /docs/<page>, /privacy, /apply, /market, /people and /appeal
app/(en)/staff/         /staff/sign-in, /staff/setup, /staff/help, /staff/team and /staff/mod
app/api/                the registry and players proxies, release view counts, the server builds as plain JSON
                        (/api/server-builds, for hosting panels), and an account's registry
                        submissions (/api/mod-submissions, read from horizon-mods' pull requests for /mods/mine)
app/staff/api/          the staff dashboards' proxy to Kira's service
app/sitemap.ts, robots.ts, manifest.ts, opengraph-image.tsx, llms.txt/, og/docs/
                        search and sharing: sitemap, robots, share cards, the summary for AI search
app/perf/, lib/perf/     /perf: the performance capture viewer (its own root layout; strings in messages/perf/)
vendor/perf/            the pinned reader bundle's provenance and checksums
components/             every section, page part and data loader
components/site.ts      the canonical address (SITE_URL), titles, descriptions and pageMetadata()
content/docs/           the player docs (*.md) and their navigation (nav.json)
content/benchmarks/     our benchmark runs
public/                 images, icons and /benchmarks.json
Dockerfile              a self-contained image of the production build (the host builds without it)
```

The `/docs/api/*` pages come from `docs/api/` in the game's repository, read from GitHub.

The home page credits contributors. The [contributing guide](/content/docs/contributing.md) explains how to
claim an issue. The bug report form lives at `/docs/troubleshooting#report`.

Staff use `/staff/mod#cases` for Kira's numbered moderation cases and appeals. Players banned from Discord
or the official SMP can use `/appeal` with Kira's DM link or Discord sign-in. Both use the same `/staff/api`
proxy. Keep the old `/hub/*` staff aliases as rewrites. Some browsers cached permanent redirects from
`/staff/*` to those addresses, so redirecting back would loop. Setup and appeal links carry tokens in the
fragment, which the browser removes after reading it.

## The performance viewer

`/perf` opens `.hzperf` captures recorded by the game's `/profiler`, `horizon-ctl profile` or a server's `profile`
command. The file is read in the browser by the game's capture reader, built to WebAssembly: pick a file, paste or
drop one. Compare takes a second capture the same ways. The game's **[Open]** (and `horizon-perf open`) serves the
file once on 127.0.0.1 behind a random token and opens `/perf#local=http://127.0.0.1:<port>/<token>`: the viewer
checks the address has exactly that form, drops the fragment, fetches the file once and opens it like a dropped one.
Only `/perf`'s CSP allows `connect-src` to `http://127.0.0.1:*` and `http://localhost:*`. The Ticks, Spans, Functions, GPU, Memory, Network and World
tabs read the same capture.

The reader is not built here. `public/perf/horizon_perf.wasm` and its wrapper `lib/perf/generated/horizon_perf.js`
are checked in with the fonts and icon, so a build needs only Node. `vendor/perf/manifest.json` records the game
revision they were built from and each file's checksum; `vendor/perf/source.patch` holds any reader change that was
not committed when the bundle was imported. `npm run perf:check` verifies the bundle and runs before `dev` and
`build`. To update it, check out the game revision, then:

```sh
cargo xtask perf-wasm                                   # in the game repository
npm run perf:import -- /path/to/horizon /path/to/perf-wasm-output
npm test && npm run typecheck && npm run lint && npm run build
```

Import the wasm and its wrapper together. `npm test` runs the viewer's unit tests (`lib/perf/**/*.test.ts`) and the
site's (`components/*.test.ts`).

### Sharing a capture

**Share** shows what a capture can contain and asks before uploading; it is the only upload, and a link opens at
`/perf/c/<id>`. The upload API keeps the original bytes in an S3-compatible bucket and its metadata in SQLite
(`node:sqlite`); both need persistent storage, backed up together.

| Method | Path | Result |
| --- | --- | --- |
| POST | `/api/perf/captures` | Validates the raw bytes, stores them unchanged; returns an id, a temporary link and a delete token |
| GET | `/api/perf/captures/<id>` | The original bytes, cached as immutable |
| GET | `/api/perf/captures/<id>/meta` | Size, creation, expiry, share state and a summary from the reader |
| POST | `/api/perf/captures/<id>/share` | Keeps it for `PERF_SHARED_DAYS`; needs `Authorization: Bearer <delete_token>` |
| DELETE | `/api/perf/captures/<id>` | Deletes it; needs the same token |
| POST | `/api/perf/sweep` | Removes expired or abandoned uploads; needs `Authorization: Bearer $PERF_SWEEP_TOKEN` |

An upload is validated by the same bundled reader in a worker, with a timeout and bounded inflation, at most two at a
time. Unshared uploads expire after an hour; sharing keeps one for 30 days from the first share. Expired links stop
answering at once; each new upload frees their bytes, and so does the sweep endpoint. New uploads stop at 90% of
`PERF_STORAGE_BYTES`, and shared captures are never evicted early. Replies: 415 not a capture, 422 a newer format,
413 too large, 403 wrong token, 507 storage full, 429 too many uploads. JSON replies are `no-store`.

| Variable | Default or requirement |
| --- | --- |
| `PERF_DIRECTORY` | A folder for the captures; with it no `PERF_S3_*` is needed (production uses this) |
| `PERF_S3_ENDPOINT`, `PERF_S3_BUCKET` | Required without `PERF_DIRECTORY` |
| `PERF_S3_ACCESS_KEY`, `PERF_S3_SECRET_KEY` | Required without `PERF_DIRECTORY` |
| `PERF_S3_REGION` | `us-east-1` |
| `PERF_PUBLIC_URL` | The public origin for share links; falls back to `SITE_URL` |
| `PERF_DATABASE` | `.data/perf.sqlite` |
| `PERF_MAX_BYTES` | `67108864` (64 MiB per capture) |
| `PERF_STORAGE_BYTES` | `1073741824` (1 GiB of captures in all) |
| `PERF_SHARED_DAYS` | `30` |
| `PERF_HOURLY_UPLOADS` | `20` uploads per address an hour |
| `PERF_TRUST_PROXY` | `false`; `true` only behind a proxy that sets `X-Forwarded-For` (its last entry is the client) |
| `PERF_SWEEP_TOKEN` | Required by `/api/perf/sweep` |

Without `PERF_DIRECTORY` or the `PERF_S3_*` variables the viewer still opens local files; only the API answers 503.
`npm run test:api` runs the built standalone server (`.next/standalone`, with `public/` and `.next/static` copied in)
against the S3 endpoint in those variables: it uploads, reads, shares, deletes and rejects bad captures.

### Timing lows

The summary shows 1% and 0.1% lows for frames and ticks, and the mean of each slow tail. A low is 1000 divided by the
mean duration of the slowest `ceil(count × fraction)` frames or ticks; tick lows are work-based TPS capped at 20. The
count and the rounding are shown so a short capture is not read as a large sample. Captures from before the recorder
kept every duration (`SpanSummary.timing`) show the lows as unavailable: the viewer never estimates them.

## Where the data comes from

- **GitHub's API**: releases. Cached for about 15 minutes.
  `GITHUB_TOKEN` lifts the rate limit.
- **The download mirror**: when GitHub doesn't answer, or the newest launcher file doesn't download for a visitor (an
  unauthenticated `HEAD`), the releases come from `releases.json` on Horizon's mirror (`RELEASE_MIRROR_URL`), the same
  signed files in GitHub's `<tag>/<file>` layout. Only `<mirror>/<tag>/<file>` links are kept, notes are shown as text,
  the answer is cached for minutes, and `/download` and the hero say the files come from the mirror.
  `launchers.json`: launcher builds the site offers but launchers don't read (builds without GitHub's release signature).
- **Contributors**: the `contributors-data` workflow runs `scripts/contributors-data.mjs` every six hours and keeps
  `contributors.json` on this repository's orphan branch `contributors-data`, with `prs.json`, the per-pull-request
  cache that lets each run read only what changed. A person counts once for each merged pull request they authored or
  co-authored (the merge commit's and the branch's commits' authors and `Co-authored-by` trailers; commits with two
  parents earn nothing, and a commit counts only in the first merged pull request that contains it) and once for each pull request of someone else they reviewed, in horizon-rust/horizon and in
  the mod fork (arismoko/horizon) before the mod API merge at 2026-11-16T01:32:48Z. Bots and the agent accounts the
  script names are left out. The site reads the public raw file, with the contents API as a fallback. If both reads
  fail, it keeps the last good list, or uses `data/contributors-snapshot.json` on a cold start.
- **Fresh within a minute**: every GitHub loader carries a cache tag (`components/github-fresh.ts`: the game's main,
  its releases, horizon-mods' main). Kira gets GitHub's organization webhook and calls
  `POST /api/revalidate` (`Authorization: Bearer $REVALIDATE_SECRET`, body `{"tags": [...]}`) for what changed; the
  tagged data expires at once and Kira loads the main pages again. Files of a main branch are read at its current
  commit (`rawMainUrl`), because raw.githubusercontent.com keeps a branch's files for five minutes. Without the call,
  each loader's own `cacheLife` applies, as before.
- **Through Kira**: `components/github-api.ts` sends the REST reads to `GITHUB_PROXY_URL` (Kira's allowlisted proxy),
  so revalidating on every change doesn't run into the 60 requests an hour this host gets without a token.
- **The game's `main`**: `docs/api/*.md`.
- **Staff roles**: `/people` reads Kira's public `/staff.json` every ten minutes, including group leads and confirmed GitHub accounts.
- **The mod registry**: the index at horizon-rust.github.io/horizon-mods, ratings and submissions through
  `REGISTRY_UPSTREAM`. When Pages doesn't answer, the index comes from the copy on Horizon's mirror
  (`modsMirror()` in `components/mods-logic.ts`: `dl.playhorizon.dev/mods/pages/` and `mods/releases/<tag>/<file>`).
  Only the registry's own icon, screenshot and file links are mapped onto it, others are dropped; descriptions are
  shown as text, the answer is cached for minutes, and `/mods` says the list is the mirror's copy.
- **Downloads by day**: the index only has each project's total so far. While the server runs, `instrumentation.ts` reads
  the index every hour and keeps the day's totals in `mod-downloads.sqlite`, beside the release views
  (`components/mod-downloads.ts`); `/mods/creators/<login>` draws them. The charts start the day this first runs.
- **The official server's market**: `/market` reads Kira's `/smp/market.json` (the page the SMP mod writes on the server, read by Kira once a minute) through `/api/market`.
- **Telemetry**: the Players page reads `telemetry.playhorizon.dev` (or `TELEMETRY_URL`) through this site's server.
- **Cosmetics**: `/shop` (the founder set, free to claim in the launcher) reads `cosmetics.playhorizon.dev`'s
  `/v1/catalogue` and the items' files through this site's server, cached for a minute. The page, its nav entry and its
  sitemap line exist only while the service says the claim window is open; otherwise `/shop` is a 404. Nobody signs in
  on the site.

## Environment

The host's variables (one environment file kept in 1Password, Agents `Horizon host env site`, written to the host by
`horizon-secrets site`; the non-secret ones are in the host's NixOS config):

| Variable | What it does |
| --- | --- |
| `GITHUB_TOKEN` | Lifts GitHub's rate limit at build and at run time |
| `REVALIDATE_SECRET` | The bearer token Kira sends to `POST /api/revalidate` (1Password `Site revalidate secret`; the same value is Kira's `KIRA_SITE_REVALIDATE_SECRET`). Without it the route answers 404 |
| `GITHUB_PROXY_URL` | `https://mcp.playhorizon.dev/github/proxy`: GitHub's REST API read through Kira (its GitHub App and ETag cache, with `REVALIDATE_SECRET` as the bearer), since this service has no GitHub token; when Kira doesn't answer, reads go to api.github.com directly |
| `REGISTRY_UPSTREAM` | The registry's submission service; `/api/mods/*` is proxied to it |
| `STAFF_UPSTREAM`, `STAFF_PROXY_KEY` | Kira's staff service and the key both sides hold; `/staff/api/*` is proxied to it |
| `RELEASE_VIEWS_SALT` | Salt for the hashed release views. Without it the server keeps one in `.data/` |
| `RELEASE_MIRROR_URL` | Optional, defaults to `https://dl.playhorizon.dev`: the download mirror read when GitHub's releases or files don't answer |
| `TELEMETRY_URL` | Optional, defaults to `https://telemetry.playhorizon.dev` |
| `KIRA_URL` | Optional, Kira's address for `/people` and `/api/market`; defaults to `https://mcp.playhorizon.dev` (the host sets `http://127.0.0.1:8184`) |
| `SITE_URL` | Optional, defaults to `https://playhorizon.dev`; used for canonical links, the sitemap and share cards |
| `COSMETICS_UPSTREAM` | Optional, defaults to `https://cosmetics.playhorizon.dev`: the cosmetics service `/shop` reads (server side only). Point it at a local stand-in for development and tests only, never on production |
| `SHOP_PREVIEW` | `1` shows `/shop` with a sample seven-day claim window (from the start of the current hour) while the service's window is closed, for previews. Never set it on production (it is ignored where `SITE_ENV` is `production`, as on the host) |
| `SITE_ENV` | `production` on the host: turns off the shop's preview switches |

Release view counts, `mod-downloads.sqlite` and `perf.sqlite` live in `.data/` (on the host `/var/lib/horizon/site/`, kept across deploys and
copied nightly to the Mac mini).

## Rules the site keeps

- The disclaimer, "Not an official Minecraft product. Not approved by or associated with
  Mojang or Microsoft.", is under the headline, in the phone menu, the footer and the 404 page.
- No Minecraft logo or wordmark; "Minecraft" appears only descriptively ("for Minecraft:
  Java Edition 26.4.1"). No game files are offered or linked.
- Describe what the tests compare without scoring subsystems or estimating coverage.
- No analytics or trackers. Staff and registry sign-in use session cookies.
- Motion stops under `prefers-reduced-motion`; nothing hijacks the scroll.

## Licences

Every asset is listed in [LEGAL.md](LEGAL.md).
