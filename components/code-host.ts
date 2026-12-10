// Where links to Horizon's repositories point. The site writes them as GitHub URLs, and GitHub is where they go. If
// GitHub hides the horizon-rust organisation again (every repository answers 404), codeUrl rewrites them for GitLab,
// which mirrors the repositories. Kept free of Next's APIs and of "@/" imports, so `npm test` and client components
// can use it; getCodeHost (github-releases.ts) is the server's live choice.

export type CodeHost = "github" | "gitlab";

export const GITHUB_ORG = "https://github.com/horizon-rust";
export const GITLAB_ORG = "https://gitlab.com/horizon-rust";
export const REPO_URL = `${GITHUB_ORG}/horizon`;
export const MODS_REPO_URL = `${GITHUB_ORG}/horizon-mods`;

// The code host from a HEAD of github.com/horizon-rust/horizon (getCodeHost): GitHub serves the page (or redirects
// it) while it shows Horizon and answers 404 while it hides the organisation. Anything else (a rate limit, an error,
// no answer) tells nothing: null, and the links stay on GitHub.
export const codeHostFromProbe = (status: number | null): CodeHost | null =>
  status === null ? null : status >= 200 && status < 400 ? "github" : status === 404 ? "gitlab" : null;

export const codeHostName = (host: CodeHost) => (host === "github" ? "GitHub" : "GitLab");

// Issue templates in each GitLab repository (.gitlab/issue_templates/<name>.md). GitHub's issue forms (.yml) were not
// carried over, so none exist yet and a template link opens a blank issue instead.
const GITLAB_TEMPLATES: Record<string, readonly string[]> = {};

