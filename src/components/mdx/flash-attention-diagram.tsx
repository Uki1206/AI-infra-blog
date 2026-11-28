"use client";

import { useState } from "react";
import { Cpu, Layers, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "standard" | "flash";

export function FlashAttentionDiagram() {
  const [mode, setMode] = useState<Mode>("flash");

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Cpu className="h-4 w-4 text-accent" />
          <span className="font-semibold text-ink">存储层次与 IO 路线图解</span>
          <span className="hidden sm:inline text-ink-muted">· H100 SRAM (~33 TB/s) vs HBM3 (3.35 TB/s)</span>
        </div>

        <div className="inline-flex items-center rounded-full border border-hairline bg-page p-0.5">
          {[
            { id: "standard" as const, label: "Standard O(N²) HBM" },
            { id: "flash" as const, label: "FlashAttention Tiling" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={cn(
                "rounded-full px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                mode === tab.id
                  ? "bg-ink text-page font-semibold"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <svg
          viewBox="0 0 720 250"
          className="w-full h-auto"
          role="img"
          aria-label="Standard Attention 与 FlashAttention HBM/SRAM 数据流对比图"
        >
          {/* HBM Layer */}
          <rect
            x="20"
            y="16"
            width="680"
            height="68"
            rx="12"
            fill="var(--bg-recessed)"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
          />
          <text x="38" y="40" fill="var(--text-primary)" fontSize="12" fontWeight="700" fontFamily="monospace">
            HBM3 Global Memory (80 GB · 3.35 TB/s · ~400 cycles)
          </text>
          <text x="38" y="60" fill="var(--text-secondary)" fontSize="11" fontFamily="monospace">
            {mode === "standard"
              ? "输入 Q, K, V  +  反复物化巨大 N×N 中间矩阵 S 与 P  →  最终 Output O"
              : "只读写一次 Q, K, V 与 最终结果 O（完全消除 N×N 矩阵落地）"}
          </text>

          {/* Bandwidth Wall Divider */}
          <line
            x1="20"
            y1="106"
            x2="700"
            y2="106"
            stroke={mode === "standard" ? "var(--accent)" : "var(--telemetry)"}
            strokeDasharray="6 5"
            strokeWidth="1.5"
          />
          <rect
            x="225"
            y="95"
            width="270"
            height="22"
            rx="11"
            fill="var(--bg-surface)"
            stroke={mode === "standard" ? "var(--accent)" : "var(--telemetry)"}
            strokeWidth="1.2"
          />
          <text
            x="360"
            y="110"
            textAnchor="middle"
            fill={mode === "standard" ? "var(--accent)" : "var(--telemetry)"}
            fontSize="11"
            fontWeight="700"
            fontFamily="monospace"
          >
            {mode === "standard"
              ? "瓶颈：3 轮全量 N×N HBM 往返 IO"
              : "融合：Q/K/V Tile 流式进出，IO 降 10×+"}
          </text>

          {/* SRAM Layer */}
          <rect
            x="20"
            y="132"
            width="680"
            height="102"
            rx="12"
            fill="var(--bg-recessed)"
            stroke={mode === "flash" ? "var(--telemetry)" : "var(--border-subtle)"}
            strokeWidth="1.4"
          />
          <text x="38" y="156" fill="var(--text-primary)" fontSize="12" fontWeight="700" fontFamily="monospace">
            On-Chip SRAM / Shared Memory (~256 KB/SM · ~33 TB/s · ~25 cycles)
          </text>

          {mode === "standard" ? (
            <>
              <rect x="40" y="172" width="190" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="1.2" />
              <text x="135" y="191" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                Kernel 1: S = Q · Kᵀ
              </text>
              <text x="135" y="207" textAnchor="middle" fill="var(--accent)" fontSize="10" fontFamily="monospace">
                写回 N×N S 到 HBM ↑
              </text>

              <rect x="265" y="172" width="190" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="1.2" />
              <text x="360" y="191" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                Kernel 2: P = softmax(S)
              </text>
              <text x="360" y="207" textAnchor="middle" fill="var(--accent)" fontSize="10" fontFamily="monospace">
                读 S → 写回 N×N P ↑
              </text>

              <rect x="490" y="172" width="190" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="1.2" />
              <text x="585" y="191" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                Kernel 3: O = P · V
              </text>
              <text x="585" y="207" textAnchor="middle" fill="var(--accent)" fontSize="10" fontFamily="monospace">
                再读 P → 写回 O ↑
              </text>
            </>
          ) : (
            <>
              <rect x="40" y="172" width="195" height="46" rx="8" fill="var(--bg-surface)" stroke="var(--telemetry)" strokeWidth="1.2" />
              <text x="137" y="192" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                1. 分块拉取 Qᵢ, Kⱼ, Vⱼ
              </text>
              <text x="137" y="208" textAnchor="middle" fill="var(--telemetry)" fontSize="10" fontFamily="monospace">
                Qᵢ 驻留寄存器，循环扫 K/V
              </text>

              <rect x="255" y="172" width="215" height="46" rx="8" fill="var(--bg-surface)" stroke="var(--telemetry)" strokeWidth="1.2" />
              <text x="362" y="192" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                2. Online Softmax (m, l)
              </text>
              <text x="362" y="208" textAnchor="middle" fill="var(--telemetry)" fontSize="10" fontFamily="monospace">
                α = exp(m_old - m_new) 动态重缩放
              </text>

              <rect x="490" y="172" width="190" height="46" rx="8" fill="var(--bg-surface)" stroke="var(--telemetry)" strokeWidth="1.2" />
              <text x="585" y="192" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="600" fontFamily="monospace">
                3. 末尾一次 ÷ l_final
              </text>
              <text x="585" y="208" textAnchor="middle" fill="var(--telemetry)" fontSize="10" fontFamily="monospace">
                仅写最终 O(N×d) 回 HBM
              </text>
            </>
          )}
        </svg>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3 font-mono text-[11px]">
          <div className="rounded-xl border border-hairline bg-recessed/60 px-3 py-2">
            <span className="text-ink-muted block text-[10px]">显存峰值占用</span>
            <span className={mode === "flash" ? "font-semibold text-telemetry" : "font-semibold text-accent"}>
              {mode === "standard" ? "O(N²) · 8K 长度单层破 30GB" : "O(N) · 仅存 Output 与 logsumexp"}
            </span>
          </div>
          <div className="rounded-xl border border-hairline bg-recessed/60 px-3 py-2 flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-telemetry shrink-0" />
            <div>
              <span className="text-ink-muted block text-[10px]">HBM 读写总流量</span>
              <span className="font-semibold text-ink">
                {mode === "standard" ? "O(N² + Nd)" : "O(N²d / M_SRAM)"}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-hairline bg-recessed/60 px-3 py-2 flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-accent shrink-0" />
            <div>
              <span className="text-ink-muted block text-[10px]">A100 实测 Tensor Core 算力</span>
              <span className="font-semibold text-ink">
                {mode === "standard" ? "~25% 峰值 (等待 HBM)" : "~73% 峰值 (FA-2 230 TFLOPS)"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
