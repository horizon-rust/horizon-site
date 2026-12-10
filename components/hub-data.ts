import { cacheLife, cacheTag } from "next/cache";
import { fetchMainFile, TAGS } from "@/components/github-fresh";
import { answeredBy, codeHostName, gitlabMergeRequests, type CodeHost } from "@/components/code-host";
import { getCodeHost } from "@/components/github-releases";
import { githubFetch } from "@/components/github-api";
import { boardFrom, REPO, slimIssue, type HubIssue, type Roadmap } from "@/components/hub-logic";

const FRESH = { stale: 300, revalidate: 900, expire: 86400 };

export async function getRoadmap(): Promise<Roadmap | null> {
  return roadmapFrom(await getCodeHost());
}

async function roadmapFrom(host: CodeHost): Promise<Roadmap | null> {
  "use cache";
  cacheTag(TAGS.main);
  try {
    const res = await fetchMainFile(REPO, "roadmap/roadmap.json", host);
    if (!res.ok) throw new Error(`${codeHostName(answeredBy(res))} responded ${res.status} ${res.statusText}`);
    const roadmap: Roadmap = await res.json();
    if (answeredBy(res) === host) cacheLife(FRESH);
    else cacheLife("minutes");
    return roadmap;
  } catch (error) {
    console.error(`Couldn't load the roadmap for ${REPO}:`, error);
    cacheLife("minutes");
    return null;
  }
}

export async function getHubIssues(): Promise<HubIssue[] | null> {
  "use cache";
  cacheTag(TAGS.issues);
  const list: HubIssue[] = [];
  try {
    for (let page = 1; page <= 3; page++) {
      const res = await githubFetch(`/repos/${REPO}/issues?state=open&per_page=100&page=${page}`);
      if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
      const batch = await res.json();
      list.push(...batch.map(slimIssue));
      if (batch.length < 100) break;
    }
    const res = await githubFetch(`/repos/${REPO}/issues?state=closed&sort=updated&direction=desc&per_page=100`);
    if (!res.ok) throw new Error(`GitHub responded ${res.status} ${res.statusText}`);
    list.push(...(await res.json()).map(slimIssue));
  } catch (error) {
    console.error(`Couldn't load the issues for ${REPO}:`, error);
    cacheLife("minutes");
    return null;
  }
  cacheLife(FRESH);
  return [...new Map(list.map((i) => [i.n, i])).values()];
}

export async function getBoard() {
  "use cache";
  cacheTag(TAGS.main, TAGS.issues);
  const [issues, roadmap] = await Promise.all([getHubIssues(), getRoadmap()]);
  if (!issues || !roadmap) {
    cacheLife("minutes");
    return null;
  }
  cacheLife(FRESH);
  return boardFrom(issues, roadmap);
}

// Which of the hub's GitHub-era #n are merge requests on GitLab, for the links while GitLab is the code host
// (code-host.ts). `iids` comes sorted, so the same numbers share one cache entry. Batches GitLab answered keep their
// result; numbers of a batch it didn't stay unresolved (shown as text), and that answer is kept only briefly.
export async function getGitLabMergeRequests(iids: number[]): Promise<{ mrs: number[]; checked: number[] }> {
  "use cache";
  cacheTag(TAGS.issues);
  const { mrs, checked, errors } = await gitlabMergeRequests("horizon", iids);
  if (errors.length) {
    console.error(`Couldn't read GitLab's merge requests for ${errors.length} batch(es): ${errors.join("; ")}`);
    cacheLife("minutes");
  } else cacheLife(FRESH);
  return { mrs, checked };
}
