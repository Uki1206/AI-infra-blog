"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Clock, Copy, Hash, Layers, ListTree } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";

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
}

export function NoteRightRail({
  topic,
  tags,
  readingTime,
  date,
  headingCount,
  relatedNotes,
}: NoteRightRailProps) {
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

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
        {/* 1. Live Reading Telemetry */}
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
      </div>
    </aside>
  );
}
