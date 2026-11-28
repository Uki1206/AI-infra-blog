"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { NoteMeta } from "@/lib/notes";
import { withBasePath } from "@/lib/paths";
import { cn } from "@/lib/utils";

export function InteractiveNotesIndex({ notes }: { notes: NoteMeta[] }) {
  const [hoveredNote, setHoveredNote] = useState<NoteMeta | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const previewX = useSpring(mouseX, { stiffness: 280, damping: 28 });
  const previewY = useSpring(mouseY, { stiffness: 280, damping: 28 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseX.set(e.clientX + 22);
    mouseY.set(Math.min(window.innerHeight - 250, Math.max(80, e.clientY - 110)));
  };

  return (
    <div onMouseMove={handleMouseMove} onMouseLeave={() => setHoveredNote(null)} className="relative">
      <div className="divide-y divide-hairline">
        {notes.map((note) => {
          const isHovered = hoveredNote?.slug === note.slug;
          const isDimmed = hoveredNote !== null && !isHovered;

          return (
            <Link
              key={note.slug}
              href={`/notes/${note.slug}`}
              onMouseEnter={() => setHoveredNote(note)}
              className={cn(
                "group flex flex-col gap-2 py-4 transition-all duration-200 sm:flex-row sm:items-center sm:justify-between sm:px-3 sm:rounded-xl",
                isHovered && "bg-surface/85",
                isDimmed && "opacity-45"
              )}
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-5 min-w-0">
                <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                  {note.date}
                </span>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-medium text-ink group-hover:text-accent transition-colors">
                    {note.title}
                  </span>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">{note.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                  {note.topic}
                </span>
                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                  {note.readingTime}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Desktop Floating Cursor-Tracked Preview Card */}
      <AnimatePresence>
        {hoveredNote && (
          <motion.div
            key={hoveredNote.slug}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.16 }}
            style={{
              x: previewX,
              y: previewY,
            }}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-40 hidden lg:block w-72 overflow-hidden rounded-2xl border border-hairline-strong bg-surface p-3 shadow-2xl"
          >
            {hoveredNote.coverImage && (
              <div className="mb-2.5 overflow-hidden rounded-xl border border-hairline bg-white p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBasePath(hoveredNote.coverImage)}
                  alt=""
                  className="h-28 w-full object-contain"
                />
              </div>
            )}
            <div className="flex items-center justify-between font-mono text-[10px] text-telemetry mb-1">
              <span>{hoveredNote.topic}</span>
              <span>{hoveredNote.readingTime}</span>
            </div>
            <div className="text-xs font-semibold leading-snug text-ink line-clamp-2">
              {hoveredNote.title}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary line-clamp-2">
              {hoveredNote.summary}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
