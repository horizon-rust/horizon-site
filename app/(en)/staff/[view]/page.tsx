import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCodeHost } from "@/components/github-releases";
import { StaffApp } from "@/components/staff/staff-app";

const STAFF_VIEWS = ["team", "mod", "sign-in", "setup", "help"];

export const metadata: Metadata = {
  title: "Staff · Horizon",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export function generateStaticParams() {
  return STAFF_VIEWS.map((view) => ({ view }));
}

export default async function StaffPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!STAFF_VIEWS.includes(view)) notFound();
  return <StaffApp view={view} host={await getCodeHost()} />;
}
