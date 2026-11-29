"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpenCheck, Compass } from "lucide-react";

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
  const [warpingTo, setWarpingTo] = useState<string | null>(null);
  const [veilOpacity, setVeilOpacity] = useState(0);

  const warpRef = useRef({
    active: false,
    startTime: 0,
    duration: 680,
    targetHref: "",
    navigated: false,
  });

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

  // Prefetch main destinations so warp jump lands instantaneously
  useEffect(() => {
    router.prefetch("/notes");
    router.prefetch("/interview");
  }, [router]);

  // Enter key shortcut to warp straight into /notes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
        triggerWarp("/notes");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerWarp]);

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
        const distFromCenter = Math.hypot(gx, gz);
        lattice.push({
          ix,
          iz,
          gx,
          gz,
          distFromCenter,
          warpSpeed: 0.85 + Math.random() * 0.75,
          isAccent: (ix + iz) % 7 === 0,
          prevSX: 0,
          prevSY: 0,
          hasPrev: false,
        });
      }
    }

    const stars: StarPoint[] = [];
    for (let i = 0; i < 150; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1100,
        z: (Math.random() - 0.5) * 1200 + 200,
        size: 0.8 + Math.random() * 1.6,
        warpSpeed: 1.0 + Math.random() * 1.2,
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
      pointer.targetNX = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointer.targetNY = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.targetNX = 0;
      pointer.targetNY = 0;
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

    // Pre-allocated projected buffer for crisp geodesic filament lines
    const projX = new Float32Array(COLS * ROWS);
    const projY = new Float32Array(COLS * ROWS);
    const projGlow = new Float32Array(COLS * ROWS);
    const projVisible = new Uint8Array(COLS * ROWS);

    let rafId = 0;

    const render = (now: number) => {
      const t = now * 0.001;

      // Smooth damped camera & cursor energy
      pointer.nx += (pointer.targetNX - pointer.nx) * 0.065;
      pointer.ny += (pointer.targetNY - pointer.ny) * 0.065;
      pointer.energy += ((pointer.active ? 1 : 0) - pointer.energy) * 0.08;

      // Compute Warp-Jump progress
      let warpT = 0;
      let warpEase = 0;
      if (warpRef.current.active) {
        warpT = Math.min(1, (now - warpRef.current.startTime) / warpRef.current.duration);
        // Explosive cubic acceleration
        warpEase = warpT * warpT * warpT;

        // Smooth fade-out veil during final 220ms
        if (warpT > 0.65) {
          setVeilOpacity(Math.min(1, (warpT - 0.65) / 0.35));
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

      // Subtle 3D camera parallax tilt
      const rotX = 0.44 + pointer.ny * 0.14;
      const rotY = pointer.nx * 0.24 + Math.sin(t * 0.22) * 0.06;
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      // Map cursor into manifold space for real-time gravity ripple
      const rippleCenterX = pointer.nx * 360;
      const rippleCenterZ = -pointer.ny * 280;

      // 1. Render Ambient 3D Starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const driftZ = s.z - (t * 14) % 1200;
        const wrappedZ = ((driftZ + 400) % 1200 + 1200) % 1200 - 400;

        // Warp explosion shoots stars past the camera + outward
        const zWarp = wrappedZ - warpEase * 900 * s.warpSpeed;
        const radialScale = 1 + warpEase * 2.2 * s.warpSpeed;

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
          ctx.strokeStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.78 : 0.62));
          ctx.lineWidth = Math.max(0.8, s.size * scale * 0.9);
          ctx.beginPath();
          ctx.moveTo(s.prevSX, s.prevSY);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(rgb, depthAlpha * (colors.isDark ? 0.52 : 0.36));
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.6, s.size * scale * 0.85), 0, Math.PI * 2);
          ctx.fill();
        }

        s.prevSX = sx;
        s.prevSY = sy;
        s.hasPrev = true;
      }

      // 2. Project 3D Tensor Lattice Wave
      for (let i = 0; i < lattice.length; i++) {
        const p = lattice[i];
        const radialWarp = 1 + warpEase * 3.1 * p.warpSpeed;
        const px = p.gx * radialWarp;
        const pz = p.gz * radialWarp;

        // Flowing 3D tensor manifold height
        let py =
          Math.sin(p.gx * 0.0085 + t * 0.95) * Math.cos(p.gz * 0.0075 - t * 0.65) * 44 +
          Math.sin(p.distFromCenter * 0.014 - t * 1.35) * 24;

        // Interactive mouse gravity ripple crest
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

        // Pull manifold forward during warp explosion
        const zShifted = pz - warpEase * 760 * p.warpSpeed;
        const yShifted = py + 58 - warpEase * 120 * (p.iz / ROWS - 0.5);

        // 3D rotation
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
          // Hyperspace warp streak!
          ctx.strokeStyle = rgba(
            p.isAccent ? colors.accentRgb : colors.telemetryRgb,
            Math.min(0.92, alpha * 1.25)
          );
          ctx.lineWidth = Math.max(0.9, radius * 0.9);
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

      // 3. Delicate geodesic tensor filaments on illuminated wave crests (fades cleanly on warp)
      if (warpEase < 0.25) {
        const lineFade = 1 - warpEase / 0.25;
        ctx.lineWidth = 0.85;
        for (let iz = 0; iz < ROWS; iz++) {
          for (let ix = 0; ix < COLS; ix++) {
            const idx = iz * COLS + ix;
            if (!projVisible[idx]) continue;
            const gA = projGlow[idx];
            if (gA < 0.08 && (ix + iz) % 2 !== 0) continue;

            // Connect right neighbor
            if (ix + 1 < COLS) {
              const right = idx + 1;
              if (projVisible[right]) {
                const g = Math.max(gA, projGlow[right]);
                if (g > 0.1 || (iz % 3 === 0 && ix % 2 === 0)) {
                  const a = (g > 0.1 ? g * (colors.isDark ? 0.44 : 0.34) : colors.isDark ? 0.055 : 0.055) * lineFade;
                  ctx.strokeStyle = rgba(g > 0.3 ? colors.telemetryRgb : colors.baseRgb, a);
                  ctx.beginPath();
                  ctx.moveTo(projX[idx], projY[idx]);
                  ctx.lineTo(projX[right], projY[right]);
                  ctx.stroke();
                }
              }
            }

            // Connect front neighbor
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
      {/* Deep subtle atmospheric vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_52%_at_50%_46%,var(--telemetry-soft),transparent_68%),radial-gradient(ellipse_48%_40%_at_50%_65%,var(--accent-soft),transparent_72%)] opacity-70"
      />

      {/* Full-Viewport 3D Tensor Particle Field Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 block" />

      {/* Pure Minimalist Centerpiece Overlay */}
      <div
        className={`relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center transition-all duration-300 ease-out ${
          isWarping ? "scale-105 opacity-0 blur-sm pointer-events-none" : "scale-100 opacity-100"
        }`}
      >
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/65 px-3.5 py-1 font-mono text-[11px] tracking-wider text-ink-secondary backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-telemetry animate-pulse" />
          <span>INFRA.LOG · FIRST-PRINCIPLES AI INFRASTRUCTURE</span>
        </div>

        <h1 className="max-w-4xl font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.06] tracking-tight text-ink">
          从硅片张量场，
          <br />
          <span className="italic text-accent">跃迁至推理系统核心</span>
        </h1>

        <p className="mt-5 max-w-xl font-mono text-xs sm:text-[13px] tracking-wide text-ink-secondary">
          Transformer · GPU / CUDA · vLLM · 低比特量化 · 投机解码 · MoE 推理
        </p>

        {/* Portal Triggers */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => triggerWarp("/notes")}
            className="group inline-flex items-center gap-2.5 rounded-full bg-ink px-6 py-3 font-mono text-xs font-semibold text-page shadow-lg transition-all duration-200 hover:scale-[1.03] hover:opacity-95 cursor-pointer"
          >
            <Compass className="h-4 w-4 text-accent transition-transform duration-300 group-hover:rotate-45" />
            <span>进入知识体系</span>
            <span className="rounded-full bg-page/15 px-2 py-0.5 text-[10px] tabular-nums">
              {noteCount} 篇
            </span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => triggerWarp("/interview")}
            className="group inline-flex items-center gap-2.5 rounded-full border border-hairline-strong bg-surface/70 px-6 py-3 font-mono text-xs font-medium text-ink backdrop-blur-md transition-all duration-200 hover:scale-[1.03] hover:border-telemetry/60 hover:text-telemetry cursor-pointer"
          >
            <BookOpenCheck className="h-4 w-4 text-telemetry" />
            <span>面试真题盲盒</span>
            <span className="rounded-full border border-hairline bg-recessed/70 px-2 py-0.5 text-[10px] text-ink-muted tabular-nums">
              {interviewCount} 题
            </span>
          </button>
        </div>
      </div>

      {/* Subtle Bottom Whisper Hint */}
      <div
        className={`pointer-events-none absolute bottom-7 inset-x-0 z-10 flex items-center justify-center transition-opacity duration-300 ${
          isWarping ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-ink-muted/75">
          移动鼠标掀起张量引力涟漪 · 点击入口或按 Enter 空间跃迁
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
