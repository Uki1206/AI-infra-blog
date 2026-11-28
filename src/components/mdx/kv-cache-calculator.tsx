"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Cpu, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModelPreset {
  id: string;
  name: string;
  paramsB: number;
  layers: number;
  qHeads: number;
  kvHeads: number;
  headDim: number;
  note: string;
}

const PRESETS: ModelPreset[] = [
  {
    id: "llama3-8b",
    name: "Llama-3 8B",
    paramsB: 8,
    layers: 32,
    qHeads: 32,
    kvHeads: 8,
    headDim: 128,
    note: "4:1 GQA",
  },
  {
    id: "llama3-70b",
    name: "Llama-3 70B",
    paramsB: 70,
    layers: 80,
    qHeads: 64,
    kvHeads: 8,
    headDim: 128,
    note: "8:1 GQA",
  },
  {
    id: "qwen-32b",
    name: "Qwen2.5 32B",
    paramsB: 32.5,
    layers: 64,
    qHeads: 40,
    kvHeads: 8,
    headDim: 128,
    note: "5:1 GQA",
  },
  {
    id: "deepseek-v3-mla",
    name: "DeepSeek-V3 (MLA 等效)",
    paramsB: 37,
    layers: 61,
    qHeads: 128,
    kvHeads: 1,
    headDim: 576,
    note: "Latent Compressed (Active 37B)",
  },
];

type PrecisionOption = {
  id: "bf16" | "fp8" | "int4";
  label: string;
  weightBytes: number;
  kvBytes: number;
};

const PRECISIONS: PrecisionOption[] = [
  { id: "bf16", label: "BF16 Weights + BF16 KV", weightBytes: 2, kvBytes: 2 },
  { id: "fp8", label: "FP8 Weights + FP8 KV", weightBytes: 1, kvBytes: 1 },
  { id: "int4", label: "INT4 Weights + FP8 KV", weightBytes: 0.5, kvBytes: 1 },
];

const HBM_BUDGET_GB = 80;

