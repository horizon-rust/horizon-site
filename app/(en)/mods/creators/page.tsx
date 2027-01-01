import Link from "next/link";
import { CreatorsList } from "@/components/creators-list";
import { getCreators } from "@/components/mods-data";
import { PixelFire } from "@/components/pixel-fire";
import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata({
  title: "Top mod creators on Horizon",
  description: "Who makes the mods, shader packs and resource packs in Horizon's registry, ranked by downloads.",
  path: "/mods/creators",
});

export default async function CreatorsPage() {
  const creators = await getCreators();
  const total = (creators ?? []).reduce((n, c) => n + c.downloads, 0);
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <PixelFire className="absolute top-0 left-0 -z-10" />
        <div className="mx-auto w-full max-w-6xl px-6 pt-32 pb-28 sm:pt-40 sm:pb-36 lg:px-10">
          <Link href="/mods" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
            ← Every mod
          </Link>
          <h1 className="mt-5 font-display text-[clamp(2.25rem,6vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-white">
            <span className="block">Top creators</span>
            {total > 0 && <span className="text-accent block pb-1 tabular-nums">{total.toLocaleString("en-US")} downloads</span>}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/70">
            Everyone who publishes on Horizon&apos;s registry, ranked by the downloads of all their projects together. Open a creator to see their
            charts.
          </p>
        </div>
      </section>
      <div className="mx-auto w-full max-w-6xl px-6 pb-24 lg:px-10">
        {creators ? (
          <CreatorsList creators={creators} />
        ) : (
          <p className="rounded-2xl bg-[#18112c] px-6 py-10 text-[15px] text-white/60">The registry didn&apos;t answer. Try again in a few minutes.</p>
        )}
      </div>
    </main>
  );
}
