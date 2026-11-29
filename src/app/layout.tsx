import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { MotionConfig } from "motion/react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CommandPalette, type SearchEntry } from "@/components/command-palette";
import { SiliconFieldCanvas } from "@/components/silicon-field-canvas";
import { getAllNotes } from "@/lib/notes";
import { INTERVIEW_QUESTIONS } from "../../content/interviews";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: {
    default: "INFRA.LOG — AI Infrastructure Notes & Prep",
    template: "%s | INFRA.LOG",
  },
  description:
    "个人 AI Infra 学习笔记与面试专题库：聚焦投机解码、vLLM 推理引擎、模型量化、算子优化与分布式训练。",
};

const FOUC_PREVENTION_SCRIPT = `try{var m=document.querySelector('meta[name="color-scheme"]');var v=localStorage.getItem("color-scheme");if(m)m.content=v==="light"||v==="dark"?v:"light dark";}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const notes = getAllNotes();

  const searchEntries: SearchEntry[] = [
    ...notes.map((n) => ({
      id: `note-${n.slug}`,
      type: "note" as const,
      title: n.title,
      subtitle: n.subtitle || n.summary,
      href: `/notes/${n.slug}`,
      badge: n.topic,
    })),
    ...INTERVIEW_QUESTIONS.map((q) => ({
      id: `interview-${q.id}`,
      type: "page" as const,
      title: `${q.id} · ${q.title}`,
      subtitle: `${q.companies.join(" / ")} · ${q.topics.join(" / ")}`,
      href: `/interview?q=${encodeURIComponent(q.id)}`,
      badge: q.topics[0] ?? "Interview",
    })),
    {
      id: "page-interview",
      type: "page",
      title: `AI Infra 面试题库 (${INTERVIEW_QUESTIONS.length} 题)`,
      subtitle: "按知识点分类 / 按公司完整场次浏览，支持主动揭晓答案与 60s 模拟面试",
      href: "/interview",
      badge: "Interview",
    },
    {
      id: "page-about",
      type: "page",
      title: "关于与工程信条 (About & Colophon)",
      subtitle: "技术栈、设计系统原则与学习方向",
      href: "/about",
      badge: "Profile",
    },
  ];

  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: FOUC_PREVENTION_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-page text-ink">
        <MotionConfig reducedMotion="user">
          <SiliconFieldCanvas />
          <div className="relative z-10 flex min-h-full flex-1 flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <CommandPalette entries={searchEntries} />
        </MotionConfig>
      </body>
    </html>
  );
}
