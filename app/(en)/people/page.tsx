import Image from "next/image";
import Link from "next/link";
import { DiscordIcon, GitHubIcon } from "@/components/icons";
import { DISCORD_URL } from "@/components/links";
import { getOrgChart, type OrgPerson } from "@/components/org-chart";
import { PixelAurora } from "@/components/pixel-aurora";
import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata({
  title: "Who runs Horizon",
  description: "Horizon’s council, team, moderators and support staff, with their roles on Discord.",
  path: "/people",
});

// Once the council runs Horizon (Kira sends a "council" tier), bans go through the council and the Chief of Mods.
const GOVERNED_TEXT: Record<string, { title: string; about: string; empty?: string }> = {
  chiefmod: { title: "🛡️ Chief of Mods", about: "Leads the moderators and can ban: the first person to reach for moderation questions." },
  mod: { title: "🛡️ Mods", about: "Keep the Discord server friendly: they time out members and delete messages. Bans go through the council and the Chief of Mods." },
};

// Kira returns roles in display order. Use its own title for any new role.
const TIER_TEXT: Record<string, { title: string; about: string; empty?: string }> = {
  owner: { title: "👑 Owner", about: "Owns the Discord server." },
  founder: { title: "👑 Founder", about: "Started Horizon." },
  council: { title: "🏛️ Council", about: "Council members vote on rules, membership, funding and the project's direction." },
  team: { title: "🌌 Horizon Team", about: "Maintainers and core contributors: they review and merge pull requests, and moderate too." },
  chiefmod: { title: "🛡️ Chief of Mods", about: "Leads the moderators: the first person to reach for moderation questions." },
  mod: { title: "🛡️ Mods", about: "Keep the Discord server friendly: they time out members and delete messages. Bans go through the Horizon Team." },
  seniormod: { title: "🛡️ Senior Mod", about: "" },
  juniormod: { title: "🛡️ Mod", about: "" },
  support: {
    title: "🤝 Support",
    about: "Help players in #horizon-support and mark their posts solved.",
    empty: "Nobody yet.",
  },
};

function PersonCard({ person }: { person: OrgPerson }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-4">
      {person.avatar ? (
        <Image src={person.avatar} alt="" width={40} height={40} className="size-10 shrink-0 rounded-full bg-white/[0.06]" />
      ) : (
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08] text-sm font-medium text-white/70">
          {[...person.name][0]?.toUpperCase()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-[15px] font-medium text-white">{person.name}</span>
          {person.job && <span className="max-w-full rounded-md bg-[#6b4bff]/20 px-2 py-0.5 text-xs font-medium wrap-anywhere text-[#d9ceff]">{person.job}</span>}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/45">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <DiscordIcon className="size-3.5 shrink-0" />
            <span className="sr-only">Discord: </span>
            <span className="truncate">{person.username}</span>
          </span>
          {person.github && (
            <a
              href={`https://github.com/${person.github}`}
              className="inline-flex min-w-0 items-center gap-1.5 text-white/60 transition-colors hover:text-white"
            >
              <GitHubIcon className="size-3.5 shrink-0" />
              <span className="sr-only">GitHub: </span>
              <span className="truncate">{person.github}</span>
            </a>
          )}
        </span>
      </span>
    </li>
  );
}

export default async function PeoplePage() {
  const tiers = await getOrgChart();
  const governed = tiers?.some((tier) => tier.key === "council");
  return (
    <main className="relative isolate overflow-hidden pt-36 pb-24 sm:pt-44">
      <PixelAurora moonTop={104} className="absolute top-0 left-0 -z-10" />
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <h1 className="font-display text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-white">Who runs Horizon</h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-white/60">
          These roles come from Horizon&apos;s Discord server and refresh every few minutes. To show your verified GitHub account, run <code className="text-white/75">/link-github &lt;your login&gt; credit:True</code> on Discord.
        </p>
        {tiers ? (
          <ol className="mt-8 ml-1 border-l border-white/[0.1]">
            {tiers.map((tier) => {
              const key = tier.key === "owner" && tier.post === "Founder" ? "founder" : tier.key;
              const t = (governed && GOVERNED_TEXT[key]) || TIER_TEXT[key] || { title: tier.post, about: "" };
              return (
                <li key={tier.key} id={`people-${tier.key}`} className="relative scroll-mt-40 pb-10 pl-6 last:pb-0 sm:pl-8">
                  <span aria-hidden className="absolute top-2 -left-[5px] size-2.5 rounded-full bg-[#a98fff] ring-4 ring-background" />
                  <h2 className="text-[17px] font-medium text-white">{t.title}</h2>
                  {t.about && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">{t.about}</p>}
                  {tier.people.length > 0 ? (
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {tier.people.map((p) => (
                        <PersonCard key={p.username || p.name} person={p} />
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-white/45">{t.empty ?? "Nobody right now."}</p>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/60">
            The list couldn&apos;t be loaded from Discord just now. The roles are on{" "}
            <a href={DISCORD_URL} className="text-[#a98fff] underline underline-offset-4">
              Horizon&apos;s Discord server
            </a>
            .
          </p>
        )}
        <p className="mt-10 flex gap-5 text-sm text-[#c4b5ff]">
          <Link href="/#contributors" className="hover:underline">All contributors</Link>
          <Link href="/staff/sign-in" className="hover:underline">Staff sign-in</Link>
        </p>
      </div>
    </main>
  );
}
