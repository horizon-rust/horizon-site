import Image from "next/image";
import { CopyServerIp } from "@/components/copy-server-ip";
import { downloadBuild, getReleaseFeed } from "@/components/github-releases";
import { getMessages, rich, type Locale } from "@/components/i18n";
import { DiscordIcon, DownloadIcon, HorizonMark } from "@/components/icons";
import { LauncherLink } from "@/components/launcher-download";
import { SMP_ADDRESS, SMP_DISCORD_URL } from "@/components/links";

const FEATURE_KEYS = ["survival", "economy", "claims", "auction"] as const;

export async function SmpServer({ locale }: { locale: Locale }) {
  const { common, home } = getMessages(locale);
  const t = home.smp;
  const feed = await getReleaseFeed();
  const launcher = downloadBuild(feed);

  return (
    <section id="smp" aria-labelledby="smp-title" className="scroll-mt-14 pt-8 pb-14 sm:pt-12 sm:pb-20">
      <div className="reveal mx-auto w-full max-w-6xl px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[radial-gradient(ellipse_at_82%_20%,rgba(107,75,255,0.22),transparent_58%),linear-gradient(115deg,#170f2e,#120b24_55%,#1b1138)]">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[55%] [mask-image:linear-gradient(to_bottom,black_15%,transparent)] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[52%] lg:[mask-image:linear-gradient(to_right,transparent,black_65%)]">
              <Image
                src="/media/night-800.webp"
                alt=""
                fill
                sizes="(min-width: 1024px) 38rem, 100vw"
                className="object-cover opacity-25"
              />
            </div>
          </div>

          <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-12 lg:p-10">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white/70">
                <HorizonMark className="size-4 shrink-0" />
                <span>{t.eyebrow}</span>
                <span aria-hidden className="text-white/30">
                  ·
                </span>
                <span className="text-[#c4b5ff]">{t.version}</span>
              </p>

              <h2
                id="smp-title"
                className="mt-4 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-white"
              >
                {rich(t.title, {
                  accent: (chunks) => <span className="text-accent">{chunks}</span>,
                })}
              </h2>

              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-pretty text-white/70 sm:text-base">
                {t.lead}
              </p>

              <ul aria-label={t.featuresLabel} className="mt-5 flex flex-wrap gap-2">
                {FEATURE_KEYS.map((key) => (
                  <li
                    key={key}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.05] px-3 py-1.5 text-[13px] font-medium text-white/85"
                  >
                    {t.features[key]}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <CopyServerIp address={SMP_ADDRESS} t={t} variant="card" />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={SMP_DISCORD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#5865f2] px-4 text-sm font-medium text-white transition-colors hover:bg-[#4752c4] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                >
                  <DiscordIcon className="size-[17px] shrink-0" />
                  <span>{t.discord}</span>
                  <span className="sr-only"> {common.newTab}</span>
                </a>

                <LauncherLink
                  build={launcher}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-white/[0.08] px-4 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/[0.14] focus-visible:ring-2 focus-visible:ring-[#a98fff] focus-visible:outline-none"
                >
                  <DownloadIcon className="size-[17px] shrink-0" />
                  <span>{t.download}</span>
                </LauncherLink>
              </div>

              <p className="text-xs leading-relaxed text-white/55">{t.compatibilityNote}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
