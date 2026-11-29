"use client";

import { useEffect, useRef } from "react";

function useIsDarkRef() {
  const isDarkRef = useRef(true);

  useEffect(() => {
    const compute = () => {
      const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      isDarkRef.current = meta === "dark" || (meta !== "light" && prefersDark);
    };
    compute();

    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const observer = new MutationObserver(compute);
    if (metaEl) observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    return () => observer.disconnect();
  }, []);

  return isDarkRef;
}

/**
 * SCENE 02: Silicon Photolithography Laser Probe Canvas
 * Mouse acts as an EUV laser probe: full-width coordinate crosshairs etch & heat PCB pads/traces
 * with realistic thermal afterglow decay.
 */
export function LithographyLaserCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDarkRef = useIsDarkRef();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const STEP = 44;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let cols = Math.ceil(width / STEP) + 2;
    let rows = Math.ceil(height / STEP) + 2;
    let heat = new Float32Array(cols * rows);

    const pointer = { x: width * 0.5, y: height * 0.5, active: false };
    const pulses: Array<{ x: number; y: number; r: number; alpha: number }> = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      cols = Math.ceil(width / STEP) + 2;
      rows = Math.ceil(height / STEP) + 2;
      heat = new Float32Array(cols * rows);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onDown = (e: PointerEvent) => {
      pulses.push({ x: e.clientX, y: e.clientY, r: 8, alpha: 0.85 });
      if (pulses.length > 4) pulses.shift();
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    let rafId = 0;

    const render = () => {
      const isDark = isDarkRef.current;
      ctx.clearRect(0, 0, width, height);

      // Heat nearby pads under the laser probe
      if (pointer.active) {
        const cx = Math.round(pointer.x / STEP);
        const cy = Math.round(pointer.y / STEP);
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const gx = cx + dx;
            const gy = cy + dy;
            if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
            const dist = Math.hypot(gx * STEP - pointer.x, gy * STEP - pointer.y);
            if (dist < 140) {
              const idx = gy * cols + gx;
              const boost = Math.pow(1 - dist / 140, 1.6);
              if (boost > heat[idx]) heat[idx] = boost;
            }
          }
        }
      }

      // Draw subtle blueprint grid + glowing etched PCB pads & orthogonal traces
      const laserRgb = isDark ? "0, 229, 160" : "4, 120, 87";
      const copperRgb = isDark ? "251, 191, 36" : "180, 83, 9";
      const baseGrid = isDark ? "rgba(56, 189, 248, 0.08)" : "rgba(15, 76, 117, 0.08)";

      ctx.strokeStyle = baseGrid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c < cols; c += 2) {
        const x = c * STEP + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let r = 0; r < rows; r += 2) {
        const y = r * STEP + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const h = heat[idx];
          if (h > 0.015) {
            heat[idx] = h * 0.962; // smooth thermal cooling trail!
            const x = c * STEP;
            const y = r * STEP;
            const isCopper = (c + r) % 3 === 0;
            const rgb = isCopper ? copperRgb : laserRgb;

            // Etched orthogonal trace to right & bottom neighbors if also warm
            if (c + 1 < cols && heat[idx + 1] > 0.04) {
              ctx.strokeStyle = `rgba(${rgb}, ${(Math.min(h, heat[idx + 1]) * 0.72).toFixed(3)})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + STEP, y);
              ctx.stroke();
            }
            if (r + 1 < rows && heat[idx + cols] > 0.04) {
              ctx.strokeStyle = `rgba(${rgb}, ${(Math.min(h, heat[idx + cols]) * 0.72).toFixed(3)})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x, y + STEP);
              ctx.stroke();
            }

            // Etched square chip pad
            const s = 2.5 + h * 3.5;
            ctx.fillStyle = `rgba(${rgb}, ${(h * 0.85).toFixed(3)})`;
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          }
        }
      }

      // Click square bus pulse
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.r += 7;
        p.alpha *= 0.92;
        if (p.alpha < 0.02) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${laserRgb}, ${p.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }

      // Full-screen laser crosshair & live wafer hex coordinates
      if (pointer.active) {
        ctx.strokeStyle = `rgba(${laserRgb}, ${isDark ? 0.24 : 0.22})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pointer.x + 0.5, 0);
        ctx.lineTo(pointer.x + 0.5, height);
        ctx.moveTo(0, pointer.y + 0.5);
        ctx.lineTo(width, pointer.y + 0.5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Laser reticle diamond + hex readout
        ctx.strokeStyle = `rgba(${laserRgb}, 0.88)`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pointer.x, pointer.y - 10);
        ctx.lineTo(pointer.x + 10, pointer.y);
        ctx.lineTo(pointer.x, pointer.y + 10);
        ctx.lineTo(pointer.x - 10, pointer.y);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = `rgba(${laserRgb}, ${isDark ? 0.85 : 0.9})`;
        ctx.font = "10px monospace";
        const hx = Math.floor(pointer.x).toString(16).toUpperCase().padStart(3, "0");
        const hy = Math.floor(pointer.y).toString(16).toUpperCase().padStart(3, "0");
        ctx.fillText(`ETCH // 0x${hx}:0x${hy}`, pointer.x + 16, pointer.y - 12);
      }
    };

    const loop = () => {
      if (!document.hidden) render();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [isDarkRef]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block" />;
}

