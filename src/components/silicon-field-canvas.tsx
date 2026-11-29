"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface BusPacket {
  gx: number;
  gy: number;
  dx: number;
  dy: number;
  progress: number;
  speed: number;
  isAccent: boolean;
  stepsLeft: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  isAccent: boolean;
}

interface Palette {
  isDark: boolean;
  dot: string;
  cross: string;
  accentRgb: [number, number, number];
  telemetryRgb: [number, number, number];
  gridLine: string;
}

const GRID_STEP = 40;
const MACRO_EVERY = 4; // every 160px draw a wafer registration '+'

function readThemePalette(): Palette {
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = meta === "dark" || (meta !== "light" && prefersDark);

  if (isDark) {
    return {
      isDark: true,
      dot: "rgba(148, 163, 184, 0.16)",
      cross: "rgba(148, 163, 184, 0.24)",
      gridLine: "rgba(148, 163, 184, 0.045)",
      accentRgb: [255, 122, 77],
      telemetryRgb: [56, 189, 248],
    };
  }

  return {
    isDark: false,
    dot: "rgba(90, 85, 78, 0.16)",
    cross: "rgba(90, 85, 78, 0.24)",
    gridLine: "rgba(90, 85, 78, 0.055)",
    accentRgb: [194, 77, 39],
    telemetryRgb: [14, 116, 144],
  };
}

function rgba(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
}

