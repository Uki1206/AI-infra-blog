import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { KineticHero } from "@/components/kinetic-hero";
import { HomeBento } from "@/components/home-bento";
import { getAllNotes, getAllTopics } from "@/lib/notes";
import { THOUGHTS } from "../../content/thoughts";

const TOPIC_DESCRIPTIONS: Record<string, string> = {
  "Speculative Decoding": "EAGLE-3、P-EAGLE、DFlash 块扩散与 DSpark 半自回归",
  "Inference Engine": "vLLM PagedAttention、Continuous Batching 与 CUDA Graph",
  "Quantization": "AWQ、SmoothQuant、KV Cache 低比特量化原理",
  "Distributed Systems": "五大并行切分策略与 NCCL Ring-AllReduce 推演",
  "Kernel & CUDA": "FlashAttention 分块融合与 SRAM/HBM 存储层次",
};

export default function HomePage() {
  const notes = getAllNotes();
  const topics = getAllTopics();

  const dflashNote = notes.find((n) => n.slug === "dflash");
  const dsparkNote = notes.find((n) => n.slug === "dspark");

  const topicSummaries = topics.slice(0, 4).map((topic) => ({
    topic,
    count: notes.filter((n) => n.topic === topic).length,
    desc: TOPIC_DESCRIPTIONS[topic] ?? "体系化笔记与源码拆解",
  }));

  const recentThoughts = THOUGHTS.slice(0, 3);
  const selectedNotes = notes.slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <KineticHero
        totalNotes={notes.length}
        topicCount={topics.length}
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
      />

      <HomeBento
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
        topicSummaries={topicSummaries}
        recentThoughts={recentThoughts}
      />

      {/* Selected Notes Index */}
      <section className="mt-16">
        <div className="mb-5 flex items-end justify-between border-b border-hairline pb-3">
          <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-ink">
            近期归档笔记
          </h2>
          <Link
            href="/notes"
            className="font-mono text-xs text-ink-secondary hover:text-accent transition-colors"
          >
            全部 {notes.length} 篇 →
          </Link>
        </div>

        <div className="divide-y divide-hairline">
          {selectedNotes.map((note) => (
            <Link
              key={note.slug}
              href={`/notes/${note.slug}`}
              className="group flex flex-col gap-2 py-4 transition-colors hover:bg-surface/60 sm:flex-row sm:items-center sm:justify-between sm:px-3 sm:rounded-xl"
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
          ))}
        </div>
      </section>
    </div>
  );
}
