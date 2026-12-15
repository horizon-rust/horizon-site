import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { answeredBy, codeHostName, REPO_URL, type CodeHost } from "@/components/code-host";
import { getCodeHost } from "@/components/github-releases";
import { fetchMainFile, TAGS } from "@/components/github-fresh";
import { inline, markdown, plainText, type DocHeading } from "@/components/docs-markdown";

const REPO = "horizon-rust/horizon";
const CONTENT = join(process.cwd(), "content", "docs");
const PUBLIC = join(process.cwd(), "public");

export type DocGroup = { group: string; pages: string[] };
export type Doc = {
  slug: string;
  path: string;
  group: string;
  title: string;
  lede: string;
  description: string;
  html: string;
  headings: DocHeading[];
  source: string;
  api: boolean;
  missing: boolean;
};
export type DocIndexEntry = { path: string; title: string; group: string; lede: string; headings: { id: string; text: string }[] };

const API_TITLES: Record<string, string> = {
  api: "Horizon APIs",
  "api/stability": "API stability and versioning",
  "api/mod-index": "The registry index and .hpack",
  "api/server": "Server API",
  "api/server-reference": "Server reference",
  "api/agent-control": "Agent control API",
  "api/launcher": "Launcher API",
  "api/data-formats": "Data formats",
  "api/shaders": "Shader API",
};

const isRemote = (slug: string) => slug === "api" || slug.startsWith("api/") || slug.startsWith("tutorials/");
const remoteSource = (slug: string) =>
  slug === "api"
    ? "docs/api/README.md"
    : slug.startsWith("api/")
      ? `docs/api/${slug.slice(4)}.md`
      : `docs/modding/src/tutorials/${slug.slice("tutorials/".length)}.md`;
export const docPath = (slug: string) => (slug === "index" ? "/docs" : `/docs/${slug}`);

function webpSize(file: Buffer) {
  if (file.toString("ascii", 0, 4) !== "RIFF" || file.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = file.toString("ascii", 12, 16);
  if (chunk === "VP8 ") return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = file.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1 };
  return null;
}

function imageSize(src: string) {
  try {
    return webpSize(readFileSync(join(PUBLIC, src)));
  } catch {
    return null;
  }
}

// The file's text, and whether it came from another host than `host` (GitLab's mirror while GitHub fails).
async function repoFile(path: string, host: CodeHost) {
  const res = await fetchMainFile(REPO, path, host);
  if (!res.ok) throw new Error(`${path}: ${codeHostName(answeredBy(res))} responded ${res.status}`);
  return { text: await res.text(), fallback: answeredBy(res) !== host };
}

function apiLinks(text: string, from: string, slugs: Set<string>) {
  return text.replace(/\]\(([^)\s]+)\)/g, (all, url: string) => {
    if (url.startsWith("https://playhorizon.dev/")) return `](${url.slice(23)})`;
    if (/^([a-z]+:|#|\/)/i.test(url)) return all;
    const [file, id] = url.split("#");
    const path = posix.normalize(posix.join(posix.dirname(from), file));
    const page = path.match(/^docs\/api\/([\w-]+)\.md$/)?.[1];
    const slug = page === "README" ? "api" : page && `api/${page}`;
    const to = slug && slugs.has(slug) ? `/docs/${slug}` : `${REPO_URL}/blob/main/${path}`;
    return `](${to}${id ? `#${id}` : ""})`;
  });
}

// The tutorials live in the game's modding book (docs/modding/src/tutorials). Links from one lesson to
// another become on-site links; links into the rest of the book keep pointing at the repository.
function tutorialLinks(text: string, from: string) {
  return text
    .replace(/<\/?p class="lede">/g, "")
    .replace(/\]\(([^)\s]+)\)/g, (all, url: string) => {
      if (/^([a-z]+:|#|\/)/i.test(url)) return all;
      const [file, id] = url.split("#");
      const tail = id ? `#${id}` : "";
      if (/^\d\d-[\w-]+\.md$/.test(file) || file === "index.md") {
        return `](/docs/tutorials/${file.slice(0, -3)}${tail})`;
      }
      const path = posix.normalize(posix.join(posix.dirname(from), file));
      return `](${REPO_URL}/blob/main/${path}${tail})`;
    });
}

