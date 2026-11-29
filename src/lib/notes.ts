import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type NoteTopic =
  | "Speculative Decoding"
  | "Inference Engine"
  | "Distributed Systems"
  | "Quantization"
  | "Kernel & CUDA";

export type NoteDepth = "Deep Dive" | "Kernel" | "Architecture";
export type NoteTier = "flagship" | "deep-dive" | "quick-note";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface NoteMeta {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  topic: NoteTopic;
  tags: string[];
  depth: NoteDepth;
  readingTime: string;
  featured: boolean;
  keyFormula: string;
  coverImage?: string;
  summary: string;
  tier: NoteTier;
  headings: TocHeading[];
}

function resolveNoteTier(data: Record<string, unknown>, content: string): NoteTier {
  if (
    data.tier === "flagship" ||
    data.tier === "deep-dive" ||
    data.tier === "quick-note"
  ) {
    return data.tier;
  }
  const hasInteractiveDiagram =
    /<KVCacheCalculator|<AllReduceVisualizer|<FlashAttentionDiagram|<ParallelismTopologyDiagram|<QuantizationSpectrumDiagram|<OutlierScalingDiagram|<SpeculativeDecodingDiagram|<VllmEngineDiagram/.test(
      content
    );
  const hasVisual = hasInteractiveDiagram || /!\[|<MdxImage/.test(content);
  if (
    Boolean(data.featured) ||
    hasInteractiveDiagram ||
    (content.length >= 9000 && hasVisual)
  ) {
    return "flagship";
  }
  if (content.length < 3600 && !hasVisual) {
    return "quick-note";
  }
  return "deep-dive";
}

export interface NoteEntry extends NoteMeta {
  content: string;
}

const NOTES_DIR = path.join(process.cwd(), "content", "notes");

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[^\w\u4e00-\u9fa5\s-]/g, "")
    .replace(/\s+/g, "-");
}

function extractHeadings(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: TocHeading[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const rawText = match[2].replace(/\s+#*$/, "").trim();
      headings.push({
        id: slugifyHeading(rawText),
        text: rawText.replace(/`([^`]+)`/g, "$1").replace(/\$([^$]+)\$/g, "$1"),
        level,
      });
    }
  }
  return headings;
}

export function getAllNotes(): NoteMeta[] {
  if (!fs.existsSync(NOTES_DIR)) return [];
  const files = fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith(".mdx"));

  const notes = files.map((fileName) => {
    const slug = fileName.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(NOTES_DIR, fileName), "utf8");
    const { data, content } = matter(raw);

    return {
      slug,
      title: String(data.title ?? slug),
      subtitle: String(data.subtitle ?? ""),
      date: String(data.date ?? ""),
      topic: (data.topic as NoteTopic) ?? "Inference Engine",
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      depth: (data.depth as NoteDepth) ?? "Deep Dive",
      readingTime: String(data.readingTime ?? "10 min"),
      featured: Boolean(data.featured),
      keyFormula: String(data.keyFormula ?? ""),
      coverImage: data.coverImage ? String(data.coverImage) : undefined,
      summary: String(data.summary ?? ""),
      tier: resolveNoteTier(data, content),
      headings: extractHeadings(content),
    } satisfies NoteMeta;
  });

  return notes.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getNoteBySlug(slug: string): NoteEntry | null {
  const filePath = path.join(NOTES_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  return {
    slug,
    title: String(data.title ?? slug),
    subtitle: String(data.subtitle ?? ""),
    date: String(data.date ?? ""),
    topic: (data.topic as NoteTopic) ?? "Inference Engine",
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    depth: (data.depth as NoteDepth) ?? "Deep Dive",
    readingTime: String(data.readingTime ?? "10 min"),
    featured: Boolean(data.featured),
    keyFormula: String(data.keyFormula ?? ""),
    coverImage: data.coverImage ? String(data.coverImage) : undefined,
    summary: String(data.summary ?? ""),
    tier: resolveNoteTier(data, content),
    headings: extractHeadings(content),
    content,
  };
}

export function getAllTopics(): NoteTopic[] {
  const notes = getAllNotes();
  return Array.from(new Set(notes.map((n) => n.topic)));
}
