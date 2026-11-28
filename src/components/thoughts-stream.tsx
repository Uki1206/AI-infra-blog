"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Terminal } from "lucide-react";
import type { ThoughtCategory, ThoughtItem } from "../../content/thoughts";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<"All" | ThoughtCategory> = [
  "All",
  "Kernel",
  "Inference",
  "Distributed",
  "Hardware",
  "Paper",
];

export function ThoughtsStream({ thoughts }: { thoughts: ThoughtItem[] }) {
  const [activeCat, setActiveCat] = useState<"All" | ThoughtCategory>("All");

  const filtered = useMemo(() => {
    if (activeCat === "All") return thoughts;
    return thoughts.filter((t) => t.category === activeCat);
  }, [activeCat, thoughts]);

  return (
    <div className="space-y-8">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-hairline bg-surface p-3">
        {CATEGORIES.map((cat) => {
          const active = activeCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={cn(
                "relative rounded-full px-3.5 py-1 font-mono text-xs transition-colors cursor-pointer",
                active ? "text-ink font-semibold" : "text-ink-secondary hover:text-ink"
              )}
            >
              {active && (
                <motion.span
                  layoutId="thought-cat-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full border border-hairline-strong bg-recessed"
                />
              )}
              <span className="relative z-10">{cat === "All" ? "全部思考" : cat}</span>
            </button>
          );
        })}
      </div>

      {/* Stream Timeline */}
      <div className="space-y-4">
        {filtered.map((item) => (
          <SpotlightCard key={item.id}>
            <article id={item.id} className="p-6 scroll-mt-24">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-telemetry/30 bg-telemetry-soft px-2 py-0.5 font-mono text-[11px] font-medium text-telemetry">
                  {item.category}
                </span>
                <time className="font-mono text-xs text-ink-muted tabular-nums">{item.date}</time>
              </div>

              <h2 className="text-base sm:text-lg font-semibold tracking-tight text-ink">
                {item.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{item.content}</p>

              {item.snippet && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-hairline bg-recessed/70 px-3.5 py-2 font-mono text-xs text-accent overflow-x-auto">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  <code>{item.snippet}</code>
                </div>
              )}
            </article>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