export function SiliconFieldCanvas() {
  const pathname = usePathname();
  const isPortalHome = pathname === "/";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isPortalHome) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    let palette = readThemePalette();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let cols = Math.ceil(width / GRID_STEP) + 2;
    let rows = Math.ceil(height / GRID_STEP) + 2;

    const pointer = {
      x: -9999,
      y: -9999,
      targetX: -9999,
      targetY: -9999,
      active: false,
      energy: 0,
    };

    const ripples: ClickRipple[] = [];
    const packets: BusPacket[] = [];

    const spawnPacket = (): BusPacket => {
      const horiz = Math.random() > 0.5;
      const dir = Math.random() > 0.5 ? 1 : -1;
      return {
        gx: Math.floor(Math.random() * Math.max(2, cols)),
        gy: Math.floor(Math.random() * Math.max(2, rows)),
        dx: horiz ? dir : 0,
        dy: horiz ? 0 : dir,
        progress: Math.random(),
        speed: 0.022 + Math.random() * 0.02,
        isAccent: Math.random() > 0.55,
        stepsLeft: 4 + Math.floor(Math.random() * 7),
      };
    };

    const initPackets = () => {
      packets.length = 0;
      const count = width >= 1280 ? 7 : 4;
      for (let i = 0; i < count; i++) {
        packets.push(spawnPacket());
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      cols = Math.ceil(width / GRID_STEP) + 2;
      rows = Math.ceil(height / GRID_STEP) + 2;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initPackets();
    };

    resize();

    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: 210,
        alpha: palette.isDark ? 0.55 : 0.42,
        isAccent: ripples.length % 2 === 0,
      });
      if (ripples.length > 5) ripples.shift();
    };

    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const observer = new MutationObserver(() => {
      palette = readThemePalette();
      if (reducedMotion) renderFrame();
    });
    if (metaEl) {
      observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    }

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) renderFrame();
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);

    let rafId = 0;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer follow for field illumination (no awkward chasing dot!)
      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.22;
        pointer.y += (pointer.targetY - pointer.y) * 0.22;
        pointer.energy += (1 - pointer.energy) * 0.14;
      } else {
        pointer.energy += (0 - pointer.energy) * 0.08;
      }

      // 1. Subtle architectural blueprint macro grid lines (every 160px)
      const macroStep = GRID_STEP * MACRO_EVERY;
      ctx.beginPath();
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += macroStep) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += macroStep) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // 2. Reactive Tensor Mesh (dots + macro '+' reticles + magnetic micro-warp near cursor)
      const influenceRadius = 185;
      const influenceSq = influenceRadius * influenceRadius;
      const px = pointer.x;
      const py = pointer.y;
      const pEnergy = pointer.energy;

      const litNodes: Array<{ x: number; y: number; strength: number; isMacro: boolean }> = [];

      for (let r = 0; r < rows; r++) {
        const baseY = r * GRID_STEP;
        const isMacroRow = r % MACRO_EVERY === 0;
        for (let c = 0; c < cols; c++) {
          const baseX = c * GRID_STEP;
          const isMacro = isMacroRow && c % MACRO_EVERY === 0;

          let drawX = baseX;
          let drawY = baseY;
          let strength = 0;

          if (pEnergy > 0.02) {
            const dx = px - baseX;
            const dy = py - baseY;
            const distSq = dx * dx + dy * dy;
            if (distSq < influenceSq) {
              const dist = Math.sqrt(distSq);
              const t = 1 - dist / influenceRadius;
              strength = t * t * pEnergy;
              // Gentle magnetic pull toward cursor so the mesh breathes
              const pull = strength * 7.5;
              if (dist > 1) {
                drawX += (dx / dist) * pull;
                drawY += (dy / dist) * pull;
              }
            }
          }

          // Check ripple boost
          let rippleBoost = 0;
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(baseX - rp.x, baseY - rp.y);
            const band = Math.abs(dist - rp.radius);
            if (band < 34) {
              rippleBoost = Math.max(rippleBoost, (1 - band / 34) * rp.alpha);
            }
          }

          const totalStrength = Math.min(1, strength + rippleBoost);

          if (totalStrength > 0.06) {
            litNodes.push({ x: drawX, y: drawY, strength: totalStrength, isMacro });
            const rgb = isMacro ? palette.accentRgb : palette.telemetryRgb;
            ctx.fillStyle = rgba(rgb, (palette.isDark ? 0.25 : 0.2) + totalStrength * 0.65);
            ctx.beginPath();
            ctx.arc(drawX, drawY, (isMacro ? 2.1 : 1.35) + totalStrength * 1.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (isMacro) {
            ctx.strokeStyle = palette.cross;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(baseX - 3.5, baseY + 0.5);
            ctx.lineTo(baseX + 4.5, baseY + 0.5);
            ctx.moveTo(baseX + 0.5, baseY - 3.5);
            ctx.lineTo(baseX + 0.5, baseY + 4.5);
            ctx.stroke();
          } else {
            ctx.fillStyle = palette.dot;
            ctx.fillRect(baseX - 0.75, baseY - 0.75, 1.5, 1.5);
          }
        }
      }

      // 3. Illuminated orthogonal silicon traces connecting nearby lit nodes
      if (litNodes.length > 1) {
        ctx.lineWidth = 1;
        for (let i = 0; i < litNodes.length; i++) {
          const a = litNodes[i];
          if (a.strength < 0.16) continue;
          for (let j = i + 1; j < litNodes.length; j++) {
            const b = litNodes[j];
            const dx = Math.abs(a.x - b.x);
            const dy = Math.abs(a.y - b.y);
            if (dx <= GRID_STEP + 14 && dy <= GRID_STEP + 14 && dx + dy < GRID_STEP * 1.65) {
              const linkAlpha = Math.min(a.strength, b.strength) * (palette.isDark ? 0.42 : 0.3);
              ctx.strokeStyle = rgba(
                a.isMacro || b.isMacro ? palette.accentRgb : palette.telemetryRgb,
                linkAlpha
              );
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // 4. Grid-Snapping Silicon Probe Bracket on the nearest grid intersection (replaces chasing circle!)
      if (pEnergy > 0.08) {
        const snapX = Math.round(px / GRID_STEP) * GRID_STEP;
        const snapY = Math.round(py / GRID_STEP) * GRID_STEP;
        const bSize = 9;
        const corner = 4;
        ctx.strokeStyle = rgba(palette.accentRgb, pEnergy * (palette.isDark ? 0.7 : 0.58));
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        // Top-left bracket
        ctx.moveTo(snapX - bSize, snapY - bSize + corner);
        ctx.lineTo(snapX - bSize, snapY - bSize);
        ctx.lineTo(snapX - bSize + corner, snapY - bSize);
        // Top-right bracket
        ctx.moveTo(snapX + bSize - corner, snapY - bSize);
        ctx.lineTo(snapX + bSize, snapY - bSize);
        ctx.lineTo(snapX + bSize, snapY - bSize + corner);
        // Bottom-right bracket
        ctx.moveTo(snapX + bSize, snapY + bSize - corner);
        ctx.lineTo(snapX + bSize, snapY + bSize);
        ctx.lineTo(snapX + bSize - corner, snapY + bSize);
        // Bottom-left bracket
        ctx.moveTo(snapX - bSize + corner, snapY + bSize);
        ctx.lineTo(snapX - bSize, snapY + bSize);
        ctx.lineTo(snapX - bSize, snapY + bSize - corner);
        ctx.stroke();
      }

      // 5. Autonomous Orthogonal Bus Data Packets (gives empty margins calm silicon life)
      if (!reducedMotion) {
        for (let i = 0; i < packets.length; i++) {
          const pkt = packets[i];
          pkt.progress += pkt.speed;
          if (pkt.progress >= 1) {
            pkt.gx += pkt.dx;
            pkt.gy += pkt.dy;
            pkt.progress = 0;
            pkt.stepsLeft -= 1;

            if (
              pkt.stepsLeft <= 0 ||
              pkt.gx < 0 ||
              pkt.gx >= cols ||
              pkt.gy < 0 ||
              pkt.gy >= rows
            ) {
              packets[i] = spawnPacket();
              continue;
            }
            // Occasional 90-degree bus turn at intersection
            if (Math.random() < 0.25) {
              const turnDir = Math.random() > 0.5 ? 1 : -1;
              if (pkt.dx !== 0) {
                pkt.dx = 0;
                pkt.dy = turnDir;
              } else {
                pkt.dx = turnDir;
                pkt.dy = 0;
              }
            }
          }

          const headX = (pkt.gx + pkt.dx * pkt.progress) * GRID_STEP;
          const headY = (pkt.gy + pkt.dy * pkt.progress) * GRID_STEP;
          const tailX = headX - pkt.dx * 34;
          const tailY = headY - pkt.dy * 34;
          const rgb = pkt.isAccent ? palette.accentRgb : palette.telemetryRgb;

          const grad = ctx.createLinearGradient(tailX, tailY, headX, headY);
          grad.addColorStop(0, rgba(rgb, 0));
          grad.addColorStop(1, rgba(rgb, palette.isDark ? 0.55 : 0.42));

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(headX, headY);
          ctx.stroke();

          ctx.fillStyle = rgba(rgb, palette.isDark ? 0.85 : 0.68);
          ctx.beginPath();
          ctx.arc(headX, headY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Click Shockwave Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 5.2;
        rp.alpha *= 0.945;
        if (rp.radius >= rp.maxRadius || rp.alpha <= 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        const rgb = rp.isAccent ? palette.accentRgb : palette.telemetryRgb;
        ctx.strokeStyle = rgba(rgb, rp.alpha);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const loop = () => {
      if (!document.hidden) {
        renderFrame();
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    if (reducedMotion) {
      renderFrame();
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("mouseleave", onPointerLeave);
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    };
  }, [isPortalHome]);

  if (isPortalHome) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle atmospheric top/bottom ambient wash so wide margins feel layered, never flat */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_12%_8%,var(--accent-soft),transparent_65%),radial-gradient(ellipse_55%_45%_at_88%_82%,var(--telemetry-soft),transparent_68%)] opacity-80" />

      {/* Interactive 60fps Silicon Blueprint & Tensor Mesh Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 block" />

      {/* Ultra-wide margin wafer telemetry rails (visible on >= 2xl screens so margins feel purposeful) */}
      <div className="hidden 2xl:flex fixed left-5 top-1/2 -translate-y-1/2 flex-col items-center gap-4 font-mono text-[9px] tracking-[0.22em] text-ink-muted/50 select-none">
        <span className="[writing-mode:vertical-rl] rotate-180">INFRA.LOG // SILICON FABRIC</span>
        <span className="h-12 w-px bg-hairline" />
        <span>0x00</span>
        <span>0x1F</span>
        <span>0x3F</span>
      </div>

      <div className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 flex-col items-center gap-4 font-mono text-[9px] tracking-[0.22em] text-ink-muted/50 select-none">
        <span>HBM3E</span>
        <span>SRAM</span>
        <span className="h-12 w-px bg-hairline" />
        <span className="[writing-mode:vertical-rl]">FP8 · KV-CACHE · TILING</span>
      </div>
    </div>
  );
}
