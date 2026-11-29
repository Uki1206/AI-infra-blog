import Link from "next/link";
import type { Metadata } from "next";
import { KineticHero } from "@/components/kinetic-hero";
import { KineticMarquee } from "@/components/kinetic-marquee";
import { SpeculativeRaceStrip } from "@/components/speculative-race-strip";
import { HomeBento } from "@/components/home-bento";
import { KnowledgeConstellation } from "@/components/knowledge-constellation";
import { InteractiveNotesIndex } from "@/components/interactive-notes-index";
import { getAllNotes } from "@/lib/notes";
import { getRoadmapWithNotes } from "@/lib/roadmap";
import { INTERVIEW_QUESTIONS, INTERVIEW_SESSIONS } from "../../../content/interviews";

export const metadata: Metadata = {
  title: "主页",
  description: "AI Infra 推理学习路线大纲、置顶精读、知识依赖图谱与近期归档笔记。",
};

export default function ClassicHomePage() {
  const notes = getAllNotes();
  const roadmap = getRoadmapWithNotes(notes);

  const dflashNote = notes.find((n) => n.slug === "dflash");
  const dsparkNote = notes.find((n) => n.slug === "dspark");

  const roadmapSummaries = roadmap.map((stage) => ({
    id: stage.id,
    code: stage.code,
    phase: stage.phase,
    title: stage.title,
    prerequisites: stage.prerequisites,
    noteCount: stage.notes.length,
    coveredSubtopics: stage.coveredSubtopics,
    totalSubtopics: stage.subtopics.length,
  }));

  const selectedNotes = notes.slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <KineticHero
        totalNotes={notes.length}
        topicCount={roadmap.length}
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
      />

      <KineticMarquee />

      <HomeBento
        dflashNote={dflashNote}
        dsparkNote={dsparkNote}
        roadmapSummaries={roadmapSummaries}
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
