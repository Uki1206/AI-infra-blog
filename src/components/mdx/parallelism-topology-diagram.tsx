"use client";

import { useState } from "react";
import { Network } from "lucide-react";
import { cn } from "@/lib/utils";

type ParallelMode = "dp" | "zero3" | "tp" | "pp" | "sp";

const MODES: Record<
  ParallelMode,
  {
    label: string;
    sliceTarget: string;
    commOp: string;
    linkType: string;
    gpuLabels: [string, string, string, string];
    footer: string;
  }
> = {
  dp: {
    label: "DP / DDP",
    sliceTarget: "切分 Batch 样本（每卡完整复制模型）",
    commOp: "反向传播梯度 bucket AllReduce",
    linkType: "跨机 IB RDMA / 机内 NVLink",
    gpuLabels: ["Layer 1~8 · Sample A,B", "Layer 1~8 · Sample C,D", "Layer 1~8 · Sample E,F", "Layer 1~8 · Sample G,H"],
    footer: "静态显存无节省（每卡均存 16B/param 参数+梯度+Adam），主要用来线性扩大吞吐。",
  },
  zero3: {
    label: "ZeRO-3 / FSDP",
    sliceTarget: "参数 + 梯度 + 优化器状态全 1/N 分片",
    commOp: "计算前 AllGather 参数 → 用完释放 + 梯度 ReduceScatter",
    linkType: "需高带宽互联（比 DDP 多 1.5× 通信）",
    gpuLabels: ["1/4 Params + Grads + Opt", "2/4 Params + Grads + Opt", "3/4 Params + Grads + Opt", "4/4 Params + Grads + Opt"],
    footer: "静态显存直接降为 1/N，配合 Prefetch 预取把临时 AllGather 参数隐藏在上一层计算中。",
  },
  tp: {
    label: "TP 张量并行",
    sliceTarget: "单层内部矩阵按列 (Up/QKV) + 按行 (Down/O) 切分",
    commOp: "每层前向 2 次 AllReduce（反向共轭 2 次）",
    linkType: "锁死单机内 NVLink (900 GB/s)",
    gpuLabels: ["All Layers · Col/Row 1/4", "All Layers · Col/Row 2/4", "All Layers · Col/Row 3/4", "All Layers · Col/Row 4/4"],
    footer: "通信最频繁，绝不跨机！行列成对搭配使中间 GeLU/Softmax 本地算完免去多余同步。",
  },
  pp: {
    label: "PP 1F1B 流水",
    sliceTarget: "按模型层数切分 Stage（每卡仅管局部连续层）",
    commOp: "相邻 Stage 间点对点 Send / Recv 激活值与梯度",
    linkType: "通信量极小，适合跨节点扩展（IB/RoCE）",
    gpuLabels: ["Stage 0 · L1~2 (+Emb)", "Stage 1 · L3~4", "Stage 2 · L5~6", "Stage 3 · L7~8 (+Head)"],
    footer: "Stage 0 在 1F1B 稳态前需保留最多 P 份激活值（显存最紧），用 Interleaved 1F1B 压缩气泡。",
  },
  sp: {
    label: "Megatron-SP / CP",
    sliceTarget: "在 LayerNorm/Dropout 或超长 Attention 按序列维 S 切分",
    commOp: "AllReduce 拆解为 AllGather + ReduceScatter（CP 用 All-to-All / Ring）",
    linkType: "机内 NVLink（SP）或跨卡 Ring/Ulysses",
    gpuLabels: ["Tokens 1~4 · 激活 1/4", "Tokens 5~8 · 激活 1/4", "Tokens 9~12 · 激活 1/4", "Tokens 13~16 · 激活 1/4"],
    footer: "Megatron-SP 总通信量与标准 TP 完全一致，却白白省下非 TP 区域 (TP-1)/TP 的激活显存。",
  },
};

export function ParallelismTopologyDiagram() {
  const [mode, setMode] = useState<ParallelMode>("tp");
  const info = MODES[mode];

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Network className="h-4 w-4 text-telemetry" />
          <span className="font-semibold text-ink">4-GPU 分布式切分与集合通信拓扑图解</span>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-hairline bg-page p-0.5">
          {(Object.keys(MODES) as ParallelMode[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                "rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                mode === key
                  ? "bg-ink text-page font-semibold"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {MODES[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        <svg
          viewBox="0 0 720 185"
          className="w-full h-auto"
          role="img"
          aria-label={`${info.label} 4-GPU 拓扑示意图`}
        >
          {/* Communication Bus */}
          <rect
            x="24"
            y="122"
            width="672"
            height="46"
            rx="10"
            fill="var(--bg-recessed)"
            stroke={mode === "tp" || mode === "sp" ? "var(--telemetry)" : "var(--accent)"}
            strokeWidth="1.2"
          />
          <text
            x="360"
            y="142"
            textAnchor="middle"
            fill={mode === "tp" || mode === "sp" ? "var(--telemetry)" : "var(--accent)"}
            fontSize="11.5"
            fontWeight="700"
            fontFamily="monospace"
          >
            {info.commOp}
          </text>
          <text
            x="360"
            y="159"
            textAnchor="middle"
            fill="var(--text-secondary)"
            fontSize="10.5"
            fontFamily="monospace"
          >
            {info.linkType}
          </text>

          {/* 4 GPUs */}
          {[0, 1, 2, 3].map((idx) => {
            const x = 24 + idx * 173;
            const y = 16;
            const w = 154;
            const h = 84;
            const cx = x + w / 2;
            const isSequentialPP = mode === "pp" && idx < 3;

            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="10"
                  fill="var(--bg-recessed)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.2"
                />
                <text
                  x={x + 12}
                  y={y + 22}
                  fill="var(--telemetry)"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  GPU {idx}
                </text>
                <text
                  x={x + 12}
                  y={y + 44}
                  fill="var(--text-primary)"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="monospace"
                >
                  {info.gpuLabels[idx]?.split(" · ")[0]}
                </text>
                <text
                  x={x + 12}
                  y={y + 64}
                  fill="var(--text-secondary)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {info.gpuLabels[idx]?.split(" · ")[1] ?? "Full Compute"}
                </text>

                {mode !== "pp" && (
                  <line
                    x1={cx}
                    y1={y + h}
                    x2={cx}
                    y2={122}
                    stroke="var(--border-strong)"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                  />
                )}

                {isSequentialPP && (
                  <line
                    x1={x + w}
                    y1={y + h / 2}
                    x2={x + 173}
                    y2={y + h / 2}
                    stroke="var(--accent)"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
        </svg>

        <div className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-recessed/55 px-4 py-3 text-xs">
          <div className="font-mono font-semibold text-ink">
            切分对象：<span className="text-accent">{info.sliceTarget}</span>
          </div>
          <div className="text-ink-secondary leading-relaxed">{info.footer}</div>
        </div>
      </div>
    </div>
  );
}
