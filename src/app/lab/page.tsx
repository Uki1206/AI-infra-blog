import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Cpu, Network } from "lucide-react";
import { KVCacheCalculator } from "@/components/mdx/kv-cache-calculator";
import { AllReduceVisualizer } from "@/components/mdx/allreduce-visualizer";

export const metadata: Metadata = {
  title: "交互实验室",
  description: "AI Infra 交互式系统实验台：KV Cache 显存计算器与 4-GPU Ring-AllReduce 通信模拟器。",
};

export default function LabPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <header className="mb-12 max-w-2xl">
        <div className="font-mono text-[11px] uppercase tracking-wider text-telemetry">
          Explorable Explanations
        </div>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          AI Infra 交互实验室
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          受到 Bartosz Ciechanowski 与 Distill.pub 的启发，这里将推理显存账单与分布式环状通信协议做成可实时操控的工程小工具，帮助快速建立系统量级感。
        </p>
      </header>

      <div className="space-y-14">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-ink">
              <Cpu className="h-4 w-4 text-accent" />
              01 / LLM 推理显存与 KV Cache 预算推演
            </div>
            <Link
              href="/notes/kv-cache-paged-attention"
              className="inline-flex items-center gap-1 font-mono text-xs text-ink-secondary hover:text-accent transition-colors"
            >
              阅读对应笔记 <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <KVCacheCalculator />
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-ink">
              <Network className="h-4 w-4 text-telemetry" />
              02 / Ring-AllReduce 两阶段环状通信模拟
            </div>
            <Link
              href="/notes/nccl-ring-allreduce"
              className="inline-flex items-center gap-1 font-mono text-xs text-ink-secondary hover:text-accent transition-colors"
            >
              阅读对应笔记 <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <AllReduceVisualizer />
        </section>
      </div>
    </div>
  );
}
