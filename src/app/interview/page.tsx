import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpenCheck, Cpu, Layers, Network, Sparkles, Zap } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";

export const metadata: Metadata = {
  title: "面试题库",
  description: "AI Infra 分类面试题与高频工程追问专栏（筹备中）。",
};

const INTERVIEW_TRACKS = [
  {
    title: "推理引擎与显存调度",
    tag: "vLLM / SGLang",
    icon: Layers,
    accent: "text-accent",
    topics: ["PagedAttention 物理块与碎片率", "Continuous Batching 调度粒度", "Chunked Prefill 与 PD 分离", "RadixAttention 前缀复用"],
    noteHref: "/notes?topic=Inference%20Engine",
  },
  {
    title: "投机解码与并行采样",
    tag: "Speculative Decoding",
    icon: Zap,
    accent: "text-telemetry",
    topics: ["无损投机采样的数学证明", "Tree Attention 掩码构造", "EAGLE-3 / P-EAGLE / DFlash 演进", "DSpark 置信度与硬件吞吐调度"],
    noteHref: "/notes?topic=Speculative%20Decoding",
  },
  {
    title: "GPU 算子与硬件架构",
    tag: "CUDA / Triton",
    icon: Cpu,
    accent: "text-accent",
    topics: ["Roofline 模型与算术强度拐点", "Online Softmax 与 FlashAttention 分块", "Bank Conflict 与 L2 Swizzling", "CUDA Graph 捕获与动态 Shape 桶"],
    noteHref: "/notes/vllm-attention-cuda-graph",
  },
  {
    title: "分布式训练与模型量化",
    tag: "3D Parallel / PTQ",
    icon: Network,
    accent: "text-telemetry",
    topics: ["DP / TP / PP / CP / EP 通信量核算", "Ring-AllReduce 2(N-1)/N 推导", "SmoothQuant vs AWQ 等价缩放", "KV Cache Per-Channel / Per-Token 量化"],
    noteHref: "/notes?topic=Quantization",
  },
];

export default function InterviewPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <header className="max-w-3xl space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 font-mono text-[11px] font-medium text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          专栏筹备中 · 待录入题库材料
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          AI Infra 面试题库
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-ink-secondary">
          这里预留为按模块分类的 AI Infra 高频面试题与追问拆解专栏。后续补充题库材料后，将支持按岗位方向（推理优化 / 算子内核 / 分布式系统）筛选，并与站内深度笔记双向联动。
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-2">
        {INTERVIEW_TRACKS.map((track) => {
          const Icon = track.icon;
          return (
            <SpotlightCard key={track.title} tiltStrength={6.5}>
              <div className="flex h-full flex-col justify-between p-6">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink">
                      <Icon className={`h-4 w-4 ${track.accent}`} />
                      {track.tag}
                    </span>
                    <span className="rounded-md border border-hairline bg-recessed px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                      即将上线
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl tracking-tight text-ink">
                    {track.title}
                  </h2>

                  <ul className="mt-4 space-y-2 text-xs text-ink-secondary">
                    {track.topics.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-ink-muted shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    关联前置笔记
                  </span>
                  <Link
                    href={track.noteHref}
                    className="inline-flex items-center gap-1 font-mono text-xs font-medium text-ink hover:text-accent transition-colors"
                  >
                    去复习对应笔记 <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </SpotlightCard>
          );
        })}
      </section>
    </div>
  );
}
