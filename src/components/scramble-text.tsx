"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+";

export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const triggerScramble = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (timerRef.current) window.clearInterval(timerRef.current);

    let frame = 0;
    const totalFrames = 10;
    timerRef.current = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === "." || ch === " ") return ch;
          if (idx < revealed) return ch;
          return GLYPHS[(idx * 7 + frame * 3) % GLYPHS.length];
        })
        .join("");
      setDisplay(next);
      if (frame >= totalFrames) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setDisplay(text);
      }
    }, 26);
  };

  return (
    <span onMouseEnter={triggerScramble} className={className}>
      {display}
    </span>
  );
}
