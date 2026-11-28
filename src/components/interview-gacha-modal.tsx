"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Eye,
  EyeOff,
  Layers,
  Lightbulb,
  PackageOpen,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type { InterviewQuestion, InterviewSession } from "../../content/interviews";
import {
  getPackSkin,
  PACK_SKINS,
  PackEmblemSvg,
  type PackSkinId,
} from "@/components/gacha-pack-art";
import { MasterySelector, type MasteryState } from "@/components/interview-hub";
import { cn } from "@/lib/utils";

export type PackMode = "single" | "session";
type PackStage = "sealed" | "burst" | "revealed";
type RarityTier = "Core" | "Hard" | "System" | "Session";

interface InterviewGachaModalProps {
  open: boolean;
  packMode: PackMode;
  onPackModeChange: (next: PackMode) => void;
  onClose: () => void;
  onPackOpened?: () => void;
  questions: InterviewQuestion[];
  sessions: InterviewSession[];
  getMastery: (id: string) => MasteryState;
  onSetMastery: (id: string, next: MasteryState) => void;
  onJumpToSession: (sessionId: string) => void;
  isClient: boolean;
}

const RARITY_STYLES: Record<
  RarityTier,
  {
    badge: string;
    slitGradient: string;
    borderGlow: string;
    pillClass: string;
  }
> = {
  Core: {
    badge: "SR · 核心必考",
    slitGradient: "from-sky-400 via-cyan-300 to-teal-300",
    borderGlow: "border-telemetry/50 shadow-[0_0_40px_-10px_rgba(56,189,248,0.45)]",
    pillClass: "border-telemetry/45 bg-telemetry-soft text-telemetry",
  },
  Hard: {
    badge: "SSR · 硬核深挖",
    slitGradient: "from-amber-300 via-orange-400 to-rose-400",
    borderGlow: "border-accent/55 shadow-[0_0_42px_-10px_rgba(255,122,77,0.48)]",
    pillClass: "border-accent/45 bg-accent-soft text-accent",
  },
  System: {
    badge: "UR · 架构终面",
    slitGradient: "from-fuchsia-400 via-sky-300 to-amber-300",
    borderGlow: "border-fuchsia-400/50 shadow-[0_0_46px_-10px_rgba(192,132,252,0.48)]",
    pillClass: "border-fuchsia-400/45 bg-fuchsia-500/12 text-fuchsia-400",
  },
  Session: {
    badge: "FULL ROUND · 整场套卡",
    slitGradient: "from-amber-300 via-fuchsia-400 to-cyan-300",
    borderGlow: "border-telemetry/50 shadow-[0_0_48px_-10px_rgba(56,189,248,0.42)]",
    pillClass: "border-telemetry/45 bg-telemetry-soft text-telemetry",
  },
};

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    return AudioCtx ? new AudioCtx() : null;
  } catch {
    return null;
  }
}

