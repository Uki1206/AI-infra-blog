"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Menu, Search, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrambleText } from "@/components/scramble-text";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "开场" },
  { href: "/home", label: "主页" },
  { href: "/notes", label: "深度笔记" },
  { href: "/interview", label: "面试题库" },
  { href: "/about", label: "关于" },
];

function TensorMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-ink transition-transform duration-300 group-hover:scale-105"
    >
      <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" stroke="var(--accent)" strokeWidth="1.5" fill="var(--accent-soft)" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent("open-command-palette"));
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isPortalHome = pathname === "/";

  return (
    <header
      className={cn(
        "z-40 w-full transition-colors",
        isPortalHome
          ? "fixed top-0 left-0 right-0 border-b border-transparent bg-transparent"
          : "sticky top-0 border-b border-hairline bg-page/80 backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5 text-sm font-medium tracking-tight">
          <TensorMark />
          <span className="font-mono text-[13px] font-semibold tracking-tight text-ink">
            <ScrambleText text="INFRA" />
            <span className="text-accent">.LOG</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="主导航" className="hidden md:flex items-center gap-1 rounded-full border border-hairline bg-surface/75 p-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative px-3.5 py-1 text-[13px] font-medium transition-colors rounded-full",
                  active ? "text-ink" : "text-ink-secondary hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-recessed border border-hairline-strong"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface/70 px-2.5 text-xs text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink cursor-pointer"
            aria-label="打开全局命令面板 (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">检索</span>
            <kbd className="hidden sm:inline-flex items-center rounded border border-hairline bg-recessed px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface/70 text-ink-secondary hover:text-ink cursor-pointer"
            aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            aria-label="移动端导航"
            className="md:hidden overflow-hidden border-t border-hairline bg-page/95 px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-recessed text-ink border border-hairline"
                        : "text-ink-secondary hover:bg-recessed/60 hover:text-ink"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
