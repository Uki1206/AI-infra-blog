"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Dices,
  Eye,
  EyeOff,
  Layers,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Timer,
  X,
  Zap,
} from "lucide-react";
import type {
  InterviewQuestion,
  InterviewSession,
} from "../../content/interviews";
import { MiniFoilPack } from "@/components/gacha-pack-art";
import { InterviewGachaModal, type PackMode } from "@/components/interview-gacha-modal";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

export type MasteryState = "unseen" | "review" | "mastered";
type ViewMode = "by-topic" | "by-company";

const STORAGE_KEY = "infra-interview-mastery-v1";
const GACHA_PULLS_KEY = "infra-gacha-pulls-v1";
const emptySubscribe = () => () => {};

interface InterviewHubProps {
  questions: InterviewQuestion[];
  sessions: InterviewSession[];
  topics: string[];
  companies: string[];
}

export function MasterySelector({
  state,
  onChange,
}: {
  state: MasteryState;
  onChange: (next: MasteryState) => void;
}) {
  const options: Array<{ id: MasteryState; label: string; activeClass: string }> = [
    { id: "unseen", label: "未刷", activeClass: "bg-recessed text-ink border-hairline-strong" },
    { id: "review", label: "需二刷", activeClass: "bg-accent-soft text-accent border-accent/40" },
    { id: "mastered", label: "已掌握", activeClass: "bg-telemetry-soft text-telemetry border-telemetry/40" },
  ];

  return (
    <div className="inline-flex items-center rounded-lg border border-hairline bg-page p-0.5">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            "whitespace-nowrap rounded-md border border-transparent px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
            state === opt.id ? opt.activeClass : "text-ink-muted hover:text-ink"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function QuestionCard({
  question,
  indexLabel,
  revealed,
  hintOpen,
  mastery,
  onToggleReveal,
  onToggleHint,
  onSetMastery,
}: {
  question: InterviewQuestion;
  indexLabel?: string;
  revealed: boolean;
  hintOpen: boolean;
  mastery: MasteryState;
  onToggleReveal: () => void;
  onToggleHint: () => void;
  onSetMastery: (next: MasteryState) => void;
}) {
  const diffBadge =
    question.difficulty === "Hard"
      ? "border-accent/35 bg-accent-soft text-accent"
      : question.difficulty === "System"
        ? "border-telemetry/35 bg-telemetry-soft text-telemetry"
        : "border-hairline bg-recessed text-ink-secondary";

  return (
    <SpotlightCard tiltStrength={3.2}>
      <article id={question.id} className="p-5 sm:p-6 scroll-mt-24 space-y-4">
        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-hairline-strong bg-recessed px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
              {indexLabel ? `${indexLabel} · ${question.id}` : question.id}
            </span>
            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${diffBadge}`}>
              {question.difficulty}
            </span>
            {question.companies.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-page px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
              >
                <Building2 className="h-2.5 w-2.5 text-ink-muted" />
                {c}
              </span>
            ))}
            {question.topics.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-full border border-telemetry/25 bg-telemetry-soft/70 px-2 py-0.5 font-mono text-[10px] text-telemetry"
              >
                <Tag className="h-2.5 w-2.5" />
                {t}
              </span>
            ))}
          </div>

          <MasterySelector state={mastery} onChange={onSetMastery} />
        </div>

        {/* Question Title */}
        <h3 className="text-base sm:text-lg font-semibold leading-snug tracking-tight text-ink">
          {question.title}
        </h3>

        {/* Active Recall Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onToggleReveal}
            aria-expanded={revealed}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer",
              revealed
                ? "border-hairline-strong bg-recessed text-ink"
                : "border-accent/45 bg-accent-soft text-accent hover:bg-accent hover:text-white"
            )}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {revealed ? "收起答案，继续自测" : "思考好了，揭晓答案"}
          </button>

          <button
            type="button"
            onClick={onToggleHint}
            aria-expanded={hintOpen}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
              hintOpen
                ? "border-telemetry/40 bg-telemetry-soft text-telemetry"
                : "border-hairline bg-recessed/60 text-ink-secondary hover:border-hairline-strong hover:text-ink"
            )}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintOpen ? "收起思路提示" : "给点提示"}
          </button>
        </div>

        {/* Optional Thinking Hint */}
        <AnimatePresence initial={false}>
          {hintOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-telemetry/30 bg-telemetry-soft/55 px-4 py-2.5 text-xs leading-relaxed text-ink">
                <span className="mr-2 font-mono font-semibold text-telemetry">HINT:</span>
                {question.hint}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hidden Answer Panel (Only rendered after user actively clicks Reveal) */}
        <AnimatePresence initial={false}>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-2 space-y-4 rounded-2xl border border-hairline-strong bg-recessed/60 p-4 sm:p-5">
                {/* 1-sentence TL;DR */}
                <div className="rounded-xl border border-accent/25 bg-surface px-4 py-3 text-xs sm:text-sm leading-relaxed text-ink">
                  <span className="mr-2 font-mono text-[11px] font-semibold text-accent">一句话直觉</span>
                  {question.tldr}
                </div>

                {/* Structured Answer Points */}
                <ul className="space-y-2.5 text-xs sm:text-sm leading-relaxed text-ink-secondary">
                  {question.answerPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface border border-hairline font-mono text-[10px] font-semibold text-ink">
                        {idx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                {/* Follow-up & Related Deep-dive Note */}
                <div className="flex flex-col gap-3 border-t border-hairline pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-ink-secondary">
                    <span className="mr-1.5 font-mono font-semibold text-telemetry">追问预警:</span>
                    {question.followUp}
                  </div>

                  {question.relatedNoteSlug && (
                    <Link
                      href={`/notes/${question.relatedNoteSlug}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 font-mono text-[11px] font-medium text-ink hover:border-accent hover:text-accent transition-colors"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-accent" />
                      {question.relatedNoteTitle ?? "关联深度笔记"}
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    </SpotlightCard>
  );
}

export function InterviewHub({
  questions,
  sessions,
  topics,
  companies,
}: InterviewHubProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<ViewMode>("by-topic");
  const [selectedTopic, setSelectedTopic] = useState<string>("All");
  const [selectedCompany, setSelectedCompany] = useState<string>("All");
  const [masteryFilter, setMasteryFilter] = useState<"all" | MasteryState>("all");
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [hintIds, setHintIds] = useState<Record<string, boolean>>({});
  const [openSessions, setOpenSessions] = useState<Record<string, boolean>>({
    [sessions[0]?.id ?? ""]: true,
  });

  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryState>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, MasteryState>) : {};
    } catch {
      return {};
    }
  });

  // Mock Interview Modal State
  const mockDialogRef = useRef<HTMLDialogElement>(null);
  const [mockQuestion, setMockQuestion] = useState<InterviewQuestion | null>(null);
  const [mockHintOpen, setMockHintOpen] = useState(false);
  const [mockRevealed, setMockRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [gachaOpen, setGachaOpen] = useState(false);
  const [gachaPackMode, setGachaPackMode] = useState<PackMode>("single");
  const [pullCount, setPullCount] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    try {
      const saved = localStorage.getItem(GACHA_PULLS_KEY);
      const parsed = saved ? Number.parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const openGachaMode = useCallback((mode: PackMode) => {
    setGachaPackMode(mode);
    setGachaOpen(true);
  }, []);

  const handleJumpToSession = useCallback((sessionId: string) => {
    setGachaOpen(false);
    setViewMode("by-company");
    setSelectedCompany("All");
    setSearchQuery("");
    setOpenSessions((prev) => ({ ...prev, [sessionId]: true }));
    window.setTimeout(() => {
      document
        .getElementById(`session-${sessionId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }, []);

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(masteryMap));
      localStorage.setItem(GACHA_PULLS_KEY, String(pullCount));
    } catch {
      // Ignore storage quota errors
    }
  }, [isClient, masteryMap, pullCount]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const getMastery = useCallback(
    (id: string): MasteryState => masteryMap[id] ?? "unseen",
    [masteryMap]
  );

  const setQuestionMastery = useCallback((id: string, next: MasteryState) => {
    setMasteryMap((prev) => ({ ...prev, [id]: next }));
  }, []);

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const topicOk = selectedTopic === "All" || q.topics.includes(selectedTopic);
      const companyOk = selectedCompany === "All" || q.companies.includes(selectedCompany);
      const masteryOk = masteryFilter === "all" || getMastery(q.id) === masteryFilter;
      const searchOk =
        !qLower ||
        q.id.toLowerCase().includes(qLower) ||
        q.title.toLowerCase().includes(qLower) ||
        q.companies.some((c) => c.toLowerCase().includes(qLower)) ||
        q.topics.some((t) => t.toLowerCase().includes(qLower));
      return topicOk && companyOk && masteryOk && searchOk;
    });
  }, [getMastery, masteryFilter, questions, searchQuery, selectedCompany, selectedTopic]);

  const filteredSessions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const companyOk = selectedCompany === "All" || s.company === selectedCompany;
      if (!companyOk) return false;
      if (!qLower) return true;
      return (
        s.company.toLowerCase().includes(qLower) ||
        s.role.toLowerCase().includes(qLower) ||
        s.round.toLowerCase().includes(qLower) ||
        s.questionIds.some((qid) => {
          const item = questionMap.get(qid);
          return item && item.title.toLowerCase().includes(qLower);
        })
      );
    });
  }, [questionMap, searchQuery, selectedCompany, sessions]);

  const stats = useMemo(() => {
    let mastered = 0;
    let review = 0;
    for (const q of questions) {
      const m = getMastery(q.id);
      if (m === "mastered") mastered += 1;
      else if (m === "review") review += 1;
    }
    const pct = questions.length > 0 ? Math.round((mastered / questions.length) * 100) : 0;
    return { total: questions.length, mastered, review, pct };
  }, [getMastery, questions]);

  const pickRandomQuestion = useCallback(
    (excludeId?: string) => {
      const pool = filteredQuestions.length > 0 ? filteredQuestions : questions;
      const unmastered = pool.filter((q) => getMastery(q.id) !== "mastered" && q.id !== excludeId);
      const candidates = unmastered.length > 0 ? unmastered : pool.filter((q) => q.id !== excludeId);
      const finalPool = candidates.length > 0 ? candidates : pool;
      const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
      if (!picked) return;
      setMockQuestion(picked);
      setMockHintOpen(false);
      setMockRevealed(false);
      setSecondsLeft(60);
      setTimerRunning(true);
    },
    [filteredQuestions, getMastery, questions]
  );

  const openMockModal = () => {
    pickRandomQuestion();
    const dialog = mockDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    }
  };

  const closeMockModal = () => {
    setTimerRunning(false);
    const dialog = mockDialogRef.current;
    if (dialog?.open) dialog.close();
  };

  useEffect(() => {
    const dialog = mockDialogRef.current;
    if (!dialog) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      closeMockModal();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, []);

  const collapseAllAnswers = () => {
    setRevealedIds({});
    setHintIds({});
  };

  return (
    <div className="space-y-8">
      {/* 1. Split Bento Stage: Mastery Telemetry (Left) + Creative Blind-Box Gacha Portal (Right) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <SpotlightCard className="lg:col-span-7" tiltStrength={2.5}>
          <div className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3.5 font-mono text-xs">
                <span className="text-ink font-semibold tabular-nums">
                  总题库 {stats.total} 题 · {sessions.length} 场完整真题
                </span>
                <span className="inline-flex items-center gap-1 text-telemetry tabular-nums">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  已掌握 {isClient ? stats.mastered : 0}/{stats.total} ({isClient ? stats.pct : 0}%)
                </span>
                <span className="text-accent tabular-nums">需二刷 {isClient ? stats.review : 0} 题</span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-recessed border border-hairline">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-telemetry transition-all duration-300"
                  style={{ width: `${isClient ? stats.pct : 0}%` }}
                />
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">
                覆盖芯片厂、互联网大厂、AI 独角兽、智驾车企、硬件大厂与国企研究院真实面试。点击题卡片可先看一句提示再揭晓详答。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={openMockModal}
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 font-mono text-xs font-medium text-page transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Dices className="h-4 w-4 text-accent" />
                随机抽题 · 60s 模拟面试
              </button>

              <button
                type="button"
                onClick={collapseAllAnswers}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-recessed/70 px-3.5 py-2 font-mono text-xs text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
                全部收起答案
              </button>
            </div>
          </div>
        </SpotlightCard>

        {/* Creative Blind-Box Gacha Machine Portal (5 cols) */}
        <SpotlightCard className="lg:col-span-5" tiltStrength={5}>
          <div className="relative flex h-full flex-col justify-between gap-4 overflow-hidden p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                    <Sparkles className="h-3 w-3" />
                    GACHA LAB
                  </span>
                  <span className="rounded-md border border-telemetry/35 bg-telemetry-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-telemetry tabular-nums">
                    已拆 {isClient ? pullCount : 0} 包
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl tracking-tight text-ink">
                  AI Infra 盲盒卡包机
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  5 款限定箔袋皮肤，按住锯齿封口撕开抽卡。
                </p>
              </div>
            </div>

            {/* Interactive 3-Pack Fanned Showcase */}
            <div
              onClick={() => openGachaMode("single")}
              role="button"
              tabIndex={0}
              aria-label="点击卡包进入盲盒抽卡机"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openGachaMode("single");
                }
              }}
              className="group/fan relative mx-auto my-1 flex h-[152px] w-full max-w-[260px] items-center justify-center cursor-pointer"
            >
              <div className="transition-transform duration-300 ease-out motion-reduce:transition-none -translate-x-10 -rotate-12 group-hover/fan:-translate-x-14 group-hover/fan:-translate-y-1 group-hover/fan:-rotate-16">
                <MiniFoilPack skinId="obsidian" label="算子内核" tag="S01" />
              </div>
              <div className="z-10 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover/fan:-translate-y-2.5 group-hover/fan:scale-[1.04]">
                <MiniFoilPack skinId="copper" label="盲盒单卡" tag="S02" />
              </div>
              <div className="transition-transform duration-300 ease-out motion-reduce:transition-none translate-x-10 rotate-12 group-hover/fan:translate-x-14 group-hover/fan:-translate-y-1 group-hover/fan:rotate-16">
                <MiniFoilPack skinId="prism" label="全息套卡" tag="S03" />
              </div>
            </div>

            {/* Direct Launch Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openGachaMode("single")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2 font-mono text-xs font-semibold text-page transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5 text-accent" />
                撕单题盲盒
              </button>
              <button
                type="button"
                onClick={() => openGachaMode("session")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-telemetry/45 bg-telemetry-soft px-3 py-2 font-mono text-xs font-semibold text-telemetry transition-colors hover:bg-telemetry hover:text-page cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                撕整场真题包
              </button>
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* 2. Mode Switcher + Search + Filters */}
      <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Dual View Switcher */}
          <div className="inline-flex items-center rounded-full border border-hairline bg-recessed/60 p-1 self-start">
            {[
              { id: "by-topic" as const, label: "按知识点分类" },
              { id: "by-company" as const, label: "按公司完整场次" },
            ].map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={cn(
                    "relative whitespace-nowrap rounded-full px-4 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                    active ? "text-ink font-semibold" : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="interview-mode-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-hairline-strong bg-surface shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search & Mastery Filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜题号 Q-001、关键词或公司..."
                className="w-full rounded-xl border border-hairline bg-page py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-telemetry focus:outline-none"
              />
            </div>

            {viewMode === "by-topic" && (
              <div className="flex items-center gap-1">
                {(["all", "unseen", "review", "mastered"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMasteryFilter(m)}
                    className={cn(
                      "whitespace-nowrap rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                      masteryFilter === m
                        ? "border-accent bg-accent-soft text-accent font-medium"
                        : "border-hairline bg-recessed/50 text-ink-muted hover:text-ink"
                    )}
                  >
                    {m === "all" ? "全部状态" : m === "unseen" ? "未刷" : m === "review" ? "需二刷" : "已掌握"}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Topic Pills (in by-topic mode) */}
        {viewMode === "by-topic" && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              知识点:
            </span>
            {["All", ...topics].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTopic(t)}
                className={cn(
                  "whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                  selectedTopic === t
                    ? "border-telemetry bg-telemetry-soft text-telemetry font-semibold"
                    : "border-hairline bg-page text-ink-secondary hover:text-ink"
                )}
              >
                {t === "All" ? "全部知识点" : t}
              </button>
            ))}
          </div>
        )}

        {/* Company Pills (shared across both modes) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            公司/来源:
          </span>
          {["All", ...companies].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCompany(c)}
              className={cn(
                "whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                selectedCompany === c
                  ? "border-accent bg-accent-soft text-accent font-semibold"
                  : "border-hairline bg-page text-ink-secondary hover:text-ink"
              )}
            >
              {c === "All" ? "全部公司" : c}
            </button>
          ))}
        </div>
      </div>

      {/* 3A. By-Topic Question List */}
      {viewMode === "by-topic" && (
        <div className="space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-surface py-14 text-center text-sm text-ink-muted">
              当前筛选条件下暂无匹配题目，试试切换知识点、公司或清除关键词。
            </div>
          ) : (
            filteredQuestions.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                revealed={Boolean(revealedIds[q.id])}
                hintOpen={Boolean(hintIds[q.id])}
                mastery={isClient ? getMastery(q.id) : "unseen"}
                onToggleReveal={() =>
                  setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
                onToggleHint={() =>
                  setHintIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
                onSetMastery={(next) => setQuestionMastery(q.id, next)}
              />
            ))
          )}
        </div>
      )}

      {/* 3B. By-Company Full Interview Session Accordions */}
      {viewMode === "by-company" && (
        <div className="space-y-4">
          {filteredSessions.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-surface py-14 text-center text-sm text-ink-muted">
              暂无匹配的面试场次。
            </div>
          ) : (
            filteredSessions.map((session) => {
              const expanded = Boolean(openSessions[session.id]);
              const sessionQuestions = session.questionIds
                .map((id) => questionMap.get(id))
                .filter((q): q is InterviewQuestion => Boolean(q));
              const masteredInSession = sessionQuestions.filter(
                (q) => isClient && getMastery(q.id) === "mastered"
              ).length;

              return (
                <div
                  key={session.id}
                  id={`session-${session.id}`}
                  className="scroll-mt-24 overflow-hidden rounded-2xl border border-hairline bg-surface transition-colors hover:border-hairline-strong"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSessions((prev) => ({ ...prev, [session.id]: !prev[session.id] }))
                    }
                    aria-expanded={expanded}
                    className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer hover:bg-recessed/35 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-accent/35 bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                          {session.company}
                        </span>
                        <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                          {session.category}
                        </span>
                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                          {sessionQuestions.length} 题 · 已掌握 {masteredInSession}/{sessionQuestions.length}
                        </span>
                      </div>

                      <h2 className="font-serif text-xl sm:text-2xl tracking-tight text-ink">
                        {session.company} — {session.role} — {session.round}
                      </h2>
                      <p className="text-xs leading-relaxed text-ink-secondary">{session.summary}</p>
                    </div>

                    <ChevronDown
                      className={cn(
                        "h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200",
                        expanded && "rotate-180 text-accent"
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden border-t border-hairline bg-page/55"
                      >
                        <div className="space-y-4 p-4 sm:p-6">
                          {sessionQuestions.map((q, idx) => {
                            const key = `${session.id}:${q.id}`;
                            return (
                              <QuestionCard
                                key={key}
                                question={q}
                                indexLabel={`第 ${idx + 1} 题`}
                                revealed={Boolean(revealedIds[key])}
                                hintOpen={Boolean(hintIds[key])}
                                mastery={isClient ? getMastery(q.id) : "unseen"}
                                onToggleReveal={() =>
                                  setRevealedIds((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                                onToggleHint={() =>
                                  setHintIds((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                                onSetMastery={(next) => setQuestionMastery(q.id, next)}
                              />
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4. Random Mock Interview Modal (<dialog class="cmd-dialog">) */}
      <dialog
        ref={mockDialogRef}
        aria-label="60s 模拟面试抽题"
        onClick={(e) => {
          if (e.target === mockDialogRef.current) closeMockModal();
        }}
        className="cmd-dialog"
      >
        {mockQuestion && (
          <div className="flex max-h-[78vh] flex-col">
            {/* Modal Header + 60s Countdown */}
            <div className="flex items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-5 py-3.5">
              <div className="flex items-center gap-2 font-mono text-xs">
                <Sparkles className="h-4 w-4 text-accent" />
                <span className="font-semibold text-ink">模拟面试模式</span>
                <span className="text-ink-muted">· {mockQuestion.id}</span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums",
                    secondsLeft <= 10
                      ? "border-accent/50 bg-accent-soft text-accent"
                      : "border-telemetry/40 bg-telemetry-soft text-telemetry"
                  )}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {secondsLeft}s
                </span>

                <button
                  type="button"
                  onClick={() => setTimerRunning((p) => !p)}
                  aria-label={timerRunning ? "暂停计时" : "继续计时"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:text-ink cursor-pointer"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSecondsLeft(60);
                    setTimerRunning(true);
                  }}
                  aria-label="重置计时"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={closeMockModal}
                  aria-label="关闭模拟面试"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5 space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {mockQuestion.companies.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-hairline bg-recessed px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                  >
                    {c}
                  </span>
                ))}
                {mockQuestion.topics.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-telemetry/30 bg-telemetry-soft px-2.5 py-0.5 font-mono text-[10px] text-telemetry"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <h3 className="text-lg font-semibold leading-snug text-ink">{mockQuestion.title}</h3>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMockRevealed((p) => !p);
                    setTimerRunning(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/45 bg-accent-soft px-3.5 py-1.5 font-mono text-xs font-medium text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer"
                >
                  {mockRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {mockRevealed ? "隐藏答案" : "停止思考，揭晓答案"}
                </button>
                <button
                  type="button"
                  onClick={() => setMockHintOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-recessed px-3 py-1.5 font-mono text-xs text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {mockHintOpen ? "收起提示" : "给点提示"}
                </button>
              </div>

              {mockHintOpen && (
                <div className="rounded-xl border border-telemetry/30 bg-telemetry-soft/55 px-4 py-2.5 text-xs leading-relaxed text-ink">
                  <strong className="font-mono text-telemetry mr-1.5">HINT:</strong>
                  {mockQuestion.hint}
                </div>
              )}

              {mockRevealed && (
                <div className="space-y-3 rounded-xl border border-hairline bg-recessed/65 p-4 text-xs sm:text-sm leading-relaxed">
                  <div className="font-medium text-ink">{mockQuestion.tldr}</div>
                  <ul className="space-y-2 text-ink-secondary">
                    {mockQuestion.answerPoints.map((pt, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-mono text-accent">{i + 1}.</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t border-hairline pt-2 text-xs text-ink-secondary">
                    <span className="font-mono font-semibold text-telemetry mr-1.5">追问预警:</span>
                    {mockQuestion.followUp}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-recessed/70 px-5 py-3">
              <MasterySelector
                state={isClient ? getMastery(mockQuestion.id) : "unseen"}
                onChange={(next) => setQuestionMastery(mockQuestion.id, next)}
              />
              <button
                type="button"
                onClick={() => pickRandomQuestion(mockQuestion.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-1.5 font-mono text-xs font-medium text-page hover:opacity-90 cursor-pointer"
              >
                下一题
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* 5. Interactive Blind-Box Pack Rip Gacha Modal */}
      <InterviewGachaModal
        open={gachaOpen}
        packMode={gachaPackMode}
        onPackModeChange={setGachaPackMode}
        onClose={() => setGachaOpen(false)}
        onPackOpened={() => setPullCount((c) => c + 1)}
        questions={questions}
        sessions={sessions}
        getMastery={getMastery}
        onSetMastery={setQuestionMastery}
        onJumpToSession={handleJumpToSession}
        isClient={isClient}
      />
    </div>
  );
}
