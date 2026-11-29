"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  LayoutGrid,
  Map,
} from "lucide-react";
import type { NoteDepth, NoteMeta, NoteTier } from "@/lib/notes";
import type { RoadmapStageWithNotes } from "@/lib/roadmap";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

interface NotesExplorerProps {
  notes: NoteMeta[];
  topics: string[];
  roadmap: RoadmapStageWithNotes[];
}

type ExplorerView = "roadmap" | "cards";
type StageFilter = "all" | "with-notes" | "planned";

const DEPTH_FILTERS: Array<"All" | NoteDepth> = ["All", "Kernel", "Architecture", "Deep Dive"];

const TIER_BADGE: Record<NoteTier, { label: string; className: string }> = {
  flagship: {
    label: "旗舰精读",
    className: "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  },
  "deep-dive": {
    label: "深度笔记",
    className: "border-hairline bg-recessed text-ink-secondary",
  },
  "quick-note": {
    label: "源码速记",
    className: "border-hairline bg-recessed/60 text-ink-muted",
  },
};

export function NotesExplorer({ notes, topics, roadmap }: NotesExplorerProps) {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic");
  const initialViewParam = searchParams.get("view");
  const initialStageParam = searchParams.get("stage");

  const [viewMode, setViewMode] = useState<ExplorerView>(() => {
    if (initialViewParam === "cards") return "cards";
    if (initialViewParam === "roadmap" || initialStageParam) return "roadmap";
    if (initialTopic && initialTopic !== "All") return "cards";
    return "roadmap";
  });

  const [focusedStageId, setFocusedStageId] = useState<string | null>(initialStageParam);
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");

  const [selectedTopic, setSelectedTopic] = useState<string>(
    initialTopic && topics.includes(initialTopic) ? initialTopic : "All"
  );
  const [selectedDepth, setSelectedDepth] = useState<"All" | NoteDepth>("All");
  const [flagshipOnly, setFlagshipOnly] = useState(false);

  useEffect(() => {
    if (viewMode === "roadmap" && focusedStageId) {
      const el = document.getElementById(focusedStageId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [focusedStageId, viewMode]);

  const topicTabs = useMemo(() => ["All", ...topics], [topics]);

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const topicMatch = selectedTopic === "All" || note.topic === selectedTopic;
      const depthMatch = selectedDepth === "All" || note.depth === selectedDepth;
      const tierMatch = !flagshipOnly || note.tier === "flagship";
      return topicMatch && depthMatch && tierMatch;
    });
  }, [flagshipOnly, notes, selectedDepth, selectedTopic]);

  const filteredStages = useMemo(() => {
    return roadmap.filter((stage) => {
      if (stageFilter === "with-notes") return stage.notes.length > 0;
      if (stageFilter === "planned") return stage.notes.length === 0;
      return true;
    });
  }, [roadmap, stageFilter]);

  const activeStageCount = useMemo(
    () => roadmap.filter((s) => s.notes.length > 0).length,
    [roadmap]
  );
  const plannedStageCount = roadmap.length - activeStageCount;

  return (
    <div className="space-y-8">
      {/* Top View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface p-3.5 sm:px-5">
        <div className="inline-flex items-center rounded-xl border border-hairline bg-recessed/60 p-1 gap-1">
          <button
            type="button"
            onClick={() => setViewMode("roadmap")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
              viewMode === "roadmap"
                ? "bg-ink text-page font-semibold"
                : "text-ink-secondary hover:text-ink"
            )}
          >
            <Map className="h-3.5 w-3.5" />
            学习路线大纲（Stage 01→08）
          </button>
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
              viewMode === "cards"
                ? "bg-ink text-page font-semibold"
                : "text-ink-secondary hover:text-ink"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            全部笔记卡片（{notes.length}）
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-muted">
          <span className="rounded-md border border-hairline bg-recessed/60 px-2.5 py-1 tabular-nums">
            已覆盖 <strong className="text-ink">{activeStageCount}/{roadmap.length}</strong> 阶段
          </span>
          <span className="rounded-md border border-dashed border-hairline bg-recessed/30 px-2.5 py-1 tabular-nums">
            待补大纲 <strong className="text-ink">{plannedStageCount}</strong> 阶段
          </span>
        </div>
      </div>

      {/* VIEW A: Ordered Learning Roadmap Outline */}
      {viewMode === "roadmap" && (
        <div className="space-y-6">
          {/* Stage Filter & Quick Jump Strip */}
          <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all" as const, label: `全部 ${roadmap.length} 个阶段` },
                { id: "with-notes" as const, label: `已有笔记 (${activeStageCount})` },
                { id: "planned" as const, label: `待补笔记 (${plannedStageCount})` },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStageFilter(item.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                    stageFilter === item.id
                      ? "border-accent bg-accent-soft text-accent font-medium"
                      : "border-hairline bg-recessed/50 text-ink-muted hover:text-ink"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {roadmap.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setStageFilter("all");
                    setFocusedStageId(stage.id);
                    const el = document.getElementById(stage.id);
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={cn(
                    "rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                    focusedStageId === stage.id
                      ? "border-accent bg-accent-soft text-accent font-semibold"
                      : stage.notes.length > 0
                        ? "border-hairline bg-recessed/60 text-ink-secondary hover:text-ink"
                        : "border-dashed border-hairline bg-transparent text-ink-muted hover:text-ink"
                  )}
                >
                  {stage.code.replace("Stage ", "S")}
                </button>
              ))}
            </div>
          </div>

          {/* Vertical Ordered Stage Timeline */}
          <div className="relative space-y-5 before:hidden md:before:block before:absolute before:left-[23px] before:top-6 before:bottom-6 before:w-px before:bg-hairline">
            {filteredStages.map((stage) => {
              const hasNotes = stage.notes.length > 0;
              const isFocused = focusedStageId === stage.id;
              return (
                <section
                  key={stage.id}
                  id={stage.id}
                  className="relative scroll-mt-24 md:pl-14"
                >
                  {/* Timeline Node Marker */}
                  <div
                    className={cn(
                      "hidden md:flex absolute left-0 top-6 h-12 w-12 items-center justify-center rounded-2xl border font-mono text-xs font-bold",
                      hasNotes
                        ? "border-accent/40 bg-surface text-accent shadow-xs"
                        : "border-dashed border-hairline-strong bg-recessed/40 text-ink-muted"
                    )}
                  >
                    {String(stage.order).padStart(2, "0")}
                  </div>

                  <div
                    className={cn(
                      "rounded-2xl border p-5 sm:p-6 transition-colors",
                      isFocused
                        ? "border-accent/60 bg-surface shadow-xs"
                        : hasNotes
                          ? "border-hairline bg-surface"
                          : "border-dashed border-hairline-strong bg-recessed/25"
                    )}
                  >
                    {/* Stage Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-semibold text-accent">
                            {stage.code} · {stage.phase}
                          </span>
                          <span className="rounded-md border border-hairline bg-page px-2 py-0.5 text-ink-muted">
                            {stage.prerequisites.length > 0
                              ? `前置依赖: ${stage.prerequisites.join(" + ")}`
                              : "学习起点 · 无前置"}
                          </span>
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-ink">
                          {stage.title}
                        </h2>
                        <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-ink-secondary">
                          {stage.subtitle}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            "rounded-full border px-3 py-1 font-mono text-xs tabular-nums",
                            hasNotes
                              ? "border-telemetry/30 bg-telemetry-soft text-telemetry font-medium"
                              : "border-dashed border-hairline-strong bg-surface text-ink-muted"
                          )}
                        >
                          {hasNotes ? `${stage.notes.length} 篇已归档` : "0 篇 · 待补笔记"}
                        </span>
                      </div>
                    </div>

                    {/* Subtopics Curriculum Checklist */}
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-4">
                      {stage.subtopics.map((sub) => {
                        const covered = Boolean(sub.noteSlugs && sub.noteSlugs.length > 0);
                        return (
                          <span
                            key={sub.title}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px]",
                              covered
                                ? "border-emerald-500/30 bg-emerald-500/8 text-ink"
                                : "border-dashed border-hairline bg-recessed/40 text-ink-muted"
                            )}
                          >
                            {covered ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <CircleDashed className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                            )}
                            <span>{sub.title}</span>
                            {!covered && (
                              <span className="font-mono text-[10px] text-ink-muted">· 待补</span>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {/* Linked Notes or Planned Placeholder */}
                    {hasNotes ? (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {stage.notes.map((note) => (
                          <Link
                            key={note.slug}
                            href={`/notes/${note.slug}`}
                            className="group flex flex-col justify-between rounded-xl border border-hairline bg-recessed/40 p-4 transition-colors hover:border-accent/50 hover:bg-recessed/70"
                          >
                            <div>
                              <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px]">
                                <span
                                  className={cn(
                                    "rounded border px-1.5 py-0.5",
                                    TIER_BADGE[note.tier].className
                                  )}
                                >
                                  {TIER_BADGE[note.tier].label}
                                </span>
                                <span className="text-ink-muted tabular-nums">
                                  {note.readingTime}
                                </span>
                              </div>
                              <h3 className="text-sm font-semibold leading-snug text-ink group-hover:text-accent transition-colors">
                                {note.title}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-2">
                                {note.summary}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-ink-muted">
                              <span>{note.topic}</span>
                              <span className="inline-flex items-center gap-0.5 text-ink group-hover:text-accent transition-colors">
                                阅读 <ArrowUpRight className="h-3 w-3" />
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-hairline bg-page/60 px-4 py-3.5 text-xs text-ink-muted">
                        <span>
                          当前阶段尚未归档笔记（已纳入 AI Infra 完整大纲占位；后续新增对应主题 MDX 后将自动亮起并归档至此）。
                        </span>
                        <Link
                          href="/interview"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-accent hover:underline shrink-0"
                        >
                          先刷相关面试题 <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW B: Flat Filterable Cards View */}
      {viewMode === "cards" && (
        <>
          <div className="flex flex-col gap-4 rounded-2xl border border-hairline bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {topicTabs.map((topic) => {
                const active = selectedTopic === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={cn(
                      "relative whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                      active ? "text-page font-medium" : "text-ink-secondary hover:text-ink"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="notes-topic-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-ink"
                      />
                    )}
                    <span className="relative z-10">{topic === "All" ? "全部专题" : topic}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3 lg:border-t-0 lg:pt-0 shrink-0">
              {DEPTH_FILTERS.map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() => setSelectedDepth(depth)}
                  className={cn(
                    "whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                    selectedDepth === depth
                      ? "border-accent bg-accent-soft text-accent font-medium"
                      : "border-hairline bg-recessed/50 text-ink-muted hover:text-ink"
                  )}
                >
                  {depth === "All" ? "全部深度" : depth}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFlagshipOnly((prev) => !prev)}
                className={cn(
                  "whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                  flagshipOnly
                    ? "border-amber-500/45 bg-amber-500/12 text-amber-600 dark:text-amber-300 font-medium"
                    : "border-hairline bg-recessed/50 text-ink-muted hover:text-ink"
                )}
              >
                只看旗舰精读
              </button>
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-surface py-16 text-center text-sm text-ink-muted">
              当前筛选条件下暂无笔记，试试切换其他专题或深度标签。
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredNotes.map((note) => (
                <SpotlightCard key={note.slug}>
                  <Link href={`/notes/${note.slug}`} className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[11px] text-accent">
                            {note.topic}
                          </span>
                          <span
                            className={cn(
                              "rounded-md border px-2 py-0.5 font-mono text-[10px]",
                              TIER_BADGE[note.tier].className
                            )}
                          >
                            {TIER_BADGE[note.tier].label}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                          {note.date} · {note.readingTime}
                        </span>
                      </div>

                      <h2 className="font-serif text-2xl leading-snug tracking-tight text-ink group-hover:text-accent transition-colors">
                        {note.title}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{note.summary}</p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4">
                      <div className="flex flex-wrap gap-1.5">
                        {note.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-hairline bg-recessed/70 px-1.5 py-0.5 font-mono text-[10px] text-ink-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-ink">
                        <BookOpen className="h-3.5 w-3.5 text-telemetry" />
                        阅读 <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </SpotlightCard>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
