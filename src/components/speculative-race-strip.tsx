"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Play, RotateCcw, Zap } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

const TOKENS = [
  "Block",
  "Diffusion",
  "injects",
  "target",
  "KV",
  "into",
  "all",
  "5",
  "draft",
  "layers",
  "to",
  "verify",
  "16",
  "tokens",
  "in",
  "O(1)",
  "passes",
  "with",
  "6.1x",
  "speedup",
  "and",
  "zero",
  "loss",
  "!",
];

const TOTAL_TOKENS = TOKENS.length; // 24

export function SpeculativeRaceStrip() {
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);

  // Speeds per tick (220ms/tick):
  // AR: 1 token / tick (24 ticks)
  // EAGLE-3: ~2.4 tokens / tick (10 ticks)
  // DFlash: 8-token block burst every 2 ticks -> step 1 shows [MASK], step 2 verifies 8 tokens (6 ticks total!)
  const arCount = Math.min(TOTAL_TOKENS, tick);
  const eagleCount = Math.min(TOTAL_TOKENS, Math.floor(tick * 2.4));
  const dflashVerified = Math.min(TOTAL_TOKENS, Math.floor(tick / 2) * 8);
  const dflashMaskEnd =
    dflashVerified < TOTAL_TOKENS && tick % 2 === 1
      ? Math.min(TOTAL_TOKENS, dflashVerified + 8)
      : dflashVerified;

  const allDone = arCount >= TOTAL_TOKENS && eagleCount >= TOTAL_TOKENS && dflashVerified >= TOTAL_TOKENS;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setTick((prev) => {
        if (prev >= TOTAL_TOKENS) {
          setRunning(false);
          return prev;
        }
        return prev + 1;
      });
    }, 240);
    return () => clearInterval(timer);
  }, [running]);

  const handleToggle = () => {
    if (allDone || tick >= TOTAL_TOKENS) {
      setTick(0);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const lanes = [
    {
      name: "DFlash (Block Diffusion)",
      speedup: "6.1×",
      verified: dflashVerified,
      maskEnd: dflashMaskEnd,
      barColor: "bg-accent",
      badgeClass: "text-accent border-accent/35 bg-accent-soft",
      passes: Math.min(3, Math.ceil(tick / 2)),
    },
    {
      name: "EAGLE-3 (Serial Draft)",
      speedup: "2.4×",
      verified: eagleCount,
      maskEnd: eagleCount,
      barColor: "bg-telemetry",
      badgeClass: "text-telemetry border-telemetry/35 bg-telemetry-soft",
      passes: Math.min(10, tick),
    },
    {
      name: "Standard Autoregressive",
      speedup: "1.0×",
      verified: arCount,
      maskEnd: arCount,
      barColor: "bg-ink-muted",
      badgeClass: "text-ink-secondary border-hairline bg-recessed",
      passes: arCount,
    },
  ];

  return (
    <section className="my-12">
      <SpotlightCard tiltStrength={3.5}>
        <div className="p-5 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent">
                <Zap className="h-3.5 w-3.5" />
                实时推理竞速微模拟 · Speculative Decoding Race
              </div>
              <p className="text-xs text-ink-secondary">
                点击运行，直观对比自回归逐词生成与 DFlash 整块 <code className="font-mono text-accent">[MASK]</code> 并行验证的吞吐差距（24 Tokens）。
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggle}
                className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-1.5 font-mono text-xs font-medium text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {running ? "运行中..." : tick === 0 ? "开始对比演示" : allDone ? "重播演示" : "继续"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setTick(0);
                }}
                aria-label="重置演示"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-recessed text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3 Racing Lanes */}
          <div className="space-y-4">
            {lanes.map((lane) => {
              const pct = (lane.verified / TOTAL_TOKENS) * 100;
              return (
                <div key={lane.name} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-ink">{lane.name}</span>
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${lane.badgeClass}`}>
                        {lane.speedup}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {lane.verified}/{TOTAL_TOKENS} tokens · {lane.passes} steps
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-recessed">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${lane.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Token Pills */}
                  <div className="flex flex-wrap gap-1">
                    {TOKENS.map((tok, i) => {
                      const isVerified = i < lane.verified;
                      const isMask = !isVerified && i < lane.maskEnd;
                      return (
                        <span
                          key={`${lane.name}-${i}`}
                          className={cn(
                            "rounded px-1.5 py-0.5 font-mono text-[10px] transition-all duration-150 border",
                            isVerified
                              ? "border-hairline-strong bg-surface text-ink"
                              : isMask
                                ? "border-accent/50 bg-accent-soft text-accent animate-pulse"
                                : "border-transparent bg-recessed/50 text-ink-muted/35"
                          )}
                        >
                          {isMask ? "[MASK]" : isVerified ? tok : "·"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 text-xs">
            <span className="font-mono text-[11px] text-ink-muted">
              注：DFlash 每轮并行起草整块 [MASK]，单次 Target Forward 批量接收前缀。
            </span>
            <div className="flex items-center gap-4">
              <Link href="/notes/dflash" className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline">
                精读 DFlash <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/notes/dspark" className="inline-flex items-center gap-1 font-mono text-xs text-telemetry hover:underline">
                精读 DSpark <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
