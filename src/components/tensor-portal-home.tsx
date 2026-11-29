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
  Magnet,
  Orbit,
} from "lucide-react";
import {
  LithographyLaserCanvas,
  MagneticVectorCanvas,
  OrbitalGravityCanvas,
} from "@/components/portal-scene-canvases";
import { cn } from "@/lib/utils";

interface TensorPortalHomeProps {
  noteCount: number;
  interviewCount: number;
}

type ExitKind = "warp" | "shutter" | "curtain" | "singularity";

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
  { id: 0, code: "01", name: "张量星场", exit: "warp" as ExitKind, hint: "移动鼠标掀起 3D 引力涟漪" },
  { id: 1, code: "02", name: "硅片光刻", exit: "shutter" as ExitKind, hint: "移动鼠标用激光蚀刻电路 · 点击发射总线脉冲" },
  { id: 2, code: "03", name: "磁流画册", exit: "curtain" as ExitKind, hint: "移动鼠标搅动 400+ 磁流体向量场" },
  { id: 3, code: "04", name: "引力星门", exit: "singularity" as ExitKind, hint: "鼠标即引力奇点，捕获粒子形成吸积盘" },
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
  const [isDark, setIsDark] = useState(true);
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });
  const [activeExit, setActiveExit] = useState<{ kind: ExitKind; href: string } | null>(null);
  const [warpVeilOpacity, setWarpVeilOpacity] = useState(0);

  const sceneRef = useRef(0);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    const syncTheme = () => {
      const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setIsDark(meta === "dark" || (meta !== "light" && prefersDark));
    };
    syncTheme();
    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const obs = new MutationObserver(syncTheme);
    if (metaEl) obs.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    return () => obs.disconnect();
  }, []);

  const goToScene = useCallback((next: number) => {
    if (activeExit || warpRef.current.active) return;
    const clamped = Math.max(0, Math.min(SCENES.length - 1, next));
    if (clamped === sceneRef.current) return;
    setDirection(clamped > sceneRef.current ? 1 : -1);
    setSceneIdx(clamped);
  }, [activeExit]);

  const stepScene = useCallback(
    (delta: 1 | -1) => {
      const now = performance.now();
      if (now - wheelLockRef.current < 760) return;
      const next = sceneRef.current + delta;
      if (next < 0 || next >= SCENES.length) return;
      wheelLockRef.current = now;
      goToScene(next);
    },
    [goToScene]
  );

  // Each scene triggers its OWN bespoke exit animation into /home (or target href)!
  const triggerSceneExit = useCallback(
    (href: string, explicitKind?: ExitKind) => {
      if (activeExit || warpRef.current.active) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        router.push(href);
        return;
      }

      const kind = explicitKind ?? SCENES[sceneRef.current].exit;
      setActiveExit({ kind, href });

      if (kind === "warp") {
        warpRef.current = {
          active: true,
          startTime: performance.now(),
          duration: 680,
          targetHref: href,
          navigated: false,
        };
      } else {
        const delayMs = kind === "singularity" ? 720 : kind === "shutter" ? 580 : 600;
        exitTimerRef.current = window.setTimeout(() => {
          router.push(href);
        }, delayMs);
      }
    },
    [activeExit, router]
  );

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    router.prefetch("/home");
    router.prefetch("/notes");
    router.prefetch("/interview");
  }, [router]);

  // Wheel, touch, and keyboard navigation
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (activeExit || warpRef.current.active) return;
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
        triggerSceneExit("/home");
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
  }, [activeExit, stepScene, triggerSceneExit]);

  // Scene 01 dedicated 3D Tensor Particle Field & Warp Starburst Canvas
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

    const pointer = { nx: 0, ny: 0, targetNX: 0, targetNY: 0, active: false, energy: 0 };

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
    if (metaEl) observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });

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
      // Only spend GPU cycles on the 3D tensor canvas when Scene 01 is active or warping!
      if (sceneRef.current !== 0 && !warpRef.current.active) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const t = now * 0.001;
      pointer.nx += (pointer.targetNX - pointer.nx) * 0.065;
      pointer.ny += (pointer.targetNY - pointer.ny) * 0.065;
      pointer.energy += ((pointer.active ? 1 : 0) - pointer.energy) * 0.08;

      let warpT = 0;
      let warpEase = 0;
      if (warpRef.current.active) {
        warpT = Math.min(1, (now - warpRef.current.startTime) / warpRef.current.duration);
        warpEase = warpT * warpT * warpT;
        if (warpT > 0.65) {
          setWarpVeilOpacity(Math.min(1, (warpT - 0.65) / 0.35));
        }
        if (warpT >= 1 && !warpRef.current.navigated) {
          warpRef.current.navigated = true;
          router.push(warpRef.current.targetHref);
        }
      }

      ctx.clearRect(0, 0, width, height);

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

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const driftZ = s.z - (t * 14) % 1200;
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
          ctx.strokeStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.85 : 0.65));
          ctx.lineWidth = Math.max(0.9, s.size * scale * 0.95);
          ctx.beginPath();
          ctx.moveTo(s.prevSX, s.prevSY);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.54 : 0.36));
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.6, s.size * scale * 0.85), 0, Math.PI * 2);
          ctx.fill();
        }

        s.prevSX = sx;
        s.prevSY = sy;
        s.hasPrev = true;
      }

      for (let i = 0; i < lattice.length; i++) {
        const p = lattice[i];
        const radialWarp = 1 + warpEase * 3.1 * p.warpSpeed;
        const px = p.gx * radialWarp;
        const pz = p.gz * radialWarp;

        let py =
          Math.sin(p.gx * 0.0085 + t * 0.95) * Math.cos(p.gz * 0.0075 - t * 0.65) * 44 +
          Math.sin(p.distFromCenter * 0.014 - t * 1.35) * 24;

        let glow = 0;
        if (pointer.energy > 0.01 && warpEase < 0.2) {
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

        const alpha = depthFade * ((colors.isDark ? 0.26 : 0.22) + highlight * (colors.isDark ? 0.72 : 0.62));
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

      if (warpEase < 0.25) {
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
                  const a = (g > 0.1 ? g * (colors.isDark ? 0.44 : 0.34) : 0.055) * lineFade;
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
    };

    const loop = (now: number) => {
      if (!document.hidden) render(now);
      if (!reducedMotion) rafId = window.requestAnimationFrame(loop);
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

  const isExiting = Boolean(activeExit);

  // Per-scene radically distinct world background colors (Dark & Light calibrated!)
  const sceneBgStyles: Record<number, string> = {
    0: isDark ? "#05070d" : "#f7f5ef", // Cosmic Obsidian / Warm Alabaster
    1: isDark ? "#061325" : "#eaf2f7", // Prussian Photolithography Blueprint
    2: isDark ? "#14100d" : "#f4ece1", // Museum Charcoal-Espresso / Cream Xuan Paper
    3: isDark ? "#08060f" : "#f2f2f7", // Monochrome Singularity Void / Pure Silver
  };

  return (
    <section
      style={{ backgroundColor: sceneBgStyles[sceneIdx] }}
      className="relative h-[100dvh] w-full overflow-hidden select-none transition-colors duration-700"
    >
      {/* Scene 01 3D Tensor Particle Field Canvas */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block" />

      {/* 4 Radically Different Full-Screen Worlds */}
      <div
        className={cn(
          "relative z-10 h-full w-full transition-all duration-300",
          isExiting && activeExit?.kind === "warp"
            ? "scale-105 opacity-0 blur-sm pointer-events-none"
            : "opacity-100"
        )}
      >
        <AnimatePresence mode="wait" custom={direction}>
          {/* ================================================================= */}
          {/* SCENE 01: 神的blog · 3D Tensor Field (Depth Zoom Reveal + Warp Exit) */}
          {/* ================================================================= */}
          {sceneIdx === 0 && (
            <motion.div
              key="scene-0"
              initial={{ opacity: 0, scale: 0.92, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }}
              transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full flex-col items-center justify-center px-6 text-center"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_46%,var(--telemetry-soft),transparent_68%),radial-gradient(ellipse_48%_40%_at_50%_65%,var(--accent-soft),transparent_72%)] opacity-80"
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
                    onClick={() => triggerSceneExit("/home", "warp")}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-ink px-6 py-3 font-mono text-xs font-semibold text-page shadow-lg transition-all duration-200 hover:scale-[1.03] cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-accent transition-transform duration-300 group-hover:rotate-45" />
                    <span>粒子跃迁 · 进入主页</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => stepScene(1)}
                    className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface/65 px-5 py-3 font-mono text-xs text-ink-secondary backdrop-blur-md transition-colors hover:border-telemetry/60 hover:text-ink cursor-pointer"
                  >
                    <span>滑入下一世界</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce text-telemetry" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ======================================================================== */}
          {/* SCENE 02: Silicon Photolithography (5-Column Blinds Reveal + Shutter Exit) */}
          {/* ======================================================================== */}
          {sceneIdx === 1 && (
            <motion.div
              key="scene-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: direction > 0 ? -60 : 60 }}
              transition={{ duration: 0.45 }}
              className="relative flex h-full w-full items-center justify-center px-6"
            >
              {/* Dedicated EUV Laser Probe Interactive Canvas */}
              <LithographyLaserCanvas />

              {/* 5-Column Staggered Venetian Photolithography Blinds Entrance */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 grid grid-cols-5">
                {[0, 1, 2, 3, 4].map((col) => (
                  <motion.div
                    key={col}
                    initial={{ scaleY: 1 }}
                    animate={{ scaleY: 0 }}
                    transition={{
                      duration: 0.56,
                      delay: col * 0.055,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      transformOrigin: col % 2 === 0 ? "top" : "bottom",
                      backgroundColor: isDark ? "#030a14" : "#d7e6f0",
                    }}
                    className="h-full w-full border-r border-emerald-400/15"
                  />
                ))}
              </div>

              <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-12">
                <motion.div
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.18 }}
                  className="lg:col-span-5 flex items-center justify-center"
                  style={{
                    transform: `perspective(900px) rotateY(${mouseTilt.x * 12}deg) rotateX(${-mouseTilt.y * 10}deg)`,
                    transition: "transform 160ms ease-out",
                  }}
                >
                  <svg
                    viewBox="0 0 340 340"
                    className="h-60 w-60 sm:h-76 sm:w-76"
                    role="img"
                    aria-label="精密硅片光刻芯片示意图"
                  >
                    <rect
                      x="24"
                      y="24"
                      width="292"
                      height="292"
                      rx="24"
                      fill={isDark ? "rgba(6, 19, 37, 0.72)" : "rgba(255, 255, 255, 0.75)"}
                      stroke={isDark ? "#00e5a0" : "#047857"}
                      strokeWidth="1.2"
                      strokeOpacity="0.65"
                    />
                    {[0, 1, 2, 3].map((r) =>
                      [0, 1, 2, 3].map((c) => {
                        const hot = (r === 1 || r === 2) && (c === 1 || c === 2);
                        return (
                          <rect
                            key={`${r}-${c}`}
                            x={66 + c * 54}
                            y={66 + r * 54}
                            width="44"
                            height="44"
                            rx="6"
                            fill={
                              hot
                                ? isDark
                                  ? "rgba(0, 229, 160, 0.18)"
                                  : "rgba(4, 120, 87, 0.14)"
                                : isDark
                                  ? "rgba(56, 189, 248, 0.08)"
                                  : "rgba(15, 76, 117, 0.06)"
                            }
                            stroke={hot ? (isDark ? "#00e5a0" : "#047857") : isDark ? "#38bdf8" : "#0f4c75"}
                            strokeOpacity={hot ? 0.9 : 0.35}
                            strokeWidth={hot ? 1.5 : 1}
                          />
                        );
                      })
                    )}
                    <text
                      x="170"
                      y="48"
                      textAnchor="middle"
                      fill={isDark ? "#00e5a0" : "#047857"}
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      EUV LITHOGRAPHY // HBM3E &amp; SRAM
                    </text>
                    <text
                      x="170"
                      y="302"
                      textAnchor="middle"
                      fill={isDark ? "#fbbf24" : "#b45309"}
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      MOVE CURSOR TO ETCH CIRCUIT TRACES
                    </text>
                  </svg>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.55, delay: 0.22 }}
                  className="lg:col-span-7 space-y-5 text-center lg:text-left"
                >
                  <div className="inline-flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>02 / 04 · SILICON PHOTOLITHOGRAPHY LAB</span>
                  </div>

                  <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-tight text-ink">
                    蓝图激光蚀刻，
                    <br />
                    <span className="italic text-emerald-600 dark:text-emerald-300">直击硬件带宽与算子</span>
                  </h2>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    移动鼠标即可像光刻机探针一样实时蚀刻背景铜线并留下余晖热衰减。从 Transformer 显存账本到 FlashAttention 分块融合，每一比特都算得明明白白。
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => triggerSceneExit("/home", "shutter")}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 dark:bg-emerald-400 px-6 py-2.5 font-mono text-xs font-semibold text-white dark:text-slate-950 shadow-lg transition-transform hover:scale-[1.03] cursor-pointer"
                    >
                      <span>光闸切换 · 进入主页</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerSceneExit("/notes?view=roadmap", "shutter")}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-surface/70 px-5 py-2.5 font-mono text-xs text-ink backdrop-blur-md hover:border-emerald-400 transition-colors cursor-pointer"
                    >
                      <span>看 8 阶段推理大纲</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}

          {/* ========================================================================== */}
          {/* SCENE 03: Magnetic Flow-Field Editorial (3D Book Flip + Diagonal Curtain Exit) */}
          {/* ========================================================================== */}
          {sceneIdx === 2 && (
            <motion.div
              key="scene-2"
              initial={{
                opacity: 0,
                rotateY: direction > 0 ? -24 : 24,
                scale: 0.9,
                x: direction > 0 ? 110 : -110,
              }}
              animate={{ opacity: 1, rotateY: 0, scale: 1, x: 0 }}
              exit={{
                opacity: 0,
                rotateY: direction > 0 ? 20 : -20,
                scale: 0.92,
                x: direction > 0 ? -90 : 90,
              }}
              transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformPerspective: 1200 }}
              className="relative flex h-full w-full flex-col justify-center px-6 sm:px-12"
            >
              {/* Dedicated 400+ Magnetic Vector Field Canvas */}
              <MagneticVectorCanvas />

              <div className="relative z-10 mx-auto w-full max-w-5xl rounded-3xl border border-amber-500/20 bg-surface/55 p-7 sm:p-11 backdrop-blur-md shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4 font-mono text-[11px] uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Magnet className="h-3.5 w-3.5" />
                    03 / 04 · MAGNETIC EDITORIAL GALLERY
                  </span>
                  <span>VLLM · QUANTIZATION · SPECULATIVE DECODING</span>
                </div>

                <div className="grid gap-8 lg:grid-cols-12 items-end">
                  <div className="lg:col-span-8">
                    <h2 className="font-serif text-4xl sm:text-6xl leading-[1.06] tracking-tight text-ink">
                      搅动磁流体向量场，
                      <br />
                      以画册美学读懂 <span className="italic text-amber-600 dark:text-amber-400">推理引擎</span>
                    </h2>
                  </div>
                  <div className="lg:col-span-4 space-y-4">
                    <p className="text-xs sm:text-sm leading-relaxed text-ink-secondary">
                      全屏 400+ 根磁针实时响应你的指针方向与涡流。23 篇旗舰精读全部配齐直觉类比、手算表与交互 SVG 图解。
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => triggerSceneExit("/home", "curtain")}
                        className="inline-flex items-center gap-2 rounded-full bg-amber-600 dark:bg-amber-400 px-5 py-2.5 font-mono text-xs font-semibold text-white dark:text-stone-950 transition-transform hover:scale-[1.03] cursor-pointer"
                      >
                        <span>幕布横扫 · 进入主页</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerSceneExit("/notes", "curtain")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-surface/75 px-4 py-2.5 font-mono text-xs text-ink hover:border-amber-500 transition-colors cursor-pointer"
                      >
                        <span>直接看笔记</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================================== */}
          {/* SCENE 04: Orbital Singularity Gate (Circular Iris Expand + Implosion Exit) */}
          {/* ========================================================================== */}
          {sceneIdx === 3 && (
            <motion.div
              key="scene-3"
              initial={{ clipPath: "circle(0% at 50% 50%)", opacity: 0.7 }}
              animate={{ clipPath: "circle(150% at 50% 50%)", opacity: 1 }}
              exit={{ clipPath: "circle(0% at 50% 50%)", opacity: 0 }}
              transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-full flex-col items-center justify-center px-6 text-center"
            >
              {/* Dedicated Newtonian Orbital Gravity Well Canvas */}
              <OrbitalGravityCanvas imploding={activeExit?.kind === "singularity"} />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full border border-violet-400/25 border-dashed animate-[spin_45s_linear_infinite]" />
                <div className="absolute h-[230px] w-[230px] sm:h-[310px] sm:w-[310px] rounded-full border border-violet-500/35 animate-[spin_24s_linear_infinite_reverse]" />
              </div>

              <div
                className={cn(
                  "relative z-10 flex flex-col items-center transition-all duration-300",
                  activeExit?.kind === "singularity" ? "scale-75 opacity-0 blur-sm" : "scale-100 opacity-100"
                )}
              >
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/12 px-3.5 py-1 font-mono text-[11px] text-violet-600 dark:text-violet-300">
                  <Orbit className="h-3.5 w-3.5" />
                  <span>04 / 04 · ORBITAL GRAVITY SINGULARITY</span>
                </div>

                <h2 className="font-serif text-5xl sm:text-6xl md:text-7xl tracking-tight text-ink">
                  引力坍缩 · <span className="italic text-violet-600 dark:text-violet-400">启程</span>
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
                    onClick={() => triggerSceneExit("/home", "singularity")}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-violet-600 dark:bg-violet-400 px-7 py-3.5 font-mono text-xs font-semibold text-white dark:text-slate-950 shadow-xl transition-all duration-200 hover:scale-[1.05] cursor-pointer"
                  >
                    <Orbit className="h-4 w-4 transition-transform duration-300 group-hover:rotate-180" />
                    <span>奇点坍缩 · 进入完整主页</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerSceneExit("/interview", "singularity")}
                    className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-surface/75 px-5 py-3.5 font-mono text-xs font-medium text-ink backdrop-blur-md transition-all hover:scale-[1.03] hover:border-violet-400 cursor-pointer"
                  >
                    <BookOpenCheck className="h-4 w-4 text-violet-500 dark:text-violet-300" />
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
          isExiting ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <button
          type="button"
          onClick={() => stepScene(-1)}
          disabled={sceneIdx === 0}
          aria-label="上一幕"
          className="rounded-full border border-hairline bg-surface/75 p-1.5 text-ink-muted backdrop-blur-md transition-colors hover:text-ink disabled:opacity-30 cursor-pointer disabled:cursor-default"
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
          className="rounded-full border border-hairline bg-surface/75 p-1.5 text-ink-muted backdrop-blur-md transition-colors hover:text-ink disabled:opacity-30 cursor-pointer disabled:cursor-default"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </nav>

      {/* Bottom Progress Ribbon & Scene-Specific Interaction Whisper */}
      <div
        className={cn(
          "pointer-events-none fixed bottom-6 inset-x-0 z-20 flex flex-col items-center gap-2.5 transition-opacity duration-300",
          isExiting ? "opacity-0" : "opacity-100"
        )}
      >
        <div className="h-0.5 w-36 overflow-hidden rounded-full bg-hairline">
          <div
            className="h-full bg-accent transition-all duration-500 ease-out"
            style={{ width: `${((sceneIdx + 1) / SCENES.length) * 100}%` }}
          />
        </div>
        <span className="font-mono text-[10px] tracking-[0.14em] text-ink-muted/85 px-4 text-center">
          {SCENES[sceneIdx].code} / 04 · {SCENES[sceneIdx].hint} · 滚轮或 ↑↓ 切换世界
        </span>
      </div>

      {/* ======================================================================== */}
      {/* 4 COMPLETELY DIFFERENT EXIT OVERLAYS INTO /home                          */}
      {/* ======================================================================== */}

      {/* Exit 1: Warp Starburst Veil */}
      {activeExit?.kind === "warp" && (
        <div
          aria-hidden="true"
          style={{ opacity: warpVeilOpacity }}
          className="pointer-events-none fixed inset-0 z-50 bg-page transition-opacity duration-150"
        />
      )}

      {/* Exit 2: Dual Mechanical Photolithography Shutter Slam + Laser Seam */}
      {activeExit?.kind === "shutter" && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ y: "-100%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.42, ease: [0.76, 0, 0.24, 1] }}
            className="absolute top-0 inset-x-0 h-1/2 bg-page border-b-2 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.6)]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.42, ease: [0.76, 0, 0.24, 1] }}
            className="absolute bottom-0 inset-x-0 h-1/2 bg-page border-t-2 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.6)]"
          />
        </div>
      )}

      {/* Exit 3: Diagonal Editorial Gold-Edged Curtain Sweep */}
      {activeExit?.kind === "curtain" && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ x: "-120%", skewX: -14 }}
            animate={{ x: "-10%", skewX: -14 }}
            transition={{ duration: 0.52, ease: [0.76, 0, 0.24, 1] }}
            className="absolute -inset-y-10 -left-24 w-[150vw] bg-page border-r-4 border-amber-500 shadow-2xl"
          />
        </div>
      )}

      {/* Exit 4: Singularity Implosion -> Expanding Iris Flash */}
      {activeExit?.kind === "singularity" && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ clipPath: "circle(0% at 50% 50%)", opacity: 0.9 }}
            animate={{ clipPath: "circle(150% at 50% 50%)", opacity: 1 }}
            transition={{ duration: 0.42, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 bg-page"
          />
        </div>
      )}
    </section>
  );
}
