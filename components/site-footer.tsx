import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { codeUrl, REPO_URL, type CodeHost } from "@/components/code-host";
import { CodeHostIcon, HorizonMark, MicrosoftIcon, MojangIcon, RustIcon } from "@/components/icons";
import { getMessages, LOCALES, rich, type Locale } from "@/components/i18n";
import { localePath } from "@/components/i18n-text";
import { LanguageSwitch } from "@/components/language-switch";
import { SPONSOR_URL } from "@/components/links";

// Mojang's guidelines want these reachable from every page.
const LEGAL = [
  { href: "/privacy", key: "privacy" },
  { href: "/terms", key: "terms" },
  { href: "/refunds", key: "refunds" },
  { href: "/code-signing", key: "codeSigning" },
] as const;

const LEGAL_LINK =
  "font-medium text-white/80 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60";

const GITHUB_PRIVACY_URL = "https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement";

function Out({ href, newTab, children }: { href: string; newTab: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-white/70 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60"
    >
      {children}
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-sm font-medium text-white/80">{children}</h2>;
}

// Without `host` (site-shell.tsx's fallback, before the release feed is known) the repository link is left out; the
// licence links, the LGPL's source offer, still go to GitHub.
export function SiteFooter({ locale, host }: { locale: Locale; host?: CodeHost }) {
  const { common, footer: t } = getMessages(locale);
  const repo = (path = "") => codeUrl(`${REPO_URL}${path}`, host ?? "github");
  const out = (href: string) =>
    function OutLink(chunks: string) {
      return (
        <Out href={href} newTab={common.newTab}>
          {chunks}
        </Out>
      );
    };
  return (
    <footer className="mt-auto border-t border-white/[0.08]">
      <div className="mx-auto w-full max-w-6xl px-6 pt-14 pb-10 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between md:gap-16">
          <Link href={localePath(locale, "/")} className="flex shrink-0 items-center gap-2 text-white">
            <HorizonMark className="size-8" />
            <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">Horizon</span>
          </Link>
          <div className="flex max-w-xl items-center gap-4 md:flex-row-reverse md:text-right">
            <p className="text-[15px] leading-relaxed font-medium text-pretty text-white/80">{t.disclaimer}</p>
            <span className="flex shrink-0 items-center gap-3 text-white/45">
              <MojangIcon className="size-6" />
              <MicrosoftIcon className="size-5" />
            </span>
          </div>
        </div>

        <div className="mt-12 grid gap-10 text-sm leading-relaxed text-pretty text-white/50 md:grid-cols-3 md:gap-12">
          <div>
            <Heading>{t.whoTitle}</Heading>
            <p className="mt-3">
              {rich(t.who, {
                lu4ovic: out("https://lu4ovic.com"),
                collective: out(SPONSOR_URL),
                host: out("https://opencollective.com/opensource"),
                dezerx: out("https://dezerx.com"),
              })}
            </p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/people" className={LEGAL_LINK}>{t.people}</Link>
              <Link href="/docs/contributing" className={LEGAL_LINK}>{t.contribute}</Link>
              <Link href="/docs/troubleshooting#report" className={LEGAL_LINK}>{t.report}</Link>
            </p>
          </div>
          <div>
            <Heading>{t.licencesTitle}</Heading>
            <p className="mt-3">
              {rich(t.licences, { lgpl: out(repo("/blob/main/LICENSE")), mit: out(repo("/blob/main/LICENSES/MIT.txt")), ofl: out("https://openfontlicense.org") })}
            </p>
          </div>
          <div>
            <Heading>{t.privacyTitle}</Heading>
            <p className="mt-3">
              {rich(t.privacy, { github: out(GITHUB_PRIVACY_URL), telemetry: out("/privacy#game") })}
            </p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {LEGAL.map(({ href, key }) => (
                <Link key={href} href={href} className={LEGAL_LINK}>
                  {t.legal[key]}
                </Link>
              ))}
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="flex items-center gap-2">
              {t.madeInRust}
              <RustIcon className="size-4" />
            </p>
            {/* Blacksmith covers our CI build minutes and asked for its sponsor logo on the site. */}
            <a
              href="https://blacksmith.sh"
              target="_blank"
              rel="sponsored noopener"
              className="block opacity-80 transition-opacity hover:opacity-100"
            >
              <Image
                src="/media/blacksmith-powered.png"
                alt="CI powered by Blacksmith"
                width={736}
                height={252}
                className="h-12 w-auto rounded-md"
              />
              <span className="sr-only"> {common.newTab}</span>
            </a>
            {/* CodeRabbit sponsors PR reviews and asked for its sponsor logo and link on the site. */}
            <a
              href="https://coderabbit.link/horizon"
              target="_blank"
              rel="sponsored noopener"
              className="block opacity-80 transition-opacity hover:opacity-100"
            >
              <Image
                src="/media/coderabbit-dark.png"
                alt="Code reviews by CodeRabbit"
                width={2094}
                height={313}
                className="h-6 w-auto"
              />
              <span className="sr-only"> {common.newTab}</span>
            </a>
          </div>
          {/* One line on every width, so the language links add no height (horizon-site#29). */}
          <div className="flex items-center gap-4">
            <LanguageSwitch
              languages={LOCALES.filter((l) => l !== locale).map((l) => ({ locale: l, name: getMessages(l).languageName }))}
              className="transition-colors hover:text-white"
            />
            {host && (
              <a href={repo()} className="inline-flex items-center gap-2 transition-colors hover:text-white">
                <CodeHostIcon host={host} className="size-4" />
                horizon-rust/horizon
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
