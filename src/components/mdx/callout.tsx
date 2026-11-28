"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ChevronDown, Cpu, Lightbulb, Sigma } from "lucide-react";
import { cn } from "@/lib/utils";

type CalloutType = "intuition" | "hardware" | "derivation";

interface CalloutProps {
  type?: CalloutType;
  title: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}

const CALLOUT_META: Record<CalloutType, { label: string; icon: typeof Cpu; accentClass: string }> = {
  hardware: {
    label: "HARDWARE INTUITION",
    icon: Cpu,
    accentClass: "text-telemetry border-telemetry/30 bg-telemetry-soft",
  },
  intuition: {
    label: "ENGINEERING PRINCIPLE",
    icon: Lightbulb,
    accentClass: "text-accent border-accent/30 bg-accent-soft",
  },
  derivation: {
    label: "SYSTEM DERIVATION",
    icon: Sigma,
    accentClass: "text-ink border-hairline-strong bg-recessed",
  },
};

export function Callout({
  type = "intuition",
  title,
  collapsible = false,
  defaultOpen = true,
  children,
}: CalloutProps) {
  const [open, setOpen] = useState(defaultOpen);
  const meta = CALLOUT_META[type] ?? CALLOUT_META.intuition;
  const Icon = meta.icon;

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-hairline bg-surface">
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-2.5",
          collapsible && "cursor-pointer select-none"
        )}
        onClick={collapsible ? () => setOpen((p) => !p) : undefined}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border", meta.accentClass)}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <span className="mr-2 font-mono text-[10px] tracking-wider uppercase text-ink-muted">
              {meta.label}
            </span>
            <span className="text-sm font-semibold text-ink">{title}</span>
          </div>
        </div>
        {collapsible && (
          <ChevronDown
            className={cn("h-4 w-4 text-ink-muted transition-transform duration-200", open && "rotate-180")}
          />
        )}
      </div>

      {open && <div className="px-4 py-3.5 text-[15px] leading-relaxed text-ink-secondary [&>p:last-child]:mb-0">{children}</div>}
    </div>
  );
}
