import assert from "node:assert/strict";
import { test } from "node:test";
import {
  codeHostFromProbe,
  codeHostName,
  codeHtml,
  codeUrl,
  firstOk,
  gitlabFolderFiles,
  gitlabMergeRequests,
  kindsOf,
  LAST_GITHUB_HASH_NUMBER,
  LAST_GITHUB_NUMBER,
  MR_BATCH,
  needsLookup,
  NO_KINDS,
  parseRef,
  rawUrl,
  refHref,
  refsIn,
  TREE_PAGES,
} from "./code-host.ts";
import { markdown } from "./docs-markdown.ts";
import { devMarkdown, hubNumbers, inline, journalFrom, prsOf, type HubIssue, type Roadmap } from "./hub-logic.ts";
import type { Release } from "./github-releases.ts";
import { releasePagesOf } from "./release-feed.ts";
import { linkRef, safeLink } from "./staff/api.ts";
import { createRefKinds } from "./staff/ref-kinds.ts";

const GH = "https://github.com/horizon-rust";
const GL = "https://gitlab.com/horizon-rust";

test("the repository probe: GitHub's page means GitHub, its 404 GitLab, anything else no answer", () => {
  assert.equal(codeHostFromProbe(200), "github");
  assert.equal(codeHostFromProbe(301), "github");
  assert.equal(codeHostFromProbe(404), "gitlab");
  for (const status of [null, 403, 429, 500, 503]) assert.equal(codeHostFromProbe(status), null);
});

test("host names", () => {
  assert.equal(codeHostName("github"), "GitHub");
  assert.equal(codeHostName("gitlab"), "GitLab");
});

test("while GitHub shows Horizon, links stay on GitHub", () => {
  for (const url of [`${GH}/horizon`, `${GH}/horizon/blob/main/docs/hosting.md#ports`, `${GH}/horizon/releases`, `${GH}/horizon/issues/new?title=x`]) {
    assert.equal(codeUrl(url, "github"), url);
  }
  const html = `<a href="${GH}/horizon/issues">issues</a>`;
  assert.equal(codeHtml(html, "github"), html);
});

test("repository roots, the organisation and clone URLs", () => {
  assert.equal(codeUrl(`${GH}/horizon`, "gitlab"), `${GL}/horizon`);
  assert.equal(codeUrl(`${GH}/kira`, "gitlab"), `${GL}/kira`);
  assert.equal(codeUrl(GH, "gitlab"), GL);
  assert.equal(codeUrl(`${GH}/horizon.git`, "gitlab"), `${GL}/horizon.git`);
});

test("README anchors stay on the repository page", () => {
  assert.equal(codeUrl(`${GH}/horizon-mods#submit`, "gitlab"), `${GL}/horizon-mods#submit`);
});

test("files and folders keep their path and anchor", () => {
  assert.equal(codeUrl(`${GH}/horizon/blob/main/docs/graphics.md#results`, "gitlab"), `${GL}/horizon/-/blob/main/docs/graphics.md#results`);
  assert.equal(codeUrl(`${GH}/horizon/blob/main/LICENSE`, "gitlab"), `${GL}/horizon/-/blob/main/LICENSE`);
  assert.equal(codeUrl(`${GH}/horizon-mods/tree/main/mods/zoom`, "gitlab"), `${GL}/horizon-mods/-/tree/main/mods/zoom`);
  assert.equal(codeUrl(`${GH}/horizon/edit/main/roadmap/roadmap.toml`, "gitlab"), `${GL}/horizon/-/edit/main/roadmap/roadmap.toml`);
});

