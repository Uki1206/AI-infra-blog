"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

export function CursorAura() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);

  const rawX = useMotionValue(-200);
  const rawY = useMotionValue(-200);

  const auraX = useSpring(rawX, { stiffness: 260, damping: 28, mass: 0.5 });
  const auraY = useSpring(rawY, { stiffness: 260, damping: 28, mass: 0.5 });
  const dotX = useSpring(rawX, { stiffness: 700, damping: 38, mass: 0.15 });
  const dotY = useSpring(rawY, { stiffness: 700, damping: 38, mass: 0.15 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateAvailability = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    updateAvailability();

    finePointer.addEventListener("change", updateAvailability);
    reducedMotion.addEventListener("change", updateAvailability);

    return () => {
      finePointer.removeEventListener("change", updateAvailability);
      reducedMotion.removeEventListener("change", updateAvailability);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest("a, button, input, [role='button'], [data-magnetic]")
      );
      setInteractive(isInteractive);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled, rawX, rawY]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Soft ambient spring halo */}
      <motion.div
        style={{
          x: auraX,
          y: auraY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: interactive ? 1.35 : 1,
        }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="absolute top-0 left-0 h-36 w-36 rounded-full bg-[radial-gradient(circle,var(--telemetry-soft)_0%,var(--accent-soft)_40%,transparent_72%)] blur-xl"
      />

      {/* Precision reticle ring */}
      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          opacity: visible ? 0.85 : 0,
          scale: interactive ? 1.85 : 1,
        }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="absolute top-0 left-0 h-2.5 w-2.5 rounded-full border border-telemetry/80 bg-telemetry/25"
      />
    </div>
  );
}