function playRipTick(ctxRef: React.MutableRefObject<AudioContext | null>, progress: number) {
  try {
    if (!ctxRef.current) ctxRef.current = getAudioContext();
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    const duration = 0.032;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1400 + progress * 1600;
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function playRipSnap(ctxRef: React.MutableRefObject<AudioContext | null>, tier: RarityTier) {
  try {
    if (!ctxRef.current) ctxRef.current = getAudioContext();
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;

    const snapDur = 0.11;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * snapDur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1800;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + snapDur);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    const notes =
      tier === "Core"
        ? [523.25, 659.25]
        : tier === "Hard"
          ? [523.25, 659.25, 783.99]
          : [587.33, 739.99, 880, 1174.66];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = now + 0.04 + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.065, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  } catch {
    // Ignore audio errors
  }
}

export function InterviewGachaModal({
  open,
  packMode,
  onPackModeChange,
  onClose,
  onPackOpened,
  questions,
  sessions,
  getMastery,
  onSetMastery,
  onJumpToSession,
  isClient,
}: InterviewGachaModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const sealedPackRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const lastSoundTickRef = useRef(0);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const dragWidthRef = useRef(240);
  const prefersReducedMotion = useReducedMotion();

  const [skinId, setSkinId] = useState<PackSkinId>("obsidian");
  const [stage, setStage] = useState<PackStage>("sealed");
  const [tearProgress, setTearProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [drawnQuestion, setDrawnQuestion] = useState<InterviewQuestion | null>(null);
  const [drawnSession, setDrawnSession] = useState<InterviewSession | null>(null);
  const [sessionCardIdx, setSessionCardIdx] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [packTilt, setPackTilt] = useState({ rx: 0, ry: 0 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const skin = getPackSkin(skinId);

  const drawSingleQuestion = useCallback(
    (excludeId?: string): InterviewQuestion | null => {
      if (questions.length === 0) return null;
      const unmastered = questions.filter(
        (q) => getMastery(q.id) !== "mastered" && q.id !== excludeId
      );
      const fallback = questions.filter((q) => q.id !== excludeId);
      const pool = unmastered.length > 0 ? unmastered : fallback.length > 0 ? fallback : questions;
      return pool[Math.floor(Math.random() * pool.length)] ?? null;
    },
    [getMastery, questions]
  );

  const drawSessionPack = useCallback(
    (excludeId?: string): InterviewSession | null => {
      if (sessions.length === 0) return null;
      const candidates = sessions.filter((s) => s.id !== excludeId);
      const pool = candidates.length > 0 ? candidates : sessions;
      return pool[Math.floor(Math.random() * pool.length)] ?? null;
    },
    [sessions]
  );

  const prepareSealedPack = useCallback(
    (mode: PackMode, cycleSkin = false) => {
      if (burstTimerRef.current) {
        window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
      draggingRef.current = false;
      setIsDragging(false);
      lastSoundTickRef.current = 0;
      setStage("sealed");
      setTearProgress(0);
      setHintOpen(false);
      setAnswerRevealed(false);
      setSessionCardIdx(0);
      setPackTilt({ rx: 0, ry: 0 });
      setTilt({ rx: 0, ry: 0 });
      if (cycleSkin) {
        setSkinId((prev) => {
          const idx = PACK_SKINS.findIndex((s) => s.id === prev);
          return PACK_SKINS[(idx + 1) % PACK_SKINS.length]?.id ?? "obsidian";
        });
      }
      if (mode === "single") {
        setDrawnQuestion((prev) => drawSingleQuestion(prev?.id));
      } else {
        setDrawnSession((prev) => drawSessionPack(prev?.id));
      }
    },
    [drawSessionPack, drawSingleQuestion]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };
    const onCancel = (e: Event) => {
      e.preventDefault();
      dialog.close();
    };
    const onNativeClose = () => {
      if (burstTimerRef.current) {
        window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
      prepareSealedPack(packMode, true);
      onClose();
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("close", onNativeClose);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("close", onNativeClose);
    };
  }, [onClose, packMode, prepareSealedPack]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const activeQuestion =
    packMode === "single"
      ? (drawnQuestion ?? questions[0] ?? null)
      : (() => {
          const sess = drawnSession ?? sessions[0] ?? null;
          if (!sess) return null;
          const qid = sess.questionIds[sessionCardIdx] ?? sess.questionIds[0];
          return qid ? (questionMap.get(qid) ?? null) : null;
        })();

  const activeSession = packMode === "session" ? (drawnSession ?? sessions[0] ?? null) : null;

  const currentRarity: RarityTier =
    packMode === "session" ? "Session" : (activeQuestion?.difficulty ?? "Core");

  const rarityStyle = RARITY_STYLES[currentRarity];

  const triggerRip = useCallback(() => {
    if (stage !== "sealed") return;
    draggingRef.current = false;
    setIsDragging(false);
    setTearProgress(1);

    if (packMode === "single" && !drawnQuestion) {
      setDrawnQuestion(drawSingleQuestion());
    }
    if (packMode === "session" && !drawnSession) {
      setDrawnSession(drawSessionPack());
    }

    onPackOpened?.();

    if (soundEnabled) {
      playRipSnap(audioCtxRef, currentRarity);
    }

    if (prefersReducedMotion) {
      setStage("revealed");
      return;
    }

    setStage("burst");
    burstTimerRef.current = window.setTimeout(() => {
      setStage("revealed");
      burstTimerRef.current = null;
    }, 440);
  }, [
    currentRarity,
    drawSessionPack,
    drawSingleQuestion,
    drawnQuestion,
    drawnSession,
    onPackOpened,
    packMode,
    prefersReducedMotion,
    soundEnabled,
    stage,
  ]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== "sealed") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.clientX;
    dragWidthRef.current = Math.max(180, (trackRef.current?.clientWidth ?? 240) - 36);
    lastSoundTickRef.current = 0;
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || stage !== "sealed") return;
    const dx = Math.max(0, e.clientX - startXRef.current);
    const nextProgress = Math.min(1, dx / dragWidthRef.current);
    setTearProgress(nextProgress);

    if (soundEnabled && nextProgress - lastSoundTickRef.current >= 0.08) {
      lastSoundTickRef.current = nextProgress;
      playRipTick(audioCtxRef, nextProgress);
    }

    if (nextProgress >= 0.72) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      triggerRip();
    }
  };

  const handleTrackPointerUp = () => {
    if (!draggingRef.current || stage !== "sealed") return;
    draggingRef.current = false;
    setIsDragging(false);
    if (tearProgress >= 0.72) {
      triggerRip();
    } else {
      setTearProgress(0);
    }
  };

  const handlePackMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || isDragging || !sealedPackRef.current) return;
    const rect = sealedPackRef.current.getBoundingClientRect();
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 7;
    setPackTilt({ rx, ry });
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    cardRef.current.style.setProperty("--gx", `${px}%`);
    cardRef.current.style.setProperty("--gy", `${py}%`);
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 8;
    setTilt({ rx, ry });
  };

  const handleModeChange = (mode: PackMode) => {
    onPackModeChange(mode);
    prepareSealedPack(mode, false);
  };

  const requestClose = () => {
    dialogRef.current?.close();
  };

  const sessionQuestionCount = activeSession?.questionIds.length ?? 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="gacha-dialog"
    >
      <div className="flex max-h-[88vh] min-h-0 flex-col">
        {/* Top Modal Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/75 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-accent/40 bg-accent-soft text-accent">
              <PackageOpen className="h-4 w-4" />
            </span>
            <div>
              <h1 id={titleId} className="font-mono text-xs font-semibold text-ink tracking-tight">
                AI Infra 盲盒抽卡机
              </h1>
              <p className="font-mono text-[10px] text-ink-muted">
                拖动锯齿封口撕开卡包 · 支持 5 款限定箔袋皮肤与全息 3D 翻卡
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Single vs Session Mode Toggle */}
            <div className="inline-flex items-center rounded-full border border-hairline bg-page p-0.5">
              {(
                [
                  { id: "single" as const, label: "单题盲盒卡", icon: Zap },
                  { id: "session" as const, label: "整场真题包", icon: Layers },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = packMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleModeChange(id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                      active
                        ? "bg-ink text-page font-semibold"
                        : "text-ink-secondary hover:text-ink"
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? "关闭撕卡音效" : "开启撕卡音效"}
              title={soundEnabled ? "音效已开启" : "已静音"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:text-ink cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={requestClose}
              aria-label="关闭盲盒抽卡"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Stage Canvas */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 sm:px-7">
          {stage !== "revealed" ? (
            <div className="flex flex-col items-center justify-center py-2 space-y-4">
              {/* Booster Pack Wrapper with Burst Animation & Subtle Sealed Tilt */}
              <motion.div
                ref={sealedPackRef}
                onMouseMove={handlePackMouseMove}
                onMouseLeave={() => setPackTilt({ rx: 0, ry: 0 })}
                animate={
                  stage === "burst"
                    ? { scale: 1.04, y: 26, opacity: 0 }
                    : { scale: 1, y: 0, opacity: 1 }
                }
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                style={{ perspective: 960 }}
                className="relative select-none"
              >
                {/* Rarity Glow Light Bloom emitted during tear */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-r blur-2xl transition-opacity duration-300",
                    rarityStyle.slitGradient
                  )}
                  style={{
                    opacity: stage === "burst" ? 0.65 : Math.max(0.08, tearProgress * 0.55),
                  }}
                />

                <div
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `rotateX(${packTilt.rx}deg) rotateY(${packTilt.ry}deg)`,
                    transition: "transform 0.18s ease-out",
                  }}
                  className="relative w-[282px] sm:w-[316px]"
                >
                  {/* Detachable Top Crimped Tear Strip */}
                  <motion.div
                    animate={
                      stage === "burst"
                        ? { x: 84, y: -56, rotate: 18, opacity: 0 }
                        : {
                            x: tearProgress * 28,
                            y: -tearProgress * 22,
                            rotate: tearProgress * 9,
                            opacity: 1,
                          }
                    }
                    transition={
                      isDragging
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 320, damping: 24 }
                    }
                    className={cn(
                      "relative z-20 overflow-hidden rounded-t-xl border bg-gradient-to-b shadow-md",
                      skin.stripClass
                    )}
                  >
                    {/* Fine Vertical Metallic Heat-Seal Crimp Band */}
                    <div
                      className={cn(
                        "h-3 w-full border-b",
                        skin.isLight ? "border-black/10" : "border-white/10",
                        skin.crimpClass
                      )}
                    />
                    <div className="flex items-center justify-between px-4 py-2 font-mono text-[10px] tracking-widest">
                      <span className={skin.isLight ? "text-[#5a554e]" : "text-slate-300"}>
                        {skin.seriesCode}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          skin.isLight ? "text-[#c24d27]" : "text-sky-300"
                        )}
                      >
                        {packMode === "single" ? "1 CARD" : "FULL PACK"}
                      </span>
                    </div>
                  </motion.div>

                  {/* Perforated Tear Track + Left/Right V-Notch Tear Cutouts */}
                  <div className="relative z-30 -my-0.5">
                    {/* Left & Right V-Notches */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-1.5 top-1/2 z-40 h-3 w-3 -translate-y-1/2 rotate-45 bg-surface border-r border-t border-hairline-strong"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-1.5 top-1/2 z-40 h-3 w-3 -translate-y-1/2 -rotate-45 bg-surface border-l border-b border-hairline-strong"
                    />

                    <div
                      ref={trackRef}
                      onPointerDown={handleTrackPointerDown}
                      onPointerMove={handleTrackPointerMove}
                      onPointerUp={handleTrackPointerUp}
                      onPointerCancel={handleTrackPointerUp}
                      role="slider"
                      tabIndex={0}
                      aria-label="向右拖动撕开盲盒包装袋，或按回车键直接撕开"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(tearProgress * 100)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          triggerRip();
                        }
                      }}
                      className={cn(
                        "relative flex h-10 touch-none items-center justify-between overflow-hidden border-x px-2.5 cursor-grab active:cursor-grabbing",
                        skin.isLight
                          ? "border-black/15 bg-[#231f1b]"
                          : "border-white/15 bg-[#090b11]"
                      )}
                    >
                      {/* Glowing inner cut slit */}
                      <div
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-y-2 left-0 bg-gradient-to-r opacity-90 blur-[1px]",
                          skin.slitGradient
                        )}
                        style={{ width: `${Math.max(4, tearProgress * 100)}%` }}
                      />
                      {/* Ambient sweep */}
                      <div
                        aria-hidden="true"
                        className="gacha-seam-pulse pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      />
                      {/* Dotted perforation line */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-white/40"
                      />

                      {/* Draggable Scissor / Zipper Handle */}
                      <div
                        className="relative z-10 inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-900 shadow-lg"
                        style={{
                          transform: `translateX(${tearProgress * 176}px)`,
                        }}
                      >
                        <Scissors className="h-3 w-3 text-[#c24d27]" />
                        <span>
                          {tearProgress > 0.15 ? `${Math.round(tearProgress * 100)}%` : "沿虚线撕开"}
                        </span>
                        <ChevronsRight className="h-3 w-3 text-slate-500" />
                      </div>
                    </div>
                  </div>

                  {/* Main Booster Foil Body */}
                  <div
                    className={cn(
                      "relative z-10 flex h-[304px] flex-col justify-between overflow-hidden rounded-b-xl border border-t-0 shadow-2xl",
                      skin.isLight ? "border-black/15" : "border-white/15",
                      skin.cardClass
                    )}
                  >
                    <div className="flex flex-1 flex-col justify-between p-5">
                      {/* Stamp + Emblem Row */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider",
                              skin.accentBadgeClass
                            )}
                          >
                            <Sparkles className="h-3 w-3" />
                            INFRA.LOG // {skin.name}
                          </span>
                          <p
                            className={cn(
                              "mt-1.5 font-mono text-[10px]",
                              skin.isLight ? "text-[#5a554e]" : "text-slate-300/80"
                            )}
                          >
                            {skin.subtitle}
                          </p>
                        </div>

                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider",
                            skin.isLight
                              ? "border-black/20 bg-black/5 text-[#161513]"
                              : "border-white/20 bg-white/10 text-white/85"
                          )}
                        >
                          {skin.chipLabel}
                        </span>
                      </div>

                      {/* Centered Collectible Foil Emblem */}
                      <div className="my-1 flex items-center gap-3.5">
                        <div
                          className={cn(
                            "flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border",
                            skin.isLight
                              ? "border-black/12 bg-black/[0.03]"
                              : "border-white/15 bg-white/[0.04]"
                          )}
                        >
                          <PackEmblemSvg skinId={skinId} className="h-16 w-16" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-serif text-xl sm:text-2xl leading-tight tracking-tight">
                            {packMode === "single" ? "AI Infra 盲盒单卡" : "名企整场真题套卡"}
                          </h2>
                          <p
                            className={cn(
                              "mt-1 font-mono text-[10px] leading-relaxed",
                              skin.isLight ? "text-[#5a554e]" : "text-slate-300"
                            )}
                          >
                            {packMode === "single"
                              ? "随机解锁 1 道真题 + 稀有度流光"
                              : "一次开出整场完整真题序列"}
                          </p>
                        </div>
                      </div>

                      {/* Rarity Odds & Barcode Telemetry */}
                      <div
                        className={cn(
                          "space-y-2 border-t pt-2.5 font-mono text-[10px]",
                          skin.isLight ? "border-black/12 text-[#5a554e]" : "border-white/12 text-slate-300"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="tracking-wider opacity-80">POOL CAPACITY</span>
                          <span
                            className={cn(
                              "font-semibold tabular-nums",
                              skin.isLight ? "text-[#161513]" : "text-white"
                            )}
                          >
                            {questions.length} 题 · {sessions.length} 场
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                                skin.isLight
                                  ? "border-sky-700/30 bg-sky-700/10 text-sky-900"
                                  : "border-sky-400/30 bg-sky-400/10 text-sky-300"
                              )}
                            >
                              SR Core
                            </span>
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                                skin.isLight
                                  ? "border-orange-700/30 bg-orange-700/10 text-orange-900"
                                  : "border-orange-400/30 bg-orange-400/10 text-orange-300"
                              )}
                            >
                              SSR Hard
                            </span>
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                                skin.isLight
                                  ? "border-purple-700/30 bg-purple-700/10 text-purple-900"
                                  : "border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-300"
                              )}
                            >
                              UR Sys
                            </span>
                          </div>
                          {/* Decorative Foil Barcode */}
                          <div
                            aria-hidden="true"
                            className={cn("flex h-3.5 items-end gap-[2px] opacity-65")}
                          >
                            {[2, 1, 3, 1, 2, 2, 1, 3, 1].map((w, idx) => (
                              <span
                                key={idx}
                                className={skin.isLight ? "bg-[#161513]" : "bg-white"}
                                style={{ width: `${w}px`, height: idx % 2 === 0 ? "100%" : "70%" }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Metallic Heat-Seal Crimp Band */}
                    <div
                      className={cn(
                        "h-3.5 w-full border-t",
                        skin.isLight ? "border-black/15" : "border-white/15",
                        skin.crimpClass
                      )}
                    />
                  </div>
                </div>
              </motion.div>

              {/* 5 Collectible Pack Skin Switcher + Quick-Rip Action */}
              <div className="flex flex-col items-center gap-3 pt-1">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="mr-1 font-mono text-[10px] text-ink-muted">卡包皮肤:</span>
                  {PACK_SKINS.map((item) => {
                    const selected = item.id === skinId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSkinId(item.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                          selected
                            ? "border-accent bg-accent-soft text-accent font-semibold"
                            : "border-hairline bg-recessed/60 text-ink-secondary hover:text-ink"
                        )}
                      >
                        <span className={cn("h-2 w-2 rounded-full", item.dotClass)} />
                        {item.name}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={triggerRip}
                  disabled={stage !== "sealed"}
                  className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 font-mono text-xs font-semibold text-page shadow-md transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  一键快撕盲盒
                </button>
              </div>
            </div>
          ) : (
            /* Revealed Holographic Card */
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24, rotateY: 22, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              style={{ perspective: 1000 }}
              className="space-y-4"
            >
              {activeQuestion ? (
                <div
                  ref={cardRef}
                  onMouseMove={handleCardMouseMove}
                  onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transition: "transform 0.16s ease-out",
                  }}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border bg-surface p-5 sm:p-6",
                    rarityStyle.borderGlow
                  )}
                >
                  <div aria-hidden="true" className="gacha-holo-glare absolute inset-0 rounded-2xl" />

                  <div className="relative z-10 space-y-4">
                    {/* Session Banner if Full Session Pack */}
                    {activeSession && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-recessed/70 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md border border-accent/35 bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                            <Building2 className="h-3 w-3" />
                            {activeSession.company}
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink">
                            {activeSession.role} · {activeSession.round}
                          </span>
                          <span className="rounded border border-hairline bg-page px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                            {activeSession.category}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-telemetry tabular-nums">
                          第 {sessionCardIdx + 1} / {sessionQuestionCount} 题
                        </span>
                      </div>
                    )}

                    {/* Card Rarity + Tags Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide",
                            rarityStyle.pillClass
                          )}
                        >
                          {rarityStyle.badge}
                        </span>
                        <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                          {activeQuestion.id}
                        </span>
                        {activeQuestion.companies.map((c) => (
                          <span
                            key={c}
                            className="rounded-full border border-hairline bg-page px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                          >
                            {c}
                          </span>
                        ))}
                        {activeQuestion.topics.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-telemetry/30 bg-telemetry-soft px-2.5 py-0.5 font-mono text-[10px] text-telemetry"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <MasterySelector
                        state={isClient ? getMastery(activeQuestion.id) : "unseen"}
                        onChange={(next) => onSetMastery(activeQuestion.id, next)}
                      />
                    </div>

                    {/* Question Title */}
                    <h2 className="text-lg sm:text-xl font-semibold leading-snug text-ink">
                      {activeQuestion.title}
                    </h2>

                    {/* Active Recall Actions (Hidden by default) */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setHintOpen((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-recessed/70 px-3 py-1.5 font-mono text-xs text-ink-secondary hover:text-ink cursor-pointer"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-telemetry" />
                        {hintOpen ? "收起思路提示" : "给点提示"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setAnswerRevealed((p) => !p)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer",
                          answerRevealed
                            ? "border-hairline-strong bg-recessed text-ink"
                            : "border-accent/45 bg-accent-soft text-accent hover:bg-accent hover:text-white"
                        )}
                      >
                        {answerRevealed ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        {answerRevealed ? "隐藏答案" : "思考好了，揭晓答案"}
                      </button>
                    </div>

                    {hintOpen && (
                      <div className="rounded-xl border border-telemetry/30 bg-telemetry-soft/55 px-4 py-2.5 text-xs leading-relaxed text-ink">
                        <strong className="font-mono text-telemetry mr-1.5">HINT:</strong>
                        {activeQuestion.hint}
                      </div>
                    )}

                    {answerRevealed && (
                      <div className="space-y-3 rounded-xl border border-hairline bg-recessed/65 p-4 text-xs sm:text-sm leading-relaxed">
                        <div className="font-medium text-ink">
                          <span className="font-mono text-[11px] text-accent mr-2">一句话直觉:</span>
                          {activeQuestion.tldr}
                        </div>
                        <ul className="space-y-2 text-ink-secondary">
                          {activeQuestion.answerPoints.map((pt, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="font-mono text-accent shrink-0">{i + 1}.</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="border-t border-hairline pt-2.5 text-xs text-ink-secondary flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-semibold text-telemetry mr-1.5">
                              追问预警:
                            </span>
                            {activeQuestion.followUp}
                          </div>
                          {activeQuestion.relatedNoteSlug && activeQuestion.relatedNoteTitle && (
                            <Link
                              href={`/notes/${activeQuestion.relatedNoteSlug}`}
                              onClick={requestClose}
                              className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] text-ink hover:border-accent hover:text-accent transition-colors shrink-0"
                            >
                              <BookOpen className="h-3 w-3" />
                              {activeQuestion.relatedNoteTitle}
                            </Link>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Session Pager Controls when in Full Session Pack */}
                    {activeSession && sessionQuestionCount > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {activeSession.questionIds.map((qid, i) => (
                            <button
                              key={qid}
                              type="button"
                              onClick={() => {
                                setSessionCardIdx(i);
                                setHintOpen(false);
                                setAnswerRevealed(false);
                              }}
                              className={cn(
                                "rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer tabular-nums",
                                i === sessionCardIdx
                                  ? "border-accent bg-accent-soft text-accent font-semibold"
                                  : "border-hairline bg-page text-ink-muted hover:text-ink"
                              )}
                            >
                              {i + 1}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={sessionCardIdx === 0}
                            onClick={() => {
                              setSessionCardIdx((p) => Math.max(0, p - 1));
                              setHintOpen(false);
                              setAnswerRevealed(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-page px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer"
                          >
                            <ChevronLeft className="h-3 w-3" />
                            上一题
                          </button>
                          <button
                            type="button"
                            disabled={sessionCardIdx >= sessionQuestionCount - 1}
                            onClick={() => {
                              setSessionCardIdx((p) => Math.min(sessionQuestionCount - 1, p + 1));
                              setHintOpen(false);
                              setAnswerRevealed(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-page px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer"
                          >
                            下一题
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </motion.div>
          )}
        </div>

        {/* Fixed Modal Footer Actions (when revealed) */}
        {stage === "revealed" && (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-recessed/75 px-5 py-3">
            {activeSession ? (
              <button
                type="button"
                onClick={() => onJumpToSession(activeSession.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-telemetry/45 bg-telemetry-soft px-3.5 py-2 font-mono text-xs font-medium text-telemetry hover:opacity-90 cursor-pointer"
              >
                在题库中展开本场 ({sessionQuestionCount} 题)
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="font-mono text-[11px] text-ink-muted">
                提示：点击「再撕一包」可自动轮换下一款限定箔袋皮肤
              </span>
            )}

            <button
              type="button"
              onClick={() => prepareSealedPack(packMode, true)}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 font-mono text-xs font-semibold text-page transition-opacity hover:opacity-90 cursor-pointer"
            >
              <PackageOpen className="h-3.5 w-3.5 text-accent" />
              再撕一包
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
