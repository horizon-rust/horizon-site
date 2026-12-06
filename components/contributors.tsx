import Image from "next/image";
import { cacheLife } from "next/cache";
import { readContributorsFile, type ContributorsFile } from "@/components/contributors-data";
import { format, getMessages, NUMBER_LOCALE, rich, type Locale } from "@/components/i18n";
import { ClaudeIcon, ExternalLinkIcon } from "@/components/icons";
import { codeUrl, REPO_URL } from "@/components/code-host";
import { getCodeHost } from "@/components/github-releases";
import snapshot from "@/data/contributors-snapshot.json";

const REPO = "horizon-rust/horizon";

type TeamMember = {
  login: string;
  name: string;
  role?: "founder" | "webDeveloper";
  avatar: string;
  url: string;
};

const HORIZON_TEAM: TeamMember[] = [
  { login: "ludovic111", name: "Ludovic Marie", role: "founder", avatar: "https://avatars.githubusercontent.com/u/136255825?v=4", url: "https://github.com/ludovic111" },
  { login: "kacpherek", name: "Kacper", avatar: "https://avatars.githubusercontent.com/u/54669067?v=4", url: "https://github.com/kacpherek" },
  { login: "Online5277", name: "Cosmic", avatar: "https://avatars.githubusercontent.com/u/84875247?v=4", url: "https://github.com/Online5277" },
  { login: "levzzz5154", name: "levzzz", avatar: "https://avatars.githubusercontent.com/u/86072227?v=4", url: "https://github.com/levzzz5154" },
  { login: "rdbtCVS", name: "rdbt", avatar: "https://avatars.githubusercontent.com/u/87152661?v=4", url: "https://github.com/rdbtCVS" },
  { login: "dezer-x", name: "Anthony S", role: "webDeveloper", avatar: "/media/anthony-s.webp", url: "https://dezerx.com" },
  { login: "NikitaMGrimm", name: "Nikita Grimm", avatar: "https://avatars.githubusercontent.com/u/65914808?v=4", url: "https://github.com/NikitaMGrimm" },
];

const FEATURED = 8;

export type Contributor = { login: string; avatar: string; url: string; prs: number; reviews: number };

// The last list read from GitHub, for when a later read fails.
let lastGood: Contributor[] | null = null;

// Everyone who worked on a merged pull request or reviewed someone else's, here and in the mod fork before the mod
// API merge, most first. The counting happens in scripts/contributors-data.mjs; without its file the list is the
// snapshot in data/, never GitHub's commit counts.
export async function getContributors(): Promise<Contributor[]> {
  const fresh = await readContributors();
  if (fresh) lastGood = fresh;
  return lastGood ?? toContributors(snapshot);
}

async function readContributors(): Promise<Contributor[] | null> {
  "use cache";
  try {
    const file = await readContributorsFile();
    cacheLife("hours");
    return toContributors(file);
  } catch (error) {
    console.error("Couldn't read contributors.json from horizon-site's contributors-data branch:", error);
    cacheLife("minutes");
    return null;
  }
}

const toContributors = (file: ContributorsFile): Contributor[] =>
  file.contributors.map((c) => ({ login: c.login, avatar: c.avatarUrl, url: `https://github.com/${c.login}`, prs: c.prs, reviews: c.reviews }));

export async function Contributors({ locale }: { locale: Locale }) {
  const { common, home } = getMessages(locale);
  const t = home.contributors;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[locale]);
  const workOf = (c: Contributor) => format(t.work, { prs: fmt(c.prs), reviews: fmt(c.reviews) });
  const [contributors, host] = await Promise.all([getContributors(), getCodeHost()]);
  const knownLogins = new Set(contributors.map((c) => c.login.toLowerCase()));
  const extraTeamCount = HORIZON_TEAM.filter((m) => !knownLogins.has(m.login.toLowerCase())).length;
  const featured = contributors.slice(0, FEATURED);
  const rest = contributors.slice(FEATURED);

  return (
    <section id="contributors" aria-labelledby="contributors-title" className="scroll-mt-14 pb-8">
      <div className="mx-auto w-full max-w-6xl px-6 lg:px-10">
        <div className="reveal flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white/60">{t.eyebrow}</p>
            <h2
              id="contributors-title"
              className="group mt-5 font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-white"
            >
              {contributors.length > 0 ? (
                <span className="relative">
                  {format(t.title, { n: contributors.length + extraTeamCount })}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-[0.2em] left-full ml-3 hidden translate-y-1 items-center gap-1.5 font-sans text-lg font-medium tracking-normal whitespace-nowrap text-[#d97757] opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
                  >
                    {rich(t.claude, {
                      claude: () => <ClaudeIcon className="size-[1.1em] transition-transform duration-700 group-hover:rotate-90" />,
                    })}
                  </span>
                </span>
              ) : (
                t.titleFallback
              )}
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-white/60">
              {format(t.lead, { repo: REPO })}
            </p>
          </div>
          <a
            href={codeUrl(`${REPO_URL}/graphs/contributors`, host)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-medium text-[#a98fff] underline decoration-[#a98fff]/40 underline-offset-4 transition-colors hover:text-[#c4b5ff] hover:decoration-[#c4b5ff]"
          >
            {t.all}
            <ExternalLinkIcon className="size-4" />
            <span className="sr-only">{common.newTab}</span>
          </a>
        </div>

        <div className="reveal mt-10">
          <h3 className="text-xs font-medium tracking-[0.08em] text-white/45 uppercase">{t.teamTitle}</h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {HORIZON_TEAM.map((m) => (
              <li key={m.login} className="flex">
                <a
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full flex-col items-center rounded-xl bg-white/[0.04] px-3 py-4 text-center transition-colors outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[#a98fff]"
                >
                  <Image src={m.avatar} alt="" width={60} height={60} className="size-[60px] shrink-0 rounded-full object-cover" />
                  <span className="mt-3 w-full truncate text-sm font-medium text-white">{m.name}</span>
                  <span className="mt-0.5 text-xs text-white/45">{m.role ? t[m.role] : t.teamMember}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="reveal mt-8">
          <h3 className="text-xs font-medium tracking-[0.08em] text-white/45 uppercase">{t.topTitle}</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((c) => (
              <li key={c.login} className="flex">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center gap-3.5 rounded-xl bg-white/[0.04] px-4 py-3.5 transition-colors outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[#a98fff]"
                >
                  <Image src={c.avatar} alt="" width={56} height={56} className="size-14 shrink-0 rounded-full object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium text-white">{c.login}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-white/50 tabular-nums">
                      <span className="block">
                        <strong className="font-medium text-white/80">{fmt(c.prs)}</strong> {t.prsLabel}
                      </span>
                      <span className="block">
                        <strong className="font-medium text-white/80">{fmt(c.reviews)}</strong> {t.reviewsLabel}
                      </span>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {rest.length > 0 && (
          <ul className="reveal mt-6 flex flex-wrap gap-2">
            {rest.map((c) => (
              <li key={c.login}>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  title={`${c.login} · ${workOf(c)}`}
                  className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#a98fff]"
                >
                  <Image
                    src={c.avatar}
                    alt={c.login}
                    width={40}
                    height={40}
                    className="size-10 rounded-full bg-white/[0.06] transition-transform motion-safe:hover:-translate-y-0.5"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