test("issues, issue numbers and merge requests", () => {
  assert.equal(codeUrl(`${GH}/horizon/issues`, "gitlab"), `${GL}/horizon/-/issues`);
  assert.equal(codeUrl(`${GH}/horizon/issues/9287`, "gitlab"), `${GL}/horizon/-/issues/9287`);
  assert.equal(codeUrl(`${GH}/horizon/issues?q=is%3Aissue+frozen+rain`, "gitlab"), `${GL}/horizon/-/issues?search=frozen+rain`);
  assert.equal(codeUrl(`${GH}/horizon/issues?q=is%3Aissue`, "gitlab"), `${GL}/horizon/-/issues`);
  assert.equal(codeUrl(`${GH}/horizon/pull/21223`, "gitlab"), `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(codeUrl(`${GH}/horizon/pulls?q=is%3Apr+is%3Amerged`, "gitlab"), `${GL}/horizon/-/merge_requests?state=merged`);
});

test("new issues keep their title and text, and drop what GitLab can't take", () => {
  assert.equal(codeUrl(`${GH}/horizon/issues/new`, "gitlab"), `${GL}/horizon/-/issues/new`);
  assert.equal(
    codeUrl(`${GH}/horizon/issues/new?title=Lava+is+blue&body=Steps%3A+1&labels=bug`, "gitlab"),
    `${GL}/horizon/-/issues/new?issue%5Btitle%5D=Lava+is+blue&issue%5Bdescription%5D=Steps%3A+1`,
  );
});

test("an issue template GitLab doesn't have opens a blank issue", () => {
  assert.equal(codeUrl(`${GH}/horizon-mods/issues/new?template=takedown.yml`, "gitlab"), `${GL}/horizon-mods/-/issues/new`);
  assert.equal(
    codeUrl(`${GH}/horizon-mods/issues/new?template=report.yml&title=zoom`, "gitlab"),
    `${GL}/horizon-mods/-/issues/new?issue%5Btitle%5D=zoom`,
  );
});

test("the game's releases go to /download, workflows to their file", () => {
  assert.equal(codeUrl(`${GH}/horizon/releases`, "gitlab"), "/download");
  assert.equal(codeUrl(`${GH}/horizon/releases?q=launcher&expanded=true`, "gitlab"), "/download");
  assert.equal(codeUrl(`${GH}/horizon/releases/tag/nightly`, "gitlab"), "/download");
  assert.equal(codeUrl(`${GH}/horizon/actions/workflows/release.yml`, "gitlab"), `${GL}/horizon/-/blob/main/.github/workflows/release.yml`);
  assert.equal(codeUrl(`${GH}/horizon/graphs/contributors`, "gitlab"), `${GL}/horizon/-/graphs/main`);
});

test("other links are left alone", () => {
  for (const url of ["https://github.com/ludovic111", "https://github.com/someone/horizon-rust", "https://github.com/horizon-rustacean/x", "/docs/install", "https://docs.github.com/site-policy"]) {
    assert.equal(codeUrl(url, "gitlab"), url);
  }
});

test("rendered HTML: links, escaped queries and commands in text", () => {
  assert.equal(
    codeHtml(`<a href="${GH}/horizon/blob/main/docs/hosting.md#ports">docs/hosting.md</a>`, "gitlab"),
    `<a href="${GL}/horizon/-/blob/main/docs/hosting.md#ports">docs/hosting.md</a>`,
  );
  assert.equal(codeHtml(`<a href="${GH}/horizon/releases?q=launcher&amp;expanded=true">x</a>`, "gitlab"), `<a href="/download">x</a>`);
  assert.equal(
    codeHtml(`<a href="${GH}/horizon/issues/new?title=a&amp;body=b">x</a>`, "gitlab"),
    `<a href="${GL}/horizon/-/issues/new?issue%5Btitle%5D=a&amp;issue%5Bdescription%5D=b">x</a>`,
  );
  assert.equal(codeHtml(`<code>git clone ${GH}/horizon.git</code>`, "gitlab"), `<code>git clone ${GL}/horizon.git</code>`);
  assert.equal(codeHtml(`See ${GH}/horizon.`, "gitlab"), `See ${GL}/horizon.`);
  assert.equal(codeHtml(`<a href="https://github.com/horizon-rustacean/x">x</a>`, "gitlab"), `<a href="https://github.com/horizon-rustacean/x">x</a>`);
});

test("text and code keep release files and paths; only the organisation, repositories and clone URLs change", () => {
  // docs/api/content.md:62 on GitLab: the launcher's check_file accepts a registry file only at GitHub's address.
  const docs = markdown(
    "1. **Where it comes from.** An `https://` address of the index's shape: a registry release\n   (`https://github.com/horizon-rust/horizon-mods/releases/download/...`) or a release asset of the project's own\n   GitHub repository. Anything else is refused.\n",
  );
  assert.match(docs, /<code>https:\/\/github\.com\/horizon-rust\/horizon-mods\/releases\/download\/\.\.\.<\/code>/);
  assert.equal(codeHtml(docs, "gitlab"), docs);
  const file = `${GH}/horizon-mods/releases/download/zoom-1.0/zoom.zip`;
  assert.equal(codeHtml(`Download ${file} or <code>${file}</code>`, "gitlab"), `Download ${file} or <code>${file}</code>`);
  assert.equal(codeHtml(`<a href="${file}">${file}</a>`, "gitlab"), `<a href="${file}">${file}</a>`);
  assert.equal(codeHtml(`See ${GH}/horizon/blob/main/README.md for more.`, "gitlab"), `See ${GH}/horizon/blob/main/README.md for more.`);
  assert.equal(codeHtml(`See ${GH}/horizon-sdk, ${GH} and ${GH}/horizon/.`, "gitlab"), `See ${GL}/horizon-sdk, ${GL} and ${GL}/horizon.`);
});

test("an autolink's text follows its href, except inside code", () => {
  const url = `${GH}/horizon/issues/9287`;
  assert.equal(codeHtml(`<a href="${url}">${url}</a>`, "gitlab"), `<a href="${GL}/horizon/-/issues/9287">${GL}/horizon/-/issues/9287</a>`);
  assert.equal(codeHtml(`<a href="${url}">the issue</a>`, "gitlab"), `<a href="${GL}/horizon/-/issues/9287">the issue</a>`);
  assert.equal(codeHtml(`<a href="${url}"><code>${url}</code></a>`, "gitlab"), `<a href="${GL}/horizon/-/issues/9287"><code>${url}</code></a>`);
  const query = `${GH}/horizon/issues?q=is%3Aissue+lava&amp;x=1`;
  assert.equal(codeHtml(`<p><a href="${query}">${query}</a></p>`, "gitlab"), `<p><a href="${GL}/horizon/-/issues?search=lava">${GL}/horizon/-/issues?search=lava</a></p>`);
});

