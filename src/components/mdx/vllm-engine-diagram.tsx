"use client";

import { useState } from "react";
import { Cpu, Database, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";

export type VllmTab = "batching" | "paged" | "prefix" | "chunked";

interface VllmEngineDiagramProps {
  defaultTab?: VllmTab;
}

const TABS: Array<{ id: VllmTab; label: string }> = [
  { id: "batching", label: "Continuous Batching" },
  { id: "paged", label: "PagedAttention 块表" },
  { id: "prefix", label: "Prefix 链式 Hash" },
  { id: "chunked", label: "Chunked Prefill & Graph" },
];

export function VllmEngineDiagram({
  defaultTab = "batching",
}: VllmEngineDiagramProps) {
  const [tab, setTab] = useState<VllmTab>(defaultTab);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs not-prose">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-recessed/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Workflow className="h-4 w-4 text-accent" />
          <span className="font-semibold text-ink">vLLM 推理引擎核心机制图解</span>
          <span className="hidden md:inline text-ink-muted">· 调度、显存分页与前缀复用</span>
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
        {tab === "batching" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="Static Batching 气泡浪费与 Continuous Batching 动态插队对比图">
              {/* Static */}
              <rect x="16" y="14" width="330" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="32" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Static Batching（木桶效应，大量空转气泡）
              </text>
              {[
                { name: "Req A", len: 2, y: 58 },
                { name: "Req B", len: 5, y: 98 },
                { name: "Req C", len: 3, y: 138 },
              ].map((r) => (
                <g key={r.name}>
                  <text x="32" y={r.y + 18} fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">{r.name}</text>
                  {[0, 1, 2, 3, 4].map((step) => (
                    <rect
                      key={step}
                      x={80 + step * 48}
                      y={r.y}
                      width="42"
                      height="26"
                      rx="5"
                      fill={step < r.len ? "var(--accent)" : "#ef4444"}
                      fillOpacity={step < r.len ? "0.72" : "0.14"}
                      stroke={step < r.len ? "var(--accent)" : "#ef4444"}
                      strokeDasharray={step < r.len ? undefined : "3 2"}
                    />
                  ))}
                </g>
              ))}
              <text x="32" y="188" fill="#ef4444" fontSize="10.5" fontFamily="monospace">
                Req A 第 2 步结束，但必须干等最长的 Req B 跑完！
              </text>

              {/* Continuous */}
              <rect x="372" y="14" width="332" height="190" rx="12" fill="var(--bg-recessed)" stroke="#10b981" strokeOpacity="0.5" />
              <text x="388" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Continuous Batching（Iteration-level 动态调度）
              </text>
              {[
                { name: "Lane 1", cells: ["A", "A", "D", "D", "D"], y: 58 },
                { name: "Lane 2", cells: ["B", "B", "B", "B", "B"], y: 98 },
                { name: "Lane 3", cells: ["C", "C", "C", "E", "E"], y: 138 },
              ].map((lane) => (
                <g key={lane.name}>
                  <text x="388" y={lane.y + 18} fill="var(--ink-secondary)" fontSize="10" fontFamily="monospace">{lane.name}</text>
                  {lane.cells.map((c, step) => {
                    const isNew = c === "D" || c === "E";
                    return (
                      <g key={step}>
                        <rect
                          x={442 + step * 48}
                          y={lane.y}
                          width="42"
                          height="26"
                          rx="5"
                          fill={isNew ? "#10b981" : "var(--accent)"}
                          fillOpacity="0.75"
                        />
                        <text x={463 + step * 48} y={lane.y + 17} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                          {c}
                        </text>
                      </g>
                    );
                  })}
                </g>
              ))}
              <text x="388" y="188" fill="#10b981" fontSize="10.5" fontFamily="monospace">
                任意请求一吐出 EOS，下个 Step 立刻塞入新请求 D / E！
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">核心直觉：</strong>
              不再以「整批请求结束」为调度单位，而是以「单个 Token Step」为粒度：每步结束后踢掉已完成序列、塞入等待队列里的新序列，吞吐直接翻数倍。
            </div>
          </div>
        )}

        {tab === "paged" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="PagedAttention 虚拟逻辑块通过 Block Table 映射到离散物理显存块">
              {/* Logical */}
              <rect x="16" y="14" width="210" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-hairline)" />
              <text x="30" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                逻辑 KV Blocks（连续视角）
              </text>
              <text x="30" y="64" fill="var(--accent)" fontSize="10.5" fontFamily="monospace" fontWeight="600">Seq A（共享前缀）</text>
              <rect x="30" y="72" width="84" height="28" rx="6" fill="#10b981" fillOpacity="0.22" stroke="#10b981" />
              <text x="72" y="90" textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace">L0: System</text>
              <rect x="122" y="72" width="84" height="28" rx="6" fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent)" />
              <text x="164" y="90" textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace">L1: User A</text>

              <text x="30" y="132" fill="#f59e0b" fontSize="10.5" fontFamily="monospace" fontWeight="600">Seq B（共享前缀）</text>
              <rect x="30" y="140" width="84" height="28" rx="6" fill="#10b981" fillOpacity="0.22" stroke="#10b981" />
              <text x="72" y="158" textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace">L0: System</text>
              <rect x="122" y="140" width="84" height="28" rx="6" fill="#f59e0b" fillOpacity="0.22" stroke="#f59e0b" />
              <text x="164" y="158" textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace">L1: User B</text>

              {/* Block Table */}
              <rect x="254" y="34" width="166" height="150" rx="12" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="1.3" />
              <text x="337" y="58" textAnchor="middle" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="700">
                Block Table (页表)
              </text>
              <text x="272" y="88" fill="var(--ink-secondary)" fontSize="10.5" fontFamily="monospace">A[0] → P1 (ref=2)</text>
              <text x="272" y="110" fill="var(--ink-secondary)" fontSize="10.5" fontFamily="monospace">A[1] → P4 (ref=1)</text>
              <text x="272" y="142" fill="var(--ink-secondary)" fontSize="10.5" fontFamily="monospace">B[0] → P1 (ref=2)</text>
              <text x="272" y="164" fill="var(--ink-secondary)" fontSize="10.5" fontFamily="monospace">B[1] → P2 (ref=1)</text>

              {/* Physical HBM */}
              <rect x="448" y="14" width="256" height="190" rx="12" fill="var(--bg-recessed)" stroke="var(--border-strong)" />
              <text x="464" y="38" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                物理 GPU 显存块池（按需离散分配）
              </text>
              {[
                { id: "P0", state: "空闲", fill: "var(--bg-surface)", stroke: "var(--border-hairline)" },
                { id: "P1", state: "共享 Sys", fill: "#10b981", stroke: "#10b981" },
                { id: "P2", state: "B[1]", fill: "#f59e0b", stroke: "#f59e0b" },
                { id: "P3", state: "空闲", fill: "var(--bg-surface)", stroke: "var(--border-hairline)" },
                { id: "P4", state: "A[1]", fill: "var(--accent)", stroke: "var(--accent)" },
                { id: "P5", state: "空闲", fill: "var(--bg-surface)", stroke: "var(--border-hairline)" },
              ].map((blk, i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                const active = blk.state !== "空闲";
                return (
                  <g key={blk.id}>
                    <rect
                      x={466 + col * 78}
                      y={58 + row * 64}
                      width="68"
                      height="50"
                      rx="8"
                      fill={blk.fill}
                      fillOpacity={active ? "0.22" : "1"}
                      stroke={blk.stroke}
                      strokeWidth="1.2"
                    />
                    <text x={500 + col * 78} y={79 + row * 64} textAnchor="middle" fill="var(--ink-primary)" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                      {blk.id}
                    </text>
                    <text x={500 + col * 78} y={96 + row * 64} textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5" fontFamily="monospace">
                      {blk.state}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">类比操作系统虚拟内存：</strong>
              不再按 `max_model_len` 预先圈占一整块连续显存，而是每满 16 个 Token 才申请一个物理 Block，既把显存碎片压到 &lt;4%，又通过引用计数天然支持多请求零拷贝共享 System Prompt。
            </div>
          </div>
        )}

        {tab === "prefix" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="Prefix Cache 链式 Hash 防止跨前缀误命中图解">
              <rect x="16" y="14" width="688" height="90" rx="12" fill="var(--bg-recessed)" stroke="#10b981" strokeOpacity="0.45" />
              <text x="32" y="36" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Prompt A：链式 Hash 把「历史前缀指纹」编码进当前 Block Key
              </text>
              <rect x="32" y="50" width="190" height="38" rx="8" fill="var(--bg-surface)" stroke="var(--accent)" />
              <text x="127" y="67" textAnchor="middle" fill="var(--ink-primary)" fontSize="10.5" fontFamily="monospace">A0: [I, like, cats, .]</text>
              <text x="127" y="81" textAnchor="middle" fill="var(--accent)" fontSize="9.5" fontFamily="monospace">H0 = hash(A0)</text>

              <text x="242" y="73" textAnchor="middle" fill="#10b981" fontSize="16">→</text>

              <rect x="262" y="50" width="248" height="38" rx="8" fill="var(--bg-surface)" stroke="#10b981" />
              <text x="386" y="67" textAnchor="middle" fill="var(--ink-primary)" fontSize="10.5" fontFamily="monospace">A1: [I, dislike, dogs, .]</text>
              <text x="386" y="81" textAnchor="middle" fill="#10b981" fontSize="9.5" fontFamily="monospace">H1 = hash(H0 || A1)  ✓ 绑定前缀</text>

              <rect x="530" y="50" width="156" height="38" rx="8" fill="#10b981" fillOpacity="0.16" stroke="#10b981" />
              <text x="608" y="73" textAnchor="middle" fill="#10b981" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                KV 依赖 A0+RoPE
              </text>

              <rect x="16" y="118" width="688" height="90" rx="12" fill="var(--bg-recessed)" stroke="#f59e0b" strokeOpacity="0.5" />
              <text x="32" y="140" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Prompt B：Token 文本和 A1 一模一样，但前面没有 A0（空前缀）
              </text>
              <rect x="32" y="154" width="248" height="38" rx="8" fill="var(--bg-surface)" stroke="#f59e0b" />
              <text x="156" y="171" textAnchor="middle" fill="var(--ink-primary)" fontSize="10.5" fontFamily="monospace">B0: [I, dislike, dogs, .]</text>
              <text x="156" y="185" textAnchor="middle" fill="#f59e0b" fontSize="9.5" fontFamily="monospace">HB0 = hash(NONE || B0)</text>

              <text x="310" y="177" fill="var(--ink-primary)" fontSize="12" fontFamily="monospace" fontWeight="700">
                HB0 ≠ H1  →  拒绝误复用，重新计算正确 KV！
              </text>
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">为什么不能只对当前 Block 做 Hash？</strong>
              因为自回归 Attention + RoPE 决定了同一个词块在不同历史前缀、不同位置下的 K/V 完全不同。链式 Hash（像区块链一样把前一块 Hash 拼进下一块）保证了「只有完整前缀 100% 相同才命中缓存」。
            </div>
          </div>
        )}

        {tab === "chunked" && (
          <div className="space-y-4">
            <svg viewBox="0 0 720 220" className="w-full h-auto" role="img" aria-label="Chunked Prefill 打散长提示词消除 Decode 卡顿与 CUDA Graph 加速示意图">
              <rect x="16" y="14" width="688" height="86" rx="12" fill="var(--bg-recessed)" stroke="#ef4444" strokeOpacity="0.45" />
              <text x="32" y="36" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                传统 Prefill 抢占：长 Prompt（4096 tokens）霸占 GPU，正在输出的 Decode 集体卡顿
              </text>
              <rect x="32" y="50" width="380" height="34" rx="6" fill="#ef4444" fillOpacity="0.25" stroke="#ef4444" />
              <text x="222" y="71" textAnchor="middle" fill="#ef4444" fontSize="11" fontFamily="monospace" fontWeight="700">
                Long Prefill (4096 tokens · Compute-bound 独占)
              </text>
              <rect x="420" y="50" width="90" height="34" rx="6" fill="var(--accent)" fillOpacity="0.25" stroke="var(--accent)" />
              <text x="465" y="71" textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace">Decode 卡顿!</text>
              <rect x="518" y="50" width="166" height="34" rx="6" fill="var(--bg-surface)" stroke="var(--border-hairline)" />
              <text x="601" y="71" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">ITL / TPOT 尖峰飙升</text>

              <rect x="16" y="116" width="688" height="92" rx="12" fill="var(--bg-recessed)" stroke="#10b981" strokeOpacity="0.5" />
              <text x="32" y="138" fill="var(--ink-primary)" fontSize="11.5" fontFamily="monospace" fontWeight="600">
                Chunked Prefill 交错调度 + CUDA Graph（Prefill 切块 + Decode 搭便车）
              </text>
              {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                  <rect x={32 + i * 166} y={152} width="106" height="38" rx="6" fill="#10b981" fillOpacity="0.22" stroke="#10b981" />
                  <text x={85 + i * 166} y={175} textAnchor="middle" fill="var(--ink-primary)" fontSize="10" fontFamily="monospace" fontWeight="600">
                    Prefill 块 {i + 1}
                  </text>
                  <rect x={142 + i * 166} y={152} width="46" height="38" rx="6" fill="var(--accent)" fillOpacity="0.82" />
                  <text x={165 + i * 166} y={175} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                    Dec
                  </text>
                </g>
              ))}
            </svg>
            <div className="rounded-xl border border-hairline bg-recessed/50 px-4 py-2.5 text-xs leading-relaxed text-ink-secondary">
              <strong className="text-ink">一举两得的工程红利：</strong>
              把长 Prefill 切成小块并与访存受限的 Decode 拼进同一个 Forward，不仅消除打字机卡顿（稳住 TPOT），还用 Decode 顺手吃满 Prefill 的 GEMM 算力；纯 Decode 阶段再叠加上 **CUDA Graph** 静态重放，直接消灭 Python/CPU 发射 Kernel 的开销。
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-recessed/40 px-4 py-2.5 text-[11px] font-mono text-ink-muted sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5 text-accent" />
          vLLM 四大核心：连续批处理 / 分页显存 / 前缀缓存 / 分块预填充
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="h-3.5 w-3.5 text-accent" />
          点击上方标签自由切换查看
        </span>
      </div>
    </div>
  );
}
