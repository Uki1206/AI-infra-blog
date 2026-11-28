import Link from "next/link";
import { KineticHero } from "@/components/kinetic-hero";
import { KineticMarquee } from "@/components/kinetic-marquee";
import { SpeculativeRaceStrip } from "@/components/speculative-race-strip";
import { HomeBento } from "@/components/home-bento";
import { KnowledgeConstellation } from "@/components/knowledge-constellation";
import { InteractiveNotesIndex } from "@/components/interactive-notes-index";
import { getAllNotes, getAllTopics } from "@/lib/notes";
import { INTERVIEW_QUESTIONS, INTERVIEW_SESSIONS } from "../../content/interviews";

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

  const selectedNotes = notes.slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <KineticHero
        totalNotes={notes.length}
        topicCount={topics.length}
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
      />

      <KineticMarquee />

      <HomeBento
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
        topicSummaries={topicSummaries}
        interviewCount={INTERVIEW_QUESTIONS.length}
        sessionCount={INTERVIEW_SESSIONS.length}
      />

      <SpeculativeRaceStrip />

      <KnowledgeConstellation />

      {/* Cursor-Tracking Floating Preview Notes Index */}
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

        <InteractiveNotesIndex notes={selectedNotes} />
      </section>
    </div>
  );
}
