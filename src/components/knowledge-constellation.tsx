"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Compass } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

interface GraphNode {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  r: number;
  kind: "core" | "domain" | "note";
  tone: "accent" | "telemetry" | "neutral";
  href: string;
  insight: string;
  connections: string[];
}

const NODES: GraphNode[] = [
  {
    id: "core",
    label: "AI Infra",
    sublabel: "第一性原理",
    x: 280,
    y: 165,
    r: 32,
    kind: "core",
    tone: "accent",
    href: "/notes",
    insight: "从 HBM 带宽墙、计算存储层次到集群通信效率的系统工程全景图。",
    connections: ["spec", "infer", "quant", "dist"],
  },
  {
    id: "spec",
    label: "投机解码",
    sublabel: "Speculative",
    x: 135,
    y: 88,
    r: 23,
    kind: "domain",
    tone: "accent",
    href: "/notes?topic=Speculative%20Decoding",
    insight: "用轻量草稿并发预测 + 目标模型单次并行验证，在不改变输出分布的前提下成倍降低 Decode 延迟。",
    connections: ["core", "dflash", "dspark", "eagle"],
  },
  {
    id: "infer",
    label: "推理引擎",
    sublabel: "vLLM / CUDA",
    x: 425,
    y: 88,
    r: 23,
    kind: "domain",
    tone: "telemetry",
    href: "/notes?topic=Inference%20Engine",
    insight: "围绕 KV Cache 分页调度、Iteration 级连续批处理、Prefix Cache 与 CUDA Graph 榨干 GPU 吞吐。",
    connections: ["core", "paged", "cudagraph"],
  },
  {
    id: "quant",
    label: "模型量化",
    sublabel: "AWQ / FP8",
    x: 135,
    y: 242,
    r: 23,
    kind: "domain",
    tone: "telemetry",
    href: "/notes?topic=Quantization",
    insight: "通过等价缩放、显著通道保护与低比特 KV Cache，把 Decode 阶段的显存搬运成本直接腰斩再腰斩。",
    connections: ["core", "smoothquant", "kvquant"],
  },
  {
    id: "dist",
    label: "分布式系统",
    sublabel: "5D / NCCL",
    x: 425,
    y: 242,
    r: 23,
    kind: "domain",
    tone: "accent",
    href: "/notes?topic=Distributed%20Systems",
    insight: "合理组合 DP/TP/PP/CP/EP 与 Ring-AllReduce 通信计算重叠，突破单卡显存与算力边界。",
    connections: ["core", "parallel", "allreduce"],
  },
  {
    id: "dflash",
    label: "DFlash",
    sublabel: "块扩散 6×",
    x: 54,
    y: 44,
    r: 17,
    kind: "note",
    tone: "accent",
    href: "/notes/dflash",
    insight: "离散掩码块扩散 + 逐层被动 KV 注入，用 O(1) 单次前向替代串行自回归起草。",
    connections: ["spec", "dspark"],
  },
  {
    id: "dspark",
    label: "DSpark",
    sublabel: "半自回归",
    x: 56,
    y: 130,
    r: 17,
    kind: "note",
    tone: "telemetry",
    href: "/notes/dspark",
    insight: "并行主干 + Markov/RNN 轻量串行头消除跨模式碰撞，结合硬件 SPS(B) 曲线动态裁剪验证长度。",
    connections: ["spec", "dflash"],
  },
  {
    id: "eagle",
    label: "EAGLE-3",
    sublabel: "特征融合",
    x: 196,
    y: 34,
    r: 15,
    kind: "note",
    tone: "neutral",
    href: "/notes/eagle",
    insight: "融合目标模型深层隐藏特征并采用 Train-Time Test 训练策略，奠定现代特征融合草稿基线。",
    connections: ["spec"],
  },
  {
    id: "paged",
    label: "PagedAttn",
    sublabel: "虚拟显存",
    x: 506,
    y: 44,
    r: 17,
    kind: "note",
    tone: "telemetry",
    href: "/notes/vllm-paged-attention",
    insight: "把操作系统虚拟内存分页与页表映射搬进 GPU 显存池，彻底消除连续预留碎片。",
    connections: ["infer", "kvquant"],
  },
  {
    id: "cudagraph",
    label: "CUDA Graph",
    sublabel: "内核下发",
    x: 506,
    y: 130,
    r: 16,
    kind: "note",
    tone: "neutral",
    href: "/notes/vllm-attention-cuda-graph",
    insight: "用静态图捕获与固定 Batch 桶消除 Decode 阶段的 CPU Driver Launch Overhead。",
    connections: ["infer"],
  },
  {
    id: "smoothquant",
    label: "SmoothQuant",
    sublabel: "等价缩放",
    x: 54,
    y: 215,
    r: 16,
    kind: "note",
    tone: "telemetry",
    href: "/notes/smoothquant-vs-awq",
    insight: "把激活值上的离群通道难度平滑迁移到权重上，打通 W8A8 高效量化。",
    connections: ["quant"],
  },
  {
    id: "kvquant",
    label: "KV 量化",
    sublabel: "K/V 异构",
    x: 78,
    y: 294,
    r: 16,
    kind: "note",
    tone: "accent",
    href: "/notes/kv-cache-quantization",
    insight: "揭示 Key 按通道离群与 Value 按 Token 分布的异构特征，支撑长上下文 FP8/INT4 KV 压缩。",
    connections: ["quant", "paged"],
  },
  {
    id: "parallel",
    label: "五大并行",
    sublabel: "3D / EP",
    x: 506,
    y: 215,
    r: 17,
    kind: "note",
    tone: "accent",
    href: "/notes/five-parallelism-strategies",
    insight: "系统比较 DP、TP、PP、CP 与 MoE EP 的显存分摊比例、通信原语与拓扑约束。",
    connections: ["dist", "allreduce"],
  },
  {
    id: "allreduce",
    label: "Ring-AR",
    sublabel: "2(N-1)/N",
    x: 486,
    y: 294,
    r: 16,
    kind: "note",
    tone: "telemetry",
    href: "/notes/nccl-ring-allreduce",
    insight: "Scatter-Reduce + All-Gather 两阶段协议让单卡总流量收敛到带宽极限。",
    connections: ["dist", "parallel"],
  },
];

