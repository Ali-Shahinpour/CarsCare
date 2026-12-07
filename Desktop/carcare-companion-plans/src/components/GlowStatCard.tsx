import React from "react";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface GlowStatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  color: "cyan" | "emerald" | "amber" | "rose";
  trend?: string;
}

const colorConfig = {
  cyan: {
    border: "group-hover:border-cyan-500/50",
    glow: "group-hover:shadow-[0_0_40px_-5px_rgba(6,182,212,0.35)]",
    text: "text-cyan-400",
    badge: "bg-cyan-500/10 border-cyan-500/20 text-cyan-300",
    bgGlow: "from-cyan-500/10 to-transparent",
  },
  emerald: {
    border: "group-hover:border-emerald-500/50",
    glow: "group-hover:shadow-[0_0_40px_-5px_rgba(16,185,129,0.35)]",
    text: "text-emerald-400",
    badge: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    bgGlow: "from-emerald-500/10 to-transparent",
  },
  amber: {
    border: "group-hover:border-amber-500/50",
    glow: "group-hover:shadow-[0_0_40px_-5px_rgba(245,158,11,0.35)]",
    text: "text-amber-400",
    badge: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    bgGlow: "from-amber-500/10 to-transparent",
  },
  rose: {
    border: "group-hover:border-rose-500/50",
    glow: "group-hover:shadow-[0_0_40px_-5px_rgba(244,63,94,0.35)]",
    text: "text-rose-400",
    badge: "bg-rose-500/10 border-rose-500/20 text-rose-300",
    bgGlow: "from-rose-500/10 to-transparent",
  },
};

export const GlowStatCard: React.FC<GlowStatCardProps> = ({
  title,
  value,
  unit,
  icon: Icon,
  color,
  trend,
}) => {
  const cfg = colorConfig[color];

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 350, damping: 22 }}
      className={`group relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 backdrop-blur-2xl transition-all duration-300 ${cfg.border} ${cfg.glow} car-card-shine`}
    >
      {/* پس‌زمینه هاله نور */}
      <div
        className={`absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${cfg.bgGlow} blur-3xl transition-all duration-500 group-hover:scale-150`}
      />

      <div className="relative z-10 flex items-center justify-between">
        <span className="text-sm font-medium tracking-wide text-zinc-400">{title}</span>
        <div
          className={`rounded-xl border p-2.5 backdrop-blur-xl transition-transform duration-300 group-hover:scale-110 ${cfg.badge}`}
        >
          <Icon className={`h-5 w-5 ${cfg.text}`} />
        </div>
      </div>

      <div className="relative z-10 mt-5 flex items-baseline gap-2">
        <span className="font-display tabular-nums text-3xl font-black tracking-tight text-white">{value}</span>
        {unit && <span className="text-sm font-semibold text-zinc-500">{unit}</span>}
      </div>

      {trend && (
        <div className="relative z-10 mt-3 flex items-center gap-1.5 text-xs text-zinc-400">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
          {trend}
        </div>
      )}
    </motion.div>
  );
};
