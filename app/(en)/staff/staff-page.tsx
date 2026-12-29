import type { Metadata } from "next";
import { getCodeHost } from "@/components/github-releases";
import { StaffApp } from "@/components/staff/staff-app";

type StaffView = "team" | "mod" | "sign-in" | "setup" | "help";

export const metadata: Metadata = {
  title: "Staff · Horizon",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export async function StaffPage({ view }: { view: StaffView }) {
  return <StaffApp view={view} host={await getCodeHost()} />;
}
