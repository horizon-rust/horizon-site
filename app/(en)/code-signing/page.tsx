import Link from "next/link";
import { REPO_URL } from "@/components/code-host";
import { LegalPage, LINK, Out, Part } from "@/components/legal";
import { pageMetadata } from "@/components/site";

export const metadata = pageMetadata({
  title: "Code signing policy · Horizon",
  description: "How Horizon's Windows downloads are to be signed, who may approve a signature, and what the programs send.",
  path: "/code-signing",
});

const COUNCIL = `${REPO_URL}/blob/main/.github/council.txt`;

// SignPath Foundation (signpath.org/terms) asks for this page, linked from the home and download pages, with its
// credit sentence, the team roles and the privacy policy. Once the first signed release is out, drop "is applying".
export default function CodeSigningPage() {
  return (
    <LegalPage
      kicker="Code signing"
      title="Code signing"
      accent="policy"
      intro={
        <p>
          Horizon is applying to SignPath Foundation to sign its Windows programs. Until it is approved, Windows downloads are not
          code-signed.
        </p>
      }
    >
      <Part title="Who signs">
        <p>
          Once approved: Free code signing provided by <Out href="https://signpath.io">SignPath.io</Out>, certificate by{" "}
          <Out href="https://signpath.org">SignPath Foundation</Out>.
        </p>
        <p>
          Only programs built from <Out href={REPO_URL}>Horizon&apos;s public source code</Out> by its GitHub Actions release workflows will be
          submitted for signing.
        </p>
      </Part>

      <Part title="Team roles">
        <ul className="list-disc space-y-2 pl-5 marker:text-white/30">
          <li>
            Committers and reviewers: the Horizon Team, currently the same people as <Out href={COUNCIL}>the Horizon Council</Out>. Changes from
            anyone else are reviewed by a team member before they are merged.
          </li>
          <li>
            Approvers: <Out href={COUNCIL}>the Horizon Council</Out>. One of its members approves each signing request.
          </li>
        </ul>
        <p>Everyone in the organization must use two-factor authentication.</p>
      </Part>

      <Part title="Privacy">
        <p>
          <Out href={`${REPO_URL}/blob/main/docs/telemetry.md`}>Horizon&apos;s telemetry policy</Out> lists the reports you can opt in to and the
          anonymous &ldquo;I&apos;m playing&rdquo; ping, which is on until you turn it off in the launcher.
        </p>
        <p>
          Some features contact other services. <Out href={`${REPO_URL}/blob/main/docs/cosmetics.md`}>Cosmetics</Out> sends Minecraft account IDs
          to Horizon&apos;s cosmetics service.{" "}
          <Out href={`${REPO_URL}/blob/main/docs/play-with-friends.md`}>Playing with friends</Out> asks Cloudflare&apos;s and Google&apos;s STUN
          servers for your public address. Signing in uses Microsoft and Mojang, under{" "}
          <Out href="https://www.microsoft.com/privacy/privacystatement">Microsoft&apos;s privacy statement</Out>.
        </p>
        <p>
          What this website and the cosmetics service keep is on{" "}
          <Link href="/privacy" className={LINK}>
            the privacy page
          </Link>
          .
        </p>
      </Part>
    </LegalPage>
  );
}
