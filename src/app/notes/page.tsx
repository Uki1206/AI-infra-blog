import { Suspense } from "react";
import type { Metadata } from "next";
import { getAllNotes, getAllTopics } from "@/lib/notes";
import { NotesExplorer } from "@/components/notes-explorer";

export const metadata: Metadata = {
  title: "深度笔记",
  description: "按算子优化、推理引擎、分布式系统与硬件架构归档的 AI Infra 长篇学习笔记。",
};

export default function NotesPage() {
  const notes = getAllNotes();
  const topics = getAllTopics();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-10 max-w-2xl">
        <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
          Technical Essays &amp; Architectures
        </div>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          深度笔记库
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          每篇笔记均基于本地 MDX 与可交互组件编写，涵盖硬件存储直觉、数学不变式推导与 Triton / PyTorch 工程落地细节。
        </p>
      </header>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-hairline bg-surface p-8 text-sm text-ink-muted">
            正在加载专题索引...
          </div>
        }
      >
        <NotesExplorer notes={notes} topics={topics} />
      </Suspense>
    </div>
  );
}
