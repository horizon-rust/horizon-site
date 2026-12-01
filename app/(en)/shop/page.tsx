import type { Metadata } from "next";
import { getReleases, launcherBuild } from "@/components/github-releases";
import { LauncherLink } from "@/components/launcher-download";
import { PixelAurora } from "@/components/pixel-aurora";
import { pageMetadata } from "@/components/site";

// The shop is closed by council decision D31 (P57, 2026-12-01): no new purchases or claims. Cosmetics people already
// own keep working in game (the launcher's Wardrobe reads the cosmetics service, which keeps all its data). The shop's
// components (components/shop/, components/shop-data.ts) stay in the repository for a reopening, which needs a new vote.

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Shop · Horizon",
    description: "Horizon's cosmetics shop is closed. Cosmetics you already own keep working in game.",
    path: "/shop",
  }),
  robots: { index: false, follow: false },
};

const LINK = "text-[#c4b5ff] underline decoration-[#c4b5ff]/40 underline-offset-4 transition-colors hover:text-white";

export default async function ShopPage() {
  const launcher = launcherBuild(await getReleases());
  return (
    <main>
      <section aria-labelledby="shop-title" className="relative isolate overflow-hidden">
        <PixelAurora className="absolute top-0 left-0 -z-10 opacity-50" moonTop={84} />
        <div className="mx-auto w-full max-w-3xl px-6 pt-28 pb-20 sm:pt-36 sm:pb-28 lg:px-10">
          <h1 id="shop-title" className="font-display text-[clamp(2.5rem,6vw,4rem)] leading-none font-semibold tracking-[-0.04em] text-white">
            Shop
          </h1>
          <div className="mt-8 rounded-2xl bg-white/[0.06] p-6 text-[15px] leading-relaxed text-white/70">
            <p className="font-medium text-white">The shop is closed.</p>
            <p className="mt-3">
              Nothing can be bought or claimed for now. Cosmetics you already own stay yours and keep working in game: wear them from the{" "}
              <LauncherLink build={launcher} className={LINK}>
                Horizon launcher
              </LauncherLink>
              &apos;s Wardrobe.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
