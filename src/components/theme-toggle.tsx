"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "color-scheme";

function getSystemScheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getRenderedScheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Ignore storage errors
  }
  return getSystemScheme();
}

function applyMetaScheme(value: "light" | "dark" | "light dark") {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = value;
  }
}

export function ThemeToggle() {
  const [label, setLabel] = useState("切换深浅色主题");

  useEffect(() => {
    const syncLabel = () => {
      const rendered = getRenderedScheme();
      setLabel(rendered === "dark" ? "切换到浅色纸感主题" : "切换到深色工程主题");
    };
    syncLabel();

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = event.newValue === "light" || event.newValue === "dark" ? event.newValue : "light dark";
      applyMetaScheme(next);
      syncLabel();
    };

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMedia = () => {
      // Do not clear stored overrides; only refresh label if following system
      syncLabel();
    };

    window.addEventListener("storage", handleStorage);
    mql.addEventListener("change", handleMedia);
    return () => {
      window.removeEventListener("storage", handleStorage);
      mql.removeEventListener("change", handleMedia);
    };
  }, []);

  const handleToggle = () => {
    const rendered = getRenderedScheme();
    const target: "light" | "dark" = rendered === "dark" ? "light" : "dark";
    const system = getSystemScheme();

    try {
      if (target !== system) {
        localStorage.setItem(STORAGE_KEY, target);
        applyMetaScheme(target);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        applyMetaScheme("light dark");
      }
    } catch {
      applyMetaScheme(target);
    }

    setLabel(target === "dark" ? "切换到浅色纸感主题" : "切换到深色工程主题");
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface/70 text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink cursor-pointer"
    >
      <span className="theme-icon-sun items-center justify-center" aria-hidden="true">
        <Sun className="h-4 w-4" />
      </span>
      <span className="theme-icon-moon items-center justify-center" aria-hidden="true">
        <Moon className="h-4 w-4" />
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
