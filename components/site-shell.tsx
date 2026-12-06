import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { downloadBuild, getCodeHost, getReleaseFeed } from "@/components/github-releases";
import { getMessages, type Locale } from "@/components/i18n";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

// The page around every page: one per language, since each language has its own root layout (app/(en), app/es) for
// its <html lang>. app/global-not-found.tsx draws it too.
export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html
      lang={locale}
      className={`${geist.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* The fallbacks come before the release feed is known, so they leave out the repository link: the header and
            footer that replace them link it on the host getCodeHost decides (code-host.ts). */}
        <Suspense fallback={<SiteHeader locale={locale} t={getMessages(locale).header} />}>
          <SiteNavigation locale={locale} />
        </Suspense>
        {children}
        <Suspense fallback={<SiteFooter locale={locale} />}>
          <SiteFooterWithFeed locale={locale} />
        </Suspense>
      </body>
    </html>
  );
}

async function SiteNavigation({ locale }: { locale: Locale }) {
  const [feed, host] = await Promise.all([getReleaseFeed(), getCodeHost()]);
  return (
    <SiteHeader
      locale={locale}
      t={getMessages(locale).header}
      releaseIds={feed?.releases.map((release) => release.id) ?? []}
      launcher={downloadBuild(feed)}
      host={host}
    />
  );
}

async function SiteFooterWithFeed({ locale }: { locale: Locale }) {
  return <SiteFooter locale={locale} host={await getCodeHost()} />;
}
