import type { Metadata } from "next";
import { ThoughtsStream } from "@/components/thoughts-stream";
import { THOUGHTS } from "../../../content/thoughts";

export const metadata: Metadata = {
  title: "思考流",
  description: "记录在看论文、写 Triton Kernel 与调优分布式推理时的工程灵感与直觉碎片。",
};

export default function ThoughtsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <div className="font-mono text-[11px] uppercase tracking-wider text-telemetry">
          Micro-Thoughts &amp; Lab Log
        </div>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          思考流
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary">
          并非每段洞察都需要写成万字长文。这里是写代码、看 Nsight Profile 或重读经典论文时记录下的短平快思考卡片。
        </p>
      </header>

      <ThoughtsStream thoughts={THOUGHTS} />
    </div>
  );
}
