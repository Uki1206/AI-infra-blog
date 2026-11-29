"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Layers,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TensorPortalHomeProps {
  noteCount: number;
  interviewCount: number;
}

interface LatticePoint {
  ix: number;
  iz: number;
  gx: number;
  gz: number;
  distFromCenter: number;
  warpSpeed: number;
  isAccent: boolean;
  prevSX: number;
  prevSY: number;
  hasPrev: boolean;
}

interface StarPoint {
  x: number;
  y: number;
  z: number;
  size: number;
  warpSpeed: number;
  isAccent: boolean;
  prevSX: number;
  prevSY: number;
  hasPrev: boolean;
}

interface ThemeColors {
  isDark: boolean;
  baseRgb: [number, number, number];
  accentRgb: [number, number, number];
  telemetryRgb: [number, number, number];
}

const SCENES = [
  { id: 0, code: "01", name: "张量星场", styleTag: "3D TENSOR FIELD" },
  { id: 1, code: "02", name: "硅片光刻", styleTag: "SILICON PHOTOLITHOGRAPHY" },
  { id: 2, code: "03", name: "建筑排版", styleTag: "SWISS EDITORIAL WAVE" },
  { id: 3, code: "04", name: "跃迁星门", styleTag: "HYPERSPACE APERTURE" },
] as const;

function readPortalColors(): ThemeColors {
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = meta === "dark" || (meta !== "light" && prefersDark);

  if (isDark) {
    return {
      isDark: true,
      baseRgb: [168, 184, 210],
      accentRgb: [255, 122, 77],
      telemetryRgb: [56, 189, 248],
    };
  }

  return {
    isDark: false,
    baseRgb: [68, 63, 56],
    accentRgb: [194, 77, 39],
    telemetryRgb: [14, 116, 144],
  };
}

