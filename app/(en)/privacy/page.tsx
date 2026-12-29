import Link from "next/link";
import type { ReactNode } from "react";
import { Contact, PADDLE_PRIVACY, SELLER } from "@/components/legal";
import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata({
  title: "Privacy · Horizon",
  description:
    "What Horizon stores on the website, how the game counts players and shares presence, and how to manage optional reports.",
  path: "/privacy",
});

const LINK = "text-[#c4b5ff] underline decoration-[#c4b5ff]/40 underline-offset-4 transition-colors hover:text-white";

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Part({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <h2 className="font-display text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-white">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Key({ children }: { children: ReactNode }) {
  return <code className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[0.88em] text-[#e7e1ff]">{children}</code>;
}

export default function PrivacyPage() {
  return (
    <main>
      <article className="mx-auto w-full max-w-3xl px-6 pt-32 pb-20 text-[16px] leading-relaxed text-pretty text-white/70 sm:pt-40 sm:pb-28 lg:px-10">
        <p className="text-sm font-medium text-white/60">Privacy</p>
        <h1 className="mt-4 font-display text-[clamp(2.25rem,6vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-white">
          <span className="block">What Horizon</span>
          <span className="text-accent block pb-1">shares and stores.</span>
        </h1>
        <p className="mt-6 text-lg text-white/70">
          Read about the website below or jump to <a href="#game" className={LINK}>the launcher and game</a> for
          player counts, account visibility and optional reports.
        </p>

        <Part title="Visiting the site">
          <ul className="list-disc space-y-2 pl-5 marker:text-white/30">
            <li>No cookies for visitors. Signing in, as a staff member or to submit or rate a mod, sets one session cookie.</li>
            <li>No analytics, trackers or ads.</li>
            <li>The site keeps a one-way hash of your IP address when you open a release, so each release counts each visitor once.</li>
            <li>A few choices you make stay in your own browser, and never leave it.</li>
          </ul>
        </Part>

        <Part title="Release views">
          <p>
            Each release on <Link href="/releases" className={LINK}>Releases</Link> shows how many people opened it. When you open one, the server turns
            your IP address into a one-way hash, using a secret key that stays on the server, and keeps that hash next to the release. The address itself
            is never stored, and the hash can&apos;t be turned back into it. The same address opening the same release again counts once.
          </p>
          <p>
            The hashes are used only to keep those counts, are not linked to anything else, and are never shared. Only the number of views is shown.
          </p>
        </Part>

        <Part title="What stays in your browser">
          <p>Your browser saves the following preferences on this device. It never sends them to the server.</p>
          <ul className="list-disc space-y-2 pl-5 marker:text-white/30">
            <li>
              <Key>horizon:seen-releases</Key>: which releases you have opened, so the list can mark new ones.
            </li>
            <li>
              <Key>horizon:partners-hidden</Key>: that you hid the partner banner.
            </li>
          </ul>
          <p>
            If you open a ban appeal link, the site saves the link token in your browser and sends it to Kira to show your cases and appeals.
            Signing out of the appeal page removes the token. Clearing this site&apos;s data removes the token and preferences.
          </p>
        </Part>

        <Part title="What your browser loads from GitHub">
          <p>
            Contributors&apos; and mod authors&apos; pictures come from avatars.githubusercontent.com, mod icons from horizon-rust.github.io, and every
            download from github.com. Those requests go from your browser to GitHub, and{" "}
            <Out href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub&apos;s privacy statement</Out> covers
            them. Nothing else on this site is loaded from another company, except in the shop (/shop and /shop/pay): once you
            start a claim or a purchase there, it loads Paddle.js from cdn.paddle.com, and Paddle&apos;s checkout runs in it under{" "}
            <Out href="https://www.paddle.com/legal/privacy">Paddle&apos;s privacy policy</Out>. The face shown to confirm a Minecraft account is that
            account&apos;s skin, loaded from textures.minecraft.net (Mojang).
          </p>
        </Part>

        <Part title="Signing in">
          <p>
            The staff dashboards and the mod registry&apos;s sign-in are run by the Horizon project&apos;s own services; this site only passes your requests on
            to them. Signing in to the dashboards sets an HttpOnly session cookie from Kira, Horizon&apos;s Discord bot, that ends after 12 hours without use
            and 7 days at most. Signing in with GitHub to submit or rate a mod sets the registry&apos;s session cookie for 12 hours, or until you sign out. Both
            go only to the service that set them, and the Horizon project is responsible for what those services keep.
          </p>
        </Part>

        <Part title="What the server fetches">
          <p>
            To show releases, contributors and mods, the server fetches them from GitHub, from Horizon&apos;s mod registry and from the
            registry&apos;s ratings. The Players page&apos;s counts come from Horizon&apos;s telemetry server through this site&apos;s server too, so your
            browser never contacts it. Those requests carry nothing about you.
          </p>
        </Part>

        <Part id="game" title="The launcher and game">
          <p>
            Two features are on by default in the official game. The anonymous player count and account presence
            have separate controls. Turning off optional reports leaves both settings unchanged.
          </p>
          <h3 id="the-im-playing-ping" className="scroll-mt-24 text-lg font-semibold text-white">The “I’m playing” ping</h3>
          <p>
            The game sends a random session number, game version, operating system and whether a LAN or friends
            world is open. It sends this once a minute and when sharing starts or stops. The number changes each
            time you start the game. The service counts sessions heard from in the last two minutes and keeps
            only totals for the history. Turn off the ping in the launcher under Settings → Data collection and restart the game.
          </p>
          <h3 className="text-lg font-semibold text-white">Account visibility</h3>
          <p>
            With <strong>Show me as Horizon</strong> on, the signed-in game tells the cosmetics service at startup
            and once an hour that your Minecraft account is playing Horizon. Anyone can check whether an account
            played in the last three hours. Turn this off in Extras → Cosmetics to remove your listing.
          </p>
          <p>
            <strong>Horizon logos</strong> is also on by default. To stop new lookups of other players&apos;
            account IDs, turn off Horizon logos and set <strong>Other players&apos; cosmetics</strong> to Hidden.
            If Hidden is already displayed, cycle back to it to save your choice. Otherwise, acquiring your first cosmetic
            can change the default to Shown. Requests already in the queue can still finish or retry. See the <Out href="https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md#horizon-players-mark">cosmetics guide</Out>.
          </p>
          <h3 className="text-lg font-semibold text-white">Optional reports</h3>
          <p>
            Performance statistics, crash reports, bug reports and benchmark uploads are off by default. Manage each
            in the launcher under Settings → Data collection. Use <strong>Delete my data</strong> to request removal
            of uploads linked to this installation. The{" "}
            <Out href="https://github.com/horizon-rust/horizon/blob/main/docs/telemetry.md">reporting guide</Out> explains
            the fields, retention and deletion limits. For questions about the project&apos;s services, contact <Contact />.
          </p>
        </Part>

        <Part title="Cosmetics and purchases">
          <p>
            Horizon&apos;s cosmetics service is run by {SELLER}, who is responsible for what it keeps. You claim and buy cosmetics on this site&apos;s
            shop, without signing in: your browser sends the Minecraft name you type to the service (cosmetics.playhorizon.dev), which looks it up
            in Mojang&apos;s public profiles and keeps the answer in memory for ten minutes. For each Minecraft account, keyed by its UUID, the service
            keeps:
          </p>
          <ul className="list-disc space-y-2 pl-5 marker:text-white/30">
            <li>the items it owns and since when, what it wears, whether its cosmetics are hidden, and when it claimed the founder set;</li>
            <li>
              if the founder set was claimed in the launcher&apos;s Wardrobe because Paddle doesn&apos;t serve your country: that country&apos;s
              two-letter code. The service finds it from your IP address in a database it holds itself (IP geolocation by{" "}
              <Out href="https://db-ip.com">DB-IP</Out>, CC BY 4.0) and keeps the country only, never the address;
            </li>
            <li>
              for each order: Paddle&apos;s transaction id, the item, the amount and currency paid, its state (paid, refunded, disputed) and its date,
              so the launcher can show your purchase history and refunds can take the item back.
            </li>
          </ul>
          <p>
            Nothing else: no name, email, address or payment details. Paddle.com, the merchant of record, takes the payment and keeps your email,
            country and payment details under <Out href={PADDLE_PRIVACY}>Paddle&apos;s privacy policy</Out>; of what Paddle sends, the service keeps
            only the lines above. Orders are kept as long as tax law requires a record of them. To see or delete
            what the service holds about your account, write to <Contact />.
          </p>
        </Part>

        <Part title="Who is responsible, and your rights">
          <p>
            This website was primarily made by Anthony S of <Out href="https://dezerx.com">DezerX</Out> for the Horizon project. You can ask
            what it holds about you, or have it deleted, by writing to <Contact />. Because only a hash of your address is kept, include the IP address you used,
            so your entry can be found. You can also complain to the data protection authority where you live.
          </p>
          <p className="text-sm text-white/45">Last updated on 24 November 2026.</p>
        </Part>
      </article>
    </main>
  );
}
