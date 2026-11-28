import { cn } from "@/lib/utils";

export type PackSkinId = "obsidian" | "copper" | "prism" | "ceramic" | "emerald";

export interface PackSkin {
  id: PackSkinId;
  name: string;
  subtitle: string;
  seriesCode: string;
  cardClass: string;
  stripClass: string;
  crimpClass: string;
  isLight: boolean;
  accentBadgeClass: string;
  slitGradient: string;
  chipLabel: string;
  dotClass: string;
}

export const PACK_SKINS: PackSkin[] = [
  {
    id: "obsidian",
    name: "黑曜钛金",
    subtitle: "芯片算子版 · GPU SM DIE",
    seriesCode: "SERIES 01 // KERNEL",
    cardClass: "gacha-skin-obsidian text-white",
    stripClass: "from-[#222838] to-[#131826] text-white border-white/18",
    crimpClass: "gacha-crimp-band",
    isLight: false,
    accentBadgeClass: "border-sky-400/40 bg-sky-400/12 text-sky-300",
    slitGradient: "from-sky-400 via-cyan-300 to-teal-300",
    chipLabel: "SM_90",
    dotClass: "bg-sky-400",
  },
  {
    id: "copper",
    name: "日冕熔铜",
    subtitle: "推理加速版 · SPECULATIVE",
    seriesCode: "SERIES 02 // INFER",
    cardClass: "gacha-skin-copper text-white",
    stripClass: "from-[#35201a] to-[#1e1210] text-amber-50 border-amber-300/20",
    crimpClass: "gacha-crimp-band",
    isLight: false,
    accentBadgeClass: "border-amber-400/45 bg-amber-400/14 text-amber-200",
    slitGradient: "from-amber-300 via-orange-400 to-rose-400",
    chipLabel: "DRAFT_O(1)",
    dotClass: "bg-orange-400",
  },
  {
    id: "prism",
    name: "全息极光",
    subtitle: "架构终面版 · ARCH PRISM",
    seriesCode: "SERIES 03 // SYSTEM",
    cardClass: "gacha-skin-prism text-white",
    stripClass: "from-[#29203f] to-[#171229] text-fuchsia-50 border-fuchsia-300/22",
    crimpClass: "gacha-crimp-band",
    isLight: false,
    accentBadgeClass: "border-fuchsia-400/45 bg-fuchsia-400/15 text-fuchsia-200",
    slitGradient: "from-fuchsia-400 via-sky-300 to-amber-300",
    chipLabel: "UR_PRISM",
    dotClass: "bg-fuchsia-400",
  },
  {
    id: "ceramic",
    name: "霜白陶瓷",
    subtitle: "实验室限定 · LAB EDITION",
    seriesCode: "SERIES 04 // LAB ED.",
    cardClass: "gacha-skin-ceramic text-[#161513]",
    stripClass: "from-[#ebe5d9] to-[#dcd4c5] text-[#161513] border-black/15",
    crimpClass: "gacha-crimp-band-light",
    isLight: true,
    accentBadgeClass: "border-[#c24d27]/40 bg-[#c24d27]/10 text-[#a13a18]",
    slitGradient: "from-orange-500 via-amber-400 to-cyan-400",
    chipLabel: "LAB_04",
    dotClass: "bg-[#c24d27]",
  },
  {
    id: "emerald",
    name: "翠绿晶圆",
    subtitle: "集群互联版 · RING FABRIC",
    seriesCode: "SERIES 05 // CLUSTER",
    cardClass: "gacha-skin-emerald text-white",
    stripClass: "from-[#122e28] to-[#0a1c19] text-emerald-50 border-emerald-300/20",
    crimpClass: "gacha-crimp-band",
    isLight: false,
    accentBadgeClass: "border-emerald-400/45 bg-emerald-400/12 text-emerald-200",
    slitGradient: "from-emerald-300 via-teal-300 to-amber-300",
    chipLabel: "NVLINK_8X",
    dotClass: "bg-emerald-400",
  },
];

export function getPackSkin(id: PackSkinId): PackSkin {
  return PACK_SKINS.find((s) => s.id === id) ?? PACK_SKINS[0];
}

