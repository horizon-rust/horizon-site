"use client";

import { useEffect, useRef, useState } from "react";
import type { Messages } from "@/components/i18n";
import { CheckIcon, CopyIcon } from "@/components/icons";

type CopyIpText = Pick<
  Messages["home"]["smp"],
  "addressLabel" | "copy" | "copyShort" | "copied" | "copiedAnnouncement" | "selected" | "heroLabel"
>;

export function CopyServerIp({
  address,
  t,
  variant = "card",
  href = "#smp",
}: {
  address: string;
  t: CopyIpText;
  variant?: "card" | "pill";
  href?: string;
}) {
  const addressRef = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setState("copied");
    } catch {
      if (addressRef.current) {
        const selection = window.getSelection();
        if (selection) {
          selection.selectAllChildren(addressRef.current);
        }
      }
      setState("selected");
    }
  };

  const Icon = state === "copied" ? CheckIcon : CopyIcon;
  const announcement =
    state === "copied" ? t.copiedAnnouncement.replace("{address}", address) : state === "selected" ? t.selected : "";

  if (variant === "pill") {
    return (
      <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-white/[0.05] px-3.5 py-2 text-sm backdrop-blur-md sm:inline-flex sm:w-auto sm:justify-start sm:gap-2.5 sm:px-3 sm:py-1.5">
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-2.5">
          <a
            href={href}
            className="inline-flex items-center gap-2 text-xs font-medium text-white/75 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#a98fff] focus-visible:outline-none sm:text-sm"
          >
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#a98fff] shadow-[0_0_8px_rgba(169,143,255,0.85)]" />
            <span>{t.heroLabel}</span>
          </a>
          <span aria-hidden className="hidden text-white/25 sm:inline">
            ·
          </span>
          <span ref={addressRef} className="truncate font-mono text-[13px] font-medium text-white select-all">
            {address}
          </span>
        </div>
        <button
          type="button"
          data-copy-ip="pill"
          onClick={copy}
          aria-label={t.copy.replace("{address}", address)}
          className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#a98fff] focus-visible:outline-none sm:h-7 ${
            state === "copied"
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-white/[0.09] text-white/90 hover:bg-white/[0.16] hover:text-white"
          }`}
        >
          <Icon className="size-3.5 shrink-0" />
          <span>{state === "copied" ? t.copied : t.copyShort}</span>
        </button>
        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/[0.1] bg-[#0a0616]/80 p-3.5 backdrop-blur-md sm:p-4">
      <p className="text-xs font-medium text-white/55">{t.addressLabel}</p>
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <span
          ref={addressRef}
          className="truncate font-mono text-base font-medium tracking-tight text-white select-all sm:text-[17px]"
        >
          {address}
        </span>
        <button
          type="button"
          data-copy-ip="card"
          onClick={copy}
          aria-label={t.copy.replace("{address}", address)}
          className={`inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#a98fff] focus-visible:outline-none ${
            state === "copied"
              ? "bg-emerald-500 text-[#041b11]"
              : "bg-[#6b4bff] text-white hover:bg-[#7a5dff]"
          }`}
        >
          <Icon className="size-4 shrink-0" />
          <span>{state === "copied" ? t.copied : t.copyShort}</span>
        </button>
      </div>
      {state === "selected" && <p className="mt-2 text-xs text-[#c4b5ff]">{t.selected}</p>}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
