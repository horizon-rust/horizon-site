"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { addDays, daysSinceFirst, perDay, type CreatorMod, type Downloads } from "@/components/creators";
import { KIND_NAMES } from "@/components/mods-logic";
import { ModIcon } from "@/components/mods-ui";
import { niceMax, Tile } from "@/components/players-stats";

const number = (n: number) => n.toLocaleString("en-US");
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
// Days are UTC, as the counter keeps them.
const date = (day: string, year = false) =>
  new Date(day).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC", ...(year ? { year: "numeric" } : {}) });

const RANGES = [
  ["7 days", 7],
  ["30 days", 30],
  ["1 year", 365],
  ["All", Infinity],
] as const;
const VIEWS = ["Per day", "Total"] as const;

const H = 280;
const LEFT = 56;
const RIGHT = 12;
const TOP = 14;
const BOTTOM = 30;

type Bar = { from: string; to: string; n: number };

/** One bar a day; a bar a week past four months, so they stay wide enough to read. */
function bars(gains: number[], first: string): Bar[] {
  const step = gains.length > 120 ? 7 : 1;
  const out: Bar[] = [];
  // Counted back from the last day, so the newest week is a whole one.
  for (let end = gains.length; end > 0; end -= step) {
    const start = Math.max(0, end - step);
    out.unshift({ from: addDays(first, start), to: addDays(first, end - 1), n: sum(gains.slice(start, end)) });
  }
  return out;
}

