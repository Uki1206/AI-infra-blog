"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface SidenoteProps {
  id: string;
  label?: string;
  children: ReactNode;
}

export function Sidenote({ id, label, children }: SidenoteProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`批注 ${id}${label ? `: ${label}` : ""}`}
        className="mx-0.5 inline-flex -translate-y-1 items-center justify-center rounded px-1 font-mono text-[11px] font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white transition-colors cursor-pointer xl:pointer-events-none"
      >
        {id}
      </button>

      {/* Valid phrasing-content container (span role="note") to avoid invalid <aside> inside <p> hydration mismatches */}
      <span
        role="note"
        aria-label={`边栏批注 ${id}`}
        className={cn(
          "mt-2 mb-4 rounded-xl border border-hairline bg-recessed/70 p-3 text-[13px] leading-relaxed text-ink-secondary",
          open ? "block" : "hidden",
          "xl:block xl:float-right xl:clear-right xl:-mr-[272px] xl:mt-1 xl:mb-4 xl:w-[236px] xl:bg-surface/90"
        )}
      >
        <span className="mb-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-accent">
          <span>[{id}]</span>
          {label && <span className="text-ink">{label}</span>}
        </span>
        <span className="block">{children}</span>
      </span>
    </span>
  );
}
