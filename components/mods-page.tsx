import Link from "next/link";
import { format, getMessages, NUMBER_LOCALE, rich, type Locale } from "@/components/i18n";
import type { ModsFeed } from "@/components/mods-feed";
import { getModRatings, getModsFeed } from "@/components/mods-data";
import { ModsList } from "@/components/mods-list";
import { summarize } from "@/components/mods-logic";

// While the list is the mirror's copy: since when, and that the mirror launcher installs these mods.
export function ModsMirrorNotice({ feed, locale, className = "" }: { feed: Pick<ModsFeed, "source" | "generated"> | null; locale: Locale; className?: string }) {
  if (feed?.source !== "mirror") return null;
  const t = getMessages(locale).mods;
  const date = feed.generated
    ? new Intl.DateTimeFormat(NUMBER_LOCALE[locale], { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(feed.generated))
    : null;
  return (
    <p className={`text-sm text-white/50 ${className}`}>
      {rich(date ? format(t.mirror, { date }) : t.mirrorUndated, {
        download: (chunks) => (
          <Link href="/download" className="text-white/75 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}

// The list's own words are translated; what the registry holds (names, summaries, authors) stays as its authors wrote it.
export async function ModsPage({ locale }: { locale: Locale }) {
  const t = getMessages(locale).mods;
  const [feed, ratings] = await Promise.all([getModsFeed(), getModRatings()]);
  const mods = feed?.projects ?? null;

  return (
    <main>
      <section className="pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="mx-auto w-full max-w-6xl px-6 lg:px-10">
          <h1 className="sr-only">{t.srTitle}</h1>
          <ModsMirrorNotice feed={feed} locale={locale} className="mb-6" />
          {mods ? (
            <ModsList projects={mods.map(summarize)} ratings={ratings} t={t.list} numberLocale={NUMBER_LOCALE[locale]} />
          ) : (
            <div className="rounded-2xl bg-[#18112c] px-6 py-10">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-white">{t.unreachable.title}</h2>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/60">{t.unreachable.body}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
