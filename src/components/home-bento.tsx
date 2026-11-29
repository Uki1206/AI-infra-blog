"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpenCheck, Layers, Sparkles, Zap } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";
import { withBasePath } from "@/lib/paths";
import type { NoteMeta } from "@/lib/notes";

interface RoadmapSummary {
  id: string;
  code: string;
  phase: string;
  title: string;
  prerequisites: string[];
  noteCount: number;
  coveredSubtopics: number;
  totalSubtopics: number;
}

interface HomeBentoProps {
  dflashNote?: NoteMeta;
  dsparkNote?: NoteMeta;
  roadmapSummaries: RoadmapSummary[];
  interviewCount: number;
  sessionCount: number;
}

export function HomeBento({
  dflashNote,
  dsparkNote,
  roadmapSummaries,
  interviewCount,
  sessionCount,
}: HomeBentoProps) {
  const featuredDuo = [
    {
      note: dflashNote,
      badge: "Block Diffusion · ICML 2026",
      accent: "text-accent border-accent/30 bg-accent-soft",
      icon: Zap,
    },
    {
      note: dsparkNote,
      badge: "Semi-AR + Confidence Scheduling",
      accent: "text-telemetry border-telemetry/30 bg-telemetry-soft",
      icon: Sparkles,
    },
  ].filter((item): item is typeof item & { note: NoteMeta } => Boolean(item.note));

  return (
    <div className="space-y-12">
      {/* 1. Featured Flagship Duo: DFlash & DSpark */}
      {featuredDuo.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between border-b border-hairline pb-3">
            <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-ink">
              置顶精选长文 · DFlash &amp; DSpark
            </h2>
            <Link
              href="/notes?topic=Speculative%20Decoding"
              className="font-mono text-xs text-ink-secondary hover:text-accent transition-colors"
            >
              投机解码专栏 →
            </Link>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {featuredDuo.map(({ note, badge, accent, icon: Icon }) => (
              <SpotlightCard key={note.slug} tiltStrength={6.5}>
                <Link href={`/notes/${note.slug}`} className="flex h-full flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${accent}`}>
                        <Icon className="h-3 w-3" />
                        {badge}
                      </span>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {note.date} · {note.readingTime}
                      </span>
                    </div>

                    {note.coverImage && (
                      <div className="mb-4 overflow-hidden rounded-xl border border-hairline bg-white p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={withBasePath(note.coverImage)}
                          alt={note.title}
                          className="h-44 w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </div>
                    )}

                    <h3 className="font-serif text-2xl leading-snug tracking-tight text-ink group-hover:text-accent transition-colors">
                      {note.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary line-clamp-3">
                      {note.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-hairline bg-recessed/80 px-2 py-0.5 font-mono text-[10px] text-ink-muted"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-ink">
                      图文精读 <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* 2. Knowledge Matrix + Interview Column Teaser */}
      <section className="grid gap-5 md:grid-cols-12">
        {/* Ordered AI Infra Learning Roadmap (8 cols) */}
        <SpotlightCard className="md:col-span-8" tiltStrength={4.5}>
          <div className="flex h-full flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                  <Layers className="h-3.5 w-3.5 text-accent" />
                  AI Infra 推理学习路线 · Stage 01 → 08
                </span>
                <Link
                  href="/notes?view=roadmap"
                  className="font-mono text-[11px] text-ink-muted hover:text-accent transition-colors"
                >
                  查看完整大纲与待补模块 →
                </Link>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {roadmapSummaries.map((stage) => {
                  const hasNotes = stage.noteCount > 0;
                  return (
                    <Link
                      key={stage.id}
                      href={`/notes?view=roadmap&stage=${encodeURIComponent(stage.id)}`}
                      className={`group/item rounded-xl border p-3 transition-colors ${
                        hasNotes
                          ? "border-hairline bg-recessed/55 hover:border-hairline-strong hover:bg-recessed"
                          : "border-dashed border-hairline bg-recessed/25 hover:border-hairline-strong hover:bg-recessed/45"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="rounded bg-surface px-1.5 py-0.5 font-semibold text-accent border border-hairline">
                            {stage.code}
                          </span>
                          <span className="text-ink-muted">{stage.phase}</span>
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 tabular-nums ${
                            hasNotes
                              ? "bg-telemetry-soft text-telemetry"
                              : "bg-surface text-ink-muted border border-dashed border-hairline"
                          }`}
                        >
                          {hasNotes ? `${stage.noteCount} 篇` : "0 篇 · 待补"}
                        </span>
                      </div>

                      <div className="mt-1.5 text-xs font-semibold text-ink group-hover/item:text-accent transition-colors line-clamp-1">
                        {stage.title}
                      </div>

                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink-muted">
                        <span>
                          {stage.prerequisites.length > 0
                            ? `前置: ${stage.prerequisites.join(" + ")}`
                            : "前置: 无（起点）"}
                        </span>
                        <span className="tabular-nums">
                          {stage.coveredSubtopics}/{stage.totalSubtopics} 节
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Interview Column Teaser (4 cols) */}
        <SpotlightCard className="md:col-span-4" tiltStrength={6.5}>
          <Link href="/interview" className="flex h-full flex-col justify-between p-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-telemetry">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  面试题库
                </span>
                <span className="rounded-md border border-telemetry/30 bg-telemetry-soft px-2 py-0.5 font-mono text-[10px] text-telemetry tabular-nums">
                  {interviewCount} 题 · {sessionCount} 场
                </span>
              </div>

              <h3 className="font-serif text-2xl tracking-tight text-ink">
                AI Infra 分类面试真题库
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                收录腾讯、字节、阿里、MiniMax、智谱等真实面经。支持按知识点或完整场次切换，答案默认隐藏，先思考后揭晓并支持 60s 随机抽题。
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-hairline pt-3.5 text-xs font-medium text-ink">
              <span>开始刷题自测</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-telemetry" />
            </div>
          </Link>
        </SpotlightCard>
      </section>
    </div>
  );
}