test("escaped quotes and brackets end a URL in HTML", () => {
  const toml = markdown('```toml\nhorizon-sdk = { git = "https://github.com/horizon-rust/horizon-sdk" }\n```\n');
  assert.match(codeHtml(toml, "gitlab"), /git = &quot;https:\/\/gitlab\.com\/horizon-rust\/horizon-sdk&quot; \}/);
  assert.equal(codeHtml(`it&#39;s ${GH}/horizon&#39;s`, "gitlab"), `it&#39;s ${GL}/horizon&#39;s`);
  assert.equal(codeHtml(`&lt;${GH}/horizon-sdk&gt;`, "gitlab"), `&lt;${GL}/horizon-sdk&gt;`);
  assert.equal(codeHtml(`&lt;${GH}/horizon/blob/main/a.md&gt;`, "gitlab"), `&lt;${GH}/horizon/blob/main/a.md&gt;`);
  assert.equal(codeHtml(`(${GH}/horizon)`, "gitlab"), `(${GL}/horizon)`);
});

test("shapes GitLab has no page for come back unchanged, never as the organisation", () => {
  for (const url of [
    `${GH}/horizon/labels`,
    `${GH}/horizon/labels/bug`,
    `${GH}/horizon/milestones`,
    `${GH}/horizon/milestone/3`,
    `${GH}/horizon/discussions/12`,
    `${GH}/horizon/wiki`,
    `${GH}/horizon/actions/workflows/release.yml/badge.svg`,
    `${GH}/horizon/actions/runs/123`,
    `${GH}/horizon/releases/download/nightly/horizon.zip`,
    `${GH}/horizon/releases/latest/download/horizon.zip`,
    `${GH}/horizon-mods/releases/download/zoom-1.0/zoom.zip`,
    `${GH}/horizon/issues/12/timeline`,
    `${GH}/horizon/pull/12/checks`,
    `${GH}/horizon/blob`,
    `${GH}/horizon/graphs/traffic`,
    `${GH}/%7Eorg`,
  ]) {
    assert.equal(codeUrl(url, "gitlab"), url, url);
  }
  assert.equal(codeUrl(`${GH}/`, "gitlab"), GL);
  assert.equal(codeUrl(`${GH}?tab=repositories`, "gitlab"), GL);
});

test("blame, tags, archives, merge request diffs, line ranges and label searches", () => {
  assert.equal(codeUrl(`${GH}/horizon/blame/main/README.md#L3`, "gitlab"), `${GL}/horizon/-/blame/main/README.md#L3`);
  assert.equal(codeUrl(`${GH}/horizon/tags`, "gitlab"), `${GL}/horizon/-/tags`);
  assert.equal(codeUrl(`${GH}/horizon-sdk/archive/refs/heads/main.zip`, "gitlab"), `${GL}/horizon-sdk/-/archive/main/horizon-sdk-main.zip`);
  assert.equal(codeUrl(`${GH}/horizon-sdk/archive/v0.2.0.tar.gz`, "gitlab"), `${GL}/horizon-sdk/-/archive/v0.2.0/horizon-sdk-v0.2.0.tar.gz`);
  assert.equal(codeUrl(`${GH}/horizon/pull/21223/files`, "gitlab"), `${GL}/horizon/-/merge_requests/21223/diffs`);
  assert.equal(codeUrl(`${GH}/horizon/pull/21223/commits`, "gitlab"), `${GL}/horizon/-/merge_requests/21223/commits`);
  assert.equal(codeUrl(`${GH}/horizon/blob/main/src/lib.rs#L10-L20`, "gitlab"), `${GL}/horizon/-/blob/main/src/lib.rs#L10-20`);
  assert.equal(codeUrl(`${GH}/horizon/issues?q=label:"good first issue"`, "gitlab"), `${GL}/horizon/-/issues?label_name[]=good%20first%20issue`);
  assert.equal(codeUrl(`${GH}/horizon/issues?q=is%3Aopen+label%3Abug+lava`, "gitlab"), `${GL}/horizon/-/issues?search=lava&label_name[]=bug`);
  assert.equal(codeUrl(`${GH}/horizon-mods/releases/tag/zoom-1.0`, "gitlab"), `${GL}/horizon-mods/-/releases/zoom-1.0`);
});

test("query strings, fragments, trailing slashes and raw files", () => {
  assert.equal(codeUrl(`${GH}/horizon/`, "gitlab"), `${GL}/horizon`);
  assert.equal(codeUrl(`${GH}/horizon/?tab=readme-ov-file#install`, "gitlab"), `${GL}/horizon#install`);
  assert.equal(codeUrl(`${GH}/horizon/tree/main/docs/`, "gitlab"), `${GL}/horizon/-/tree/main/docs`);
  assert.equal(codeUrl(`${GH}/horizon/blob/main/a.md?plain=1#L5`, "gitlab"), `${GL}/horizon/-/blob/main/a.md#L5`);
  assert.equal(codeUrl(`${GH}/horizon/issues/12#issuecomment-1`, "gitlab"), `${GL}/horizon/-/issues/12#issuecomment-1`);
  assert.equal(codeUrl(`${GH}/horizon/issues/`, "gitlab"), `${GL}/horizon/-/issues`);
  assert.equal(codeUrl("https://raw.githubusercontent.com/horizon-rust/horizon/main/roadmap/roadmap.json", "gitlab"), `${GL}/horizon/-/raw/main/roadmap/roadmap.json`);
  assert.equal(codeUrl("https://raw.githubusercontent.com/horizon-rust/horizon-mods/refs/heads/main/MOD-POLICY.md", "gitlab"), `${GL}/horizon-mods/-/raw/main/MOD-POLICY.md`);
  assert.equal(codeHtml(`<a href="https://raw.githubusercontent.com/horizon-rust/horizon/main/a.md">a</a>`, "gitlab"), `<a href="${GL}/horizon/-/raw/main/a.md">a</a>`);
});