/**
 * SCENE 03: Magnetic Vector Flow-Field Canvas (Swiss Editorial)
 * Hundreds of spring-damped magnetic needles rotate, elongate, and glow like iron filings
 * responding to your mouse cursor with smooth vortex curl.
 */
export function MagneticVectorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDarkRef = useIsDarkRef();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let cols = 24;
    let rows = 14;
    let angles = new Float32Array(cols * rows);
    let intensities = new Float32Array(cols * rows);

    const pointer = { x: width * 0.5, y: height * 0.5, vx: 0, vy: 0, active: false };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      cols = width >= 1024 ? 26 : 15;
      rows = height >= 700 ? 15 : 10;
      angles = new Float32Array(cols * rows);
      intensities = new Float32Array(cols * rows);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      pointer.vx = e.clientX - pointer.x;
      pointer.vy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    let rafId = 0;

    const render = (now: number) => {
      const t = now * 0.001;
      const isDark = isDarkRef.current;
      ctx.clearRect(0, 0, width, height);

      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      const stepX = width / (cols + 1);
      const stepY = height / (rows + 1);

      const baseRgb = isDark ? "230, 213, 195" : "58, 45, 36";
      const hotRgb = isDark ? "245, 158, 11" : "185, 28, 28";

      ctx.lineCap = "round";

      for (let r = 0; r < rows; r++) {
        const y = (r + 1) * stepY;
        for (let c = 0; c < cols; c++) {
          const x = (c + 1) * stepX;
          const idx = r * cols + c;

          // Gentle ambient wave field
          let targetAngle = Math.sin(c * 0.25 + t * 0.85) * 0.5 + Math.cos(r * 0.32 - t * 0.6) * 0.4;
          let targetIntensity = 0;

          if (pointer.active) {
            const dx = pointer.x - x;
            const dy = pointer.y - y;
            const dist = Math.hypot(dx, dy);
            const radius = 290;
            if (dist < radius) {
              const pull = Math.pow(1 - dist / radius, 1.5);
              // Point toward cursor + subtle swirl twist
              const toCursor = Math.atan2(dy, dx) + pull * 0.45;
              targetAngle = toCursor;
              targetIntensity = pull;
            }
          }

          // Smooth shortest-arc angular spring interpolation
          let diff = targetAngle - angles[idx];
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          angles[idx] += diff * 0.14;
          intensities[idx] += (targetIntensity - intensities[idx]) * 0.12;

          const energy = intensities[idx];
          const halfLen = 7 + energy * 14;
          const a = angles[idx];
          const cos = Math.cos(a);
          const sin = Math.sin(a);

          ctx.strokeStyle =
            energy > 0.18
              ? `rgba(${hotRgb}, ${(0.28 + energy * 0.65).toFixed(3)})`
              : `rgba(${baseRgb}, ${(isDark ? 0.16 : 0.14).toFixed(3)})`;
          ctx.lineWidth = 1.2 + energy * 1.6;
          ctx.beginPath();
          ctx.moveTo(x - cos * halfLen, y - sin * halfLen);
          ctx.lineTo(x + cos * halfLen, y + sin * halfLen);
          ctx.stroke();

          if (energy > 0.45) {
            ctx.fillStyle = `rgba(${hotRgb}, ${(energy * 0.9).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x + cos * halfLen, y + sin * halfLen, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const loop = (now: number) => {
      if (!document.hidden) render(now);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [isDarkRef]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block" />;
}

/**
 * SCENE 04: Orbital Singularity Gravity Well Canvas
 * 240 particles orbit the center gate; your mouse becomes a movable gravity well capturing
 * nearby particles into a glowing accretion swirl. When `imploding` is true, all particles
 * collapse violently into the center singularity!
 */
export function OrbitalGravityCanvas({ imploding }: { imploding: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDarkRef = useIsDarkRef();
  const implodingRef = useRef(imploding);

  useEffect(() => {
    implodingRef.current = imploding;
  }, [imploding]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    interface Orbiter {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      violet: boolean;
    }

    const particles: Orbiter[] = [];
    const initParticles = () => {
      particles.length = 0;
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < 220; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 110 + Math.random() * Math.min(width, height) * 0.42;
        const speed = 0.7 + Math.random() * 1.1;
        particles.push({
          x: cx + Math.cos(angle) * radius,
          y: cy + Math.sin(angle) * radius,
          vx: -Math.sin(angle) * speed,
          vy: Math.cos(angle) * speed,
          size: 1.1 + Math.random() * 1.8,
          violet: Math.random() > 0.45,
        });
      }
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
      if (particles.length === 0) initParticles();
    };
    resize();

    const pointer = { x: width * 0.5, y: height * 0.5, active: false };
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    let rafId = 0;

    const render = () => {
      const isDark = isDarkRef.current;
      const collapsing = implodingRef.current;

      // Soft motion trail clear
      ctx.fillStyle = isDark ? "rgba(8, 6, 15, 0.24)" : "rgba(242, 242, 247, 0.28)";
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const wellX = collapsing ? cx : pointer.active ? pointer.x : cx;
      const wellY = collapsing ? cy : pointer.active ? pointer.y : cy;

      const violetRgb = isDark ? "167, 139, 250" : "109, 40, 217";
      const silverRgb = isDark ? "226, 232, 240" : "30, 41, 59";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = wellX - p.x;
        const dy = wellY - p.y;
        const dist = Math.max(18, Math.hypot(dx, dy));

        if (collapsing) {
          // Violent implosion into center singularity
          p.vx += (dx / dist) * 2.8;
          p.vy += (dy / dist) * 2.8;
          p.vx *= 0.94;
          p.vy *= 0.94;
        } else {
          // Centripetal gravity + tangential swirl orbit
          const grav = pointer.active ? 0.36 : 0.14;
          const swirl = pointer.active && dist < 260 ? 0.22 : 0.04;
          p.vx += (dx / dist) * grav - (dy / dist) * swirl;
          p.vy += (dy / dist) * grav + (dx / dist) * swirl;

          // Keep center clear so title stays crisp
          if (!pointer.active && dist < 120) {
            p.vx -= (dx / dist) * 0.28;
            p.vy -= (dy / dist) * 0.28;
          }

          p.vx *= 0.985;
          p.vy *= 0.985;
        }

        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;

        // Soft wrap if flung far off-screen
        if (!collapsing && (p.x < -80 || p.x > width + 80 || p.y < -80 || p.y > height + 80)) {
          p.x = cx + (Math.random() - 0.5) * width * 0.8;
          p.y = cy + (Math.random() - 0.5) * height * 0.8;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        const speed = Math.hypot(p.vx, p.vy);
        const alpha = Math.min(0.95, 0.28 + speed * 0.14);
        const rgb = p.violet ? violetRgb : silverRgb;

        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      // Subtle glowing gravity ring around mouse when active
      if (pointer.active && !collapsing) {
        ctx.strokeStyle = `rgba(${violetRgb}, ${isDark ? 0.45 : 0.38})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const loop = () => {
      if (!document.hidden) render();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [isDarkRef]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 block" />;
}
