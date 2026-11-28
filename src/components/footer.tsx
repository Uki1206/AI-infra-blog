import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-hairline bg-page">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-ink">
            <span>INFRA.LOG</span>
            <span className="text-ink-muted">/</span>
            <span className="text-ink-secondary font-normal">AI Infrastructure Notes &amp; Lab</span>
          </div>
          <p className="text-xs text-ink-muted">
            Built with Next.js, Tailwind CSS v4, MDX, Shiki, KaTeX &amp; Motion. Dual theme via CSS{" "}
            <code className="font-mono text-[11px] text-ink-secondary">light-dark()</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-ink-secondary">
          <Link href="/notes" className="hover:text-ink transition-colors">
            深度笔记
          </Link>
          <Link href="/thoughts" className="hover:text-ink transition-colors">
            思考流
          </Link>
          <Link href="/lab" className="hover:text-ink transition-colors">
            交互实验室
          </Link>
          <Link href="/about" className="hover:text-ink transition-colors">
            关于 &amp; Colophon
          </Link>
          <span className="hidden sm:inline font-mono text-[11px] text-ink-muted">
            按 <kbd className="rounded border border-hairline bg-recessed px-1.5 py-0.5">⌘K</kbd> 快速搜索
          </span>
        </div>
      </div>
    </footer>
  );
}