const GITHUB_LINK = /^https:\/\/github\.com\/horizon-rust(?:\/([\w.-]+))?(\/[^?#]*)?(\?[^#]*)?(#.*)?$/;
const RAW_LINK = /^https:\/\/raw\.githubusercontent\.com\/horizon-rust\/([\w.-]+)\/(?:refs\/(?:heads|tags)\/)?([^/?#]+)\/([^?#]+)$/;

function query(params: [string, string][]) {
  return params.length ? `?${new URLSearchParams(params)}` : "";
}

// GitHub's issue search `q` as GitLab's: `label:x` / `label:"x y"` terms become label_name[] filters, `is:issue`-style
// filters are dropped, and what is left is GitLab's plain-text `search`.
function issueSearch(q: string | null) {
  const labels: string[] = [];
  const text = (q ?? "")
    .replace(/(^|\s)label:(?:"([^"]*)"|(\S+))/g, (_, before: string, quoted?: string, bare?: string) => {
      labels.push(quoted ?? bare ?? "");
      return before;
    })
    .replace(/(^|\s)-?is:\S+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  const out = [...(text ? [`search=${encodeURIComponent(text).replace(/%20/g, "+")}`] : []), ...labels.filter(Boolean).map((l) => `label_name[]=${encodeURIComponent(l)}`)];
  return out.length ? `?${out.join("&")}` : "";
}

function newIssue(repo: string, params: URLSearchParams) {
  const out: [string, string][] = [];
  const template = params.get("template")?.replace(/\.(ya?ml|md)$/, "");
  if (template && GITLAB_TEMPLATES[repo]?.includes(template)) out.push(["issuable_template", template]);
  const title = params.get("title");
  if (title) out.push(["issue[title]", title]);
  const body = params.get("body");
  if (body) out.push(["issue[description]", body]);
  return query(out);
}

// GitHub's line range (#L10-L20) is #L10-20 on GitLab.
export const lineHash = (hash: string) => hash.replace(/^#L(\d+)-L(\d+)$/, "#L$1-$2");

// A github.com/horizon-rust (or raw.githubusercontent.com/horizon-rust) URL as it is on `host`. A shape without a GitLab
// counterpart here (labels, milestones, discussions, the wiki, badges, release files) and any other URL come back as
// they are: a dead link is better than one that silently opens something else.
export function codeUrl(url: string, host: CodeHost): string {
  if (host === "github") return url;
  const raw = RAW_LINK.exec(url);
  if (raw) return rawUrl(raw[1], raw[2], raw[3], host);
  const m = GITHUB_LINK.exec(url);
  if (!m) return url;
  const [, name, path = "", search = "", hash = ""] = m;
  if (!name) return path.replace(/\/$/, "") ? url : GITLAB_ORG;
  const repo = name.replace(/\.git$/, "");
  const at = `${GITLAB_ORG}/${repo}/-`;
  const params = new URLSearchParams(search);
  const [kind, ...rest] = path.split("/").filter(Boolean);
  const n = /^\d+$/.test(rest[0] ?? "") ? rest[0] : null;
  switch (kind) {
    case undefined:
      return `${GITLAB_ORG}/${name}${hash}`;
    // GitLab has the same layout after its `/-/`: <ref>/<path>, a commit, a comparison.
    case "blob":
    case "edit":
    case "tree":
    case "raw":
    case "blame":
    case "commit":
    case "compare":
      return rest.length ? `${at}/${[kind, ...rest].join("/")}${lineHash(hash)}` : url;
    case "commits":
      return `${at}/commits/${rest.length ? rest.join("/") : "main"}`;
    case "tags":
      return rest.length ? url : `${at}/tags`;
    // archive/<ref>.zip or archive/refs/heads/<ref>.tar.gz; GitLab names the file <repo>-<ref>.
    case "archive": {
      const a = /^(?:refs\/(?:heads|tags)\/)?([\w.-]+?)\.(zip|tar\.gz)$/.exec(rest.join("/"));
      return a ? `${at}/archive/${a[1]}/${repo}-${a[1]}.${a[2]}` : url;
    }
    case "issues":
      if (rest[0] === "new") return `${at}/issues/new${newIssue(repo, params)}`;
      if (repo === "horizon" && n && rest.length === 1) {
        if (Number(n) > LAST_GITHUB_NUMBER) return url;
        if (Number(n) === LAST_GITHUB_NUMBER) return `${at}/merge_requests/${n}${hash}`;
      }
      if (n && rest.length === 1) return `${at}/issues/${n}${hash}`;
      return rest.length ? url : `${at}/issues${issueSearch(params.get("q"))}`;
    // Pull requests came over as merge requests with the same numbers.
    case "pull":
      if (!n || rest.length > 2) return url;
      if (repo === "horizon" && Number(n) > LAST_GITHUB_NUMBER) return url;
      if (rest.length === 1) return `${at}/merge_requests/${n}${hash}`;
      return rest[1] === "files" ? `${at}/merge_requests/${n}/diffs` : rest[1] === "commits" ? `${at}/merge_requests/${n}/commits` : url;
    case "pulls":
      return rest.length ? url : `${at}/merge_requests${/is:merged/.test(params.get("q") ?? "") ? "?state=merged" : ""}`;
    // The game's releases come from Horizon's download mirror while GitHub hides them. A release file's address
    // (releases/download/…, releases/latest/download/…) is data that tools check, never a page: it stays as it is.
    case "releases":
      if (rest.includes("download")) return url;
      if (repo === "horizon") return "/download";
      if (!rest.length) return `${at}/releases`;
      return rest[0] === "tag" && rest.length === 2 ? `${at}/releases/${rest[1]}` : url;
    // GitLab runs none of the GitHub workflows, so a workflow link shows its file.
    case "actions":
      if (!rest.length) return `${at}/pipelines`;
      return rest[0] === "workflows" && rest.length === 2 ? `${at}/blob/main/.github/workflows/${rest[1]}` : url;
    case "graphs":
      return rest.join("/") === "contributors" ? `${at}/graphs/main` : url;
    default:
      return url;
  }
}

// One URL character in HTML: `&` only as `&amp;`, so an escaped quote or bracket (`&quot;`, `&#39;`, `&lt;`, `&gt;`)
// ends the URL instead of becoming part of it.
const URL_CHAR = String.raw`(?:[^\s"'<>()&]|&amp;)`;
const HTML_URL = new RegExp(String.raw`https://github\.com/horizon-rust(?![\w.-])(?:/[\w.-]+(?![\w.-])(?:[/?#]${URL_CHAR}*)?)?`, "g");
// What text may name and still be rewritten: the organisation, a repository, its clone URL.
const ROOT = /^https:\/\/github\.com\/horizon-rust(?:\/[\w.-]+)?\/?$/;

const decode = (url: string) => url.replace(/&amp;/g, "&");
const encode = (url: string) => url.replace(/&/g, "&amp;");

// Rendered HTML for `host`. A link's href gets codeUrl's full mapping, and so does the text of an autolink (its text
// is its href) outside <code>. Text and code otherwise keep what they say, except the organisation, repository and
// clone URLs (a `git clone` line): a path in prose or code may be data, such as a release file's address that a tool
// checks (docs/api/content.md names releases/download/ URLs the launcher accepts only in GitHub's form).
export function codeHtml(html: string, host: CodeHost): string {
  if (host === "github") return html;
  let code = 0;
  let autolink: { from: string; to: string } | null = null;
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => {
      if (i % 2) {
        const tag = /^<(\/?)([a-z][\w-]*)/i.exec(part);
        const name = tag?.[2].toLowerCase();
        const closing = tag?.[1] === "/";
        if (name === "code") code = Math.max(0, code + (closing ? -1 : 1));
        if (name === "a") autolink = null;
        return part.replace(/(\shref=")([^"]*)"/i, (_, before: string, value: string) => {
          const mapped = codeUrl(decode(value), host);
          const to = mapped === decode(value) ? value : encode(mapped);
          if (name === "a" && !closing) autolink = { from: value, to };
          return `${before}${to}"`;
        });
      }
      if (autolink && !code && part === autolink.from) return autolink.to;
      return part.replace(HTML_URL, (match) => {
        const url = match.replace(/[.,;:!?]+$/, "");
        return (ROOT.test(url) ? encode(codeUrl(decode(url), host)) : url) + match.slice(url.length);
      });
    })
    .join("");
}

// A file of a repository's `ref` on `host`, as plain text. github-fresh.ts reads GitHub's at main's commit, GitLab's at
// main (GitLab's raw files carry no long CDN cache).
export const rawUrl = (repo: string, ref: string, path: string, host: CodeHost) =>
  host === "github" ? `https://raw.githubusercontent.com/horizon-rust/${repo}/${ref}/${path}` : `${GITLAB_ORG}/${repo}/-/raw/${ref}/${path}`;

export const GITLAB_API = "https://gitlab.com/api/v4";
export const MR_BATCH = 100;

// The last horizon-rust/horizon number before the trackers diverged. GitLab's import of the repository (`imported: true`,
// `imported_from: "gitlab_migration"` in its API) ends at merge request !21270 and issue #21269: the newest imported
// items of GET /projects/horizon-rust%2Fhorizon/{merge_requests,issues}?state=all&order_by=created_at. GitLab numbers
// its own merge requests from !21271 and its own issues from #21270, so from #21270 up an issue and a merge request
// share each number. A `#N` up to here was written on GitHub, where issues and pull requests share one count, and only
// GitLab's merge request list can tell which it is; a `#N` above it is a GitLab issue. #21270 is both GitHub's pull
// request 21270 (GitLab !21270) and GitLab's issue #21270, which historic work cites ("Part of #21270"). Bare numbers
// keep that historical meaning; use a full URL for references created on GitHub after the import.
export const LAST_GITHUB_NUMBER = 21270;
export const LAST_GITHUB_HASH_NUMBER = 21269;

// A reference to an issue or merge request of horizon-rust/horizon: `#N`, or `!N` (always a GitLab merge request).
// `github` marks one taken from GitHub's own data (its pull request list, a github.com URL); `mr` then means a pull request.
export type Ref = { n: number; mr: boolean; github?: boolean };
export type RefKinds = {
  // Numbers known as merge requests or pull requests (GitHub's live list, GitLab's merge request list).
  mrs: ReadonlySet<number>;
  // GitHub-era #N that GitLab couldn't be asked about: shown as text, since a guessed link may open the wrong thing.
  unresolved: ReadonlySet<number>;
};
export const NO_KINDS: RefKinds = { mrs: new Set(), unresolved: new Set() };

// `#N`, `!N`, `horizon-rust/horizon#N` or `horizon-rust/horizon!N`, written on its own.
export function parseRef(text: string): Ref | null {
  const m = /^(?:horizon-rust\/horizon)?([#!])(\d+)$/.exec(text.trim());
  return m && Number(m[2]) > 0 ? { n: Number(m[2]), mr: m[1] === "!" } : null;
}

// References in prose: group 1 is what comes before, 2 the reference as written, 3 its sign, 4 its number. Not inside
// a word, a path, a markdown link's text or inline code's opening tick.
export const REF_PATTERN = /(^|[^\w[/`])((?:horizon-rust\/horizon)?([#!])(\d+))\b/g;
export const refsIn = (text: string): Ref[] => [...text.matchAll(REF_PATTERN)].map((m) => ({ n: Number(m[4]), mr: m[3] === "!" }));

// A reference that follows the host in use: GitHub's own, or a bare #N up to LAST_GITHUB_HASH_NUMBER. An explicit `!N`
// is GitLab's, and so is a #N above that.
const fromGitHub = (ref: Ref) => Boolean(ref.github) || (!ref.mr && ref.n <= LAST_GITHUB_HASH_NUMBER);

// Only imported GitHub numbers can be found on GitLab.
export const needsLookup = (ref: Ref) => !ref.mr && fromGitHub(ref) && ref.n < LAST_GITHUB_NUMBER;

// Where a reference opens on `host`, or null when it can't be told (an unresolved GitHub-era #N on GitLab). GitHub's
// imported numbers open on the host in use. Each forge's own numbers stay on their original host.
export function refHref(ref: Ref, host: CodeHost, kinds: RefKinds = NO_KINDS): string | null {
  if (!fromGitHub(ref)) return `${GITLAB_ORG}/horizon/-/${ref.mr ? "merge_requests" : "issues"}/${ref.n}`;
  if (ref.n > LAST_GITHUB_NUMBER) return `${REPO_URL}/${ref.mr ? "pull" : "issues"}/${ref.n}`;
  const mr = ref.mr || ref.n === LAST_GITHUB_NUMBER || kinds.mrs.has(ref.n);
  if (host === "github") return `${REPO_URL}/${mr ? "pull" : "issues"}/${ref.n}`;
  if (!mr && kinds.unresolved.has(ref.n)) return null;
  return `${GITLAB_ORG}/horizon/-/${mr ? "merge_requests" : "issues"}/${ref.n}`;
}

export const refText = (ref: Ref) => `${ref.mr && !ref.github ? "!" : "#"}${ref.n}`;

// What a reference points at, so two references to one item match: GitHub's issues and pull requests share one count
// (`gh:N`, which GitLab's import kept as !N up to LAST_GITHUB_NUMBER), GitLab's own items are `mr:N` or `issue:N`.
export function refKey(ref: Ref): string {
  if (fromGitHub(ref) || (ref.mr && ref.n <= LAST_GITHUB_NUMBER)) return `gh:${ref.n}`;
  return `${ref.mr ? "mr" : "issue"}:${ref.n}`;
}

// Which of `iids` are merge requests in GitLab's horizon-rust/<repo>, from its public API (no token; it answers any
// origin, so a browser can ask too): GitLab keeps merge requests apart from issues. At most MR_BATCH numbers a request.
// A batch GitLab doesn't answer leaves its numbers out of `checked`; the batches that answered still count.
export async function gitlabMergeRequests(
  repo: string,
  iids: readonly number[],
  fetchFn: typeof fetch = fetch,
): Promise<{ mrs: number[]; checked: number[]; errors: string[] }> {
  const wanted = [...new Set(iids)].filter((n) => Number.isSafeInteger(n) && n > 0).sort((a, b) => a - b);
  const mrs: number[] = [];
  const checked: number[] = [];
  const errors: string[] = [];
  for (let i = 0; i < wanted.length; i += MR_BATCH) {
    const batch = wanted.slice(i, i + MR_BATCH);
    const query = new URLSearchParams([...batch.map((n): [string, string] => ["iids[]", String(n)]), ["state", "all"], ["per_page", String(MR_BATCH)]]);
    try {
      const res = await fetchFn(`${GITLAB_API}/projects/horizon-rust%2F${repo}/merge_requests?${query}`, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`GitLab responded ${res.status} ${res.statusText}`);
      const list: unknown = await res.json();
      if (!Array.isArray(list)) throw new Error("GitLab's answer is not a list");
      // Every entry must be one of the asked numbers; anything else fails the batch rather than marking its numbers
      // checked (and so issues) without the merge requests it should have named.
      const asked = new Set(batch);
      const found = list.map((mr) => (mr as { iid?: unknown } | null)?.iid);
      if (!found.every((iid): iid is number => typeof iid === "number" && Number.isSafeInteger(iid) && asked.has(iid))) {
        throw new Error("GitLab's answer names numbers it wasn't asked for");
      }
      mrs.push(...new Set(found as number[]));
      checked.push(...batch);
    } catch (error) {
      errors.push(`${batch[0]}-${batch.at(-1)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { mrs: mrs.sort((a, b) => a - b), checked, errors };
}

// RefKinds from a lookup: what it found, and what it was asked but couldn't check.
export function kindsOf(asked: readonly number[], lookup: { mrs: readonly number[]; checked: readonly number[] }, known: readonly number[] = []): RefKinds {
  const checked = new Set(lookup.checked);
  return { mrs: new Set([...known, ...lookup.mrs]), unresolved: new Set(asked.filter((n) => !checked.has(n))) };
}

export const TREE_PAGES = 20;

// The file names in a folder of GitLab's horizon-rust/<repo> main, from its public API (no token), following GitLab's
// keyset pages (its Link header) up to TREE_PAGES of 100. `complete` is false when a next page is left: after
// TREE_PAGES, or one that isn't on GitLab's API. Throws when GitLab doesn't answer.
export async function gitlabFolderFiles(repo: string, path: string, fetchFn: typeof fetch = fetch): Promise<{ names: string[]; complete: boolean }> {
  const query = new URLSearchParams({ path, ref: "main", per_page: "100", pagination: "keyset" });
  let url: string | null = `${GITLAB_API}/projects/horizon-rust%2F${repo}/repository/tree?${query}`;
  const names: string[] = [];
  let next: string | null = null;
  for (let page = 0; url && page < TREE_PAGES; page++) {
    const res: Response = await fetchFn(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`GitLab responded ${res.status} ${res.statusText}`);
    const list: unknown = await res.json();
    if (!Array.isArray(list)) throw new Error("GitLab's answer is not a list");
    for (const e of list as { type?: unknown; name?: unknown }[]) if (e?.type === "blob" && typeof e.name === "string") names.push(e.name);
    next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get("link") ?? "")?.[1] ?? null;
    url = next && next.startsWith(`${GITLAB_API}/`) ? next : null;
  }
  return { names: names.sort(), complete: !next };
}

// The first of `urls` that `read` answers with a 2xx. Used for main-branch files: GitHub's raw file, then GitLab's when
// GitHub errors or doesn't answer (rawMainFile), so the docs, roadmap and mod policy don't depend on GitHub being up.
// When none answers 2xx, the last answer comes back (callers report its status); when none answers at all, the last
// error is thrown.
export async function firstOk(urls: readonly string[], read: (url: string) => Promise<Response>): Promise<Response> {
  let answer: Response | null = null;
  let failure: unknown = new Error("no address to read");
  for (const url of urls) {
    try {
      const res = await read(url);
      if (res.ok) {
        void answer?.body?.cancel();
        return res;
      }
      void answer?.body?.cancel();
      answer = res;
    } catch (error) {
      failure = error;
    }
  }
  if (answer) return answer;
  throw failure;
}

// The code host whose raw file `res` is: GitLab for gitlab.com, else GitHub. A main-branch file read through firstOk
// may come from GitLab's mirror while the site's host is GitHub; its loader then keeps it only briefly.
export const answeredBy = (res: Response): CodeHost => (/^https:\/\/gitlab\.com\//.test(res.url) ? "gitlab" : "github");
