import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import { ArrowLeft, ArrowRight, Clock, Layers } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { getAllNotes, getNoteBySlug, slugifyHeading } from "@/lib/notes";
import { ScrollProgress } from "@/components/scroll-progress";
import { NoteRightRail } from "@/components/note-right-rail";
import { Sidenote } from "@/components/mdx/sidenote";
import { Callout } from "@/components/mdx/callout";
import { KVCacheCalculator } from "@/components/mdx/kv-cache-calculator";
import { AllReduceVisualizer } from "@/components/mdx/allreduce-visualizer";
import { FlashAttentionDiagram } from "@/components/mdx/flash-attention-diagram";
import { ParallelismTopologyDiagram } from "@/components/mdx/parallelism-topology-diagram";
import { QuantizationSpectrumDiagram } from "@/components/mdx/quantization-spectrum-diagram";
import { OutlierScalingDiagram } from "@/components/mdx/outlier-scaling-diagram";
import { SpeculativeDecodingDiagram } from "@/components/mdx/speculative-decoding-diagram";
import { VllmEngineDiagram } from "@/components/mdx/vllm-engine-diagram";
import { MdxImage } from "@/components/mdx/mdx-image";
import { getRelatedInterviewsForNote } from "@/lib/interview-links";

function getTextFromNode(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getTextFromNode).join("");
  if (node && typeof node === "object" && "props" in node) {
    const el = node as { props?: { children?: React.ReactNode } };
    return getTextFromNode(el.props?.children);
  }
  return "";
}

const mdxComponents = {
  Sidenote,
  Callout,
  KVCacheCalculator,
  AllReduceVisualizer,
  FlashAttentionDiagram,
  ParallelismTopologyDiagram,
  QuantizationSpectrumDiagram,
  OutlierScalingDiagram,
  SpeculativeDecodingDiagram,
  VllmEngineDiagram,
  img: MdxImage,
  h2: ({ children, ...props }: ComponentPropsWithoutRef<"h2">) => {
    const id = slugifyHeading(getTextFromNode(children));
    return (
      <h2 id={id} {...props}>
        {children}
      </h2>
    );
  },
  h3: ({ children, ...props }: ComponentPropsWithoutRef<"h3">) => {
    const id = slugifyHeading(getTextFromNode(children));
    return (
      <h3 id={id} {...props}>
        {children}
      </h3>
    );
  },
};

async function CompiledMdx({ source }: { source: string }) {
  return (
    <MDXRemote
      source={source}
      components={mdxComponents}
      options={{
        mdxOptions: {
          remarkPlugins: [remarkGfm, remarkMath],
          rehypePlugins: [
            rehypeKatex,
            [
              rehypePrettyCode,
              {
                theme: {
                  light: "github-light",
                  dark: "github-dark-dimmed",
                },
                keepBackground: true,
              },
            ],
          ],
        },
      }}
    />
  );
}

