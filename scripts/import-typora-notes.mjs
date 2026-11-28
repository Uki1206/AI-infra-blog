import fs from "node:fs";
import path from "node:path";

const TYPORA_ROOT = "E:\\Typora\\MyNote\\AI infra";
const PROJECT_ROOT = path.resolve(process.cwd());
const NOTES_OUT_DIR = path.join(PROJECT_ROOT, "content", "notes");
const IMAGES_OUT_DIR = path.join(PROJECT_ROOT, "public", "images", "notes");

const SLUG_MAP = new Map([
  ["7.DFlash.md", "dflash"],
  ["8.DSpark.md", "dspark"],
  ["1.投机解码全局理解.md", "speculative-decoding-overview"],
  ["2.数学证明.md", "speculative-decoding-math"],
  ["3.Medusa和Tree Attention.md", "medusa-tree-attention"],
  ["4.EAGLE.md", "eagle"],
  ["5.P-EAGLE.md", "p-eagle"],
  ["1.PagedAttention.md", "vllm-paged-attention"],
  ["2.Continuous Batching.md", "vllm-continuous-batching"],
  ["3.Prefix Cache.md", "vllm-prefix-cache"],
  ["4.Chunked Prefill.md", "vllm-chunked-prefill"],
  ["5.Attention 后端与 CUDA Graph 优化.md", "vllm-attention-cuda-graph"],
  ["1.五大并行策略全景.md", "five-parallelism-strategies"],
  ["00.模型量化相关知识点.md", "quantization-fundamentals"],
  ["01.各种量化分类.md", "quantization-taxonomy"],
  ["02.为什么激活比权重难量化.md", "activation-vs-weight-quantization"],
  ["03.SmoothQuant和AWQ的等价缩放对比.md", "smoothquant-vs-awq"],
  ["04介绍KV Cache量化.md", "kv-cache-quantization"],
]);

const TOPIC_META = [
  { match: "投机解码", topic: "Speculative Decoding", depth: "Architecture", tags: ["Speculative Decoding", "LLM Inference"] },
  { match: "vllm", topic: "Inference Engine", depth: "Architecture", tags: ["vLLM", "Inference Engine"] },
  { match: "分布式训练", topic: "Distributed Systems", depth: "Architecture", tags: ["Distributed Training", "Parallelism"] },
  { match: "量化", topic: "Quantization", depth: "Deep Dive", tags: ["Quantization", "Model Compression"] },
];

function walkMarkdownFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      const stat = fs.statSync(fullPath);
      if (stat.size > 0) {
        results.push({ fullPath, fileName: entry.name, mtime: stat.mtime });
      }
    }
  }
  return results;
}

function getSlug(fullPath, fileName) {
  if (SLUG_MAP.has(fileName)) return SLUG_MAP.get(fileName);
  const rel = path.relative(TYPORA_ROOT, fullPath).replace(/\.md$/i, "");
  const ascii = rel
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .trim()
    .replace(/[\s_]+/g, "-");
  if (ascii && /^[a-z0-9-]+$/.test(ascii)) return ascii;
  // Deterministic fallback hash for purely non-ASCII names
  let hash = 0;
  for (let i = 0; i < rel.length; i++) {
    hash = (hash * 31 + rel.charCodeAt(i)) >>> 0;
  }
  return `note-${hash.toString(36)}`;
}

