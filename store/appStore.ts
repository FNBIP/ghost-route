import { create } from "zustand";
import type { AppState, LatLng, RouteResult, ThreatNode, RoutingMode } from "@/types";

export const useAppStore = create<AppState>((set) => ({
  mode: "privacy",
  origin: null,
  destination: null,
  route: null,
  cameras: [],
  isLoading: false,
  error: null,
  showCameras: true,
  showHeatmap: false,

  setMode: (mode: RoutingMode) => set({ mode, route: null }),
  setOrigin: (origin: LatLng | null) => set({ origin, route: null }),
  setDestination: (destination: LatLng | null) => set({ destination, route: null }),
  setRoute: (route: RouteResult | null) => set({ route }),
  setCameras: (cameras: ThreatNode[]) => set({ cameras }),
  setLoading: (isLoading: boolean) => set({ isLoading }),
  setError: (error: string | null) => set({ error }),
  toggleCameras: () => set((s) => ({ showCameras: !s.showCameras })),
  toggleHeatmap: () => set((s) => ({ showHeatmap: !s.showHeatmap })),
}));
