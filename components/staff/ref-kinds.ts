import { gitlabMergeRequests, kindsOf, NO_KINDS, type RefKinds } from "../code-host.ts";

// Which GitHub-era #n typed in the staff dashboards are merge requests on GitLab. The numbers come from Kira's API
// after sign-in, so the server never sees them: the browser asks GitLab's public API itself (no token; it answers any
// origin without a preflight). Numbers asked in the same tick share requests. A number GitLab couldn't be asked about
// stays text (code-host.ts refHref) and is asked again after `retryMs`.
export function createRefKinds(fetchFn: typeof fetch = (...args) => fetch(...args), retryMs = 60_000) {
  const known = new Map<number, RefKinds>();
  const asking = new Set<number>();
  const retryAt = new Map<number, number>();
  const listeners = new Set<() => void>();
  let queue: number[] = [];

  async function flush() {
    const asked = queue;
    queue = [];
    const lookup = await gitlabMergeRequests("horizon", asked, fetchFn);
    if (lookup.errors.length) console.error(`Couldn't read GitLab's merge requests: ${lookup.errors.join("; ")}`);
    const checked = new Set(lookup.checked);
    for (const n of asked) {
      asking.delete(n);
      if (!checked.has(n)) retryAt.set(n, Date.now() + retryMs);
      known.set(n, kindsOf([n], { mrs: lookup.mrs.filter((m) => m === n), checked: checked.has(n) ? [n] : [] }));
    }
    notify();
    // Renders ask again for what stayed unresolved; nothing else may render the link once the wait is over.
    if (asked.some((n) => !checked.has(n))) setTimeout(notify, retryMs);
  }

  function notify() {
    for (const listener of listeners) listener();
  }

  return {
    // The kinds known for n, or undefined while it is unknown. Asks GitLab for an unknown n, and for an unresolved one
    // once retryMs has passed.
    get(n: number): RefKinds | undefined {
      const kinds = known.get(n);
      if (kinds && !kinds.unresolved.has(n)) return kinds;
      if (!asking.has(n) && Date.now() >= (retryAt.get(n) ?? 0)) {
        asking.add(n);
        if (!queue.length) setTimeout(flush, 0);
        queue.push(n);
      }
      return kinds;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const refKinds = createRefKinds();
export { NO_KINDS };
