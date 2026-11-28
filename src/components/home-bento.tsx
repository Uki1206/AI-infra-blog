"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Cpu, FlaskConical, Layers, Network, Sparkles, Zap } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";
import { withBasePath } from "@/lib/paths";
import type { NoteMeta } from "@/lib/notes";
import type { ThoughtItem } from "../../content/thoughts";

interface TopicSummary {
  topic: string;
  count: number;
  desc: string;
}

interface HomeBentoProps {
  dflashNote?: NoteMeta;
  dsparkNote?: NoteMeta;
  topicSummaries: TopicSummary[];
  recentThoughts: ThoughtItem[];
}

export function HomeBento({
  dflashNote,
  dsparkNote,
  topicSummaries,
  recentThoughts,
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
              <SpotlightCard key={note.slug} tiltStrength={2.8}>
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

      {/* 2. Knowledge Matrix + Interactive Lab & Recent Thoughts */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="grid gap-4 md:grid-cols-12"
      >
        {/* Domain Knowledge Matrix (6 cols) */}
        <SpotlightCard className="md:col-span-6">
          <div className="flex h-full flex-col justify-between p-6">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                  <Layers className="h-3.5 w-3.5 text-accent" />
                  四大知识板块
                </span>
                <Link href="/notes" className="font-mono text-[11px] text-ink-muted hover:text-ink transition-colors">
                  检索全部 →
                </Link>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {topicSummaries.map((item) => (
                  <Link
                    key={item.topic}
                    href={`/notes?topic=${encodeURIComponent(item.topic)}`}
                    className="group/item rounded-xl border border-hairline bg-recessed/55 p-3.5 transition-colors hover:border-hairline-strong hover:bg-recessed"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-semibold text-ink group-hover/item:text-accent transition-colors">
                        {item.topic}
                      </span>
                      <span className="text-telemetry tabular-nums">{item.count} 篇</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">{item.desc}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Interactive Lab Teaser (3 cols) */}
        <SpotlightCard className="md:col-span-3">
          <Link href="/lab" className="flex h-full flex-col justify-between p-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-telemetry">
                  <FlaskConical className="h-3.5 w-3.5" />
                  实验台
                </span>
                <Cpu className="h-3.5 w-3.5 text-ink-muted" />
              </div>

              <h3 className="text-base font-semibold tracking-tight text-ink">
                显存 &amp; 环传模拟
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                实时推演 H100 80GB KV Cache 预算与 4-GPU Ring-AllReduce 通信步。
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3 text-xs font-medium text-ink">
              <span>打开工具</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-telemetry" />
            </div>
          </Link>
        </SpotlightCard>

        {/* Recent Thoughts (3 cols) */}
        <SpotlightCard className="md:col-span-3">
          <div className="flex h-full flex-col justify-between p-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                  <Network className="h-3.5 w-3.5 text-accent" />
                  思考流
                </span>
                <Link href="/thoughts" className="font-mono text-[11px] text-ink-muted hover:text-ink">
                  全部 →
                </Link>
              </div>

              <ul className="space-y-2.5">
                {recentThoughts.slice(0, 2).map((item) => (
                  <li key={item.id} className="border-b border-hairline pb-2 last:border-b-0 last:pb-0">
                    <div className="font-mono text-[10px] text-telemetry">{item.category}</div>
                    <div className="mt-0.5 line-clamp-2 text-xs font-medium leading-snug text-ink">
                      {item.title}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/thoughts"
              className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-xs font-medium text-ink hover:text-accent transition-colors"
            >
              <span>阅读短思考</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" />
            </Link>
          </div>
        </SpotlightCard>
      </motion.section>
    </div>
  );
}
