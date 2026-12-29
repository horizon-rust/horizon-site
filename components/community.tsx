import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { CopyServerIp } from "@/components/copy-server-ip";
import { format, getMessages, type Locale, type Messages } from "@/components/i18n";
import { codeUrl, REPO_URL, type CodeHost } from "@/components/code-host";
import { DiscordIcon, DollarIcon, GitHubIcon, GitLabIcon, HorizonMark, ShieldIcon } from "@/components/icons";
import { BUILD_URL, DISCORD_URL, SMP_ADDRESS, SMP_MC_VERSION, SPONSOR_URL } from "@/components/links";
import { PixelAurora } from "@/components/pixel-aurora";

const SMP_FEATURES = ["survival", "economy", "claims", "auction"] as const;

const GLASS = {
  card: "bg-white/[0.06] backdrop-blur-xl hover:bg-white/[0.1] focus-visible:ring-[#a98fff]",
  icon: "text-white/80 group-hover:text-white group-focus-visible:text-white",
  title: "text-white",
  body: "text-white/75",
};

const DISCORD = {
  card: "bg-[#5865f2] hover:bg-[#4752c4] focus-visible:ring-white",
  icon: "text-white",
  title: "text-white",
  body: "text-white",
};

const LIGHT = {
  card: "bg-white hover:bg-[#ece8f7] focus-visible:ring-[#a98fff]",
  icon: "text-background",
  title: "text-background",
  body: "text-background/70",
};

type Card = {
  key: keyof Messages["home"]["community"]["links"];
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: typeof GLASS;
};

const links = (host: CodeHost): Card[] => [
  { key: "discord", href: DISCORD_URL, icon: DiscordIcon, tone: DISCORD },
  { key: "sponsor", href: SPONSOR_URL, icon: DollarIcon, tone: GLASS },
  { key: "source", href: codeUrl(REPO_URL, host), icon: host === "github" ? GitHubIcon : GitLabIcon, tone: LIGHT },
  { key: "build", href: BUILD_URL, icon: ShieldIcon, tone: GLASS },
];

export function Community({ locale, host }: { locale: Locale; host: CodeHost }) {
  const { community: t, smp: rawSmp } = getMessages(locale).home;
  const smp = {
    ...rawSmp,
    version: format(rawSmp.version, { mcVersion: SMP_MC_VERSION }),
    lead: format(rawSmp.lead, { mcVersion: SMP_MC_VERSION }),
    addressLabel: format(rawSmp.addressLabel, { mcVersion: SMP_MC_VERSION }),
  };
  return (
    <section
      id="community"
      aria-labelledby="community-title"
      className="relative isolate mb-8 scroll-mt-14 overflow-hidden py-16  sm:py-24"
    >
      <PixelAurora className="absolute top-0 left-0 -z-10" />

      <div className="mx-auto w-full max-w-6xl px-6 lg:px-10">
        <div className="reveal">
          <p className="text-sm font-medium text-white/60">{t.eyebrow}</p>
          <h2
            id="community-title"
            className="mt-5 font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-white"
          >
            {t.title}
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-white/60">
            {t.lead}
          </p>
        </div>

        <ul className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {links(host).map(({ key, href, icon: Icon, tone }) => (
            <li key={key} className="flex">
              <a
                href={href}
                className={`group flex w-full flex-col rounded-xl p-6 transition outline-none focus-visible:ring-2 motion-safe:hover:-translate-y-0.5 ${tone.card}`}
              >
                <span className={`flex items-center gap-2.5 text-[17px] font-medium ${tone.title}`}>
                  <Icon className={`size-5 shrink-0 transition-colors ${tone.icon}`} />
                  {t.links[key].title}
                </span>
                <span className={`mt-2 text-sm leading-relaxed text-pretty ${tone.body}`}>{t.links[key].body}</span>
              </a>
            </li>
          ))}
        </ul>

        <div
          id="smp"
          className="mt-4 scroll-mt-24 rounded-xl border border-white/[0.1] bg-white/[0.06] p-6 backdrop-blur-xl sm:mt-5 sm:p-7"
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:items-center lg:gap-10">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/70 sm:text-sm">
                <HorizonMark className="size-4 shrink-0" />
                <span>{smp.eyebrow}</span>
                <span aria-hidden className="text-white/30">
                  ·
                </span>
                <span className="text-[#c4b5ff]">{smp.version}</span>
              </p>
              <h3 className="mt-2.5 font-display text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl">
                {smp.title}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-pretty text-white/75 sm:text-[15px]">
                {smp.lead}
              </p>
              <ul aria-label={smp.featuresLabel} className="mt-4 flex flex-wrap gap-2">
                {SMP_FEATURES.map((key) => (
                  <li
                    key={key}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-white/85"
                  >
                    {smp.features[key]}
                  </li>
                ))}
                <li>
                  <Link href="/market" className="px-2 text-xs font-medium text-[#c4b5ff] underline underline-offset-4 hover:text-white">
                    {smp.market}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <CopyServerIp address={SMP_ADDRESS} t={smp} variant="card" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
