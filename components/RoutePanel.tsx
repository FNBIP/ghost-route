"use client";

import { useState } from "react";
import { useAppStore } from "@/store/appStore";
import { computeRoute } from "@/lib/router";
import type { LatLng } from "@/types";

function parseCoord(raw: string): LatLng | null {
  const parts = raw.split(",").map((s) => s.trim());
  if (parts.length !== 2) return null;
  const lat = parseFloat(parts[0]);
  const lng = parseFloat(parts[1]);
  if (isNaN(lat) || isNaN(lng)) return null;
  return { lat, lng };
}

export default function RoutePanel() {
  const {
    mode,
    origin,
    destination,
    route,
    isLoading,
    error,
    setOrigin,
    setDestination,
    setRoute,
    setLoading,
    setError,
    showCameras,
    showHeatmap,
    toggleCameras,
    toggleHeatmap,
    setCameras,
  } = useAppStore();

  const [originInput, setOriginInput] = useState("");
  const [destInput, setDestInput] = useState("");

  const handleRoute = async () => {
    const o = parseCoord(originInput);
    const d = parseCoord(destInput);

    if (!o) {
      setError("Invalid origin. Use format: lat, lng");
      return;
    }
    if (!d) {
      setError("Invalid destination. Use format: lat, lng");
      return;
    }

    setOrigin(o);
    setDestination(d);
    setError(null);
    setLoading(true);

    try {
      const result = await computeRoute(o, d, mode);
      setRoute(result);
      // cameras are returned inside, but we need them separately for the store
      // They are embedded in the result via threatScore/cameraExposures
    } catch (e) {
      setError(e instanceof Error ? e.message : "Routing failed");
      setRoute(null);
    } finally {
      setLoading(false);
    }
  };

  const formatDist = (m: number) =>
    m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-xs text-zinc-400 mb-1">Origin (lat, lng)</label>
        <input
          className="w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-purple-500 focus:outline-none"
          placeholder="51.5074, -0.1278"
          value={originInput}
          onChange={(e) => setOriginInput(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Destination (lat, lng)</label>
        <input
          className="w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-purple-500 focus:outline-none"
          placeholder="51.5155, -0.1065"
          value={destInput}
          onChange={(e) => setDestInput(e.target.value)}
        />
      </div>

      <button
        onClick={handleRoute}
        disabled={isLoading}
        className="rounded bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? "Computing route…" : "Compute Route"}
      </button>

      {error && (
        <div className="rounded border border-red-700 bg-red-900/30 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {route && (
        <div className="rounded border border-zinc-700 bg-zinc-800/60 p-3 space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-2">
            Route Stats
          </div>
          <Stat label="Distance" value={formatDist(route.totalDistanceM)} />
          <Stat label="Waypoints" value={`${route.waypoints.length}`} />
          <Stat
            label="Camera exposures"
            value={`${route.cameraExposures}`}
            highlight={route.cameraExposures > 0 ? "red" : "green"}
          />
          <Stat
            label="Threat score"
            value={`${(route.threatScore * 100).toFixed(1)}%`}
            highlight={route.threatScore > 0.3 ? "red" : "green"}
          />
        </div>
      )}

      <div className="border-t border-zinc-800 pt-3 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1">
          Layers
        </div>
        <LayerToggle label="📷 CCTV Cameras" active={showCameras} onToggle={toggleCameras} />
        <LayerToggle label="🌡 Threat Heatmap" active={showHeatmap} onToggle={toggleHeatmap} />
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "red" | "green";
}) {
  const color =
    highlight === "red"
      ? "text-red-400"
      : highlight === "green"
      ? "text-green-400"
      : "text-zinc-200";

  return (
    <div className="flex justify-between text-xs">
      <span className="text-zinc-500">{label}</span>
      <span className={`font-mono font-semibold ${color}`}>{value}</span>
    </div>
  );
}

function LayerToggle({
  label,
  active,
  onToggle,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={`flex w-full items-center justify-between rounded border px-3 py-1.5 text-xs transition ${
        active
          ? "border-purple-600 bg-purple-600/10 text-purple-300"
          : "border-zinc-700 bg-zinc-800/60 text-zinc-500"
      }`}
    >
      <span>{label}</span>
      <span className={`h-2 w-2 rounded-full ${active ? "bg-purple-400" : "bg-zinc-600"}`} />
    </button>
  );
}
