"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowRight, ArrowUpRight, BookOpenCheck, Sparkles, Zap } from "lucide-react";
import { TensorCanvas } from "@/components/tensor-canvas";
import { Magnetic } from "@/components/magnetic";
import { SpotlightCard } from "@/components/spotlight-card";
import { withBasePath } from "@/lib/paths";
import type { NoteMeta } from "@/lib/notes";

interface KineticHeroProps {
  totalNotes: number;
  topicCount: number;
  dflashNote?: NoteMeta;
  dsparkNote?: NoteMeta;
}

export function KineticHero({
  totalNotes,
  topicCount,
  dflashNote,
  dsparkNote,
}: KineticHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const offsetX = useMotionValue(0);
  const offsetY = useMotionValue(0);

  const hudX = useSpring(offsetX, { stiffness: 140, damping: 22 });
  const hudY = useSpring(offsetY, { stiffness: 140, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    offsetX.set(nx * -18);
    offsetY.set(ny * -14);
  };

  const handleMouseLeave = () => {
    offsetX.set(0);
    offsetY.set(0);
  };

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mt-6 mb-12 overflow-hidden rounded-3xl border border-hairline bg-surface px-6 py-12 sm:px-11 sm:py-16"
    >
      <TensorCanvas />

      <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
        {/* Left Editorial Stage */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-hairline bg-page/80 px-3 py-1 backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-telemetry opacity-65" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-telemetry" />
            </span>
            <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
              {totalNotes} 篇体系笔记 · {topicCount} 大技术域 · 持续更新
            </span>
          </div>

          <h1 className="font-serif text-[2.1rem] sm:text-[2.55rem] lg:text-[2.7rem] xl:text-[2.85rem] leading-[1.12] tracking-[-0.025em] text-ink">
            从硅片带宽到投机解码，
            <span className="block italic text-accent">
              第一性原理的 AI Infra 笔记。
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-ink-secondary">
            系统整理 GPU 算子分块、vLLM 推理引擎、模型量化与分布式并行训练的核心推导与工程细节。用精准的数学公式、原理解剖图与可交互模拟器，让底层系统直觉触手可及。
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Magnetic strength={0.22}>
              <Link
                href="/notes"
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-xs font-medium text-page transition-opacity hover:opacity-90"
              >
                浏览全部笔记
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Magnetic>

            <Magnetic strength={0.22}>
              <Link
                href="/interview"
                className="inline-flex items-center gap-2 rounded-xl border border-hairline-strong bg-page/85 px-5 py-2.5 text-xs font-medium text-ink backdrop-blur-sm transition-colors hover:bg-recessed"
              >
                <BookOpenCheck className="h-3.5 w-3.5 text-telemetry" />
                面试题库
              </Link>
            </Magnetic>
          </div>
        </motion.div>

        {/* Right Mouse-Parallax Research HUD */}
        <motion.div
          style={{ x: hudX, y: hudY }}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-3.5 lg:col-span-5"
        >
          {dflashNote && (
            <SpotlightCard tiltStrength={8.5}>
              <Link href={`/notes/${dflashNote.slug}`} className="block p-4">
                <div className="flex items-start gap-3.5">
                  {dflashNote.coverImage && (
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-hairline bg-white p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={withBasePath(dflashNote.coverImage)}
                        alt={dflashNote.title}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-accent">
                        <Zap className="h-3 w-3" />
                        ICML 2026 · 6× 加速
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted group-hover:text-accent transition-colors" />
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-ink">
                      DFlash：块扩散投机解码
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-secondary">
                      O(1) 离散掩码块扩散 + 逐层被动 KV 注入，一次前向并行吐出整块草稿。
                    </p>
                  </div>
                </div>
              </Link>
            </SpotlightCard>
          )}

          {dsparkNote && (
            <SpotlightCard tiltStrength={8.5}>
              <Link href={`/notes/${dsparkNote.slug}`} className="block p-4">
                <div className="flex items-start gap-3.5">
                  {dsparkNote.coverImage && (
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-hairline bg-white p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={withBasePath(dsparkNote.coverImage)}
                        alt={dsparkNote.title}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-telemetry">
                        <Sparkles className="h-3 w-3" />
                        arXiv:2607 · DeepSeek-V4
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted group-hover:text-telemetry transition-colors" />
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-ink">
                      DSpark：半自回归 + 置信度调度
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-secondary">
                      并行主干 + Markov/RNN 轻量串行头，结合硬件 SPS(B) 曲线动态裁减验证长度。
                    </p>
                  </div>
                </div>
              </Link>
            </SpotlightCard>
          )}
        </motion.div>
      </div>
    </section>
  );
}
