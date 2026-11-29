"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Compass } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";
import { cn } from "@/lib/utils";

interface GraphNode {
  id: string;
  stageCode: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  r: number;
  status: "ready" | "planned";
  noteCount: number;
  tone: "accent" | "telemetry" | "neutral";
  href: string;
  insight: string;
  prerequisites: string[];
  unlocks: string[];
}

const NODES: GraphNode[] = [
  {
    id: "s1",
    stageCode: "Stage 01",
    label: "GPU / 算子",
    sublabel: "CUDA · FlashAttn",
    x: 68,
    y: 165,
    r: 26,
    status: "ready",
    noteCount: 1,
    tone: "accent",
    href: "/notes?view=roadmap&stage=stage-01-hardware-kernel",
    insight: "AI Infra 的起点：先吃透 SM/Warp、HBM vs SRAM 存储墙、Roofline 与 FlashAttention 分块融合，再向上理解框架、训练与推理。",
    prerequisites: [],
    unlocks: ["s2", "s3", "s5"],
  },
  {
    id: "s2",
    stageCode: "Stage 02",
    label: "框架与编译",
    sublabel: "待补 · PyTorch",
    x: 184,
    y: 92,
    r: 23,
    status: "planned",
    noteCount: 0,
    tone: "neutral",
    href: "/notes?view=roadmap&stage=stage-02-runtime-compiler",
    insight: "规划大纲（0 篇待补）：PyTorch Caching Allocator、Autograd、torch.compile / TorchInductor 与 MLIR 编译栈。",
    prerequisites: ["s1"],
    unlocks: ["s4", "s5"],
  },
  {
    id: "s3",
    stageCode: "Stage 03",
    label: "集合通信",
    sublabel: "NCCL · RDMA",
    x: 184,
    y: 238,
    r: 23,
    status: "ready",
    noteCount: 1,
    tone: "telemetry",
    href: "/notes?view=roadmap&stage=stage-03-comm-interconnect",
    insight: "跨出单卡的必修课：NVLink / InfiniBand 拓扑与 NCCL Ring-AllReduce 带宽推演，支撑大规模并行通信重叠。",
    prerequisites: ["s1"],
    unlocks: ["s4"],
  },
  {
    id: "s4",
    stageCode: "Stage 04",
    label: "分布式训练",
    sublabel: "5D / MoE",
    x: 300,
    y: 238,
    r: 24,
    status: "ready",
    noteCount: 1,
    tone: "accent",
    href: "/notes?view=roadmap&stage=stage-04-distributed-training",
    insight: "在掌握框架与集合通信后，组合 DP/ZeRO/TP/PP/SP/CP 与 MoE Expert Parallel，突破单卡显存与算力边界。",
    prerequisites: ["s2", "s3"],
    unlocks: ["s8"],
  },
  {
    id: "s5",
    stageCode: "Stage 05",
    label: "模型量化",
    sublabel: "AWQ · FP8 · KV",
    x: 300,
    y: 92,
    r: 25,
    status: "ready",
    noteCount: 5,
    tone: "telemetry",
    href: "/notes?view=roadmap&stage=stage-05-quantization",
    insight: "迈向高性价比推理的第一步：激活离群值迁移（SmoothQuant）、显著通道保护（AWQ）与 K/V 异构低比特量化。",
    prerequisites: ["s1", "s2"],
    unlocks: ["s6"],
  },
  {
    id: "s6",
    stageCode: "Stage 06",
    label: "推理引擎",
    sublabel: "vLLM · 8 篇",
    x: 412,
    y: 124,
    r: 26,
    status: "ready",
    noteCount: 8,
    tone: "accent",
    href: "/notes?view=roadmap&stage=stage-06-inference-engine",
    insight: "围绕 PagedAttention、Continuous Batching、Prefix Cache 链式 Hash、Chunked Prefill 与 Piecewise CUDA Graph 榨干 GPU 吞吐。",
    prerequisites: ["s5"],
    unlocks: ["s7", "s8"],
  },
  {
    id: "s7",
    stageCode: "Stage 07",
    label: "投机解码",
    sublabel: "DFlash · 7 篇",
    x: 504,
    y: 78,
    r: 24,
    status: "ready",
    noteCount: 7,
    tone: "telemetry",
    href: "/notes?view=roadmap&stage=stage-07-speculative-decoding",
    insight: "在推理引擎之上突破自回归逐词延迟天花板：无损拒绝采样、Tree Attention、EAGLE-3、P-EAGLE 与 DFlash 块扩散。",
    prerequisites: ["s6"],
    unlocks: [],
  },
  {
    id: "s8",
    stageCode: "Stage 08",
    label: "RL与集群",
    sublabel: "待补 · 生产闭环",
    x: 504,
    y: 238,
    r: 23,
    status: "planned",
    noteCount: 0,
    tone: "neutral",
    href: "/notes?view=roadmap&stage=stage-08-rl-cluster-ops",
    insight: "规划大纲（0 篇待补）：RLHF/GRPO 训推一体引擎（veRL）、K8s/Slurm 算力调度故障自愈与 Nsight Profiling SLO 治理。",
    prerequisites: ["s4", "s6"],
    unlocks: [],
  },
];

const EDGES: Array<[string, string]> = [
  ["s1", "s2"],
  ["s1", "s3"],
  ["s1", "s5"],
  ["s2", "s4"],
  ["s2", "s5"],
  ["s3", "s4"],
  ["s5", "s6"],
  ["s6", "s7"],
  ["s4", "s8"],
  ["s6", "s8"],
];

