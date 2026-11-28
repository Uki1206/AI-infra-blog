"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { cn } from "@/lib/utils";

const GPU_COUNT = 4;
const TOTAL_STEPS = (GPU_COUNT - 1) * 2; // 3 Scatter-Reduce + 3 All-Gather = 6 steps

function getChunkStatus(gpuIndex: number, chunkIndex: number, step: number): {
  label: string;
  state: "initial" | "partial" | "complete";
} {
  if (step === 0) {
    return { label: `g${gpuIndex}[${chunkIndex}]`, state: "initial" };
  }

  // Scatter-Reduce phase: steps 1..3
  // In step k (1-based), gpu g receives chunk (g - k + N) % N and reduces it
  const scatterSteps = Math.min(step, GPU_COUNT - 1);
  let reducedCount = 1;

  // Owner of complete chunk c at end of scatter-reduce is (c + N - 1) % N?
  // Let's trace clearly:
  // Step 1: gpu g sends chunk g to (g+1)%4. So gpu g receives chunk (g-1)%4 -> now holds 2-part sum for chunk (g-1)%4.
  // Step 2: gpu g sends chunk (g-1)%4 to (g+1)%4. So gpu g receives chunk (g-2)%4 -> now holds 3-part sum for chunk (g-2)%4.
  // Step 3: gpu g sends chunk (g-2)%4 to (g+1)%4. So gpu g receives chunk (g-3)%4 -> now holds 4-part (COMPLETE) sum for chunk (g+1)%4.
  for (let s = 1; s <= scatterSteps; s++) {
    const receivedChunk = (gpuIndex - s + GPU_COUNT * 4) % GPU_COUNT;
    if (receivedChunk === chunkIndex) {
      reducedCount = s + 1;
    }
  }

  // Check if All-Gather has delivered complete chunk to this GPU
  if (step > GPU_COUNT - 1) {
    const gatherSteps = step - (GPU_COUNT - 1);
    // At start of gather, gpu g holds complete chunk (g + 1) % 4
    // In gather step m (1..3), gpu g receives complete chunk (g + 1 - m) % 4
    const initialComplete = (gpuIndex + 1) % GPU_COUNT;
    if (chunkIndex === initialComplete) {
      return { label: `Σ[${chunkIndex}]`, state: "complete" };
    }
    for (let m = 1; m <= gatherSteps; m++) {
      const gainedChunk = (gpuIndex + 1 - m + GPU_COUNT * 4) % GPU_COUNT;
      if (chunkIndex === gainedChunk) {
        return { label: `Σ[${chunkIndex}]`, state: "complete" };
      }
    }
  }

  if (reducedCount >= GPU_COUNT) {
    return { label: `Σ[${chunkIndex}]`, state: "complete" };
  }
  if (reducedCount > 1) {
    return { label: `${reducedCount}×[${chunkIndex}]`, state: "partial" };
  }
  return { label: `g${gpuIndex}[${chunkIndex}]`, state: "initial" };
}

export function AllReduceVisualizer() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStep((prev) => {
        if (prev >= TOTAL_STEPS) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);
    return () => clearInterval(timer);
  }, [playing]);

  const phaseLabel =
    step === 0
      ? "初始状态：每张 GPU 持有 4 份本地梯度"
      : step <= GPU_COUNT - 1
        ? `阶段一 Scatter-Reduce (Step ${step}/${GPU_COUNT - 1})：逐跳发送并原地累加`
        : `阶段二 All-Gather (Step ${step - (GPU_COUNT - 1)}/${GPU_COUNT - 1})：广播完整归约分块`;

  const transferredFraction = ((step / TOTAL_STEPS) * (2 * (GPU_COUNT - 1)) / GPU_COUNT).toFixed(2);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-5 py-3.5">
        <div>
          <div className="text-sm font-semibold text-ink">4-GPU Ring-AllReduce 通信状态模拟器</div>
          <div className="font-mono text-[11px] text-ink-muted">{phaseLabel}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (step >= TOTAL_STEPS) setStep(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 font-mono text-xs font-medium text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "暂停" : step >= TOTAL_STEPS ? "重播" : "自动播放"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep((prev) => (prev < TOTAL_STEPS ? prev + 1 : 0));
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-xs text-ink-secondary hover:border-hairline-strong hover:text-ink cursor-pointer"
          >
            <StepForward className="h-3.5 w-3.5" />
            单步
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(0);
            }}
            aria-label="重置模拟器"
            className="inline-flex items-center justify-center rounded-lg border border-hairline bg-surface p-1.5 text-ink-secondary hover:border-hairline-strong hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* 4 GPUs Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: GPU_COUNT }, (_, gpu) => (
            <div
              key={gpu}
              className="rounded-xl border border-hairline bg-recessed/50 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-ink">GPU {gpu}</span>
                <span className="font-mono text-[10px] text-ink-muted">
                  → GPU {(gpu + 1) % GPU_COUNT}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {Array.from({ length: GPU_COUNT }, (_, chunk) => {
                  const status = getChunkStatus(gpu, chunk, step);
                  return (
                    <div
                      key={chunk}
                      className={cn(
                        "rounded-lg border px-2 py-1.5 text-center font-mono text-[11px] font-medium transition-all duration-300",
                        status.state === "complete"
                          ? "border-telemetry/50 bg-telemetry-soft text-telemetry"
                          : status.state === "partial"
                            ? "border-accent/50 bg-accent-soft text-accent"
                            : "border-hairline bg-surface text-ink-secondary"
                      )}
                    >
                      {status.label}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-recessed/40 px-4 py-2.5 font-mono text-xs">
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm border border-hairline bg-surface" /> 原始分块
            </span>
            <span className="flex items-center gap-1.5 text-accent">
              <span className="h-2.5 w-2.5 rounded-sm border border-accent/50 bg-accent-soft" /> 部分累加
            </span>
            <span className="flex items-center gap-1.5 text-telemetry">
              <span className="h-2.5 w-2.5 rounded-sm border border-telemetry/50 bg-telemetry-soft" /> 全局完整 Σ
            </span>
          </div>
          <div className="text-ink-secondary tabular-nums">
            累计单卡发送量: <strong className="text-ink">{transferredFraction} × S</strong>{" "}
            <span className="text-ink-muted">(上限 1.50 × S)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