function detectMeta(fullPath, fileName) {
  const rel = path.relative(TYPORA_ROOT, fullPath);
  for (const item of TOPIC_META) {
    if (rel.includes(item.match)) {
      const extraTags = [...item.tags];
      if (fileName.includes("DFlash")) extraTags.unshift("DFlash", "Block Diffusion", "ICML 2026");
      if (fileName.includes("DSpark")) extraTags.unshift("DSpark", "Semi-Autoregressive", "Confidence Scheduling");
      if (fileName.includes("EAGLE")) extraTags.unshift("EAGLE");
      if (fileName.includes("PagedAttention")) extraTags.unshift("PagedAttention", "KV Cache");
      if (fileName.includes("CUDA")) extraTags.unshift("CUDA Graph", "FlashAttention");
      return { topic: item.topic, depth: item.depth, tags: Array.from(new Set(extraTags)).slice(0, 5) };
    }
  }
  return { topic: "Inference Engine", depth: "Deep Dive", tags: ["AI Infra"] };
}

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sanitizeMdxProse(line) {
  // First fix CommonMark bold wrapping CJK punctuation (even when inline $...$ math sits inside),
  // skipping only inline code spans `...`
  const withBold = line
    .split(/(`[^`]*`)/g)
    .map((part, idx) =>
      idx % 2 === 1
        ? part
        : part.replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, (m, inner) =>
            !/^\s|\s$/.test(inner) && /[“”‘’（）《》【】]/.test(inner)
              ? `<strong>${inner}</strong>`
              : m
          )
    )
    .join("");

  // Then split by inline code `...` and math $...$ so prose-only escapes don't touch inside them
  const parts = withBold.split(/(`[^`]*`|\$\$[^$]*\$\$|\$[^$\n]+\$)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // inside code or math
      let out = part;
      // Convert CommonMark <https://...> autolinks to standard Markdown links for MDX safety
      out = out.replace(/<(https?:\/\/[^\s>]+)>/g, "[$1]($1)");
      // Normalize <br> to self-closing <br />
      out = out.replace(/<br\s*\/?>/gi, "<br />");
      // Escape stray < followed by digit, space, =, or -
      out = out.replace(/<(?=\d|\s|=|-)/g, "&lt;");
      // Escape uppercase placeholders like <EOS>, <MASK>, <UNK>
      out = out.replace(/<([A-Z][A-Z0-9_-]{1,16})>/g, "&lt;$1&gt;");
      // Escape curly braces in prose outside JSX/HTML tags
      out = out.replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
      return out;
    })
    .join("");
}

function transformContent(rawContent, imagesCopied) {
  let content = rawContent.replace(/\r\n/g, "\n").replace(/\u200b/g, "");
  let title = "";
  let firstImage = "";

  // Extract leading H1 if present
  const lines = content.split("\n");
  if (lines[0] && /^#\s+(.+)$/.test(lines[0].trim())) {
    title = lines[0].trim().replace(/^#\s+/, "").trim();
    lines.shift();
    while (lines.length > 0 && lines[0].trim() === "") {
      lines.shift();
    }
  }

  // Rewrite HTML <img ...> tags & markdown images pointing to local paths
  const rewriteImages = (text) => {
    let updated = text.replace(
      /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi,
      (full, srcPath) => {
        const altMatch = /alt=["']([^"']*)["']/i.exec(full);
        const alt = (altMatch?.[1] || "architecture diagram").replace(/[\[\]]/g, "");
        const resolved = copyLocalImage(srcPath, imagesCopied);
        if (resolved && !firstImage) firstImage = resolved;
        return resolved ? `![${alt}](${resolved})` : "";
      }
    );

    updated = updated.replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      (full, alt, srcPath) => {
        if (/^https?:\/\//i.test(srcPath) || srcPath.startsWith("/images/")) {
          if (!firstImage) firstImage = srcPath;
          return full;
        }
        const resolved = copyLocalImage(srcPath, imagesCopied);
        if (resolved && !firstImage) firstImage = resolved;
        return resolved ? `![${alt || "diagram"}](${resolved})` : full;
      }
    );
    return updated;
  };

  const rewrittenLines = rewriteImages(lines.join("\n")).split("\n");

  // Sanitize outside fenced code blocks and $$...$$ display math blocks
  const sanitized = [];
  let inCodeFence = false;
  let inMathBlock = false;

  for (const line of rewrittenLines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inCodeFence = !inCodeFence;
      sanitized.push(line);
      continue;
    }
    if (!inCodeFence && trimmed === "$$") {
      inMathBlock = !inMathBlock;
      sanitized.push(line);
      continue;
    }
    if (!inCodeFence && !inMathBlock && trimmed.startsWith("$$") && trimmed.endsWith("$$") && trimmed.length > 4) {
      sanitized.push(line);
      continue;
    }
    if (inCodeFence || inMathBlock) {
      sanitized.push(line);
      continue;
    }
    sanitized.push(sanitizeMdxProse(line));
  }

  const body = sanitized.join("\n").trim();

  // Build clean summary from first substantive prose paragraph
  const plainLines = body
    .split("\n")
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !l.startsWith("#") &&
        !l.startsWith("![") &&
        !l.startsWith("$$") &&
        !l.startsWith("---") &&
        !l.startsWith("|") &&
        !l.startsWith("```")
    );
  const rawSummary = (plainLines[0] || "")
    .replace(/^>\s*/, "")
    .replace(/<\/?strong>/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\$([^$]+)\$/g, (_, m) =>
      m
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\gamma/g, "γ")
        .replace(/\\tau/g, "τ")
        .replace(/\\approx/g, "≈")
        .replace(/\\rightarrow/g, "→")
        .replace(/\\/g, "")
        .trim()
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();
  const summary = rawSummary.length > 140 ? `${rawSummary.slice(0, 137)}...` : rawSummary;

  const charCount = body.replace(/\s+/g, "").length;
  const minutes = Math.max(4, Math.ceil(charCount / 420));

  return {
    title,
    body,
    summary,
    readingTime: `${minutes} min`,
    firstImage,
  };
}