export function KnowledgeConstellation() {
  const [activeId, setActiveId] = useState<string>("s1");

  const activeNode = NODES.find((n) => n.id === activeId) ?? NODES[0];
  const neighborIds = [...activeNode.prerequisites, ...activeNode.unlocks];

  return (
    <section className="my-12">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-ink">
            AI Infra 知识依赖图谱 · 从硬件到生产系统
          </h2>
        </div>
        <span className="font-mono text-xs text-ink-muted">
          从左至右按学习先后演进 · 虚线节点为待补大纲
        </span>
      </div>

      <SpotlightCard tiltStrength={2.5}>
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12 items-center">
          {/* Interactive Layered DAG */}
          <div className="lg:col-span-7 overflow-hidden rounded-xl border border-hairline bg-recessed/45 p-2">
            <svg
              viewBox="0 0 560 320"
              className="h-auto w-full select-none"
              role="img"
              aria-label="AI Infra 按学习先后顺序排列的知识依赖拓扑图"
            >
              {/* Phase column labels */}
              {[
                { x: 68, text: "① 底层基座" },
                { x: 184, text: "② 框架 & 通信" },
                { x: 300, text: "③ 训练 & 量化" },
                { x: 412, text: "④ 推理引擎" },
                { x: 504, text: "⑤ 前沿 & 闭环" },
              ].map((col) => (
                <text
                  key={col.text}
                  x={col.x}
                  y={22}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize={9}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {col.text}
                </text>
              ))}

              {/* Edges */}
              {EDGES.map(([aId, bId]) => {
                const a = NODES.find((n) => n.id === aId)!;
                const b = NODES.find((n) => n.id === bId)!;
                const isConnected = aId === activeId || bId === activeId;
                const isPlannedEdge = a.status === "planned" || b.status === "planned";
                return (
                  <g key={`${aId}-${bId}`}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={isConnected ? "var(--telemetry)" : "var(--border-strong)"}
                      strokeWidth={isConnected ? 1.8 : 1.1}
                      strokeOpacity={isConnected ? 0.9 : 0.45}
                      strokeDasharray={isPlannedEdge ? "4 3" : undefined}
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
                const isNeighbor = neighborIds.includes(node.id);
                const strokeColor =
                  node.status === "planned"
                    ? "var(--border-strong)"
                    : node.tone === "accent"
                      ? "var(--accent)"
                      : "var(--telemetry)";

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
                          strokeOpacity={0.4}
                          strokeWidth={1.5}
                        />
                      )}
                      <circle
                        r={isActive ? node.r + 2 : node.r}
                        fill={isActive ? "var(--bg-surface)" : "var(--bg-page)"}
                        stroke={strokeColor}
                        strokeWidth={isActive ? 2.2 : isNeighbor ? 1.6 : 1.2}
                        strokeDasharray={node.status === "planned" ? "4 3" : undefined}
                        opacity={node.status === "planned" && !isActive ? 0.78 : 1}
                      />
                      <text
                        y={-3}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--text-primary)"
                        fontSize={9}
                        fontWeight={600}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {node.label}
                      </text>
                      <text
                        y={9}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--text-muted)"
                        fontSize={7.2}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {node.sublabel}
                      </text>
                    </Link>
                  </g>
                );
              })}

              {/* Legend */}
              <g transform="translate(18, 296)">
                <circle cx="6" cy="0" r="4.5" fill="var(--bg-page)" stroke="var(--accent)" strokeWidth="1.4" />
                <text x="16" y="3" fill="var(--text-muted)" fontSize="8.5" style={{ fontFamily: "var(--font-mono)" }}>
                  实线 = 已有归档笔记
                </text>
                <circle cx="144" cy="0" r="4.5" fill="var(--bg-page)" stroke="var(--border-strong)" strokeWidth="1.4" strokeDasharray="2.5 2" />
                <text x="154" y="3" fill="var(--text-muted)" fontSize="8.5" style={{ fontFamily: "var(--font-mono)" }}>
                  虚线 = 规划待补模块
                </text>
              </g>
            </svg>
          </div>

          {/* Live Inspector Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5 rounded-xl border border-hairline bg-recessed/55 p-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-telemetry">
                  <Compass className="h-3.5 w-3.5" />
                  {activeNode.stageCode}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                    activeNode.status === "planned"
                      ? "border-dashed border-hairline-strong bg-surface text-ink-muted"
                      : activeNode.tone === "accent"
                        ? "border-accent/30 bg-accent-soft text-accent"
                        : "border-telemetry/30 bg-telemetry-soft text-telemetry"
                  )}
                >
                  {activeNode.status === "planned" ? "0 篇 · 待补笔记" : `${activeNode.noteCount} 篇已归档`}
                </span>
              </div>

              <h3 className="font-serif text-3xl tracking-tight text-ink">{activeNode.label}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">{activeNode.insight}</p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    前置依赖
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNode.prerequisites.length === 0 ? (
                      <span className="rounded-lg border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        起点（无前置）
                      </span>
                    ) : (
                      activeNode.prerequisites.map((id) => {
                        const target = NODES.find((n) => n.id === id);
                        if (!target) return null;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setActiveId(id)}
                            className="rounded-lg border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors cursor-pointer"
                          >
                            ← {target.label}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    后续解锁
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNode.unlocks.length === 0 ? (
                      <span className="rounded-lg border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        进阶终点
                      </span>
                    ) : (
                      activeNode.unlocks.map((id) => {
                        const target = NODES.find((n) => n.id === id);
                        if (!target) return null;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setActiveId(id)}
                            className="rounded-lg border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors cursor-pointer"
                          >
                            {target.label} →
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

            <Link
              href={activeNode.href}
              className="inline-flex items-center justify-between rounded-xl border border-hairline-strong bg-surface px-4 py-2.5 font-mono text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
            >
              <span>
                {activeNode.status === "planned"
                  ? `查看「${activeNode.label}」大纲规划`
                  : `进入「${activeNode.label}」阶段笔记`}
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