test("release links: GitHub's pages, the site's list, only the notes when no file downloads, or the community when there is no feed", () => {
  assert.equal(releasePagesOf({ source: "github" }), "github");
  assert.equal(releasePagesOf({ source: "mirror" }), "site");
  assert.equal(releasePagesOf({ source: "github-degraded" }), "notes");
  assert.equal(releasePagesOf(null), "none");
  assert.equal(releasePagesOf(undefined), "none");
  // GitHub's rendered notes in the github-degraded state: their links follow the host, their text and files don't.
  const notes = `<p>Lava (<a href="${GH}/horizon/pull/21223">#21223</a>), see <a href="${GH}/horizon/issues/9287">${GH}/horizon/issues/9287</a>; files at <code>${GH}/horizon/releases/download/v0.9.0/SHA256SUMS</code>.</p>`;
  assert.equal(
    codeHtml(notes, "gitlab"),
    `<p>Lava (<a href="${GL}/horizon/-/merge_requests/21223">#21223</a>), see <a href="${GL}/horizon/-/issues/9287">${GL}/horizon/-/issues/9287</a>; files at <code>${GH}/horizon/releases/download/v0.9.0/SHA256SUMS</code>.</p>`,
  );
});

test("raw files come from the host in use", () => {
  assert.equal(rawUrl("horizon", "0123abc", "roadmap/roadmap.json", "github"), "https://raw.githubusercontent.com/horizon-rust/horizon/0123abc/roadmap/roadmap.json");
  assert.equal(rawUrl("horizon-mods", "main", "MOD-POLICY.md", "gitlab"), `${GL}/horizon-mods/-/raw/main/MOD-POLICY.md`);
});

const issue = (n: number, kind: "issue" | "pr"): HubIssue => ({ n, title: "", kind, state: "open", draft: false, user: "", labels: [], assigned: false, fixes: [], at: "", url: "" });