async function parityNumbers(host: CodeHost) {
  try {
    const { text: readme } = await repoFile("README.md", host);
    const harnesses = readme.match(/all (\d[\d,]*) (?:parity )?harnesses/)?.[1];
    return { harnesses: harnesses ?? "281" };
  } catch {
    return { harnesses: "281" };
  }
}

export async function getDocsNav(): Promise<DocGroup[]> {
  "use cache";
  return JSON.parse(await readFile(join(CONTENT, "nav.json"), "utf8"));
}

export async function getDocs(): Promise<Doc[]> {
  return docsFrom(await getCodeHost());
}

async function docsFrom(host: CodeHost): Promise<Doc[]> {
  "use cache";
  cacheTag(TAGS.main);
  const nav = await getDocsNav();
  const slugs = new Set(nav.flatMap((g) => g.pages));
  const { harnesses } = await parityNumbers(host);
  let failed = false;
  const docs = await Promise.all(
    nav.flatMap(({ group, pages }) =>
      pages.map(async (slug): Promise<Doc> => {
        const remote = isRemote(slug);
        const source = remote ? remoteSource(slug) : `docs/${slug}.md`;
        const path = docPath(slug);
        let text: string;
        try {
          if (remote) {
            const file = await repoFile(source, host);
            text = file.text;
            if (file.fallback) failed = true; // GitLab's copy: kept only briefly, as after a failure
          } else text = await readFile(join(CONTENT, `${slug}.md`), "utf8");
        } catch (error) {
          console.error(`Couldn't load ${source}:`, error);
          failed = true;
          const title = API_TITLES[slug] ?? slug;
          const link = `${REPO_URL}/blob/main/${source}`;
          return {
            slug,
            path,
            group,
            title,
            lede: `This page couldn't be loaded just now. Read it in the repository: <a href="${link}">${source}</a>.`,
            description: title,
            html: "",
            headings: [],
            source,
            api: remote,
            missing: true,
          };
        }
        text = text.replace(/\r\n?/g, "\n");
        if (slug === "api" || slug.startsWith("api/")) {
          text = apiLinks(text.replace(/^<!--[\s\S]*?-->\n/, ""), source, slugs);
        } else if (slug.startsWith("tutorials/")) {
          text = tutorialLinks(text, source);
        }
        text = text.replaceAll("{{HARNESSES}}", harnesses);
        const m = text.match(/^# (.+)\n\n((?:[^\n]+\n)+)\n/);
        const title = m ? m[1].replace(/`/g, "").trim() : (API_TITLES[slug] ?? slug);
        const lede = m ? m[2].trim().replace(/\n/g, " ") : "";
        const body = m ? text.slice(m[0].length) : text.replace(/^# .+\n/, "");
        const headings: DocHeading[] = [];
        const html = markdown(body, headings, imageSize);
        return {
          slug,
          path,
          group,
          title,
          lede: inline(lede),
          description: plainText(lede).slice(0, 220),
          html,
          headings,
          source,
          api: remote,
          missing: false,
        };
      }),
    ),
  );
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  return docs;
}

export async function getDoc(slug: string) {
  const docs = await getDocs();
  const i = docs.findIndex((d) => d.slug === slug);
  if (i < 0) return null;
  return { doc: docs[i], prev: docs[i - 1] ?? null, next: docs[i + 1] ?? null };
}

export function searchIndex(docs: Doc[]): DocIndexEntry[] {
  return docs.map((d) => ({
    path: d.path,
    title: d.title,
    group: d.group,
    lede: d.description,
    headings: d.headings.map((h) => ({ id: h.id, text: h.text })),
  }));
}

export type DocSection = { href: string; page: string; heading: string; text: string };

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

function htmlToText(html: string) {
  return html
    .replace(/<button[^>]*>[\s\S]*?<\/button>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

export function sectionIndex(docs: Doc[]): DocSection[] {
  const out: DocSection[] = [];
  for (const doc of docs) {
    const parts = doc.html.split(/(?=<h[23] id=")/);
    for (const part of parts) {
      const id = part.match(/^<h[23] id="([^"]+)">([\s\S]*?)<\/h[23]>/);
      const heading = id ? htmlToText(id[2]) : doc.title;
      const text = htmlToText(id ? part.slice(id[0].length) : `${doc.lede} ${part}`);
      if (text) out.push({ href: id ? `${doc.path}#${id[1]}` : doc.path, page: doc.title, heading, text });
    }
  }
  return out;
}
