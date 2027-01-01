"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SearchIcon } from "@/components/icons";
import type { CreatorSummary } from "@/components/mods-data";
import { GitHubStars, ModIcon } from "@/components/mods-ui";

const number = (n: number) => n.toLocaleString("en-US");
const href = (login: string) => `/mods/creators/${login}`;
const FOCUS = "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#a98fff]";

export function Avatar({ login, size, className = "" }: { login: string; size: number; className?: string }) {
  return (
    <Image
      src={`https://avatars.githubusercontent.com/${login}?s=${size * 2}`}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 bg-[#221a3a] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

function Icons({ c, className = "" }: { c: CreatorSummary; className?: string }) {
  return (
    <span aria-hidden className={`gap-1.5 ${className}`}>
      {c.top.map((m) => (
        <ModIcon key={m.id} id={m.id} icon={m.icon} size={32} className="rounded-lg" />
      ))}
    </span>
  );
}

function About({ c, className = "" }: { c: CreatorSummary; className?: string }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-1.5 text-[13px] text-white/50 ${className}`}>
      {c.count} {c.count === 1 ? "project" : "projects"}
      {c.stars > 0 && (
        <>
          <span aria-hidden>·</span>
          <GitHubStars stars={c.stars} className="text-white/70" />
        </>
      )}
    </span>
  );
}

// First, second and third: the site's gold, lilac and coral. On wide screens the first stands in the middle, higher.
const PODIUM = [
  { ink: "#f2c46b", place: "md:order-2", card: "md:pb-12" },
  { ink: "#c4b5ff", place: "md:order-1 md:mt-6", card: "" },
  { ink: "#f07a6a", place: "md:order-3 md:mt-6", card: "" },
];

function Podium({ creators }: { creators: CreatorSummary[] }) {
  return (
    <ol className="grid gap-3 md:grid-cols-3 md:items-start">
      {creators.map((c, i) => (
        <li key={c.login} className={PODIUM[i].place}>
          <Link
            href={href(c.login)}
            className={`flex flex-col items-center rounded-2xl border-t-4 bg-[#18112c] px-5 pt-6 pb-6 text-center hover:bg-[#1f1738] ${FOCUS} ${PODIUM[i].card}`}
            style={{ borderColor: PODIUM[i].ink }}
          >
            <span className="font-display text-2xl font-semibold tabular-nums" style={{ color: PODIUM[i].ink }}>
              #{c.rank}
            </span>
            <Avatar login={c.login} size={72} className="mt-3 rounded-2xl" />
            <span className="mt-3 max-w-full truncate text-[17px] font-semibold text-white">@{c.login}</span>
            <About c={c} className="mt-1 justify-center" />
            <span className="mt-4 font-display text-[2rem] leading-none font-semibold text-white tabular-nums">{number(c.downloads)}</span>
            <span className="mt-1.5 text-sm text-white/55">downloads</span>
            <Icons c={c} className="mt-5 flex" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function CreatorsList({ creators }: { creators: CreatorSummary[] }) {
  const [text, setText] = useState("");
  const query = text.trim().replace(/^@/, "").toLowerCase();
  const podium = !query && creators.length > 3;
  const shown = query ? creators.filter((c) => c.login.toLowerCase().includes(query)) : podium ? creators.slice(3) : creators;
  return (
    <div>
      {podium && <Podium creators={creators.slice(0, 3)} />}
      <label className={`flex h-11 w-full items-center gap-2.5 rounded-lg bg-white/[0.06] px-3.5 transition-colors focus-within:bg-white/[0.09] focus-within:ring-2 focus-within:ring-[#a98fff] md:max-w-sm ${podium ? "mt-8" : ""}`}>
        <SearchIcon className="size-4 shrink-0 text-white/45" />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Find a creator"
          aria-label="Find a creator by GitHub name"
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent text-[15px] text-white outline-none placeholder:text-white/35"
        />
      </label>
      {shown.length ? (
        <ul className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-[#18112c]">
          {shown.map((c) => (
            <li key={c.login}>
              <Link
                href={href(c.login)}
                className="grid grid-cols-[2.5rem_2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3.5 transition-colors outline-none hover:bg-white/[0.03] focus-visible:bg-white/[0.05] sm:grid-cols-[3rem_2.5rem_minmax(0,1fr)_auto_8rem] sm:gap-x-4 sm:px-5"
              >
                <span className="font-display text-[15px] font-semibold text-white/45 tabular-nums">#{c.rank}</span>
                <Avatar login={c.login} size={40} className="rounded-xl" />
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold text-white">@{c.login}</span>
                  <About c={c} className="mt-0.5" />
                </span>
                <Icons c={c} className="hidden sm:flex" />
                <span className="text-right">
                  <span className="block text-[16px] font-semibold text-white tabular-nums">{number(c.downloads)}</span>
                  <span className="block text-[13px] text-white/50">downloads</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl bg-[#18112c] px-5 py-10 text-center text-[15px] text-white/70">No creator matches “{text.trim()}”.</p>
      )}
    </div>
  );
}
