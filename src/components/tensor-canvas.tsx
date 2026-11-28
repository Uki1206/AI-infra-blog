"use client";

import { useEffect, useRef } from "react";

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: "accent" | "telemetry";
  phase: number;
}

export function TensorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animId = 0;
    let width = 0;
    let height = 0;
    let mouseX = -9999;
    let mouseY = -9999;
    let smoothMouseX = -9999;
    let smoothMouseY = -9999;

    const readPalette = () => {
      const metaContent = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
      const isDark =
        metaContent === "dark" ||
        (metaContent !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);

      return {
        isDark,
        accent: isDark ? [255, 122, 77] : [194, 77, 39],
        telemetry: isDark ? [56, 189, 248] : [14, 116, 144],
        nodeBase: isDark ? "rgba(242, 244, 248, 0.35)" : "rgba(22, 21, 19, 0.25)",
        lineAlpha: isDark ? 0.16 : 0.12,
      };
    };

    let palette = readPalette();

    const particles: ParticleNode[] = [];
    const initParticles = (w: number, h: number) => {
      particles.length = 0;
      const count = Math.min(72, Math.max(36, Math.floor((w * h) / 14000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          radius: 1.2 + (i % 3) * 0.65,
          kind: i % 3 === 0 ? "accent" : "telemetry",
          phase: i * 0.45,
        });
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles(width, height);
    };

    resize();

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      if (mouseX > -1000) {
        if (smoothMouseX < -1000) {
          smoothMouseX = mouseX;
          smoothMouseY = mouseY;
        } else {
          smoothMouseX += (mouseX - smoothMouseX) * 0.16;
          smoothMouseY += (mouseY - smoothMouseY) * 0.16;
        }
      } else {
        smoothMouseX = -9999;
        smoothMouseY = -9999;
      }

      // Update particle kinematics
      if (!reducedMotion.matches) {
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;

          // Mouse fluid field interaction (subtle repulsion + orbital drift)
          if (smoothMouseX > -1000) {
            const dx = p.x - smoothMouseX;
            const dy = p.y - smoothMouseY;
            const distSq = dx * dx + dy * dy;
            const interactRadius = 175;
            if (distSq > 1 && distSq < interactRadius * interactRadius) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / interactRadius) * 0.85;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }
      }

      // Draw proximity filaments & kinetic signal pulses
      const maxLinkDist = 135;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            let alpha = (1 - dist / maxLinkDist) * palette.lineAlpha;

            // Boost filament brightness near mouse cursor
            let rgb = palette.telemetry;
            if (smoothMouseX > -1000) {
              const mx = (a.x + b.x) * 0.5 - smoothMouseX;
              const my = (a.y + b.y) * 0.5 - smoothMouseY;
              const mDist = Math.sqrt(mx * mx + my * my);
              if (mDist < 190) {
                alpha += (1 - mDist / 190) * 0.34;
                if (a.kind === "accent" || b.kind === "accent") {
                  rgb = palette.accent;
                }
              }
            }

            ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            // Traveling token pulse along selected active links
            if (!reducedMotion.matches && (i + j) % 9 === 0) {
              const t = ((time * 0.00055 + a.phase) % 1 + 1) % 1;
              const px = a.x + dx * t;
              const py = a.y + dy * t;
              ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(0.85, alpha * 2.4)})`;
              ctx.beginPath();
              ctx.arc(px, py, 1.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Draw cursor tether & energy ring
      if (smoothMouseX > -1000 && !reducedMotion.matches) {
        const grad = ctx.createRadialGradient(
          smoothMouseX,
          smoothMouseY,
          0,
          smoothMouseX,
          smoothMouseY,
          190
        );
        grad.addColorStop(
          0,
          `rgba(${palette.telemetry[0]}, ${palette.telemetry[1]}, ${palette.telemetry[2]}, ${
            palette.isDark ? 0.16 : 0.11
          })`
        );
        grad.addColorStop(
          0.55,
          `rgba(${palette.accent[0]}, ${palette.accent[1]}, ${palette.accent[2]}, ${
            palette.isDark ? 0.06 : 0.04
          })`
        );
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(smoothMouseX, smoothMouseY, 190, 0, Math.PI * 2);
        ctx.fill();

        for (const p of particles) {
          const dx = p.x - smoothMouseX;
          const dy = p.y - smoothMouseY;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 155) {
            const rgb = p.kind === "accent" ? palette.accent : palette.telemetry;
            ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(1 - d / 155) * 0.42})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(smoothMouseX, smoothMouseY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      for (const p of particles) {
        const rgb = p.kind === "accent" ? palette.accent : palette.telemetry;
        let boost = 0;
        if (smoothMouseX > -1000) {
          const d = Math.hypot(p.x - smoothMouseX, p.y - smoothMouseY);
          if (d < 170) boost = (1 - d / 170) * 0.65;
        }
        ctx.fillStyle =
          boost > 0.05
            ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.35 + boost})`
            : palette.nodeBase;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + boost * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion.matches) {
        animId = requestAnimationFrame(draw);
      }
    };

    animId = requestAnimationFrame(draw);

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
      } else {
        mouseX = -9999;
        mouseY = -9999;
      }
    };

    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const observer = new MutationObserver(() => {
      palette = readPalette();
      if (reducedMotion.matches) draw(0);
    });
    if (metaEl) {
      observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    }

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      palette = readPalette();
      if (reducedMotion.matches) draw(0);
    };
    mql.addEventListener("change", onSchemeChange);

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      mql.removeEventListener("change", onSchemeChange);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_60%_45%,black_52%,transparent_96%)]"
    />
  );
}