function copyLocalImage(srcPath, imagesCopied) {
  const cleanSrc = srcPath.trim().replace(/^file:\/+/i, "");
  if (!fs.existsSync(cleanSrc)) {
    return null;
  }
  const baseName = path.basename(cleanSrc);
  const destPath = path.join(IMAGES_OUT_DIR, baseName);
  fs.copyFileSync(cleanSrc, destPath);
  imagesCopied.add(baseName);
  return `/images/notes/${baseName}`;
}

function main() {
  if (!fs.existsSync(TYPORA_ROOT)) {
    console.error(`Typora source directory not found: ${TYPORA_ROOT}`);
    process.exit(1);
  }

  fs.mkdirSync(NOTES_OUT_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_OUT_DIR, { recursive: true });

  const files = walkMarkdownFiles(TYPORA_ROOT);
  const imagesCopied = new Set();
  const importedSlugs = [];

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath, "utf8");
    const slug = getSlug(file.fullPath, file.fileName);
    const meta = detectMeta(file.fullPath, file.fileName);
    const parsed = transformContent(raw, imagesCopied);
    const title = parsed.title || file.fileName.replace(/\.md$/i, "");
    const featured = slug === "dflash" || slug === "dspark";

    const frontmatter = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `subtitle: ${JSON.stringify(parsed.summary)}`,
      `date: ${JSON.stringify(formatDate(file.mtime))}`,
      `topic: ${JSON.stringify(meta.topic)}`,
      `tags: ${JSON.stringify(meta.tags)}`,
      `depth: ${JSON.stringify(meta.depth)}`,
      `readingTime: ${JSON.stringify(parsed.readingTime)}`,
      `featured: ${featured}`,
      ...(parsed.firstImage ? [`coverImage: ${JSON.stringify(parsed.firstImage)}`] : []),
      `summary: ${JSON.stringify(parsed.summary)}`,
      "---",
      "",
    ].join("\n");

    const outPath = path.join(NOTES_OUT_DIR, `${slug}.mdx`);
    fs.writeFileSync(outPath, `${frontmatter}${parsed.body}\n`, "utf8");
    importedSlugs.push(slug);
  }

  console.log(`Synced ${importedSlugs.length} notes and ${imagesCopied.size} images.`);
  console.log("Featured:", importedSlugs.filter((s) => s === "dflash" || s === "dspark").join(", "));
}

main();