function rgba(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

export function TensorPortalHome({ noteCount, interviewCount }: TensorPortalHomeProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });
  const [warpingTo, setWarpingTo] = useState<string | null>(null);
  const [veilOpacity, setVeilOpacity] = useState(0);

  const sceneRef = useRef(0);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const warpRef = useRef({
    active: false,
    startTime: 0,
    duration: 680,
    targetHref: "",
    navigated: false,
  });

  useEffect(() => {
    sceneRef.current = sceneIdx;
  }, [sceneIdx]);

  const goToScene = useCallback((next: number) => {
    if (warpRef.current.active) return;
    const clamped = Math.max(0, Math.min(SCENES.length - 1, next));
    if (clamped === sceneRef.current) return;
    setDirection(clamped > sceneRef.current ? 1 : -1);
    setSceneIdx(clamped);
  }, []);

  const stepScene = useCallback(
    (delta: 1 | -1) => {
      const now = performance.now();
      if (now - wheelLockRef.current < 720) return;
      const next = sceneRef.current + delta;
      if (next < 0 || next >= SCENES.length) return;
      wheelLockRef.current = now;
      goToScene(next);
    },
    [goToScene]
  );

  const triggerWarp = useCallback(
    (href: string) => {
      if (warpRef.current.active) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        router.push(href);
        return;
      }

      warpRef.current = {
        active: true,
        startTime: performance.now(),
        duration: 680,
        targetHref: href,
        navigated: false,
      };
      setWarpingTo(href);
    },
    [router]
  );

  // Prefetch destinations so warp jump lands cleanly
  useEffect(() => {
    router.prefetch("/home");
    router.prefetch("/notes");
    router.prefetch("/interview");
  }, [router]);

  // Wheel, touch, and keyboard navigation between the 4 full-screen scenes
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (warpRef.current.active) return;
      if (Math.abs(e.deltaY) < 18) return;
      e.preventDefault();
      stepScene(e.deltaY > 0 ? 1 : -1);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
      const diff = touchStartYRef.current - endY;
      touchStartYRef.current = null;
      if (Math.abs(diff) > 42) {
        stepScene(diff > 0 ? 1 : -1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        stepScene(1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        stepScene(-1);
      } else if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (tag === "BUTTON" || tag === "A") return;
        triggerWarp("/home");
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [stepScene, triggerWarp]);

  // Persistent 60fps 3D Tensor Particle & Warp-Jump Canvas (adapts visually per scene!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    let colors = readPortalColors();

    let width = window.innerWidth;
    let height = window.innerHeight;

    const COLS = 38;
    const ROWS = 30;
    const SPACING_X = 34;
    const SPACING_Z = 34;

    const lattice: LatticePoint[] = [];
    for (let iz = 0; iz < ROWS; iz++) {
      for (let ix = 0; ix < COLS; ix++) {
        const gx = (ix - (COLS - 1) / 2) * SPACING_X;
        const gz = (iz - (ROWS - 1) / 2) * SPACING_Z;
        lattice.push({
          ix,
          iz,
          gx,
          gz,
          distFromCenter: Math.hypot(gx, gz),
          warpSpeed: 0.85 + Math.random() * 0.75,
          isAccent: (ix + iz) % 7 === 0,
          prevSX: 0,
          prevSY: 0,
          hasPrev: false,
        });
      }
    }

    const stars: StarPoint[] = [];
    for (let i = 0; i < 160; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1100,
        z: (Math.random() - 0.5) * 1200 + 200,
        size: 0.8 + Math.random() * 1.6,
        warpSpeed: 1.0 + Math.random() * 1.25,
        isAccent: Math.random() > 0.72,
        prevSX: 0,
        prevSY: 0,
        hasPrev: false,
      });
    }

    const pointer = {
      nx: 0,
      ny: 0,
      targetNX: 0,
      targetNY: 0,
      active: false,
      energy: 0,
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, width)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.targetNX = nx;
      pointer.targetNY = ny;
      pointer.active = true;
      setMouseTilt({ x: nx, y: ny });
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.targetNX = 0;
      pointer.targetNY = 0;
      setMouseTilt({ x: 0, y: 0 });
    };

    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const observer = new MutationObserver(() => {
      colors = readPortalColors();
      if (reducedMotion) render(performance.now());
    });
    if (metaEl) {
      observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    }

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) render(performance.now());
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);

    const projX = new Float32Array(COLS * ROWS);
    const projY = new Float32Array(COLS * ROWS);
    const projGlow = new Float32Array(COLS * ROWS);
    const projVisible = new Uint8Array(COLS * ROWS);

    let rafId = 0;

    const render = (now: number) => {
      const t = now * 0.001;
      const activeScene = sceneRef.current;

      pointer.nx += (pointer.targetNX - pointer.nx) * 0.065;
      pointer.ny += (pointer.targetNY - pointer.ny) * 0.065;
      pointer.energy += ((pointer.active ? 1 : 0) - pointer.energy) * 0.08;

      let warpT = 0;
      let warpEase = 0;
      if (warpRef.current.active) {
        warpT = Math.min(1, (now - warpRef.current.startTime) / warpRef.current.duration);
        warpEase = warpT * warpT * warpT;
        if (warpT > 0.65) {
          setVeilOpacity(Math.min(1, (warpT - 0.65) / 0.35));
        }
        if (warpT >= 1 && !warpRef.current.navigated) {
          warpRef.current.navigated = true;
          router.push(warpRef.current.targetHref);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Show full 3D Tensor Lattice on Scene 0 (and during any Warp-Jump), subtle ambient stars on Scene 1-3
      const latticeVisibility = warpEase > 0 ? 1 : activeScene === 0 ? 1 : activeScene === 3 ? 0.38 : 0.14;
      const starSpeedMult = activeScene === 3 ? 2.4 : 1;

      const cx = width * 0.5;
      const cy = height * 0.54;
      const fov = Math.min(width, height) * 0.96;
      const camZ = 620;

      const rotX = 0.44 + pointer.ny * 0.14;
      const rotY = pointer.nx * 0.24 + Math.sin(t * 0.22) * 0.06;
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const rippleCenterX = pointer.nx * 360;
      const rippleCenterZ = -pointer.ny * 280;

      // 1. Ambient 3D Starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const driftZ = s.z - (t * 14 * starSpeedMult) % 1200;
        const wrappedZ = (((driftZ + 400) % 1200) + 1200) % 1200 - 400;

        const zWarp = wrappedZ - warpEase * 920 * s.warpSpeed;
        const radialScale = 1 + warpEase * 2.3 * s.warpSpeed;

        const rx = s.x * radialScale;
        const ry = s.y * radialScale;
        const x1 = rx * cosY - zWarp * sinY;
        const z1 = rx * sinY + zWarp * cosY;
        const y2 = ry * cosX - z1 * sinX;
        const z2 = ry * sinX + z1 * cosX;

        const depth = camZ + z2;
        if (depth <= 25) {
          s.hasPrev = false;
          continue;
        }

        const scale = fov / depth;
        const sx = cx + x1 * scale;
        const sy = cy + y2 * scale;
        const depthAlpha = Math.max(0, Math.min(1, 1 - (depth - 120) / 1350));
        const rgb = s.isAccent ? colors.accentRgb : colors.telemetryRgb;

        if (warpEase > 0.01 && s.hasPrev) {
          ctx.strokeStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.82 : 0.65));
          ctx.lineWidth = Math.max(0.9, s.size * scale * 0.95);
          ctx.beginPath();
          ctx.moveTo(s.prevSX, s.prevSY);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          const sceneStarFade = activeScene === 0 || activeScene === 3 ? 1 : 0.45;
          ctx.fillStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.52 : 0.36) * sceneStarFade);
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.6, s.size * scale * 0.85), 0, Math.PI * 2);
          ctx.fill();
        }

        s.prevSX = sx;
        s.prevSY = sy;
        s.hasPrev = true;
      }

      // 2. 3D Tensor Lattice Wave
      if (latticeVisibility > 0.02) {
        for (let i = 0; i < lattice.length; i++) {
          const p = lattice[i];
          const radialWarp = 1 + warpEase * 3.1 * p.warpSpeed;
          const px = p.gx * radialWarp;
          const pz = p.gz * radialWarp;

          let py =
            Math.sin(p.gx * 0.0085 + t * 0.95) * Math.cos(p.gz * 0.0075 - t * 0.65) * 44 +
            Math.sin(p.distFromCenter * 0.014 - t * 1.35) * 24;

          let glow = 0;
          if (pointer.energy > 0.01 && warpEase < 0.2 && activeScene === 0) {
            const dx = p.gx - rippleCenterX;
            const dz = p.gz - rippleCenterZ;
            const d = Math.hypot(dx, dz);
            if (d < 240) {
              const norm = 1 - d / 240;
              const rippleWave = Math.cos(d * 0.042 - t * 4.2) * 0.5 + 0.5;
              py -= norm * norm * (32 + rippleWave * 28) * pointer.energy;
              glow = norm * norm * pointer.energy;
            }
          }

          const zShifted = pz - warpEase * 780 * p.warpSpeed;
          const yShifted = py + 58 - warpEase * 120 * (p.iz / ROWS - 0.5);

          const x1 = px * cosY - zShifted * sinY;
          const z1 = px * sinY + zShifted * cosY;
          const y2 = yShifted * cosX - z1 * sinX;
          const z2 = yShifted * sinX + z1 * cosX;

          const depth = camZ + z2;
          if (depth <= 35) {
            projVisible[i] = 0;
            p.hasPrev = false;
            continue;
          }

          const scale = fov / depth;
          const sx = cx + x1 * scale;
          const sy = cy + y2 * scale;

          projX[i] = sx;
          projY[i] = sy;
          projGlow[i] = glow;
          projVisible[i] = 1;

          const depthFade = Math.max(0.08, Math.min(1, 1.18 - depth / 1280));
          const crestFactor = Math.max(0, Math.min(1, (-py + 20) / 85));
          const highlight = Math.min(1, glow * 1.15 + crestFactor * 0.45);

          const rgb =
            highlight > 0.42
              ? p.isAccent
                ? colors.accentRgb
                : colors.telemetryRgb
              : colors.baseRgb;

          const alpha =
            depthFade *
            latticeVisibility *
            ((colors.isDark ? 0.26 : 0.22) + highlight * (colors.isDark ? 0.72 : 0.62));
          const radius = Math.max(0.75, (1.25 + highlight * 1.65) * scale * 0.78);

          if (warpEase > 0.015 && p.hasPrev) {
            ctx.strokeStyle = rgba(
              p.isAccent ? colors.accentRgb : colors.telemetryRgb,
              Math.min(0.92, alpha * 1.35)
            );
            ctx.lineWidth = Math.max(0.95, radius * 0.95);
            ctx.beginPath();
            ctx.moveTo(p.prevSX, p.prevSY);
            ctx.lineTo(sx, sy);
            ctx.stroke();
          } else {
            ctx.fillStyle = rgba(rgb, alpha);
            ctx.beginPath();
            ctx.arc(sx, sy, radius, 0, Math.PI * 2);
            ctx.fill();
          }

          p.prevSX = sx;
          p.prevSY = sy;
          p.hasPrev = true;
        }

        // Geodesic lattice filaments on Scene 0
        if (activeScene === 0 && warpEase < 0.25) {
          const lineFade = 1 - warpEase / 0.25;
          ctx.lineWidth = 0.85;
          for (let iz = 0; iz < ROWS; iz++) {
            for (let ix = 0; ix < COLS; ix++) {
              const idx = iz * COLS + ix;
              if (!projVisible[idx]) continue;
              const gA = projGlow[idx];
              if (gA < 0.08 && (ix + iz) % 2 !== 0) continue;

              if (ix + 1 < COLS) {
                const right = idx + 1;
                if (projVisible[right]) {
                  const g = Math.max(gA, projGlow[right]);
                  if (g > 0.1 || (iz % 3 === 0 && ix % 2 === 0)) {
                    const a =
                      (g > 0.1 ? g * (colors.isDark ? 0.44 : 0.34) : 0.055) * lineFade;
                    ctx.strokeStyle = rgba(g > 0.3 ? colors.telemetryRgb : colors.baseRgb, a);
                    ctx.beginPath();
                    ctx.moveTo(projX[idx], projY[idx]);
                    ctx.lineTo(projX[right], projY[right]);
                    ctx.stroke();
                  }
                }
              }

              if (iz + 1 < ROWS) {
                const next = idx + COLS;
                if (projVisible[next]) {
                  const g = Math.max(gA, projGlow[next]);
                  if (g > 0.12) {
                    const a = g * (colors.isDark ? 0.38 : 0.28) * lineFade;
                    ctx.strokeStyle = rgba(colors.accentRgb, a);
                    ctx.beginPath();
                    ctx.moveTo(projX[idx], projY[idx]);
                    ctx.lineTo(projX[next], projY[next]);
                    ctx.stroke();
                  }
                }
              }
            }
          }
        }
      }
    };

    const loop = (now: number) => {
      if (!document.hidden) {
        render(now);
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    if (reducedMotion) {
      render(performance.now());
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    };
  }, [router]);

  const isWarping = Boolean(warpingTo);

  return (
    <section className="relative h-[100dvh] w-full overflow-hidden bg-page select-none">
      {/* Persistent 3D Tensor Particle & Warp-Jump Layer */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block" />

      {/* 4 Distinct Full-Screen Scenes with Unique Styles & Entrance Transitions */}
      <div
        className={cn(
          "relative z-10 h-full w-full transition-all duration-300",
          isWarping ? "scale-105 opacity-0 blur-sm pointer-events-none" : "opacity-100"
        )}
      >
        <AnimatePresence mode="wait" custom={direction}>
          {/* SCENE 01: 神的blog · 3D Tensor Particle Field (Radial Depth Reveal) */}
          {sceneIdx === 0 && (
            <motion.div
              key="scene-0"
              initial={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 1.07, filter: "blur(8px)" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full flex-col items-center justify-center px-6 text-center"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_52%_at_50%_46%,var(--telemetry-soft),transparent_68%),radial-gradient(ellipse_48%_40%_at_50%_65%,var(--accent-soft),transparent_72%)] opacity-75"
              />

              <div className="relative z-10 flex flex-col items-center">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/65 px-3.5 py-1 font-mono text-[11px] tracking-wider text-ink-secondary backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-telemetry animate-pulse" />
                  <span>01 / 04 · 3D TENSOR FIELD</span>
                </div>

                <h1 className="font-serif text-6xl sm:text-7xl md:text-8xl tracking-tight text-ink">
                  神的<span className="italic text-accent">blog</span>
                </h1>

                <p className="mt-5 max-w-lg font-mono text-xs sm:text-[13px] tracking-wide text-ink-secondary">
                  Transformer · GPU / CUDA · vLLM · 低比特量化 · 投机解码 · MoE 推理
                </p>

                <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => triggerWarp("/home")}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-ink px-6 py-3 font-mono text-xs font-semibold text-page shadow-lg transition-all duration-200 hover:scale-[1.03] cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-accent transition-transform duration-300 group-hover:rotate-45" />
                    <span>进入主页</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => stepScene(1)}
                    className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface/65 px-5 py-3 font-mono text-xs text-ink-secondary backdrop-blur-md transition-colors hover:border-telemetry/60 hover:text-ink cursor-pointer"
                  >
                    <span>向下滚动探索</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce text-telemetry" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 02: Silicon Photolithography Blueprint (Dual Shutter Curtain Wipe) */}
          {sceneIdx === 1 && (
            <motion.div
              key="scene-1"
              initial={{ clipPath: "inset(50% 0% 50% 0%)", opacity: 0.4 }}
              animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
              exit={{ clipPath: "inset(0% 50% 0% 50%)", opacity: 0 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-full items-center justify-center px-6"
            >
              {/* Crisp photolithography blueprint backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border-subtle)_1px,transparent_1px),linear-gradient(to_bottom,var(--border-subtle)_1px,transparent_1px)] bg-[size:48px_48px] opacity-40"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_20%,var(--bg-page)_82%)]"
              />

              <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-12">
                {/* Interactive Silicon Wafer Die SVG */}
                <div
                  className="lg:col-span-6 flex items-center justify-center"
                  style={{
                    transform: `perspective(900px) rotateY(${mouseTilt.x * 11}deg) rotateX(${-mouseTilt.y * 9}deg)`,
                    transition: "transform 160ms ease-out",
                  }}
                >
                  <svg
                    viewBox="0 0 360 360"
                    className="h-64 w-64 sm:h-80 sm:w-80 drop-shadow-sm"
                    role="img"
                    aria-label="GPU 硅片光刻晶圆微结构示意图"
                  >
                    <circle cx="180" cy="180" r="164" fill="none" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="4 4" />
                    <circle cx="180" cy="180" r="138" fill="var(--bg-surface)" fillOpacity="0.65" stroke="var(--accent)" strokeWidth="1.2" strokeOpacity="0.65" />
                    <circle cx="180" cy="180" r="102" fill="none" stroke="var(--telemetry)" strokeWidth="1" strokeOpacity="0.45" />

                    {/* Tensor Core 4x4 Die Grid */}
                    {[0, 1, 2, 3].map((r) =>
                      [0, 1, 2, 3].map((c) => {
                        const isCore = (r === 1 || r === 2) && (c === 1 || c === 2);
                        return (
                          <rect
                            key={`${r}-${c}`}
                            x={108 + c * 38}
                            y={108 + r * 38}
                            width="30"
                            height="30"
                            rx="5"
                            fill={isCore ? "var(--accent-soft)" : "var(--bg-recessed)"}
                            stroke={isCore ? "var(--accent)" : "var(--border-strong)"}
                            strokeWidth={isCore ? "1.4" : "0.9"}
                          />
                        );
                      })
                    )}

                    {/* Registration crosshairs */}
                    <line x1="180" y1="8" x2="180" y2="36" stroke="var(--accent)" strokeWidth="1.4" />
                    <line x1="180" y1="324" x2="180" y2="352" stroke="var(--accent)" strokeWidth="1.4" />
                    <line x1="8" y1="180" x2="36" y2="180" stroke="var(--telemetry)" strokeWidth="1.4" />
                    <line x1="324" y1="180" x2="352" y2="180" stroke="var(--telemetry)" strokeWidth="1.4" />

                    <text x="180" y="64" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="monospace">
                      DIE RETICLE · HBM3E / SRAM
                    </text>
                    <text x="180" y="302" textAnchor="middle" fill="var(--accent)" fontSize="9.5" fontFamily="monospace">
                      FLASH-ATTN · TILING · FP8
                    </text>
                  </svg>
                </div>

                {/* Blueprint Editorial Copy */}
                <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 rounded-md border border-accent/35 bg-accent-soft px-3 py-1 font-mono text-[11px] text-accent">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>02 / 04 · SILICON PHOTOLITHOGRAPHY</span>
                  </div>

                  <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-tight text-ink">
                    精密硅片光刻，
                    <br />
                    <span className="italic text-telemetry">解剖带宽与算力边界</span>
                  </h2>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    从 Transformer 算力显存账本、HBM vs SRAM 存储墙，到 FlashAttention 分块融合与 NCCL 集合通信——把黑盒硬件拆成一眼看懂的第一性原理图解。
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => triggerWarp("/home")}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono text-xs font-semibold text-page transition-transform hover:scale-[1.03] cursor-pointer"
                    >
                      <span>进入完整主页</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerWarp("/notes?view=roadmap")}
                      className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface/75 px-5 py-2.5 font-mono text-xs text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      <span>看 8 阶段推理大纲</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 03: Swiss Editorial Magazine Cover + Live Wave (3D Sheet Tilt Rise) */}
          {sceneIdx === 2 && (
            <motion.div
              key="scene-2"
              initial={{ opacity: 0, y: direction > 0 ? 90 : -90, rotateX: direction > 0 ? 12 : -12 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: direction > 0 ? -70 : 70, rotateX: direction > 0 ? -8 : 8 }}
              transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformPerspective: 1100 }}
              className="relative flex h-full w-full flex-col justify-center px-6 sm:px-12"
            >
              {/* Giant editorial watermark numeral */}
              <div
                aria-hidden="true"
                style={{
                  transform: `translate3d(${mouseTilt.x * -24}px, ${mouseTilt.y * -16}px, 0)`,
                  transition: "transform 220ms ease-out",
                }}
                className="pointer-events-none absolute right-6 sm:right-16 top-1/2 -translate-y-1/2 font-serif text-[200px] sm:text-[300px] leading-none text-ink/[0.045] select-none"
              >
                03
              </div>

              <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4 font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                  <span>03 / 04 · EDITORIAL SYSTEMS ARCHIVE</span>
                  <span>VLLM · QUANTIZATION · SPECULATIVE DECODING · MOE</span>
                </div>

                <div className="grid gap-8 lg:grid-cols-12 items-end">
                  <div className="lg:col-span-8">
                    <h2 className="font-serif text-4xl sm:text-6xl md:text-7xl leading-[1.04] tracking-tight text-ink">
                      以极简社论质感，
                      <br />
                      重塑 <span className="italic text-accent">推理引擎</span> 笔记美学
                    </h2>
                  </div>
                  <div className="lg:col-span-4 space-y-4">
                    <p className="text-xs sm:text-sm leading-relaxed text-ink-secondary">
                      全站 23 篇深度笔记已全面升级为「直觉类比 + 手算演练 + 交互式 SVG 图解」，并与 102 道大厂面试真题双向打通。
                    </p>
                    <button
                      type="button"
                      onClick={() => triggerWarp("/notes")}
                      className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>跃迁进入全部笔记 →</span>
                    </button>
                  </div>
                </div>

                {/* Live Editorial Harmonic Wave SVG */}
                <div className="overflow-hidden rounded-2xl border border-hairline bg-surface/60 px-4 py-5 backdrop-blur-md">
                  <svg viewBox="0 0 900 96" className="h-16 sm:h-20 w-full" aria-hidden="true">
                    <path
                      d="M0 48 Q 75 8, 150 48 T 300 48 T 450 48 T 600 48 T 750 48 T 900 48"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="1.6"
                      strokeOpacity="0.75"
                    />
                    <path
                      d="M0 48 Q 90 86, 180 48 T 360 48 T 540 48 T 720 48 T 900 48"
                      fill="none"
                      stroke="var(--telemetry)"
                      strokeWidth="1.4"
                      strokeOpacity="0.65"
                      strokeDasharray="6 4"
                    />
                    <line x1="0" y1="48" x2="900" y2="48" stroke="var(--border-subtle)" strokeWidth="1" />
                  </svg>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 04: Hyperspace Aperture Gate (Circular Iris Expand) */}
          {sceneIdx === 3 && (
            <motion.div
              key="scene-3"
              initial={{ clipPath: "circle(0% at 50% 50%)", opacity: 0.6 }}
              animate={{ clipPath: "circle(140% at 50% 50%)", opacity: 1 }}
              exit={{ clipPath: "circle(0% at 50% 50%)", opacity: 0 }}
              transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-full flex-col items-center justify-center px-6 text-center"
            >
              {/* Concentric Rotating Hyperspace Aperture Rings */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full border border-hairline-strong/50 border-dashed animate-[spin_42s_linear_infinite]" />
                <div className="absolute h-[260px] w-[260px] sm:h-[360px] sm:w-[360px] rounded-full border border-telemetry/35 animate-[spin_28s_linear_infinite_reverse]" />
                <div className="absolute h-[190px] w-[190px] sm:h-[260px] sm:w-[260px] rounded-full border border-accent/35 animate-[spin_18s_linear_infinite]" />
              </div>

              <div className="relative z-10 flex flex-col items-center">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-telemetry/35 bg-telemetry-soft px-3.5 py-1 font-mono text-[11px] text-telemetry">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>04 / 04 · READY FOR WARP JUMP</span>
                </div>

                <h2 className="font-serif text-5xl sm:text-6xl md:text-7xl tracking-tight text-ink">
                  开启 <span className="italic text-accent">空间跃迁</span>
                </h2>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-ink-secondary">
                  <span className="rounded-lg border border-hairline bg-surface/70 px-3 py-1 backdrop-blur-sm">
                    <strong className="text-ink">{noteCount}</strong> 篇旗舰精读
                  </span>
                  <span className="rounded-lg border border-hairline bg-surface/70 px-3 py-1 backdrop-blur-sm">
                    <strong className="text-ink">8</strong> 阶段推理路线
                  </span>
                  <span className="rounded-lg border border-hairline bg-surface/70 px-3 py-1 backdrop-blur-sm">
                    <strong className="text-ink">{interviewCount}</strong> 道大厂真题
                  </span>
                </div>

                <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => triggerWarp("/home")}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-ink px-7 py-3.5 font-mono text-xs font-semibold text-page shadow-xl transition-all duration-200 hover:scale-[1.05] cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-accent transition-transform duration-300 group-hover:rotate-90" />
                    <span>跃迁进入完整主页</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerWarp("/interview")}
                    className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface/75 px-5 py-3.5 font-mono text-xs font-medium text-ink backdrop-blur-md transition-all hover:scale-[1.03] hover:border-telemetry hover:text-telemetry cursor-pointer"
                  >
                    <BookOpenCheck className="h-4 w-4 text-telemetry" />
                    <span>直达面试盲盒</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right-Side Interactive Chapter Telemetry Rail */}
      <nav
        aria-label="开场画幕切换"
        className={cn(
          "fixed right-4 sm:right-7 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-3 transition-opacity duration-300",
          isWarping ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <button
          type="button"
          onClick={() => stepScene(-1)}
          disabled={sceneIdx === 0}
          aria-label="上一幕"
          className="rounded-full border border-hairline bg-surface/70 p-1.5 text-ink-muted backdrop-blur-md transition-colors hover:text-ink disabled:opacity-30 cursor-pointer disabled:cursor-default"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>

        <div className="flex flex-col items-end gap-2.5 py-1">
          {SCENES.map((scene) => {
            const active = scene.id === sceneIdx;
            return (
              <button
                key={scene.code}
                type="button"
                onClick={() => goToScene(scene.id)}
                className="group flex items-center gap-2.5 cursor-pointer"
              >
                <span
                  className={cn(
                    "hidden sm:inline font-mono text-[10px] tracking-wider transition-all",
                    active
                      ? "text-ink font-semibold opacity-100"
                      : "text-ink-muted opacity-0 group-hover:opacity-100"
                  )}
                >
                  {scene.code} · {scene.name}
                </span>
                <span
                  className={cn(
                    "block rounded-full transition-all duration-300",
                    active
                      ? "h-6 w-2 bg-accent shadow-xs"
                      : "h-2 w-2 bg-ink-muted/40 group-hover:bg-ink-secondary"
                  )}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepScene(1)}
          disabled={sceneIdx === SCENES.length - 1}
          aria-label="下一幕"
          className="rounded-full border border-hairline bg-surface/70 p-1.5 text-ink-muted backdrop-blur-md transition-colors hover:text-ink disabled:opacity-30 cursor-pointer disabled:cursor-default"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </nav>

      {/* Bottom Progress Ribbon & Scroll Hint */}
      <div
        className={cn(
          "pointer-events-none fixed bottom-6 inset-x-0 z-20 flex flex-col items-center gap-2.5 transition-opacity duration-300",
          isWarping ? "opacity-0" : "opacity-100"
        )}
      >
        <div className="h-0.5 w-32 overflow-hidden rounded-full bg-hairline">
          <div
            className="h-full bg-accent transition-all duration-500 ease-out"
            style={{ width: `${((sceneIdx + 1) / SCENES.length) * 100}%` }}
          />
        </div>
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-ink-muted/80">
          {sceneIdx < SCENES.length - 1
            ? `滚轮 / ↑↓ 切换画幕 (${SCENES[sceneIdx].code} / 04) · 点击「进入主页」触发空间跃迁`
            : "04 / 04 · 点击「跃迁进入完整主页」或按 Enter 键启程"}
        </span>
      </div>

      {/* Smooth Warp-Exit Veil */}
      <div
        aria-hidden="true"
        style={{ opacity: veilOpacity }}
        className="pointer-events-none fixed inset-0 z-50 bg-page transition-opacity duration-150"
      />
    </section>
  );
}
