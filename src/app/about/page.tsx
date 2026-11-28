import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Cpu, Layers, Network, Palette } from "lucide-react";
import { SpotlightCard } from "@/components/spotlight-card";

export const metadata: Metadata = {
  title: "关于与 Colophon",
  description: "个人 AI Infra 学习方向、工程方法论与本网站的设计系统说明。",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-12">
      <header className="max-w-2xl">
        <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
          About &amp; Engineering Ethos
        </div>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          关于这个站点与我
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-secondary">
          这是一个专门用于沉淀 <strong className="text-ink">AI Infrastructure</strong> 学习笔记、论文精读、内核实验与工程碎片思考的数字花园。我相信对系统软件最有效的学习方式，就是把“黑盒直觉”拆解成可计算的存储账单、可验证的代码片段和可交互的机制模型。
        </p>
      </header>

      {/* Focus Pillars */}
      <section className="grid gap-4 sm:grid-cols-3">
        <SpotlightCard>
          <div className="p-5 space-y-2">
            <Cpu className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-ink">算子与硬件架构</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              GPU 存储层次、Roofline 模型、Triton / CUTLASS 分块融合、Hopper TMA 异步流水线。
            </p>
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="p-5 space-y-2">
            <Layers className="h-4 w-4 text-telemetry" />
            <h2 className="text-sm font-semibold text-ink">推理引擎与调度</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Continuous Batching、PagedAttention、Prefix Caching、PD 分离与低比特量化。
            </p>
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="p-5 space-y-2">
            <Network className="h-4 w-4 text-ink" />
            <h2 className="text-sm font-semibold text-ink">分布式与集合通信</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              NCCL Ring / Tree 协议、3D 并行切分、MoE All-to-All 负载均衡与通信计算重叠。
            </p>
          </div>
        </SpotlightCard>
      </section>

      {/* Colophon */}
      <section className="rounded-2xl border border-hairline bg-surface p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold text-ink">
          <Palette className="h-4 w-4 text-accent" />
          Colophon · 本站工程与设计说明
        </div>
        <p className="text-sm leading-relaxed text-ink-secondary">
          本站视觉语言融合了 <strong className="text-ink">Warm Editorial Paper（浅色纸感社论）</strong> 与{" "}
          <strong className="text-ink">Precision Obsidian Engineering（深色精密工程）</strong> 双主题体系。所有颜色 Token 基于现代原生 CSS{" "}
          <code className="rounded bg-recessed px-1.5 py-0.5 font-mono text-xs text-accent">light-dark()</code> 与{" "}
          <code className="rounded bg-recessed px-1.5 py-0.5 font-mono text-xs text-accent">color-scheme</code> 构建，零闪烁切换。
        </p>

        <div className="grid gap-3 pt-2 sm:grid-cols-2 font-mono text-xs text-ink-secondary">
          <div className="rounded-xl border border-hairline bg-recessed/50 p-3.5">
            <div className="text-ink-muted">排版与字体</div>
            <div className="mt-1 text-ink">Instrument Serif · Inter · JetBrains Mono</div>
          </div>
          <div className="rounded-xl border border-hairline bg-recessed/50 p-3.5">
            <div className="text-ink-muted">内容管线</div>
            <div className="mt-1 text-ink">Local MDX · Shiki Dual Theme · KaTeX</div>
          </div>
        </div>

        <div className="pt-2">
          <Link
            href="/notes/flash-attention-tiling"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-accent hover:underline"
          >
            从第一篇笔记《FlashAttention 第一性原理》开始阅读 <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
