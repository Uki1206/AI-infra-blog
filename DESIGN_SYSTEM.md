# AI Infra Personal Lab & Notes — Design System

> **Visual Identity**: *Warm Editorial Paper* (Light Mode) × *Precision Obsidian Engineering* (Dark Mode)  
> **Domain**: AI Infrastructure — GPU Architecture, Kernel Optimization, Inference Engines, Distributed Training

---

## 1. Reference Synthesis (12 Benchmark Sites)

| Benchmark | Architectural / Aesthetic Pattern Adopted |
| :--- | :--- |
| **Linear** (`linear.app`) | 1px hairline border discipline, obsidian depth layering, crisp keyboard-first `⌘K` command palette |
| **Vercel** (`vercel.com`) | Technical telemetry badges, monospace precision metrics, ultra-clean grid alignment |
| **Anthropic** (`anthropic.com/research`) | Warm paper editorial canvas, calm authority, generous vertical rhythm for long-form AI writing |
| **Stripe Press** (`press.stripe.com`) | Serif display headlines (`Instrument Serif`) paired with disciplined body typography |
| **Rauno Freiberg** (`rauno.me`) | Tactile micro-interactions, physical spring curves, bespoke geometric SVG mark |
| **Emil Kowalski** (`emilkowal.ski`) | Restraint in motion, smooth `layoutId` pill transitions, zero visual clutter |
| **Paco Coursey** (`paco.me`) | Ultra-clean scannable index rows with aligned monospace dates & muted metadata |
| **Bartosz Ciechanowski** (`ciechanow.ski`) | Interactive explorable explanations embedded inside technical prose |
| **Sam Rose** (`samwho.dev`) | Step-by-step systems visualizers (Ring-AllReduce chunk movement simulator) |
| **Distill.pub** (`distill.pub`) | Three-column wide-screen layout: sticky TOC + 68ch prose + margin sidenotes |
| **Gwern** (`gwern.net`) | Numbered margin `<Sidenote>` annotations and high-density structured technical notes |
| **Lee Robinson** (`leerob.com`) | Writing-first hierarchy, instant navigation, zero bloated decorative chrome |

---

## 2. Dual-Theme Color Architecture (`light-dark()`)

All semantic tokens use native CSS `light-dark(light, dark)` driven by `<meta name="color-scheme" content="light dark">` mapped to `:root` `color-scheme` via `:has()`.

| Token | Light Mode (Warm Editorial Paper) | Dark Mode (Precision Obsidian) | Role |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#F7F5F0` | `#0A0B0E` | Primary canvas background |
| `--bg-surface` | `#FFFFFF` | `#111318` | Elevated Bento & article cards |
| `--bg-recessed` | `#EFECE4` | `#161922` | Code headers, pills, sunken inputs |
| `--text-primary` | `#171614` | `#F2F0EB` | Headings and body text |
| `--text-secondary` | `#5C5852` | `#9499A6` | Subtitles, summaries, secondary labels |
| `--text-muted` | `#8A847B` | `#636978` | Timestamps, hairline captions |
| `--border-subtle` | `rgba(23, 22, 20, 0.10)` | `rgba(255, 255, 255, 0.08)` | 1px structural hairlines |
| `--border-strong` | `rgba(23, 22, 20, 0.20)` | `rgba(255, 255, 255, 0.16)` | Interactive hover borders |
| `--accent` | `#C4532A` (Vermilion) | `#E8764B` (Warm Phosphor) | Primary emphasis, active markers |
| `--accent-soft` | `rgba(196, 83, 42, 0.10)` | `rgba(232, 118, 75, 0.14)` | Highlight chips, active pill fill |
| `--telemetry` | `#0E7490` (Deep Cyan) | `#38BDF8` (Signal Cyan) | Hardware telemetry, bandwidth metrics |

---

## 3. Typography & Rhythm

- **Display / Editorial Titles**: `Instrument Serif` + Chinese fallback (`"Noto Serif SC", "Songti SC", Georgia, serif`) — creates unmistakable editorial authority.
- **UI & Long-Form Prose**: `Inter` + Chinese system UI stack (`"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", sans-serif`) — crisp legibility at 16px–17px with `1.75` line-height and `68ch` max measure.
- **Technical / Code / Telemetry**: `JetBrains Mono` — used for CUDA/Triton/Python blocks, KaTeX variable alignment, dates (`tabular-nums`), and GPU memory readouts.

---

## 4. Motion & Anti-Slop Guardrails

- **Spring Physics**: `type: "spring", stiffness: 380, damping: 32` for tabs, pills (`layoutId`), and tactile micro-interactions.
- **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` across CSS animations, Framer Motion (`MotionConfig reducedMotion="user"`), and the Hero HTML5 `<canvas>` compute matrix.
- **Forbidden Patterns**:
  - No generic purple/indigo neon gradients or glassmorphism blobs.
  - No heavy 3D meshes blocking initial paint.
  - No unstyled browser scrollbars or jarring theme flashes on reload.