export function KVCacheCalculator() {
  const [presetId, setPresetId] = useState<string>("llama3-8b");
  const [precisionId, setPrecisionId] = useState<PrecisionOption["id"]>("bf16");
  const [batchSize, setBatchSize] = useState<number>(16);
  const [seqLen, setSeqLen] = useState<number>(16384);

  const preset = useMemo(
    () => PRESETS.find((p) => p.id === presetId) ?? PRESETS[0],
    [presetId]
  );
  const precision = useMemo(
    () => PRECISIONS.find((p) => p.id === precisionId) ?? PRECISIONS[0],
    [precisionId]
  );

  const stats = useMemo(() => {
    const weightsGB = (preset.paramsB * 1e9 * precision.weightBytes) / 1024 ** 3;
    const kvBytesPerToken =
      preset.id === "deepseek-v3-mla"
        ? preset.layers * preset.headDim * precision.kvBytes
        : 2 * preset.layers * preset.kvHeads * preset.headDim * precision.kvBytes;
    const kvCacheGB = (batchSize * seqLen * kvBytesPerToken) / 1024 ** 3;
    const totalGB = weightsGB + kvCacheGB;
    const utilPct = (totalGB / HBM_BUDGET_GB) * 100;
    const minGPUs = Math.max(1, Math.ceil(totalGB / HBM_BUDGET_GB));

    return {
      weightsGB,
      kvCacheGB,
      totalGB,
      utilPct,
      minGPUs,
      kvPerTokenKB: kvBytesPerToken / 1024,
      isOOM: totalGB > HBM_BUDGET_GB,
    };
  }, [batchSize, precision.kvBytes, precision.weightBytes, preset, seqLen]);

  const weightsPct = Math.min(100, (stats.weightsGB / HBM_BUDGET_GB) * 100);
  const kvPct = Math.min(Math.max(0, 100 - weightsPct), (stats.kvCacheGB / HBM_BUDGET_GB) * 100);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-telemetry">
            <Cpu className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold text-ink">H100 80GB 显存与 KV Cache 交互推演台</div>
            <div className="font-mono text-[11px] text-ink-muted">
              2 · B · S · L · n_kv · d_head · sizeof(dtype)
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setPresetId("llama3-8b");
            setPrecisionId("bf16");
            setBatchSize(16);
            setSeqLen(16384);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-hairline-strong hover:text-ink cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          重置默认
        </button>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* Model presets */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-ink-secondary">模型架构预设</span>
              <span className="font-mono text-[11px] text-telemetry">{preset.note}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPresetId(item.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer",
                    presetId === item.id
                      ? "border-accent bg-accent-soft text-ink"
                      : "border-hairline bg-recessed/40 text-ink-secondary hover:border-hairline-strong hover:text-ink"
                  )}
                >
                  <div className="text-xs font-semibold">{item.name}</div>
                  <div className="font-mono text-[10px] text-ink-muted">
                    L={item.layers} · KV={item.kvHeads}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Precision */}
          <div>
            <div className="mb-2 text-xs font-medium text-ink-secondary">量化与精度配置</div>
            <div className="flex flex-wrap gap-2">
              {PRECISIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPrecisionId(p.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors cursor-pointer",
                    precisionId === p.id
                      ? "border-telemetry bg-telemetry-soft text-ink font-semibold"
                      : "border-hairline bg-recessed/40 text-ink-secondary hover:text-ink"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-secondary">并发 Batch Size (B)</span>
                <span className="font-mono font-semibold text-ink tabular-nums">{batchSize}</span>
              </div>
              <input
                type="range"
                min={1}
                max={128}
                step={1}
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-secondary">序列长度 Context (S)</span>
                <span className="font-mono font-semibold text-ink tabular-nums">
                  {(seqLen / 1024).toFixed(0)}K ({seqLen})
                </span>
              </div>
              <input
                type="range"
                min={1024}
                max={131072}
                step={1024}
                value={seqLen}
                onChange={(e) => setSeqLen(Number(e.target.value))}
                className="w-full cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Live Telemetry Readout */}
        <div className="flex flex-col justify-between rounded-xl border border-hairline bg-recessed/60 p-4 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Single H100 Budget (80 GB)
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium",
                  stats.isOOM
                    ? "bg-accent-soft text-accent"
                    : "bg-telemetry-soft text-telemetry"
                )}
              >
                {stats.isOOM ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    需 TP={stats.minGPUs} 卡
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    单卡可容纳
                  </>
                )}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tracking-tight text-ink tabular-nums">
                {stats.totalGB.toFixed(1)}
              </span>
              <span className="font-mono text-sm text-ink-muted">/ 80.0 GB HBM</span>
            </div>

            {/* Stacked progress bar */}
            <div>
              <div className="flex h-3 w-full overflow-hidden rounded-full border border-hairline bg-surface">
                <div
                  className="h-full bg-ink transition-all duration-300"
                  style={{ width: `${weightsPct}%` }}
                  title={`模型权重: ${stats.weightsGB.toFixed(1)} GB`}
                />
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${kvPct}%` }}
                  title={`KV Cache: ${stats.kvCacheGB.toFixed(1)} GB`}
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-ink-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-ink" />
                  Weights: {stats.weightsGB.toFixed(1)} GB
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-accent" />
                  KV Cache: {stats.kvCacheGB.toFixed(1)} GB
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-hairline pt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div>
              <div className="text-ink-muted">单 Token KV 占用</div>
              <div className="font-semibold text-ink tabular-nums">{stats.kvPerTokenKB.toFixed(1)} KB/tok</div>
            </div>
            <div>
              <div className="text-ink-muted">显存占用率</div>
              <div className={cn("font-semibold tabular-nums", stats.isOOM ? "text-accent" : "text-telemetry")}>
                {stats.utilPct.toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
