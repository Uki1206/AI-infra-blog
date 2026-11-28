"use client";

import { useState } from "react";
import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

type QuantMode = "w8a8" | "w4a16" | "fp8" | "kv";

const SCHEMES: Record<
  QuantMode,
  {
    title: string;
    formula: string;
    weightFmt: string;
    actFmt: string;
    granularity: string;
    prefillGain: string;
    decodeGain: string;
    memoryGain: string;
    insight: string;
  }
> = {
  w8a8: {
    title: "W8A8 (SmoothQuant)",
    formula: "Y = (X · diag(s)⁻¹) × (diag(s) · W)",
    weightFmt: "INT8 Per-channel",
    actFmt: "INT8 Per-token / Per-tensor",
    granularity: "s_j = max(|X_j|)^α / max(|W_j|)^(1-α)",
    prefillGain: "1.5× ~ 2.0× (INT8 Tensor Core 翻倍算力)",
    decodeGain: "1.5× ~ 1.8× (权重搬运降 2×)",
    memoryGain: "2× 权重压缩",
    insight: "把激活少数特征通道里的极大 Outlier 数学等价“转移”到静态权重，保精度解锁 INT8 GEMM。",
  },
  w4a16: {
    title: "W4A16 (AWQ / GPTQ / Marlin)",
    formula: "q_w = clamp(round(w / s + z), 0, 15)",
    weightFmt: "INT4 Packed (每组 128 个共享 s, z)",
    actFmt: "保持 FP16 / BF16",
    granularity: "Per-group (group_size = 128)",
    prefillGain: "~1.0× (仍做 FP16 GEMM + 在线解压)",
    decodeGain: "2.2× ~ 3.2× (Decode HBM 读取量直砍 4×)",
    memoryGain: "4× 权重压缩 (70B: 140GB → ~35GB)",
    insight: "Decode 本质是极度 Memory-bound：只在寄存器内用 Marlin 位操作快速解包反量化，绝不写回中间 HBM。",
  },
  fp8: {
    title: "FP8 (Hopper E4M3 / E5M2)",
    formula: "val = (-1)^s × 2^(exp - bias) × (1 + m/2^M)",
    weightFmt: "E4M3 (Bias=7, max=448, 精度优先)",
    actFmt: "前向 E4M3 · 反向梯度 E5M2 (max=57344)",
    granularity: "Delayed Scaling / Block-wise 128×128",
    prefillGain: "1.8× ~ 2.0× (H100 1978 TFLOPS)",
    decodeGain: "1.7× ~ 2.0× (TMA 硬件顺带转码)",
    memoryGain: "2× 权重+激活压缩",
    insight: "H100/Ada 原生浮点硬件支持：既有指数位应付长尾动态范围，又几乎免去复杂的离群平滑校准。",
  },
  kv: {
    title: "KV Cache 异构量化 (FP8 / KIVI INT4)",
    formula: "K: Per-channel (沿 HeadDim) · V: Per-token",
    weightFmt: "权重常配 W4A16 或 FP8",
    actFmt: "KV Cache 压缩至 1B (FP8) / 0.5B (INT4)",
    granularity: "K 按通道隔离离群值 · V 按 Token 自适应",
    prefillGain: "写入略增转换耗时（需融合写入）",
    decodeGain: "长文本并发 ↑2×–4×，打破 128K OOM",
    memoryGain: "KV Cache 直降 50% ~ 75%",
    insight: "短对话不建议折腾 KV 量化；只有上万长文本高并发时，KV Cache 反超权重才成为第一瓶颈。",
  },
};

export function QuantizationSpectrumDiagram() {
  const [mode, setMode] = useState<QuantMode>("w4a16");
  const cur = SCHEMES[mode];

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Gauge className="h-4 w-4 text-accent" />
          <span className="font-semibold text-ink">主流大模型量化策略矩阵与硬件瓶颈对照</span>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-hairline bg-page p-0.5">
          {(Object.keys(SCHEMES) as QuantMode[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={cn(
                "rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                mode === k
                  ? "bg-ink text-page font-semibold"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {k.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl tracking-tight text-ink">{cur.title}</h3>
          <code className="rounded-lg border border-hairline bg-recessed px-2.5 py-1 font-mono text-[11px] text-telemetry">
            {cur.formula}
          </code>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 font-mono text-[11px]">
          <div className="rounded-xl border border-hairline bg-recessed/60 p-3">
            <span className="text-[10px] text-ink-muted block">权重格式</span>
            <span className="mt-1 block font-semibold text-ink">{cur.weightFmt}</span>
          </div>
          <div className="rounded-xl border border-hairline bg-recessed/60 p-3">
            <span className="text-[10px] text-ink-muted block">激活 / 缓存格式</span>
            <span className="mt-1 block font-semibold text-ink">{cur.actFmt}</span>
          </div>
          <div className="rounded-xl border border-hairline bg-recessed/60 p-3 sm:col-span-2 lg:col-span-1">
            <span className="text-[10px] text-ink-muted block">核心缩放粒度</span>
            <span className="mt-1 block font-semibold text-telemetry">{cur.granularity}</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 font-mono text-[11px]">
          <div className="rounded-xl border border-hairline bg-page p-3">
            <span className="text-[10px] text-ink-muted block">显存占用收益</span>
            <span className="mt-1 block font-semibold text-accent">{cur.memoryGain}</span>
          </div>
          <div className="rounded-xl border border-hairline bg-page p-3">
            <span className="text-[10px] text-ink-muted block">Prefill 阶段速度</span>
            <span className="mt-1 block font-semibold text-ink">{cur.prefillGain}</span>
          </div>
          <div className="rounded-xl border border-hairline bg-page p-3">
            <span className="text-[10px] text-ink-muted block">Decode 阶段速度</span>
            <span className="mt-1 block font-semibold text-telemetry">{cur.decodeGain}</span>
          </div>
        </div>

        <p className="rounded-xl border border-telemetry/25 bg-telemetry-soft/50 px-4 py-2.5 text-xs leading-relaxed text-ink">
          <strong className="font-mono text-telemetry mr-1.5">工程直觉:</strong>
          {cur.insight}
        </p>
      </div>
    </div>
  );
}
