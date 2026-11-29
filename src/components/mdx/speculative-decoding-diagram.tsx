"use client";

import { useState } from "react";
import { GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type SpecDecodeTab = "pipeline" | "rejection" | "tree";

interface SpeculativeDecodingDiagramProps {
  defaultTab?: SpecDecodeTab;
}

const TABS: Array<{ id: SpecDecodeTab; label: string }> = [
  { id: "pipeline", label: "Draft-Verify 与回滚" },
  { id: "rejection", label: "拒绝采样切蛋糕守恒" },
  { id: "tree", label: "Tree Attention 树状掩码" },
];

export function SpeculativeDecodingDiagram({
  defaultTab = "pipeline",
}: SpeculativeDecodingDiagramProps) {
  const [tab, setTab] = useState<SpecDecodeTab>(defaultTab);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Sparkles className="h-4 w-4 text-accent" />
          <span className="font-semibold text-ink">投机解码核心机制交互图解</span>
          <span className="hidden md:inline text-ink-muted">· 用算力换显存带宽，数学严格无损</span>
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
        {tab === "pipeline" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 225" className="w-full h-auto" role="img" aria-label="投机解码 Draft-Verify 并行验证与截断回滚流程图">
              {/* Step 1: Draft */}
              <rect x="16" y="14" width="688" height="72" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="36" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                ① Draft 快速起草 γ=4 个候选词（小模型权重小，访存极快）
              </text>
              {[
                { label: "Prompt h", fill: "var(--bg-surface)", stroke: "var(--border-strong)", text: "var(--ink-muted)" },
                { label: "y1: The", fill: "var(--bg-surface)", stroke: "var(--accent)", text: "var(--ink-primary)" },
                { label: "y2: cat", fill: "var(--bg-surface)", stroke: "var(--accent)", text: "var(--ink-primary)" },
                { label: "y3: swam", fill: "var(--bg-surface)", stroke: "var(--accent)", text: "var(--ink-primary)" },
                { label: "y4: fast", fill: "var(--bg-surface)", stroke: "var(--accent)", text: "var(--ink-primary)" },
              ].map((tok, i) => (
                <g key={tok.label}>
                  <rect x={32 + i * 132} y={48} width="114" height="28" rx="6" fill={tok.fill} stroke={tok.stroke} strokeWidth="1.2" />
                  <text x={89 + i * 132} y={66} textAnchor="middle" fill={tok.text} fontSize="11" fontFamily="monospace">
                    {tok.label}
                  </text>
                </g>
              ))}

              {/* Step 2: Target Parallel Verify */}
              <rect x="16" y="102" width="688" height="108" rx="12" fill="var(--bg-recessed)" stroke="var(--accent)" strokeOpacity="0.45" />
              <text x="32" y="124" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                ② Target 大模型 1 次前向并行打分，逐位验收并在首个拒绝处截断修正
              </text>
              {[
                { label: "h (KV)", status: "上下文", color: "var(--ink-muted)", border: "var(--border-hairline)" },
                { label: "y1: The", status: "✓ 接受", color: "#10b981", border: "#10b981" },
                { label: "y2: cat", status: "✓ 接受", color: "#10b981", border: "#10b981" },
                { label: "y3: sat*", status: "✗ 拒绝→修正", color: "#f59e0b", border: "#f59e0b" },
                { label: "y4: fast", status: "🗑 作废回滚", color: "#ef4444", border: "#ef4444" },
              ].map((tok, i) => (
                <g key={tok.label}>
                  <rect
                    x={32 + i * 132}
                    y={138}
                    width="114"
                    height="54"
                    rx="8"
                    fill="var(--bg-surface)"
                    stroke={tok.border}
                    strokeWidth="1.4"
                    strokeDasharray={i === 4 ? "4 3" : undefined}
                  />
                  <text x={89 + i * 132} y={160} textAnchor="middle" fill="var(--ink-primary)" fontSize="11" fontFamily="monospace" fontWeight="600">
                    {tok.label}
                  </text>
                  <text x={89 + i * 132} y={180} textAnchor="middle" fill={tok.color} fontSize="10" fontFamily="monospace">
                    {tok.status}
                  </text>
                </g>
              ))}
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">为什么能白赚吞吐？</strong>
              大模型 Decode 阶段卡在「每次搬运几十 GB 权重只算 1 个 Token」（Memory-bound）。把 4 个草稿拼成一次前向并行验证，搬运权重的时间几乎不变，却一次性产出 3 个有效词（`The cat sat`）！
            </div>
          </div>
        )}

        {tab === "rejection" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 225" className="w-full h-auto" role="img" aria-label="拒绝采样切蛋糕概率守恒图解">
              <rect x="16" y="14" width="688" height="196" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="600">
                每个词的最终产出概率 = 绿色重叠部分 min(p, q) + 琥珀色残差补齐 max(0, p - q) ≡ p(x)
              </text>

              {[
                { word: "sat", p: 0.50, q: 0.30 },
                { word: "slept", p: 0.25, q: 0.45 },
                { word: "ran", p: 0.15, q: 0.20 },
                { word: "jumped", p: 0.10, q: 0.05 },
              ].map((item, idx) => {
                const x = 68 + idx * 158;
                const scale = 220;
                const minH = Math.min(item.p, item.q) * scale;
                const pH = item.p * scale;
                const qH = item.q * scale;
                const baseY = 176;
                return (
                  <g key={item.word}>
                    {/* Draft q outline */}
                    <rect
                      x={x}
                      y={baseY - qH}
                      width="44"
                      height={qH}
                      rx="4"
                      fill="#ef4444"
                      fillOpacity="0.16"
                      stroke="#ef4444"
                      strokeDasharray="3 2"
                    />
                    {/* Green overlap min(p, q) */}
                    <rect
                      x={x}
                      y={baseY - minH}
                      width="44"
                      height={minH}
                      rx="4"
                      fill="#10b981"
                      fillOpacity="0.78"
                    />
                    {/* Amber residual max(0, p - q) */}
                    {item.p > item.q && (
                      <rect
                        x={x}
                        y={baseY - pH}
                        width="44"
                        height={pH - minH}
                        rx="3"
                        fill="#f59e0b"
                        fillOpacity="0.88"
                      />
                    )}
                    <text x={x + 22} y={baseY + 18} textAnchor="middle" fill="var(--ink-primary)" fontSize="11" fontFamily="monospace" fontWeight="600">
                      {item.word}
                    </text>
                    <text x={x + 56} y={baseY - pH + 10} fill="var(--ink-secondary)" fontSize="9.5" fontFamily="monospace">
                      p={item.p.toFixed(2)}
                    </text>
                    <text x={x + 56} y={baseY - pH + 24} fill="var(--ink-muted)" fontSize="9.5" fontFamily="monospace">
                      q={item.q.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Legend */}
              <rect x="34" y="48" width="12" height="12" rx="2" fill="#10b981" fillOpacity="0.78" />
              <text x="52" y="58" fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">
                路径一：直接接受 min(p, q)
              </text>
              <rect x="244" y="48" width="12" height="12" rx="2" fill="#f59e0b" fillOpacity="0.88" />
              <text x="262" y="58" fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">
                路径二：拒绝后残差重采样 max(0, p-q)
              </text>
              <rect x="506" y="48" width="12" height="12" rx="2" fill="#ef4444" fillOpacity="0.16" stroke="#ef4444" strokeDasharray="3 2" />
              <text x="524" y="58" fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">
                Draft 多猜溢出的拒绝概率
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">为什么必须「残差重采样」而不能直接按 p(x) 重抽？</strong>
              因为 `slept` 在路径一里已经被 Draft 过度猜中并收下了全部目标份额 `p(slept)=0.25`。如果拒绝后再按完整 `p(x)` 重抽，就会把 `slept` 多算一遍；只从欠账区 `max(0, p-q)`（即 `sat` 和 `jumped`）补抽，两条路径之和才严格等于 `p(x)`。
            </div>
          </div>
        )}

        {tab === "tree" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 225" className="w-full h-auto" role="img" aria-label="Tree Attention 候选树结构与自定义因果掩码矩阵">
              {/* Left: Candidate Tree */}
              <rect x="16" y="14" width="320" height="196" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                候选 Token 树（多条路径压成 1 个序列）
              </text>
              <line x1="176" y1="74" x2="110" y2="118" stroke="var(--border-strong)" strokeWidth="1.5" />
              <line x1="176" y1="74" x2="246" y2="118" stroke="var(--border-strong)" strokeWidth="1.5" />
              <line x1="110" y1="138" x2="72" y2="174" stroke="var(--border-strong)" strokeWidth="1.5" />
              <line x1="110" y1="138" x2="148" y2="174" stroke="var(--border-strong)" strokeWidth="1.5" />
              <line x1="246" y1="138" x2="246" y2="174" stroke="var(--border-strong)" strokeWidth="1.5" />

              {[
                { x: 176, y: 66, t: "0: Root", c: "var(--accent)" },
                { x: 110, y: 126, t: "1: A", c: "#10b981" },
                { x: 246, y: 126, t: "2: B", c: "#f59e0b" },
                { x: 72, y: 182, t: "3: A1", c: "#10b981" },
                { x: 148, y: 182, t: "4: A2", c: "#10b981" },
                { x: 246, y: 182, t: "5: B1", c: "#f59e0b" },
              ].map((n) => (
                <g key={n.t}>
                  <rect x={n.x - 30} y={n.y - 13} width="60" height="26" rx="13" fill="var(--bg-surface)" stroke={n.c} strokeWidth="1.4" />
                  <text x={n.x} y={n.y + 4} textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace" fontWeight="600">
                    {n.t}
                  </text>
                </g>
              ))}

              {/* Right: Tree Attention Mask Matrix */}
              <rect x="356" y="14" width="348" height="196" rx="12" fill="var(--bg-recessed)" stroke="var(--accent)" strokeOpacity="0.45" />
              <text x="372" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Tree Attention Mask（只看祖先，兄弟互不可见）
              </text>
              {(() => {
                const labels = ["R", "A", "B", "A1", "A2", "B1"];
                const mask = [
                  [1, 0, 0, 0, 0, 0],
                  [1, 1, 0, 0, 0, 0],
                  [1, 0, 1, 0, 0, 0],
                  [1, 1, 0, 1, 0, 0],
                  [1, 1, 0, 0, 1, 0],
                  [1, 0, 1, 0, 0, 1],
                ];
                return (
                  <g>
                    {labels.map((l, idx) => (
                      <g key={l}>
                        <text x={426 + idx * 36} y={58} textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                          {l}
                        </text>
                        <text x={392} y={78 + idx * 22} textAnchor="end" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                          {l}
                        </text>
                      </g>
                    ))}
                    {mask.map((row, r) =>
                      row.map((val, c) => (
                        <rect
                          key={`${r}-${c}`}
                          x={411 + c * 36}
                          y={64 + r * 22}
                          width="30"
                          height="18"
                          rx="3"
                          fill={val ? "#10b981" : "var(--bg-surface)"}
                          fillOpacity={val ? "0.75" : "0.65"}
                          stroke="var(--border-hairline)"
                        />
                      ))
                    )}
                  </g>
                );
              })()}
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">核心巧思：</strong>
              与其只猜 1 条链（猜错就全废），不如一次猜出整棵树，再把所有节点展平为 1 个序列送进大模型；通过自定义 Tree Mask 和共享位置编码（Position ID = 树深度），1 次前向就能同时验证多条分支！
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-recessed/40 px-4 py-2.5 text-[11px] font-mono text-ink-muted sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          数学保证：输出分布与 Target 原模型 100% 严格一致
        </span>
        <span className="inline-flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5 text-accent" />
          点击上方切换：流水线 / 概率守恒 / 树状验证
        </span>
      </div>
    </div>
  );
}