function Chart({ points, line, label }: { points: Bar[]; line: boolean; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  // Drawn at the card's own width, so the figures stay readable on a phone.
  const frame = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(800);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);
  const max = niceMax(Math.max(...points.map((p) => p.n)));
  const slot = (W - LEFT - RIGHT) / points.length;
  const x = (i: number) => LEFT + slot * (i + 0.5);
  const y = (v: number) => TOP + (H - TOP - BOTTOM) * (1 - v / max);
  const every = Math.ceil(points.length / Math.max(2, Math.floor(W / 130)));
  const at = hover != null ? points[hover] : undefined;
  const when = (p: Bar) => (p.from === p.to ? date(p.to, true) : `${date(p.from)} – ${date(p.to, true)}`);
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((((e.clientX - box.left) / box.width) * W - LEFT) / slot);
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  };
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.n)}`).join("");
  return (
    <figure>
      <div ref={frame} className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full touch-pan-y" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <g className="text-white/40" fill="currentColor">
            {[0, max / 2, max].map((v) => (
              <g key={v}>
                <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
                <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize={12}>
                  {number(v)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              (points.length - 1 - i) % every === 0 ? (
                <text key={p.to} x={x(i)} y={H - 8} textAnchor={points.length > 1 && i === points.length - 1 ? "end" : "middle"} dx={points.length > 1 && i === points.length - 1 ? Math.min(slot / 2, 18) : 0} fontSize={12}>
                  {date(p.to)}
                </text>
              ) : null,
            )}
          </g>
          {line ? (
            <>
              <path d={`${path}L${x(points.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="#a98fff" fillOpacity={0.35} />
              <path d={path} fill="none" stroke="#8be0b4" strokeWidth={1.75} />
              {at && <circle cx={x(hover!)} cy={y(at.n)} r={4} fill="#8be0b4" />}
            </>
          ) : (
            points.map((p, i) => {
              const width = Math.min(48, slot * 0.72);
              return <rect key={p.to} x={x(i) - width / 2} y={y(p.n)} width={width} height={y(0) - y(p.n)} rx={Math.min(3, width / 4)} fill={hover === i ? "#c4b5ff" : "#a98fff"} />;
            })
          )}
        </svg>
        {at && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 rounded-lg bg-white px-3 py-2 text-[12px] whitespace-nowrap text-[#100a1f]"
            style={{
              left: `${(x(hover!) / W) * 100}%`,
              top: `calc(${(y(at.n) / H) * 100}% - 10px)`,
              // Slides from its left edge to its right one across the chart, so it never leaves the card.
              transform: `translate(-${(x(hover!) / W) * 100}%, -100%)`,
            }}
          >
            <span className="block font-medium">{when(at)}</span>
            <span className="block tabular-nums">
              {number(at.n)} {at.n === 1 ? "download" : "downloads"}
            </span>
          </div>
        )}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-white/50 hover:text-white">Show the numbers</summary>
        <div className="mt-2 max-h-72 overflow-auto rounded-xl bg-white/[0.03]">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="text-white/50">
                <th className="px-3 py-2 font-medium">When (UTC)</th>
                <th className="px-3 py-2 font-medium">Downloads</th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.to} className="odd:bg-white/[0.02]">
                  <td className="px-3 py-1.5 text-white/70">{when(p)}</td>
                  <td className="px-3 py-1.5 text-white/85 tabular-nums">{number(p.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function Pick<T extends string>({ label, options, value, onPick }: { label: string; options: readonly T[]; value: T; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-white/[0.06] p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onPick(o)}
          className={`h-8 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#a98fff] ${
            value === o ? "bg-white text-[#100a1f]" : "text-white/65 hover:text-white"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const H2 = "font-display text-2xl font-semibold tracking-[-0.02em] text-white";
const CARD = "rounded-2xl bg-[#18112c] p-5 sm:p-6";

/** A creator's numbers, their downloads over time and each project's share. */
export function CreatorCharts({ login, mods, downloads, rank, rankNote }: { login: string; mods: CreatorMod[]; downloads: number; rank: string; rankNote: string }) {
  const [history, setHistory] = useState<Downloads | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("30 days");
  const [view, setView] = useState<(typeof VIEWS)[number]>("Per day");
  const [only, setOnly] = useState("");
  useEffect(() => {
    fetch(`/api/mod-downloads?login=${encodeURIComponent(login)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Downloads | null>) : Promise.reject(new Error(String(r.status)))))
      .then(setHistory, () => setFailed(true));
  }, [login]);

  const days = history?.days ?? 0;
  // Each project's gains are taken before they are added up: one project's deleted release can't hide another's downloads.
  const shown = history ? Object.entries(history.totals).flatMap(([id, t]) => (!only || id === only ? [t] : [])) : [];
  const add = (lists: number[][], length: number) => Array.from({ length }, (_, i) => sum(lists.map((l) => l[i])));
  const everyTotal = add(shown, days);
  // "All" starts with these projects' first download, not on the day the site began to count.
  const span = Math.min(RANGES.find(([r]) => r === range)![1], range === "All" ? daysSinceFirst(everyTotal) : days);
  const gains = add(shown.map(perDay), Math.max(0, days - 1)).slice(-span);
  const totals = everyTotal.slice(-span);
  const last = history ? addDays(history.from, days - 1) : "";
  const back = (n: number) => addDays(last, 1 - n);
  const points =
    view === "Per day" ? bars(gains, last && back(gains.length)) : totals.map((n, i) => ({ from: back(totals.length - i), to: back(totals.length - i), n }));

  const everyGain = history ? add(Object.values(history.totals).map(perDay), Math.max(0, days - 1)) : [];
  const recent = (n: number) => ({
    value: everyGain.length ? number(sum(everyGain.slice(-n))) : "–",
    label: `In the last ${n} days`,
    note: failed ? "The counter doesn't answer" : history && days <= n ? `Counted since ${date(history.from)}` : "",
  });
  const most = Math.max(1, ...mods.map((m) => m.downloads));

  return (
    <div className="space-y-12">
      <section aria-label="Downloads and rank" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile value={number(downloads)} label="Downloads" note="Every project and version" />
        <Tile value={rank} label="Rank" note={rankNote} />
        <Tile {...recent(7)} />
        <Tile {...recent(30)} />
      </section>

      <section aria-labelledby="over-time">
        <h2 id="over-time" className={H2}>
          Downloads over time
        </h2>
        <div className={`mt-4 ${CARD}`}>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Project"
              value={only}
              onChange={(e) => setOnly(e.target.value)}
              className="h-10 min-w-0 rounded-lg bg-white/[0.06] px-3 text-[15px] text-white outline-none focus-visible:ring-2 focus-visible:ring-[#a98fff] max-sm:w-full sm:mr-auto sm:w-64"
            >
              <option value="" className="bg-[#18112c]">
                Every project
              </option>
              {mods.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#18112c]">
                  {m.name}
                </option>
              ))}
            </select>
            <Pick label="Show" options={VIEWS} value={view} onPick={setView} />
            <Pick label="Period" options={RANGES.map(([r]) => r)} value={range} onPick={setRange} />
          </div>
          <div className="mt-5">
            {failed ? (
              <p className="py-10 text-center text-sm text-white/55">The download counter doesn&apos;t answer. Try again in a few minutes.</p>
            ) : history === undefined ? (
              <p className="py-10 text-center text-sm text-white/45">Loading…</p>
            ) : days < 2 || !shown.length ? (
              <p className="rounded-xl bg-white/[0.03] px-4 py-10 text-center text-sm text-white/50">
                {history ? `Counting started on ${date(history.from, true)}. The chart needs two days.` : "Counting starts today. The chart needs two days."}
              </p>
            ) : (
              <Chart points={points} line={view === "Total"} label={`${view === "Total" ? "Total downloads" : "Downloads per day"}, ${range === "All" ? "since the start" : `last ${range}`}`} />
            )}
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-white/50">
          The site notes each project&apos;s total once a day and draws what came in between. Downloads are GitHub&apos;s count of the release files, from the launcher and the
          website together.
        </p>
      </section>

      <section aria-labelledby="by-project">
        <h2 id="by-project" className={H2}>
          By project
        </h2>
        <ul className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-[#18112c]">
          {mods.map((m) => (
            <li key={m.id}>
              <Link
                href={`/mods/${m.id}`}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3.5 transition-colors outline-none hover:bg-white/[0.03] focus-visible:bg-white/[0.05] sm:px-5"
              >
                <ModIcon id={m.id} icon={m.icon} size={40} />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-white">
                    {m.name} <span className="ml-1 text-[13px] font-normal text-white/45 max-sm:hidden">{KIND_NAMES[m.kind] ?? m.kind}</span>
                  </span>
                  <span className="mt-2 block h-2.5 rounded-[3px] bg-white/[0.06]">
                    <i className="block h-full rounded-[3px] bg-[#a98fff]" style={{ width: `${(m.downloads / most) * 100}%` }} />
                  </span>
                </span>
                <span className="min-w-16 text-right">
                  <span className="block text-[15px] font-semibold text-white tabular-nums">{number(m.downloads)}</span>
                  <span className="block text-[13px] text-white/50 tabular-nums">{downloads ? `${((m.downloads / downloads) * 100).toFixed(1)}%` : "–"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
