import { INTERVIEW_QUESTIONS, type InterviewQuestion } from "../../content/interviews";
import type { NoteTopic } from "@/lib/notes";

export interface RelatedInterviewItem {
  id: string;
  title: string;
  companies: string[];
  difficulty: InterviewQuestion["difficulty"];
  hint: string;
  tldr: string;
  matchType: "direct" | "topic";
}

const TOPIC_TO_INTERVIEW_TOPICS: Record<NoteTopic, string[]> = {
  "Speculative Decoding": ["投机解码"],
  "Inference Engine": ["推理引擎", "KV Cache"],
  "Distributed Systems": ["分布式训练", "集合通信"],
  Quantization: ["模型量化", "KV Cache"],
  "Kernel & CUDA": ["CUDA / 算子", "芯片 / 硬件", "端侧 / 编译"],
};

export function getRelatedInterviewsForNote(
  slug: string,
  topic: NoteTopic,
  limit = 4
): { directCount: number; items: RelatedInterviewItem[] } {
  const direct = INTERVIEW_QUESTIONS.filter((q) => q.relatedNoteSlug === slug).map(
    (q): RelatedInterviewItem => ({
      id: q.id,
      title: q.title,
      companies: q.companies,
      difficulty: q.difficulty,
      hint: q.hint,
      tldr: q.tldr,
      matchType: "direct",
    })
  );

  if (direct.length >= limit) {
    return { directCount: direct.length, items: direct.slice(0, limit) };
  }

  const mappedTopics = TOPIC_TO_INTERVIEW_TOPICS[topic] ?? [];
  const seen = new Set(direct.map((item) => item.id));
  const fallback: RelatedInterviewItem[] = [];

  for (const q of INTERVIEW_QUESTIONS) {
    if (seen.has(q.id)) continue;
    if (q.topics.some((t) => mappedTopics.includes(t))) {
      seen.add(q.id);
      fallback.push({
        id: q.id,
        title: q.title,
        companies: q.companies,
        difficulty: q.difficulty,
        hint: q.hint,
        tldr: q.tldr,
        matchType: "topic",
      });
    }
    if (direct.length + fallback.length >= limit) break;
  }

  return {
    directCount: direct.length,
    items: [...direct, ...fallback],
  };
}