test("a #n known as a pull request links to its merge request", () => {
  const kinds = kindsOf([19625, 9287], { mrs: [19625], checked: [19625, 9287] }, prsOf([issue(21223, "pr"), issue(9287, "issue")]));
  assert.equal(refHref({ n: 21223, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(refHref({ n: 19625, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/19625`);
  assert.equal(refHref({ n: 9287, mr: false }, "gitlab", kinds), `${GL}/horizon/-/issues/9287`);
  assert.equal(refHref({ n: 1, mr: false }, "gitlab"), `${GL}/horizon/-/issues/1`);
  assert.equal(refHref({ n: 21223, mr: false }, "github", kinds), `${GH}/horizon/pull/21223`);
  assert.equal(refHref({ n: 9287, mr: false }, "github", kinds), `${GH}/horizon/issues/9287`);
});

test("GitLab's own numbers: !N is a merge request, #N above GitHub's last number an issue", () => {
  assert.equal(LAST_GITHUB_NUMBER, 21270);
  assert.equal(LAST_GITHUB_HASH_NUMBER, 21269);
  const kinds = kindsOf([21223, 21269], { mrs: [21223, 21269], checked: [21223, 21269] });
  // #21329 and !21329 both exist on GitLab; GitHub never had them.
  assert.equal(refHref({ n: 21329, mr: false }, "gitlab", kinds), `${GL}/horizon/-/issues/21329`);
  assert.equal(refHref({ n: 21329, mr: true }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/21329`);
  assert.equal(refHref({ n: 21223, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/21223`);
  // #21269 is GitHub's and goes through the lookup; #21270 ("Part of #21270") is GitLab's issue, and GitHub's pull
  // request 21270 is !21270.
  assert.equal(refHref({ n: 21269, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/21269`);
  assert.equal(refHref({ n: 21270, mr: false }, "gitlab", { mrs: new Set([21270]), unresolved: new Set([21270]) }), `${GL}/horizon/-/issues/21270`);
  assert.equal(refHref({ n: 21270, mr: false }, "github"), `${GL}/horizon/-/issues/21270`);
  assert.equal(refHref({ n: 21270, mr: true }, "gitlab"), `${GL}/horizon/-/merge_requests/21270`);
  assert.equal(refHref({ n: 21270, mr: true }, "github"), `${GL}/horizon/-/merge_requests/21270`);
  assert.equal(refHref({ n: 21271, mr: true }, "github"), `${GL}/horizon/-/merge_requests/21271`);
  assert.deepEqual(hubNumbers({ overview: {}, statuses: [], areas: [], items: [{ id: "a", title: "", status: "now", area: "x", plain: "", dev: "Part of #21270, after #21269." }] } as unknown as Roadmap), [21269]);
  // GitLab's references (an explicit !N, a #N above the boundary) open on GitLab whichever host is in use; GitHub's
  // numbers, and references taken from GitHub's own data, follow the host.
  assert.equal(refHref({ n: 21329, mr: false }, "github"), `${GL}/horizon/-/issues/21329`);
  assert.equal(refHref({ n: 21329, mr: true }, "github"), `${GL}/horizon/-/merge_requests/21329`);
  assert.equal(refHref({ n: 21223, mr: true }, "github"), `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(refHref({ n: 21223, mr: true, github: true }, "github"), `${GH}/horizon/pull/21223`);
  assert.equal(refHref({ n: 21223, mr: true, github: true }, "gitlab"), `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(refHref({ n: 9287, mr: false }, "github"), `${GH}/horizon/issues/9287`);
});

test("references as written: #N, !N and horizon-rust/horizon!N", () => {
  assert.deepEqual(parseRef("#12"), { n: 12, mr: false });
  assert.deepEqual(parseRef("!21329"), { n: 21329, mr: true });
  assert.deepEqual(parseRef("horizon-rust/horizon!21329"), { n: 21329, mr: true });
  assert.deepEqual(parseRef("horizon-rust/horizon#7"), { n: 7, mr: false });
  assert.equal(parseRef("docs/x.md"), null);
  assert.equal(parseRef("!0"), null);
  assert.deepEqual(refsIn("Fixes #21329 in !21330, see horizon-rust/horizon!21331; not a#1, `#2` or done!3."), [
    { n: 21329, mr: false },
    { n: 21330, mr: true },
    { n: 21331, mr: true },
  ]);
});

test("a GitHub-era #n GitLab couldn't be asked about is text, not a guessed link", () => {
  const kinds = kindsOf([5, 7], { mrs: [5], checked: [5] });
  assert.equal(refHref({ n: 5, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/5`);
  assert.equal(refHref({ n: 7, mr: false }, "gitlab", kinds), null);
  assert.equal(refHref({ n: 7, mr: true }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/7`);
  assert.equal(refHref({ n: 7, mr: false }, "github", kinds), `${GH}/horizon/issues/7`);
  assert.equal(refHref({ n: 7, mr: false }, "gitlab", NO_KINDS), `${GL}/horizon/-/issues/7`);
});

test("the hub's numbers: item links, technical text and weekly summaries", () => {
  const item = { id: "a", title: "", status: "now", area: "x", plain: "", dev: "See #12, #13 and !14, not `#15`, and #21329.", links: ["#11", "docs/x.md", "#12", "!21329"] };
  const roadmap = { overview: {}, statuses: [], areas: [], items: [item], journal: [{ week: "1", date: "2026-12-01", title: "", plain: "", dev: "Merged #16." }] } as unknown as Roadmap;
  assert.deepEqual(hubNumbers(roadmap), [11, 12, 13, 16]);
  const kinds = kindsOf([12, 13], { mrs: [13], checked: [13] });
  const dev = devMarkdown(item, "gitlab", kinds);
  assert.match(dev, /\[#13\]\(https:\/\/gitlab\.com\/horizon-rust\/horizon\/-\/merge_requests\/13\)/);
  assert.match(dev, /\[!14\]\(https:\/\/gitlab\.com\/horizon-rust\/horizon\/-\/merge_requests\/14\)/);
  assert.match(dev, /\[#21329\]\(https:\/\/gitlab\.com\/horizon-rust\/horizon\/-\/issues\/21329\)/);
  assert.match(dev, /See #12,/);
  assert.doesNotMatch(dev, /blob\/main\/!21329/);
  assert.match(devMarkdown(item, "github", kindsOf([], { mrs: [], checked: [] }, [13])), /\[#13\]\(https:\/\/github\.com\/horizon-rust\/horizon\/pull\/13\)/);
});

test("the journal places a change by the item its reference names, not by its number alone", () => {
  const notes = "## Fixed\n- Lava (fixes #21329)\n- Water (#21223)\n- Sand (!21330)\n";
  const release = { id: 1, tag: "v0.9.0", kind: "horizon", title: "v0.9.0", published: "2026-12-05T00:00:00Z", url: "", notes } as unknown as Release;
  const card = (id: string, links: string[]) => ({ id, title: id, status: "now", area: "x", plain: "", dev: "", links });
  const roadmap = { overview: {}, statuses: [], areas: [], items: [card("mr", ["!21329", "!21223"]), card("issue", ["#21330"])], journal: [] } as unknown as Roadmap;
  const [entry] = journalFrom([release], [], roadmap, "gitlab");
  // #21329 is GitLab's issue, not the card's !21329; #21223 is GitHub's pull request 21223, which GitLab keeps as !21223.
  assert.deepEqual(entry.changes.map((c) => c.item), [null, "mr", null]);
  // GitHub's merged pull requests keep their origin: GitHub's link while GitHub is the host.
  const merged = { n: 21000, title: "Merged", kind: "pr" as const, state: "merged" as const, draft: false, user: "", labels: [], assigned: false, fixes: [], at: "2026-12-06T00:00:00Z", url: "" };
  const next = journalFrom([], [merged], roadmap, "github").find((e) => e.id === "next-release")!;
  assert.equal(refHref(next.changes[0].refs[0], "github"), `${GH}/horizon/pull/21000`);
  assert.equal(refHref(next.changes[0].refs[0], "gitlab"), `${GL}/horizon/-/merge_requests/21000`);
});

test("a roadmap path written as inline code links around the code", () => {
  const item = { id: "a", title: "", status: "now", area: "x", plain: "", dev: "Only the example exists (`crates/x/packs/golden_hour`), see docs/y.md.", links: ["crates/x/packs/golden_hour", "docs/y.md"] };
  const dev = devMarkdown(item, "gitlab");
  assert.ok(dev.includes("[`crates/x/packs/golden_hour`](https://github.com/horizon-rust/horizon/blob/main/crates/x/packs/golden_hour)"));
  assert.ok(dev.includes("[docs/y.md](https://github.com/horizon-rust/horizon/blob/main/docs/y.md)"));
  assert.equal(
    codeHtml(inline(dev), "gitlab"),
    `Only the example exists (<a href="${GL}/horizon/-/blob/main/crates/x/packs/golden_hour"><code>crates/x/packs/golden_hour</code></a>), see <a href="${GL}/horizon/-/blob/main/docs/y.md">docs/y.md</a>.`,
  );
});

test("the journal keeps each reference's kind: Fixes #21329 is an issue, !21329 a merge request", () => {
  const release = { id: 1, tag: "v0.9.0", kind: "horizon", title: "v0.9.0", published: "2026-12-05T00:00:00Z", url: "", notes: "## Fixed\n- Lava (fixes #21329, !21329, #21223)\n" } as unknown as Release;
  const roadmap = { overview: {}, statuses: [], areas: [], items: [], journal: [] } as unknown as Roadmap;
  const [entry] = journalFrom([release], [], roadmap, "gitlab", kindsOf([21223], { mrs: [21223], checked: [21223] }));
  assert.equal(entry.changes[0].text, "Lava");
  assert.deepEqual(
    entry.changes[0].refs.map((r) => refHref(r, "gitlab", kindsOf([21223], { mrs: [21223], checked: [21223] }))),
    [`${GL}/horizon/-/issues/21329`, `${GL}/horizon/-/merge_requests/21329`, `${GL}/horizon/-/merge_requests/21223`],
  );
});

test("staff links: references, GitLab URLs and GitHub URLs on the host in use", () => {
  const kinds = kindsOf([21223, 9287], { mrs: [21223], checked: [21223, 9287] });
  assert.deepEqual(safeLink("#21223", "gitlab", kinds), { href: `${GL}/horizon/-/merge_requests/21223`, label: "#21223", ref: { n: 21223, mr: false } });
  assert.equal(safeLink("#9287", "gitlab", kinds)?.href, `${GL}/horizon/-/issues/9287`);
  assert.equal(safeLink("#9288", "gitlab", kindsOf([9288], { mrs: [], checked: [] }))?.href, undefined);
  assert.equal(safeLink("#21329", "gitlab")?.href, `${GL}/horizon/-/issues/21329`);
  assert.equal(safeLink("!21329", "gitlab")?.href, `${GL}/horizon/-/merge_requests/21329`);
  assert.equal(safeLink("horizon-rust/horizon!21223", "github")?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GL}/horizon/-/merge_requests/21223`, "gitlab")?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GL}/horizon/-/merge_requests/21223`, "github")?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GH}/horizon/pull/21223`, "gitlab")?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GL}.evil.test/x`, "gitlab")?.href, undefined);
  assert.equal(safeLink(`${GL}/x"onmouseover=y`, "gitlab")?.href, undefined);
});

test("staff links: GitHub's issue and pull request URLs resolve like a GitHub-era #N", () => {
  const kinds = kindsOf([21223, 9287], { mrs: [21223], checked: [21223, 9287] });
  assert.deepEqual(linkRef(`${GH}/horizon/issues/21223`), { n: 21223, mr: false, github: true });
  assert.deepEqual(linkRef(`${GH}/horizon/pull/21223#discussion_r1`), { n: 21223, mr: true, github: true });
  assert.equal(linkRef(`${GH}/horizon/issues/21223/x`), null);
  assert.equal(linkRef(`${GH}/horizon-mods/issues/3`), null);
  // GitHub redirects issues/21223 to its pull request; on GitLab it is !21223, found by the lookup.
  assert.equal(safeLink(`${GH}/horizon/issues/21223`, "gitlab", kinds)?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GH}/horizon/issues/9287`, "gitlab", kinds)?.href, `${GL}/horizon/-/issues/9287`);
  assert.equal(safeLink(`${GH}/horizon/issues/9288`, "gitlab", kindsOf([9288], { mrs: [], checked: [] }))?.href, undefined);
  assert.equal(safeLink(`${GH}/horizon/pull/21223`, "gitlab")?.href, `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(safeLink(`${GH}/horizon/issues/21223`, "github")?.href, `${GH}/horizon/issues/21223`);
  assert.equal(safeLink(`${GH}/horizon/issues/21223`, "gitlab", kinds)?.label, "github.com/horizon-rust/horizon/issues/21223");
  assert.ok(needsLookup(linkRef(`${GH}/horizon/issues/21223`)!));
});

test("the two trackers keep separate targets after the import", () => {
  const githubIssue = `${GH}/horizon/issues/21289?view=all#issuecomment-1`;
  const githubPull = `${GH}/horizon/pull/21289/files`;
  const gitlabIssue = `${GL}/horizon/-/issues/21289`;
  const ref = linkRef(githubIssue)!;
  assert.equal(needsLookup(ref), false);
  assert.equal(refHref(ref, "gitlab"), `${GH}/horizon/issues/21289`);
  assert.equal(codeUrl(githubIssue, "gitlab"), githubIssue);
  assert.equal(codeUrl(githubPull, "gitlab"), githubPull);
  assert.equal(safeLink(githubIssue, "gitlab")?.href, githubIssue);
  assert.equal(safeLink("#21289", "github")?.href, gitlabIssue);
  assert.equal(safeLink(gitlabIssue, "github")?.href, gitlabIssue);
  assert.equal(codeUrl(`${GH}/horizon/issues/21270`, "gitlab"), `${GL}/horizon/-/merge_requests/21270`);
  assert.equal(safeLink(`${GH}/horizon/issues/21270`, "gitlab")?.href, `${GL}/horizon/-/merge_requests/21270`);
});

test("staff links: a saved GitHub URL keeps its anchor, and its query only on GitHub", () => {
  const kinds = kindsOf([21223], { mrs: [21223], checked: [21223] });
  const pull = `${GH}/horizon/pull/21223#discussion_r1`;
  const comment = `${GH}/horizon/issues/21223#issuecomment-1`;
  const query = `${GH}/horizon/pull/21223?w=1#L10-L20`;
  for (const url of [pull, comment, query]) assert.equal(safeLink(url, "github", kinds)?.href, url);
  assert.equal(safeLink(pull, "gitlab", kinds)?.href, `${GL}/horizon/-/merge_requests/21223#discussion_r1`);
  assert.equal(safeLink(comment, "gitlab", kinds)?.href, `${GL}/horizon/-/merge_requests/21223#issuecomment-1`);
  assert.equal(safeLink(query, "gitlab", kinds)?.href, `${GL}/horizon/-/merge_requests/21223#L10-20`);
  assert.equal(safeLink(comment, "gitlab", kindsOf([21223], { mrs: [], checked: [] }))?.href, undefined);
  assert.equal(safeLink(comment, "gitlab", kinds)?.label, "github.com/horizon-rust/horizon/issues/21223#issuecomment-1");
  assert.equal(safeLink("#21223", "gitlab", kinds)?.href, `${GL}/horizon/-/merge_requests/21223`);
});

test("staff links: the browser asks GitLab once per tick, and again after a failure once the wait is over", async () => {
  const calls: URL[] = [];
  let down = true;
  const answers = gitlab([21223], calls);
  const store = createRefKinds((async (input: string | URL | Request) => {
    if (down) {
      calls.push(new URL(String(input)));
      return new Response("no", { status: 503 });
    }
    return answers(input);
  }) as typeof fetch, 30);
  let changes = 0;
  store.subscribe(() => changes++);
  assert.equal(store.get(21223), undefined);
  assert.equal(store.get(9287), undefined);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].searchParams.getAll("iids[]"), ["9287", "21223"]);
  assert.equal(changes, 1);
  // A render right after the failure doesn't ask again.
  assert.equal(refHref({ n: 21223, mr: false }, "gitlab", store.get(21223)), null);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.length, 1);
  down = false;
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(refHref({ n: 21223, mr: false }, "gitlab", store.get(21223)), null);
  assert.equal(refHref({ n: 9287, mr: false }, "gitlab", store.get(9287)), null);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(refHref({ n: 21223, mr: false }, "gitlab", store.get(21223)), `${GL}/horizon/-/merge_requests/21223`);
  assert.equal(refHref({ n: 9287, mr: false }, "gitlab", store.get(9287)), `${GL}/horizon/-/issues/9287`);
  // The failure's wait ending re-renders the links (the second change), the answer after it the third.
  assert.equal(changes, 3);
});

test("registry entries: a listing longer than TREE_PAGES pages is incomplete", async () => {
  let calls = 0;
  const endless = (async () => {
    calls++;
    return Response.json([{ type: "blob", name: `m${calls}.toml` }], {
      headers: { link: `<https://gitlab.com/api/v4/projects/horizon-rust%2Fhorizon-mods/repository/tree?page_token=${calls}>; rel="next"` },
    });
  }) as typeof fetch;
  const listing = await gitlabFolderFiles("horizon-mods", "mods", endless);
  assert.equal(calls, TREE_PAGES);
  assert.equal(listing.names.length, TREE_PAGES);
  assert.equal(listing.complete, false);
});

// A stubbed GitLab: the asked iids found in `mrs` come back, as the merge-requests endpoint answers.
function gitlab(mrs: number[], calls: URL[], status = 200) {
  return (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    calls.push(url);
    if (status !== 200) return new Response("no", { status });
    const asked = url.searchParams.getAll("iids[]").map(Number);
    return Response.json(asked.filter((n) => mrs.includes(n)).map((iid) => ({ iid })));
  }) as typeof fetch;
}

test("merge requests: one batch, without a token", async () => {
  const calls: URL[] = [];
  assert.deepEqual(await gitlabMergeRequests("horizon", [5, 3, 3, 9, 1], gitlab([3, 9], calls)), { mrs: [3, 9], checked: [1, 3, 5, 9], errors: [] });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].origin + calls[0].pathname, "https://gitlab.com/api/v4/projects/horizon-rust%2Fhorizon/merge_requests");
  assert.deepEqual(calls[0].searchParams.getAll("iids[]"), ["1", "3", "5", "9"]);
  assert.equal(calls[0].searchParams.get("state"), "all");
});

test("merge requests: more than 100 numbers go in batches of 100", async () => {
  const calls: URL[] = [];
  const iids = Array.from({ length: 250 }, (_, i) => i + 1);
  const found = await gitlabMergeRequests("horizon", iids, gitlab([1, 100, 101, 250], calls));
  assert.deepEqual(found.mrs, [1, 100, 101, 250]);
  assert.equal(found.checked.length, 250);
  assert.deepEqual(calls.map((c) => c.searchParams.getAll("iids[]").length), [MR_BATCH, MR_BATCH, 50]);
});

test("merge requests: a batch GitLab refuses leaves its numbers unresolved and keeps the others", async () => {
  const iids = Array.from({ length: 150 }, (_, i) => i + 1);
  const answers = gitlab([3, 120], []);
  let call = 0;
  const flaky = (async (input: string | URL | Request) => (call++ === 1 ? new Response("slow down", { status: 429 }) : answers(input))) as typeof fetch;
  const lookup = await gitlabMergeRequests("horizon", iids, flaky);
  assert.deepEqual(lookup.mrs, [3]);
  assert.equal(lookup.checked.length, MR_BATCH);
  assert.match(lookup.errors[0], /^101-150: GitLab responded 429/);
  const kinds = kindsOf(iids, lookup);
  assert.equal(refHref({ n: 3, mr: false }, "gitlab", kinds), `${GL}/horizon/-/merge_requests/3`);
  assert.equal(refHref({ n: 4, mr: false }, "gitlab", kinds), `${GL}/horizon/-/issues/4`);
  assert.equal(refHref({ n: 120, mr: false }, "gitlab", kinds), null);
  const down = await gitlabMergeRequests("horizon", [7], gitlab([7], [], 503));
  assert.deepEqual(down.mrs, []);
  assert.equal(refHref({ n: 7, mr: false }, "gitlab", kindsOf([7], down)), null);
});

test("merge requests: an answer with numbers that weren't asked for fails its batch", async () => {
  for (const body of [[{ iid: "21223" }], [{ iid: 21223.5 }], [{ iid: 99 }], [null], [{}]]) {
    const lookup = await gitlabMergeRequests("horizon", [21223, 9287], (async () => Response.json(body)) as typeof fetch);
    assert.deepEqual(lookup.checked, [], JSON.stringify(body));
    assert.equal(refHref({ n: 21223, mr: false }, "gitlab", kindsOf([21223, 9287], lookup)), null);
  }
  const fine = await gitlabMergeRequests("horizon", [21223, 9287], (async () => Response.json([{ iid: 21223 }, { iid: 21223 }])) as typeof fetch);
  assert.deepEqual(fine, { mrs: [21223], checked: [9287, 21223], errors: [] });
});

test("registry entries: GitLab's keyset pages are followed, folders and other hosts' links are not", async () => {
  const api = "https://gitlab.com/api/v4/projects/horizon-rust%2Fhorizon-mods/repository/tree";
  const pages: Record<string, { body: unknown; next?: string }> = {
    "": { body: [{ type: "blob", name: "zoom.toml" }, { type: "tree", name: "old" }], next: `${api}?page_token=b` },
    b: { body: [{ type: "blob", name: "abelha_skull.toml" }], next: "https://elsewhere.test/tree?page_token=c" },
  };
  const calls: string[] = [];
  const fetchFn = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    calls.push(url.href);
    const page = pages[url.searchParams.get("page_token") ?? ""];
    return Response.json(page.body, { headers: page.next ? { link: `<${page.next}>; rel="next"` } : {} });
  }) as typeof fetch;
  assert.deepEqual(await gitlabFolderFiles("horizon-mods", "mods", fetchFn), { names: ["abelha_skull.toml", "zoom.toml"], complete: false });
  assert.equal(calls.length, 2);
  delete pages.b.next;
  assert.deepEqual(await gitlabFolderFiles("horizon-mods", "mods", fetchFn), { names: ["abelha_skull.toml", "zoom.toml"], complete: true });
  assert.equal(new URL(calls[0]).searchParams.get("path"), "mods");
  await assert.rejects(gitlabFolderFiles("horizon-mods", "mods", (async () => new Response("", { status: 500 })) as typeof fetch), /GitLab responded 500/);
});

test("firstOk reads GitLab's copy when GitHub fails, and keeps GitHub's when it answers", async () => {
  const asked: string[] = [];
  const read = (answers: Record<string, number | "down">) => async (url: string) => {
    asked.push(url);
    const a = answers[url];
    if (a === "down") throw new Error("timeout");
    return new Response(url, { status: a });
  };
  const urls = ["https://raw.githubusercontent.com/x", "https://gitlab.com/x"];
  assert.equal(await (await firstOk(urls, read({ [urls[0]]: "down", [urls[1]]: 200 }))).text(), urls[1]);
  assert.equal((await firstOk(urls, read({ [urls[0]]: 503, [urls[1]]: 200 }))).status, 200);
  asked.length = 0;
  assert.equal(await (await firstOk(urls, read({ [urls[0]]: 200, [urls[1]]: 200 }))).text(), urls[0]);
  assert.deepEqual(asked, [urls[0]]);
  assert.equal((await firstOk(urls, read({ [urls[0]]: "down", [urls[1]]: 404 }))).status, 404);
  await assert.rejects(() => firstOk(urls, read({ [urls[0]]: "down", [urls[1]]: "down" })), /timeout/);
});
