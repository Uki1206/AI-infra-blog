"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Clock, Copy, Eye, EyeOff, Hash, Layers, Lightbulb, ListTree, Type } from "lucide-react";
import type { RelatedInterviewItem } from "@/lib/interview-links";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

interface RelatedNoteItem {
  slug: string;
  title: string;
  readingTime: string;
  date: string;
}

interface NoteRightRailProps {
  topic: string;
  tags: string[];
  readingTime: string;
  date: string;
  headingCount: number;
  relatedNotes: RelatedNoteItem[];
  relatedInterviews?: RelatedInterviewItem[];
}

const FONT_SCALES = [
  { id: 0.94, label: "A-" },
  { id: 1, label: "标准" },
  { id: 1.1, label: "A+" },
];

export function NoteRightRail({
  topic,
  tags,
  readingTime,
  date,
  headingCount,
  relatedNotes,
  relatedInterviews = [],
}: NoteRightRailProps) {
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [openHintIds, setOpenHintIds] = useState<Record<string, boolean>>({});
  const [revealedTldrIds, setRevealedTldrIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
      setProgress(pct);
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--prose-scale", String(fontScale));
    return () => {
      document.documentElement.style.removeProperty("--prose-scale");
    };
  }, [fontScale]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <aside aria-label="阅读信息与同专题推荐" className="hidden xl:block">
      <div className="sticky top-24 space-y-4">
        {/* 1. Live Reading Telemetry & Font Scale */}
        <SpotlightCard tiltStrength={4.5}>
          <div className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Reading Telemetry
              </span>
              <span className="font-mono text-xs font-semibold text-telemetry tabular-nums">
                {progress}%
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-recessed">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-telemetry transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px] text-ink-secondary">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-ink-muted" />
                <span>{readingTime}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ListTree className="h-3.5 w-3.5 text-ink-muted" />
                <span>{headingCount} 节目录</span>
              </div>
            </div>

            {/* Prose font scale selector */}
            <div className="flex items-center justify-between border-t border-hairline pt-2.5">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted">
                <Type className="h-3 w-3" /> 字号
              </span>
              <div className="flex items-center gap-1">
                {FONT_SCALES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setFontScale(item.id)}
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                      fontScale === item.id
                        ? "bg-accent-soft text-accent font-semibold"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] font-mono text-ink-muted tabular-nums">
              更新于 {date}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-hairline pt-3">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-recessed/70 px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-telemetry" /> : <Copy className="h-3 w-3" />}
                {copied ? "已复制" : "复制链接"}
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-recessed/70 px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors cursor-pointer"
              >
                <ArrowUp className="h-3 w-3" />
                回顶部
              </button>
            </div>
          </div>
        </SpotlightCard>

        {/* 2. Topic & Tags */}
        <SpotlightCard tiltStrength={4.5}>
          <div className="p-4 space-y-3">
            <Link
              href={`/notes?topic=${encodeURIComponent(topic)}`}
              className="flex items-center justify-between text-xs font-medium text-ink hover:text-accent transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Layers className="h-3.5 w-3.5 text-accent" />
                {topic}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" />
            </Link>

            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 rounded-md border border-hairline bg-recessed/75 px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                >
                  <Hash className="h-2.5 w-2.5 text-ink-muted" />
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </SpotlightCard>

        {/* 3. Related Notes in Same Topic */}
        {relatedNotes.length > 0 && (
          <SpotlightCard tiltStrength={4.5}>
            <div className="p-4 space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                同专题延伸阅读
              </div>
              <ul className="divide-y divide-hairline">
                {relatedNotes.map((item) => (
                  <li key={item.slug} className="py-2 first:pt-0 last:pb-0">
                    <Link
                      href={`/notes/${item.slug}`}
                      className="group/rel block space-y-1"
                    >
                      <div className="text-xs font-medium leading-snug text-ink group-hover/rel:text-accent transition-colors line-clamp-2">
                        {item.title}
                      </div>
                      <div className="font-mono text-[10px] text-ink-muted tabular-nums">
                        {item.date} · {item.readingTime}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </SpotlightCard>
        )}

        {/* 4. Bidirectional Related Interview Self-Test */}
        {relatedInterviews.length > 0 && (
          <SpotlightCard tiltStrength={4.5}>
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  关联面试真题 · 先思考
                </span>
                <span className="rounded bg-recessed px-1.5 py-0.5 font-mono text-[10px] text-accent">
                  {relatedInterviews.length} 题
                </span>
              </div>

              <ul className="divide-y divide-hairline">
                {relatedInterviews.map((item) => {
                  const hintOpen = Boolean(openHintIds[item.id]);
                  const tldrOpen = Boolean(revealedTldrIds[item.id]);
                  return (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold text-accent">
                            {item.id}
                          </span>
                          <span
                            className={cn(
                              "rounded border px-1.5 py-0.5 font-mono text-[9px]",
                              item.matchType === "direct"
                                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                                : "border-hairline bg-recessed text-ink-muted"
                            )}
                          >
                            {item.matchType === "direct" ? "精配真题" : "同专题"}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-ink-muted truncate max-w-[110px]">
                          {item.companies.slice(0, 2).join(" · ")}
                        </span>
                      </div>

                      <p className="text-xs font-medium leading-snug text-ink line-clamp-2">
                        {item.title}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenHintIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                            hintOpen
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                              : "border-hairline bg-recessed/60 text-ink-muted hover:text-ink"
                          )}
                        >
                          <Lightbulb className="h-2.5 w-2.5" />
                          提示
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedTldrIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                            tldrOpen
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-hairline bg-recessed/60 text-ink-muted hover:text-ink"
                          )}
                        >
                          {tldrOpen ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                          {tldrOpen ? "收起直觉" : "一句话直觉"}
                        </button>
                        <Link
                          href={`/interview?q=${encodeURIComponent(item.id)}`}
                          className="ml-auto inline-flex items-center gap-0.5 font-mono text-[10px] text-accent hover:underline"
                        >
                          完整题解 <ArrowUpRight className="h-2.5 w-2.5" />
                        </Link>
                      </div>

                      {hintOpen && (
                        <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-secondary">
                          <span className="font-mono text-[10px] text-amber-600 dark:text-amber-300 mr-1">
                            HINT:
                          </span>
                          {item.hint}
                        </div>
                      )}

                      {tldrOpen && (
                        <div className="rounded-lg border border-accent/25 bg-accent-soft/60 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-secondary">
                          <span className="font-mono text-[10px] text-accent mr-1">
                            TL;DR:
                          </span>
                          {item.tldr}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </SpotlightCard>
        )}
      </div>
    </aside>
  );
}
