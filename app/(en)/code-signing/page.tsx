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
// credit sentence, the team roles and the privacy policy. Once the first signed release is out, drop "applied".
export default function CodeSigningPage() {
  return (
    <LegalPage
      kicker="Code signing"
      title="Code signing"
      accent="policy"
      intro={
        <p>
          Horizon has applied to SignPath Foundation to sign its Windows programs. Until the application is approved, Windows downloads are not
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
            Committers and reviewers:{" "}
            <Out href="https://github.com/orgs/horizon-rust/teams/horizon-team">the Horizon Team</Out>. Changes from anyone else are reviewed by a
            team member before they are merged.
          </li>
          <li>
            Approvers: <Out href={COUNCIL}>the Horizon Council</Out>. One of its members approves each signing request.
          </li>
        </ul>
        <p>Everyone in the organization must use two-factor authentication.</p>
      </Part>

      <Part title="Privacy">
        <p>
          What the launcher and the game can send, and how to turn it off, is in{" "}
          <Out href={`${REPO_URL}/blob/main/docs/telemetry.md`}>Horizon&apos;s telemetry policy</Out>. What this website keeps is on{" "}
          <Link href="/privacy" className={LINK}>
            the privacy page
          </Link>
          .
        </p>
      </Part>
    </LegalPage>
  );
}
