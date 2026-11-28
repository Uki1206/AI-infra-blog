"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight, BookOpen } from "lucide-react";
import type { NoteDepth, NoteMeta } from "@/lib/notes";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

interface NotesExplorerProps {
  notes: NoteMeta[];
  topics: string[];
}

const DEPTH_FILTERS: Array<"All" | NoteDepth> = ["All", "Kernel", "Architecture", "Deep Dive"];

export function NotesExplorer({ notes, topics }: NotesExplorerProps) {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic") ?? "All";

  const [selectedTopic, setSelectedTopic] = useState<string>(
    topics.includes(initialTopic) ? initialTopic : "All"
  );
  const [selectedDepth, setSelectedDepth] = useState<"All" | NoteDepth>("All");

  const topicTabs = useMemo(() => ["All", ...topics], [topics]);

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const topicMatch = selectedTopic === "All" || note.topic === selectedTopic;
      const depthMatch = selectedDepth === "All" || note.depth === selectedDepth;
      return topicMatch && depthMatch;
    });
  }, [notes, selectedDepth, selectedTopic]);

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {topicTabs.map((topic) => {
            const active = selectedTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={cn(
                  "relative whitespace-nowrap shrink-0 rounded-full px-3 py-1 font-mono text-xs transition-colors cursor-pointer",
                  active ? "text-ink font-semibold" : "text-ink-secondary hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="topic-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full border border-hairline-strong bg-recessed"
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
        </div>
      </div>

      {/* Cards */}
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
                    <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[11px] text-accent">
                      {note.topic}
                    </span>
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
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
    </div>
  );
}
