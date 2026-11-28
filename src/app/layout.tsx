import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { MotionConfig } from "motion/react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CommandPalette, type SearchEntry } from "@/components/command-palette";
import { CursorAura } from "@/components/cursor-aura";
import { getAllNotes } from "@/lib/notes";
import { THOUGHTS } from "../../content/thoughts";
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
    default: "INFRA.LOG — AI Infrastructure Notes & Interactive Lab",
    template: "%s | INFRA.LOG",
  },
  description:
    "个人 AI Infra 学习笔记与交互式实验台：聚焦 GPU 架构、Triton/CUDA 算子优化、LLM 推理引擎与分布式集合通信。",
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
    ...THOUGHTS.map((t) => ({
      id: `thought-${t.id}`,
      type: "thought" as const,
      title: t.title,
      subtitle: t.content,
      href: `/thoughts#${t.id}`,
      badge: t.category,
    })),
    {
      id: "page-lab",
      type: "page",
      title: "AI Infra 交互实验台 (Lab)",
      subtitle: "KV Cache 显存估算器 · 4-GPU Ring-AllReduce 通信模拟器",
      href: "/lab",
      badge: "Interactive",
    },
    {
      id: "page-about",
      type: "page",
      title: "关于与工程信条 (About & Colophon)",
      subtitle: "技术栈、设计系统原则与当前阅读雷达",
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
          <CursorAura />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CommandPalette entries={searchEntries} />
        </MotionConfig>
      </body>
    </html>
  );
}
