import type { Metadata } from "next";
import {
  ALL_INTERVIEW_COMPANIES,
  ALL_INTERVIEW_TOPICS,
  INTERVIEW_QUESTIONS,
  INTERVIEW_SESSIONS,
} from "../../../content/interviews";
import { Suspense } from "react";
import { InterviewHub } from "@/components/interview-hub";

export const metadata: Metadata = {
  title: "面试题库",
  description: "收录大厂与 AI 独角兽真实 AI Infra 面试真题：支持按知识点或完整面试场次浏览，主动思考后点击揭晓答案。",
};

export default function InterviewPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <header className="max-w-3xl space-y-3">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          AI Infra 面试题库
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-ink-secondary">
          精选大厂与 AI 独角兽真实面经与高频冲刺真题。所有答案默认隐藏，鼓励先独立思考或查看一句提示后再主动揭晓，并可按「知识点」或「公司完整场次」自由切换复习。
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-64 rounded-2xl border border-hairline bg-surface animate-pulse" />
        }
      >
        <InterviewHub
          questions={INTERVIEW_QUESTIONS}
          sessions={INTERVIEW_SESSIONS}
          topics={ALL_INTERVIEW_TOPICS}
          companies={ALL_INTERVIEW_COMPANIES}
        />
      </Suspense>
    </div>
  );
}
