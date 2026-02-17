import dynamic from "next/dynamic";
import ModeSelector from "@/components/ModeSelector";
import RoutePanel from "@/components/RoutePanel";

// GhostMap must be loaded client-side only (Mapbox GL uses browser APIs)
const GhostMap = dynamic(() => import("@/components/GhostMap"), { ssr: false });

export default function Home() {
  return (
    <main className="flex h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="flex w-72 flex-shrink-0 flex-col gap-6 overflow-y-auto border-r border-zinc-800 bg-zinc-900/80 p-4 backdrop-blur">
        {/* Header */}
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            👻 ghost-route
          </h1>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Threat-aware routing engine
          </p>
        </div>

        <ModeSelector />
        <RoutePanel />

        {/* Footer */}
        <div className="mt-auto border-t border-zinc-800 pt-3 text-[10px] text-zinc-600 space-y-0.5">
          <p>Road data: © OpenStreetMap contributors</p>
          <p>CCTV data: OpenStreetMap surveillance tags</p>
          <a
            href="https://arxiv.org/abs/2108.09369"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-500 hover:text-zinc-300 underline"
          >
            Based on OSRM-CCTV research
          </a>
        </div>
      </aside>

      {/* Map */}
      <div className="relative flex-1">
        <GhostMap />
      </div>
    </main>
  );
}
