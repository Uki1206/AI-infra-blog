"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  tiltStrength?: number;
}

export function SpotlightCard({
  children,
  className,
  tiltStrength = 3.2,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const springRotX = useSpring(rotX, { stiffness: 260, damping: 26 });
  const springRotY = useSpring(rotY, { stiffness: 260, damping: 26 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    el.style.setProperty("--mouse-x", `${px}px`);
    el.style.setProperty("--mouse-y", `${py}px`);

    const nx = (px / Math.max(1, rect.width) - 0.5) * 2; // -1..1
    const ny = (py / Math.max(1, rect.height) - 0.5) * 2; // -1..1
    rotY.set(nx * tiltStrength);
    rotX.set(-ny * tiltStrength);
  };

  const handleMouseLeave = () => {
    rotX.set(0);
    rotY.set(0);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 950 }}
      className={cn("group relative rounded-2xl", className)}
    >
      {/* Inner surface carries the 3D tilt while outer hitbox stays stationary */}
      <motion.div
        style={{
          rotateX: springRotX,
          rotateY: springRotY,
          transformStyle: "preserve-3d",
        }}
        className="relative h-full overflow-hidden rounded-2xl border border-hairline bg-surface transition-colors duration-200 group-hover:border-hairline-strong"
      >
        {/* Specular mouse-tracking 1px border beam */}
        <div className="specular-border-beam" aria-hidden="true" />

        {/* Soft radial interior spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(460px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), var(--spotlight), transparent 68%)",
          }}
        />

        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
