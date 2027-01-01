import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CreatorCharts } from "@/components/creator-charts";
import { Avatar } from "@/components/creators-list";
import { getCreator } from "@/components/mods-data";
import { GitHubStars } from "@/components/mods-ui";
import { PixelAurora } from "@/components/pixel-aurora";
import { pageMetadata } from "@/components/site";

type Props = PageProps<"/mods/creators/[login]">;
const WIDE = "mx-auto w-full max-w-6xl px-6 lg:px-10";
const number = (n: number) => n.toLocaleString("en-US");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getCreator((await params).login);
  if (!found) return { title: "Not in the registry · Horizon mods", robots: { index: false } };
  const { login, downloads, mods, rank } = found.creator;
  return pageMetadata({
    title: `${login}'s mods for Horizon`,
    description: `${mods.length} ${mods.length === 1 ? "project" : "projects"} by ${login} in Horizon's registry, ${number(downloads)} downloads: number ${rank} of ${found.of} creators.`,
    path: `/mods/creators/${login}`,
  });
}

function BackLink() {
  return (
    <Link href="/mods/creators" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
      ← Top creators
    </Link>
  );
}

async function CreatorContent({ params }: Pick<Props, "params">) {
  const found = await getCreator((await params).login);
  if (!found) notFound();
  const { creator: c, of, ahead } = found;
  return (
    <>
      <section className="relative isolate overflow-hidden pt-32 pb-12 sm:pt-40 sm:pb-16">
        <PixelAurora moonTop={104} className="absolute top-0 left-0 -z-10" />
        <div className={WIDE}>
          <BackLink />
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <Avatar login={c.login} size={80} className="rounded-2xl" />
            <div className="min-w-0">
              <h1 className="font-display text-[clamp(2.25rem,5.5vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.035em] break-words text-white">@{c.login}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/60">
                <span>
                  {c.mods.length} {c.mods.length === 1 ? "project" : "projects"}
                </span>
                {c.stars > 0 && (
                  <>
                    <span aria-hidden>·</span>
                    <GitHubStars stars={c.stars} />
                  </>
                )}
                <span aria-hidden>·</span>
                <a href={`https://github.com/${c.login}`} className="text-[#c4b5ff] underline underline-offset-4 hover:text-white">
                  GitHub
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#0c0718] py-12 sm:py-16">
        <div className={WIDE}>
          <CreatorCharts
            login={c.login}
            mods={c.mods}
            downloads={c.downloads}
            rank={`#${c.rank}`}
            rankNote={ahead ? `of ${of} · ${number(ahead.downloads - c.downloads)} behind @${ahead.login}` : `of ${of}`}
          />
        </div>
      </section>
    </>
  );
}

export default function CreatorPage({ params }: Props) {
  return (
    <main>
      <Suspense
        fallback={
          <div className={`${WIDE} pt-32 pb-12 sm:pt-40 sm:pb-16`}>
            <BackLink />
            <div className="mt-6 h-20 w-72 max-w-full rounded-2xl bg-white/[0.05]" />
          </div>
        }
      >
        <CreatorContent params={params} />
      </Suspense>
    </main>
  );
}