const EDGES: Array<[string, string]> = [
  ["core", "spec"],
  ["core", "infer"],
  ["core", "quant"],
  ["core", "dist"],
  ["spec", "dflash"],
  ["spec", "dspark"],
  ["spec", "eagle"],
  ["dflash", "dspark"],
  ["infer", "paged"],
  ["infer", "cudagraph"],
  ["quant", "smoothquant"],
  ["quant", "kvquant"],
  ["paged", "kvquant"],
  ["dist", "parallel"],
  ["dist", "allreduce"],
  ["parallel", "allreduce"],
];

export function KnowledgeConstellation() {
  const [activeId, setActiveId] = useState<string>("dflash");

  const activeNode = NODES.find((n) => n.id === activeId) ?? NODES[0];

  return (
    <section className="my-12">
      <div className="mb-5 flex items-end justify-between border-b border-hairline pb-3">
        <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-ink">
          AI Infra 知识星图 · 可交互拓扑
        </h2>
        <span className="font-mono text-xs text-ink-muted hidden sm:inline">
          悬停节点高亮关联链路 · 点击直达对应笔记
        </span>
      </div>

      <SpotlightCard tiltStrength={2.5}>
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12 items-center">
          {/* Interactive SVG Graph */}
          <div className="lg:col-span-7 overflow-hidden rounded-xl border border-hairline bg-recessed/45 p-2">
            <svg
              viewBox="0 0 560 330"
              className="h-auto w-full select-none"
              role="img"
              aria-label="AI Infra 知识星图"
            >
              {/* Edges */}
              {EDGES.map(([aId, bId]) => {
                const a = NODES.find((n) => n.id === aId)!;
                const b = NODES.find((n) => n.id === bId)!;
                const isConnected = aId === activeId || bId === activeId;
                return (
                  <g key={`${aId}-${bId}`}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={isConnected ? "var(--telemetry)" : "var(--border-strong)"}
                      strokeWidth={isConnected ? 1.8 : 1}
                      strokeOpacity={isConnected ? 0.85 : 0.45}
                    />
                    {isConnected && (
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="var(--accent)"
                        strokeWidth={1.8}
                        className="constellation-flow"
                      />
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {NODES.map((node) => {
                const isActive = node.id === activeId;
                const isNeighbor = activeNode.connections.includes(node.id);
                const strokeColor =
                  node.tone === "accent"
                    ? "var(--accent)"
                    : node.tone === "telemetry"
                      ? "var(--telemetry)"
                      : "var(--border-strong)";

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onMouseEnter={() => setActiveId(node.id)}
                    onFocus={() => setActiveId(node.id)}
                    className="cursor-pointer"
                  >
                    <Link href={node.href}>
                      {isActive && (
                        <circle
                          r={node.r + 7}
                          fill="none"
                          stroke={strokeColor}
                          strokeOpacity={0.38}
                          strokeWidth={1.5}
                        />
                      )}
                      <circle
                        r={isActive ? node.r + 2 : node.r}
                        fill={isActive ? "var(--bg-surface)" : "var(--bg-page)"}
                        stroke={strokeColor}
                        strokeWidth={isActive ? 2.2 : isNeighbor ? 1.6 : 1.1}
                        opacity={isActive || isNeighbor || node.kind === "core" ? 1 : 0.85}
                      />
                      <text
                        y={node.kind === "note" ? 2 : -1}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--text-primary)"
                        fontSize={node.kind === "core" ? 11 : node.kind === "domain" ? 9.5 : 8.2}
                        fontWeight={600}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {node.label}
                      </text>
                      {node.kind !== "note" && (
                        <text
                          y={11}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="var(--text-muted)"
                          fontSize={7.2}
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          {node.sublabel}
                        </text>
                      )}
                    </Link>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Live Inspector Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5 rounded-xl border border-hairline bg-recessed/55 p-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-telemetry">
                  <Compass className="h-3.5 w-3.5" />
                  NODE INSPECTOR
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                    activeNode.tone === "accent"
                      ? "border-accent/30 bg-accent-soft text-accent"
                      : "border-telemetry/30 bg-telemetry-soft text-telemetry"
                  )}
                >
                  {activeNode.sublabel}
                </span>
              </div>

              <h3 className="font-serif text-3xl tracking-tight text-ink">{activeNode.label}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">{activeNode.insight}</p>

              <div className="pt-2">
                <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  关联知识节点
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeNode.connections.map((connId) => {
                    const target = NODES.find((n) => n.id === connId);
                    if (!target) return null;
                    return (
                      <button
                        key={connId}
                        type="button"
                        onClick={() => setActiveId(connId)}
                        className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors cursor-pointer"
                      >
                        {target.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <Link
              href={activeNode.href}
              className="inline-flex items-center justify-between rounded-xl border border-hairline-strong bg-surface px-4 py-2.5 font-mono text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
            >
              <span>打开「{activeNode.label}」关联内容</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
