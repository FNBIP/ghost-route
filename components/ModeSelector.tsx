"use client";

import { useAppStore } from "@/store/appStore";
import type { RoutingMode } from "@/types";

const MODES: { id: RoutingMode; label: string; icon: string; description: string }[] = [
  {
    id: "privacy",
    label: "Privacy",
    icon: "👁",
    description: "Avoid surveillance cameras & checkpoints",
  },
  {
    id: "safety",
    label: "Safety",
    icon: "🛡",
    description: "Maximize camera coverage & lit roads",
  },
  {
    id: "tactical",
    label: "Tactical",
    icon: "⚡",
    description: "Avoid choke points & known checkpoints",
  },
  {
    id: "evac",
    label: "Evac",
    icon: "🚨",
    description: "Redundant paths, avoid all threats",
  },
  {
    id: "uav",
    label: "UAV",
    icon: "🛸",
    description: "Avoid no-fly zones & populated areas",
  },
];

const MODE_COLORS: Record<RoutingMode, string> = {
  privacy: "border-purple-500 bg-purple-500/20 text-purple-300",
  safety: "border-green-500 bg-green-500/20 text-green-300",
  tactical: "border-orange-500 bg-orange-500/20 text-orange-300",
  evac: "border-red-500 bg-red-500/20 text-red-300",
  uav: "border-cyan-500 bg-cyan-500/20 text-cyan-300",
};

const MODE_INACTIVE = "border-zinc-700 bg-zinc-800/60 text-zinc-400 hover:border-zinc-500";

export default function ModeSelector() {
  const { mode, setMode } = useAppStore();

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1">
        Routing Mode
      </span>
      {MODES.map((m) => (
        <button
          key={m.id}
          onClick={() => setMode(m.id)}
          className={`flex items-start gap-2 rounded border px-3 py-2 text-left transition-all ${
            mode === m.id ? MODE_COLORS[m.id] : MODE_INACTIVE
          }`}
        >
          <span className="text-base leading-none mt-0.5">{m.icon}</span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold leading-tight">{m.label}</span>
            <span className="text-[10px] leading-snug opacity-70 mt-0.5">{m.description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