export async function generateStaticParams() {
  return getAllNotes().map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const note = getNoteBySlug(slug);
  if (!note) return { title: "Note Not Found" };
  return {
    title: note.title,
    description: note.summary,
  };
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const note = getNoteBySlug(slug);
  if (!note) notFound();

  const allNotes = getAllNotes();
  const idx = allNotes.findIndex((n) => n.slug === slug);
  const prevNote = idx > 0 ? allNotes[idx - 1] : null;
  const nextNote = idx >= 0 && idx < allNotes.length - 1 ? allNotes[idx + 1] : null;

  const relatedNotes = allNotes
    .filter((n) => n.topic === note.topic && n.slug !== note.slug)
    .slice(0, 4)
    .map((n) => ({
      slug: n.slug,
      title: n.title,
      readingTime: n.readingTime,
      date: n.date,
    }));

  const relatedInterviews = getRelatedInterviewsForNote(note.slug, note.topic, 4);

  return (
    <>
      <ScrollProgress />

      <article className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        {/* 3-Column Balanced Grid: Left TOC | Widened Center Article | Right Telemetry & Related */}
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[220px_minmax(0,1fr)_270px] xl:gap-10">
          {/* Sticky TOC (Left Column) */}
          <aside className="hidden xl:block">
            <div className="sticky top-24 space-y-3 border-l border-hairline pl-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                On This Page
              </div>
              <nav aria-label="文章目录" className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto pr-2">
                {note.headings.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`text-xs leading-snug text-ink-secondary hover:text-accent transition-colors ${
                      h.level === 3 ? "pl-3 text-[11px] text-ink-muted" : ""
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* Widened Center Reading Column */}
          <div className="mx-auto w-full max-w-[860px] min-w-0">
            <Link
              href="/notes"
              className="mb-7 inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回深度笔记库
            </Link>

            <header className="mb-10 border-b border-hairline pb-8">
              <div className="mb-4 flex flex-wrap items-center gap-2.5 font-mono text-xs">
                <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-accent">
                  <Layers className="h-3 w-3" />
                  {note.topic}
                </span>
                <span className="rounded-full border border-hairline bg-recessed px-2.5 py-0.5 text-ink-secondary">
                  {note.depth}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                  <Clock className="h-3 w-3" />
                  {note.date} · {note.readingTime}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl leading-[1.14] tracking-tight text-ink">
                {note.title}
              </h1>
              {note.subtitle && (
                <p className="mt-4 text-base sm:text-lg leading-relaxed text-ink-secondary">
                  {note.subtitle}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-hairline bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </header>

            <div className="prose-editorial">
              <CompiledMdx source={note.content} />
            </div>

            {relatedInterviews.items.length > 0 && (
              <section
                aria-label="关联面试真题"
                className="mt-12 rounded-2xl border border-hairline bg-surface p-5 xl:hidden space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                    关联面试真题 · 先思考再自测
                  </span>
                  <span className="rounded bg-recessed px-2 py-0.5 font-mono text-[11px] text-accent">
                    {relatedInterviews.items.length} 题
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {relatedInterviews.items.map((item) => (
                    <Link
                      key={item.id}
                      href={`/interview?q=${encodeURIComponent(item.id)}`}
                      className="group rounded-xl border border-hairline bg-recessed/40 p-3 transition-colors hover:border-accent/50"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="font-semibold text-accent">{item.id}</span>
                        <span className="text-ink-muted truncate">
                          {item.companies.slice(0, 2).join(" · ")}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-medium text-ink group-hover:text-accent transition-colors line-clamp-2">
                        {item.title}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Prev / Next Navigation */}
            <nav
              aria-label="上下篇导航"
              className="mt-16 grid gap-4 border-t border-hairline pt-8 sm:grid-cols-2"
            >
              {prevNote ? (
                <Link
                  href={`/notes/${prevNote.slug}`}
                  className="group rounded-2xl border border-hairline bg-surface p-4 transition-colors hover:border-hairline-strong"
                >
                  <div className="flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                    <ArrowLeft className="h-3 w-3" /> 上一篇
                  </div>
                  <div className="mt-1 text-sm font-medium text-ink group-hover:text-accent transition-colors">
                    {prevNote.title}
                  </div>
                </Link>
              ) : (
                <div />
              )}

              {nextNote && (
                <Link
                  href={`/notes/${nextNote.slug}`}
                  className="group rounded-2xl border border-hairline bg-surface p-4 text-right transition-colors hover:border-hairline-strong"
                >
                  <div className="flex items-center justify-end gap-1 font-mono text-[11px] text-ink-muted">
                    下一篇 <ArrowRight className="h-3 w-3" />
                  </div>
                  <div className="mt-1 text-sm font-medium text-ink group-hover:text-accent transition-colors">
                    {nextNote.title}
                  </div>
                </Link>
              )}
            </nav>
          </div>

          {/* Right Telemetry, Tags & Related Notes Rail */}
          <NoteRightRail
            topic={note.topic}
            tags={note.tags}
            readingTime={note.readingTime}
            date={note.date}
            headingCount={note.headings.length}
            relatedNotes={relatedNotes}
            relatedInterviews={relatedInterviews.items}
          />
        </div>
      </article>
    </>
  );
}