export function PackEmblemSvg({
  skinId,
  className,
}: {
  skinId: PackSkinId;
  className?: string;
}) {
  if (skinId === "obsidian") {
    // GPU Die / Tensor Tile Matrix Emblem
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <rect x="26" y="26" width="68" height="68" rx="10" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
        <rect x="38" y="38" width="44" height="44" rx="5" stroke="#38bdf8" strokeWidth="1.6" />
        <path d="M52 38v44M68 38v44M38 52h44M38 68h44" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1.2" />
        <path d="M42 16v10M60 16v10M78 16v10M42 94v10M60 94v10M78 94v10M16 42h10M16 60h10M16 78h10M94 42h10M94 60h10M94 78h10" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="60" cy="60" r="5" fill="#38bdf8" />
      </svg>
    );
  }

  if (skinId === "copper") {
    // Speculative Wave / Octahedron Crystal Emblem
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <polygon points="60,16 98,60 60,104 22,60" stroke="#fb923c" strokeWidth="1.8" fill="#fb923c" fillOpacity="0.06" />
        <polygon points="60,30 84,60 60,90 36,60" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
        <path d="M22 60h76M60 16v88" stroke="#fdba74" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="60" cy="60" r="8" stroke="#fb923c" strokeWidth="2" />
        <circle cx="60" cy="60" r="2.5" fill="#fde68a" />
      </svg>
    );
  }

  if (skinId === "prism") {
    // Orbital Constellation & Triangular Prism Emblem
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(-24 60 60)" stroke="#e879f9" strokeOpacity="0.65" strokeWidth="1.4" />
        <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(24 60 60)" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="1.4" />
        <polygon points="60,28 88,78 32,78" stroke="currentColor" strokeWidth="1.8" fill="#c084fc" fillOpacity="0.1" />
        <circle cx="60" cy="28" r="3" fill="#fde047" />
        <circle cx="88" cy="78" r="3" fill="#38bdf8" />
        <circle cx="32" cy="78" r="3" fill="#e879f9" />
      </svg>
    );
  }

  if (skinId === "ceramic") {
    // Swiss Precision Crosshair & Calibration Scale
    return (
      <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="38" stroke="#161513" strokeOpacity="0.28" strokeWidth="1.4" strokeDasharray="4 4" />
        <circle cx="60" cy="60" r="25" stroke="#c24d27" strokeWidth="1.8" />
        <path d="M60 12v18M60 90v18M12 60h18M90 60h18" stroke="#161513" strokeOpacity="0.65" strokeWidth="1.5" />
        <path d="M44 60h32M60 44v32" stroke="#c24d27" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="4" fill="#c24d27" />
      </svg>
    );
  }

  // emerald: Ring-AllReduce Topology Emblem
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <circle cx="60" cy="60" r="34" stroke="#34d399" strokeOpacity="0.55" strokeWidth="1.6" />
      <circle cx="60" cy="60" r="20" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 3" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const cx = 60 + Math.cos(rad) * 34;
        const cy = 60 + Math.sin(rad) * 34;
        return <circle key={deg} cx={cx} cy={cy} r="4" fill={deg % 90 === 0 ? "#fbbf24" : "#34d399"} />;
      })}
      <circle cx="60" cy="60" r="6" stroke="#34d399" strokeWidth="1.6" />
    </svg>
  );
}

export function MiniFoilPack({
  skinId,
  label,
  tag,
  className,
}: {
  skinId: PackSkinId;
  label: string;
  tag: string;
  className?: string;
}) {
  const skin = getPackSkin(skinId);
  return (
    <div
      className={cn(
        "relative flex h-[136px] w-[96px] flex-col justify-between overflow-hidden rounded-lg border shadow-lg select-none",
        skin.isLight ? "border-black/20" : "border-white/20",
        skin.cardClass,
        className
      )}
    >
      {/* Top Crimp Bar */}
      <div
        className={cn(
          "flex h-4 items-center justify-between border-b px-1.5 font-mono text-[7px] font-bold tracking-wider",
          skin.isLight ? "border-black/15" : "border-white/15",
          skin.crimpClass
        )}
      >
        <span>{tag}</span>
        <span>▲</span>
      </div>

      {/* Center Emblem */}
      <div className="flex flex-1 flex-col items-center justify-center px-1.5 text-center">
        <PackEmblemSvg skinId={skinId} className="h-11 w-11 opacity-95" />
        <span className="mt-1 font-mono text-[8px] font-bold tracking-tight">{label}</span>
      </div>

      {/* Bottom Crimp Bar */}
      <div
        className={cn(
          "h-3 border-t",
          skin.isLight ? "border-black/15" : "border-white/15",
          skin.crimpClass
        )}
      />
    </div>
  );
}
