"use client";

import { useState } from "react";
import { Activity, Layers, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type OutlierTab = "naive" | "smoothquant" | "awq" | "kv";

interface OutlierScalingDiagramProps {
  defaultTab?: OutlierTab;
}

const TABS: Array<{ id: OutlierTab; label: string }> = [
  { id: "naive", label: "离群值灾难" },
  { id: "smoothquant", label: "SmoothQuant 削峰" },
  { id: "awq", label: "AWQ 保护显著通道" },
  { id: "kv", label: "K/V 异构量化" },
];

export function OutlierScalingDiagram({
  defaultTab = "naive",
}: OutlierScalingDiagramProps) {
  const [tab, setTab] = useState<OutlierTab>(defaultTab);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <SlidersHorizontal className="h-4 w-4 text-accent" />
          <span className="font-semibold text-ink">量化核心直觉交互图解</span>
          <span className="hidden md:inline text-ink-muted">· 离群值、等价缩放与 K/V 分布</span>
        </div>

        <div className="inline-flex flex-wrap items-center rounded-full border border-hairline bg-page p-0.5 gap-0.5">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                tab === item.id
                  ? "bg-ink text-page font-semibold"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {tab === "naive" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="激活值离群通道导致 INT8 量化精度崩塌示意图">
              <rect x="16" y="14" width="330" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                原始激活值 X（5 个通道）
              </text>
              {[
                { ch: "C0", val: "0.1", h: 6, color: "var(--accent)" },
                { ch: "C1", val: "0.2", h: 9, color: "var(--accent)" },
                { ch: "C2", val: "0.3", h: 12, color: "var(--accent)" },
                { ch: "C3", val: "0.4", h: 15, color: "var(--accent)" },
                { ch: "C4 (Outlier)", val: "100.0", h: 118, color: "#ef4444" },
              ].map((bar, i) => {
                const x = 40 + i * 58;
                const y = 172 - bar.h;
                return (
                  <g key={bar.ch}>
                    <rect x={x} y={y} width="34" height={bar.h} rx="4" fill={bar.color} fillOpacity="0.85" />
                    <text x={x + 17} y={y - 6} textAnchor="middle" fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">
                      {bar.val}
                    </text>
                    <text x={x + 17} y="190" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontFamily="monospace">
                      {i === 4 ? "C4*" : bar.ch}
                    </text>
                  </g>
                );
              })}

              <text x="360" y="96" textAnchor="middle" fill="var(--ink-muted)" fontSize="18">→</text>
              <text x="360" y="116" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontFamily="monospace">
                s=100/127
              </text>

              <rect x="386" y="14" width="318" height="190" rx="12" fill="var(--bg-recessed)" stroke="#ef4444" strokeOpacity="0.45" />
              <text x="402" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                直接 INT8 量化后（Scale ≈ 0.787）
              </text>
              {[
                { ch: "C0", q: "0", h: 3, bad: true },
                { ch: "C1", q: "0", h: 3, bad: true },
                { ch: "C2", q: "0", h: 3, bad: true },
                { ch: "C3", q: "0", h: 3, bad: true },
                { ch: "C4", q: "127", h: 118, bad: false },
              ].map((bar, i) => {
                const x = 410 + i * 56;
                const y = 172 - bar.h;
                return (
                  <g key={bar.ch}>
                    <rect
                      x={x}
                      y={y}
                      width="34"
                      height={bar.h}
                      rx="4"
                      fill={bar.bad ? "#ef4444" : "var(--accent)"}
                      fillOpacity={bar.bad ? "0.45" : "0.85"}
                    />
                    <text
                      x={x + 17}
                      y={y - 6}
                      textAnchor="middle"
                      fill={bar.bad ? "#ef4444" : "var(--ink-primary)"}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={bar.bad ? "700" : "500"}
                    >
                      {bar.q}
                    </text>
                    <text x={x + 17} y="190" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontFamily="monospace">
                      {bar.ch}
                    </text>
                  </g>
                );
              })}
              <text x="402" y="130" fill="#ef4444" fontSize="11" fontFamily="monospace">
                前 4 个正常通道全部被截断为 0！
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">一句话直觉：</strong>
              只因为 C4 出现了一个 100.0 的离群值，整张张量的量化步长就被迫拉大到 0.787，导致 `[0.1, 0.2, 0.3, 0.4]` 全部四舍五入成 `0`，有效信息瞬间清零。
            </div>
          </div>
        )}

        {tab === "smoothquant" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="SmoothQuant 等价缩放把激活尖峰转移到权重示意图">
              <rect x="16" y="14" width="210" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="30" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                1. 原始 X（尖峰极陡）
              </text>
              {[18, 22, 16, 125].map((h, i) => (
                <rect
                  key={i}
                  x={38 + i * 42}
                  y={172 - h}
                  width="26"
                  height={h}
                  rx="4"
                  fill={i === 3 ? "#ef4444" : "var(--accent)"}
                  fillOpacity="0.82"
                />
              ))}
              <text x="120" y="192" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                激活难量化 / 权重很平滑
              </text>

              <text x="246" y="104" textAnchor="middle" fill="var(--accent)" fontSize="12" fontFamily="monospace" fontWeight="700">
                ÷ s
              </text>
              <text x="246" y="122" textAnchor="middle" fill="var(--ink-muted)" fontSize="16">→</text>

              <rect x="266" y="14" width="205" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--accent)" strokeOpacity="0.55" />
              <text x="280" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                2. 平滑后 X&apos; = X · diag(s)⁻¹
              </text>
              {[34, 42, 30, 56].map((h, i) => (
                <rect
                  key={i}
                  x={288 + i * 40}
                  y={172 - h}
                  width="26"
                  height={h}
                  rx="4"
                  fill="#10b981"
                  fillOpacity="0.82"
                />
              ))}
              <text x="368" y="192" textAnchor="middle" fill="#10b981" fontSize="10" fontFamily="monospace">
                动态范围压平，INT8 友好
              </text>

              <text x="488" y="104" textAnchor="middle" fill="var(--accent)" fontSize="12" fontFamily="monospace" fontWeight="700">
                × s
              </text>
              <text x="488" y="122" textAnchor="middle" fill="var(--ink-muted)" fontSize="16">→</text>

              <rect x="506" y="14" width="198" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-strong)" />
              <text x="520" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                3. 权重 W&apos; = diag(s) · W
              </text>
              {[28, 32, 26, 62].map((h, i) => (
                <rect
                  key={i}
                  x={526 + i * 40}
                  y={172 - h}
                  width="26"
                  height={h}
                  rx="4"
                  fill="#f59e0b"
                  fillOpacity="0.85"
                />
              ))}
              <text x="605" y="192" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                权重静态离线校准，轻松承受
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">核心公式 `Y = (X · diag(s)⁻¹) · (diag(s) · W)`：</strong>
              SmoothQuant 面向 **W8A8**，把激活的尖峰「削一半」分摊给静态权重（典型迁移因子 `α = 0.5`），数学输出完全等价，且 `diag(s)⁻¹` 可直接融合进前一层 LayerNorm。
            </div>
          </div>
        )}

        {tab === "awq" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="AWQ 通过放大显著通道权重保护 W4A16 精度示意图">
              <rect x="16" y="14" width="320" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                第一步：用激活幅值锁定 1% 显著权重通道
              </text>
              {[0, 1, 2, 3, 4].map((i) => {
                const salient = i === 2;
                return (
                  <g key={i}>
                    <rect
                      x={36 + i * 56}
                      y={62}
                      width="42"
                      height="96"
                      rx="6"
                      fill={salient ? "#f59e0b" : "var(--bg-surface)"}
                      fillOpacity={salient ? "0.22" : "1"}
                      stroke={salient ? "#f59e0b" : "var(--border-hairline)"}
                      strokeWidth={salient ? "1.8" : "1"}
                    />
                    <text
                      x={57 + i * 56}
                      y={114}
                      textAnchor="middle"
                      fill={salient ? "#f59e0b" : "var(--ink-muted)"}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={salient ? "700" : "400"}
                    >
                      {salient ? "显著★" : `W${i}`}
                    </text>
                  </g>
                );
              })}
              <text x="32" y="184" fill="var(--ink-muted)" fontSize="10.5" fontFamily="monospace">
                激活大的通道，权重哪怕一点舍入误差也会被放大
              </text>

              <text x="358" y="114" textAnchor="middle" fill="var(--accent)" fontSize="18">→</text>

              <rect x="382" y="14" width="322" height="190" rx="12" fill="var(--bg-recessed)" stroke="#10b981" strokeOpacity="0.5" />
              <text x="398" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                第二步：放大显著权重 W&apos;=s·W（不改 FP16 激活）
              </text>
              <rect x="404" y="64" width="276" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--border-hairline)" />
              <text x="418" y="84" fill="#f59e0b" fontSize="11" fontFamily="monospace" fontWeight="600">
                W&apos; = s · W → 占满更多 INT4 量化刻度
              </text>
              <text x="418" y="100" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                相对舍入误差下降为原来的 1/s，无需混合精度核
              </text>

              <rect x="404" y="122" width="276" height="44" rx="8" fill="var(--bg-surface)" stroke="var(--border-hairline)" />
              <text x="418" y="142" fill="#10b981" fontSize="11" fontFamily="monospace" fontWeight="600">
                X&apos; = X / s → 保持 FP16 高精度，抵消缩放
              </text>
              <text x="418" y="158" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                面向 W4A16：Decode 访存减至 1/4，几乎无损
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">SmoothQuant vs AWQ 一句话区分：</strong>
              两者都用 `X·W = (X/s)·(s·W)`，但方向相反——SmoothQuant 面向 W8A8，为了救**激活**而把 X 变小；AWQ 面向 W4A16，激活本就是 FP16，它故意把 1% 显著**权重**放大，让权重在 4-bit 里分到更细的精度。
            </div>
          </div>
        )}

        {tab === "kv" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="KIVI 异构 KV Cache 量化：K Per-Channel 与 V Per-Token">
              <rect x="16" y="14" width="332" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                Key Cache（按 Channel 纵向出现离群列）
              </text>
              {[0, 1, 2, 3, 4, 5].map((col) => {
                const isHot = col === 1 || col === 4;
                return (
                  <g key={col}>
                    <rect
                      x={42 + col * 46}
                      y={54}
                      width="36"
                      height="112"
                      rx="5"
                      fill={isHot ? "#ef4444" : "var(--accent)"}
                      fillOpacity={isHot ? "0.28" : "0.14"}
                      stroke={isHot ? "#ef4444" : "var(--accent)"}
                      strokeWidth="1.2"
                    />
                    <text
                      x={60 + col * 46}
                      y={114}
                      textAnchor="middle"
                      fill={isHot ? "#ef4444" : "var(--ink-secondary)"}
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      {isHot ? "尖峰列" : `C${col}`}
                    </text>
                  </g>
                );
              })}
              <text x="32" y="188" fill="#10b981" fontSize="11" fontFamily="monospace" fontWeight="600">
                → 策略：K 采用 Per-Channel（按列给独立 Scale）
              </text>

              <rect x="372" y="14" width="332" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="388" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                Value Cache（按 Token 横向分布平稳）
              </text>
              {[0, 1, 2, 3].map((row) => {
                const isHot = row === 0;
                return (
                  <g key={row}>
                    <rect
                      x={392}
                      y={54 + row * 29}
                      width="290"
                      height="22"
                      rx="5"
                      fill={isHot ? "#f59e0b" : "#10b981"}
                      fillOpacity={isHot ? "0.28" : "0.16"}
                      stroke={isHot ? "#f59e0b" : "#10b981"}
                      strokeWidth="1.2"
                    />
                    <text
                      x={537}
                      y={69 + row * 29}
                      textAnchor="middle"
                      fill="var(--ink-secondary)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {isHot ? "Token 0 (Attention Sink · 幅值偏大)" : `Token ${row}（行内平滑，即来即量）`}
                    </text>
                  </g>
                );
              })}
              <text x="388" y="188" fill="#10b981" fontSize="11" fontFamily="monospace" fontWeight="600">
                → 策略：V 采用 Per-Token（新 Token 随到随压）
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">为什么 K/V 不能一刀切？</strong>
              K Cache 经过 RoPE 和投影后，异常大值固定集中在少数几个通道列上，必须 **Per-Channel** 量化；而 V Cache 没有固定离群列，按 **Per-Token** 量化即可在生成阶段零缓存延迟完成。
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-recessed/40 px-4 py-2.5 text-[11px] font-mono text-ink-muted sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-accent" />
          核心规律：谁的分布更陡峭，就给谁更细的 Scale 或把难度迁移走
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-accent" />
          支持点击上方标签对比 4 种机制
        </span>
      </div>
    </div>
  );
}
