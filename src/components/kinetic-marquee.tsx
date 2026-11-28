"use client";

import Link from "next/link";
import { Cpu, Gauge, Layers, Network, Sparkles, Zap } from "lucide-react";

interface MarqueeChip {
  label: string;
  tag: string;
  href: string;
  tone: "accent" | "telemetry" | "neutral";
  icon: typeof Zap;
}

const ROW_ONE: MarqueeChip[] = [
  { label: "DFlash Block Diffusion", tag: "O(1) Draft", href: "/notes/dflash", tone: "accent", icon: Zap },
  { label: "DSpark Confidence Scheduling", tag: "Semi-AR", href: "/notes/dspark", tone: "telemetry", icon: Sparkles },
  { label: "PagedAttention", tag: "Virtual KV", href: "/notes/vllm-paged-attention", tone: "neutral", icon: Layers },
  { label: "Online Softmax", tag: "SRAM Tiling", href: "/notes/flash-attention-tiling", tone: "accent", icon: Cpu },
  { label: "CUDA Graph Replay", tag: "Zero Launch", href: "/notes/vllm-attention-cuda-graph", tone: "telemetry", icon: Gauge },
];

const ROW_TWO: MarqueeChip[] = [
  { label: "Ring-AllReduce", tag: "2(N-1)/N", href: "/notes/nccl-ring-allreduce", tone: "telemetry", icon: Network },
  { label: "AWQ Salient Channels", tag: "W4A16", href: "/notes/smoothquant-vs-awq", tone: "accent", icon: Cpu },
  { label: "Prefix Caching", tag: "Radix / Hash", href: "/notes/vllm-prefix-cache", tone: "neutral", icon: Layers },
  { label: "Continuous Batching", tag: "Iteration-Level", href: "/notes/vllm-continuous-batching", tone: "telemetry", icon: Gauge },
  { label: "5D Parallelism", tag: "DP·TP·PP·CP·EP", href: "/notes/five-parallelism-strategies", tone: "accent", icon: Network },
];

function MarqueeRow({ items, direction }: { items: MarqueeChip[]; direction: "left" | "right" }) {
  const doubled = [...items, ...items];
  return (
    <div className="marquee-group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div
        className={`flex shrink-0 gap-3 py-1.5 ${
          direction === "left" ? "marquee-track-left" : "marquee-track-right"
        }`}
      >
        {doubled.map((item, idx) => {
          const Icon = item.icon;
          const badgeStyle =
            item.tone === "accent"
              ? "text-accent bg-accent-soft border-accent/30"
              : item.tone === "telemetry"
                ? "text-telemetry bg-telemetry-soft border-telemetry/30"
                : "text-ink-secondary bg-recessed border-hairline";

          return (
            <Link
              key={`${item.label}-${idx}`}
              href={item.href}
              className="group/chip inline-flex items-center gap-2.5 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong"
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  item.tone === "accent"
                    ? "text-accent"
                    : item.tone === "telemetry"
                      ? "text-telemetry"
                      : "text-ink-muted"
                }`}
              />
              <span className="font-medium text-ink whitespace-nowrap">{item.label}</span>
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${badgeStyle}`}>
                {item.tag}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function KineticMarquee() {
  return (
    <section aria-label="AI Infra 核心技术标签带" className="my-8 space-y-2">
      <MarqueeRow items={ROW_ONE} direction="left" />
      <MarqueeRow items={ROW_TWO} direction="right" />
    </section>
  );
}
