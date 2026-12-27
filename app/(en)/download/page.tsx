import { LinuxPackages } from "@/components/linux-packages";
import Link from "next/link";
import { DownloadStart } from "@/components/download-start";
import { downloadBuild, getReleaseFeed, RELEASES_URL, type LauncherTarget } from "@/components/github-releases";
import { releasePagesOf } from "@/components/release-feed";
import { AppleIcon, DownloadIcon, LinuxIcon, WindowsIcon } from "@/components/icons";
import { megabytes, TARGET_LABELS } from "@/components/launcher-platform";
import { LINK, NOT_OFFICIAL, Out } from "@/components/legal";
import { getMessages } from "@/components/i18n";
import { DISCORD_URL, DOWNLOAD_URL } from "@/components/links";
import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata({
  title: "Download · Horizon",
  description: "Download the Horizon launcher for Windows, macOS or Linux. It starts by itself for your computer.",
  path: "/download",
});

const TARGETS: { target: LauncherTarget; icon: typeof WindowsIcon }[] = [
  { target: "windows", icon: WindowsIcon },
  { target: "windows-arm64", icon: WindowsIcon },
  { target: "macos", icon: AppleIcon },
  { target: "macos-x64", icon: AppleIcon },
  { target: "linux", icon: LinuxIcon },
];

export default async function DownloadPage() {
  const feed = await getReleaseFeed();
  const launcher = downloadBuild(feed);
  // GitHub's release pages are linked only while GitHub serves Horizon; otherwise /releases lists the mirror's files,
  // and with no feed at all the community is the place to ask.
  const pages = releasePagesOf(feed);
  return (
    <main>
      <article className="mx-auto w-full max-w-3xl px-6 pt-32 pb-20 text-[16px] leading-relaxed text-pretty text-white/70 sm:pt-40 sm:pb-28 lg:px-10">
        <p className="text-sm font-medium text-white/60">{launcher ? `Launcher ${launcher.version}` : "Launcher"}</p>
        <h1 className="mt-4 font-display text-[clamp(2.25rem,6vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-white">
          <span className="block">Download</span>
          <span className="text-accent block pb-1">Horizon</span>
        </h1>

        <DownloadStart build={launcher} />
        {feed?.source === "mirror" && launcher && <p className="mt-4 text-sm text-white/50">{getMessages("en").common.releaseMirror}</p>}

        <section aria-labelledby="systems" className="mt-12">
          <h2 id="systems" className="font-display text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-white">
            Every system
          </h2>
          {launcher ? (
            <ul className="mt-4 divide-y divide-white/[0.08] rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.08]">
              {TARGETS.map(({ target, icon: Icon }) => {
                const file = launcher.files[target];
                if (!file) return null;
                return (
                  <li key={target}>
                    <a href={file.url} className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.04]">
                      <Icon className="size-4 shrink-0 text-white/75" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-white">{TARGET_LABELS[target]}</span>
                        <span className="block truncate text-sm text-white/50">
                          {file.name}
                          {file.version !== launcher.version && ` · ${file.version}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-white/50 tabular-nums">{megabytes(file.size)}</span>
                      <DownloadIcon className="size-4 shrink-0 text-white/75" />
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : pages === "none" ? (
            <p className="mt-4">
              The download mirror is down just now. Ask for help on <Out href={DISCORD_URL}>Discord</Out>.
            </p>
          ) : pages === "notes" ? (
            <p className="mt-4">
              Downloads are unavailable just now: GitHub isn&apos;t serving the release files and the download mirror is down.
              Ask for help on <Out href={DISCORD_URL}>Discord</Out>.
            </p>
          ) : pages === "site" ? (
            <p className="mt-4">
              The launcher files are on{" "}
              <Link href="/releases" className={LINK}>
                the releases page
              </Link>
              .
            </p>
          ) : (
            <p className="mt-4">They are all on GitHub, linked below.</p>
          )}
          {pages === "none" ? null : pages === "notes" ? (
            <p className="mt-4">
              What changed in each version:{" "}
              <Link href="/releases" className={LINK}>
                the release notes
              </Link>
              .
            </p>
          ) : pages === "site" ? (
            <p className="mt-4">
              Checksums and older versions:{" "}
              <Link href="/releases" className={LINK}>
                the releases page
              </Link>
              .
            </p>
          ) : (
            <p className="mt-4">
              ZIP and AppImage builds, checksums and older versions:{" "}
              <Out href={`${RELEASES_URL}?q=launcher&expanded=true`}>the launcher releases on GitHub</Out>.
            </p>
          )}
        </section>

        <LinuxPackages />

        <section aria-labelledby="next" className="mt-12">
          <h2 id="next" className="font-display text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-white">
            Then
          </h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            <li>Open the launcher. If you downloaded a file, install it first.</li>
            <li>Sign in with the Microsoft account that owns Minecraft: Java Edition.</li>
            <li>Install a version, choose Prepare once, then Play.</li>
          </ol>
          <p className="mt-4">
            Each system&apos;s steps, what you need and the macOS security prompt are in the{" "}
            <Link href={DOWNLOAD_URL} className={LINK}>
              install guide
            </Link>
            .
          </p>
        </section>

        <section aria-labelledby="signing" className="mt-12">
          <h2 id="signing" className="font-display text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-white">
            Code signing
          </h2>
          <p className="mt-4">
            Windows downloads are not code-signed yet. Horizon is applying for free signing by SignPath.io with a certificate from
            SignPath Foundation; see the{" "}
            <Link href="/code-signing" className={LINK}>
              code signing policy
            </Link>
            .
          </p>
        </section>

        <p className="mt-12 text-sm font-medium text-white/80">{NOT_OFFICIAL}</p>
      </article>
    </main>
  );
}
