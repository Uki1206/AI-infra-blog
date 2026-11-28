"use client";

import { useEffect } from "react";

export function ScrollProgress() {
  useEffect(() => {
    if (CSS.supports("animation-timeline", "scroll()")) return;

    const progress = document.querySelector<HTMLElement>("#reading-progress");
    if (!progress) return;

    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        progress.style.transform = "scaleX(0)";
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
      progress.style.transform = `scaleX(${ratio})`;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div id="reading-progress" aria-hidden="true" />;
}
