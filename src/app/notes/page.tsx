import { Suspense } from "react";
import type { Metadata } from "next";
import { getAllNotes, getAllTopics } from "@/lib/notes";
import { getRoadmapWithNotes } from "@/lib/roadmap";
import { NotesExplorer } from "@/components/notes-explorer";

export const metadata: Metadata = {
  title: "深度笔记与学习大纲",
  description: "按从底层硬件、框架编译、集合通信、分布式训练到量化、推理引擎与投机解码的先后学习路线归档的 AI Infra 笔记库。",
};

export default function NotesPage() {
  const notes = getAllNotes();
  const topics = getAllTopics();
  const roadmap = getRoadmapWithNotes(notes);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-10 max-w-3xl">
        <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
          Structured Curriculum &amp; Technical Essays
        </div>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          深度笔记与 AI Infra 学习大纲
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          按真实学习依赖顺序（Stage 01 底层硬件与算子 → Stage 08 后训练与生产集群）组织完整知识体系；尚未动笔的模块也会在大纲中明确占位，方便按图索骥查漏补缺。
        </p>
      </header>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-hairline bg-surface p-8 text-sm text-ink-muted">
            正在加载学习路线与笔记索引...
          </div>
        }
      >
        <NotesExplorer notes={notes} topics={topics} roadmap={roadmap} />
      </Suspense>
    </div>
  );
}
