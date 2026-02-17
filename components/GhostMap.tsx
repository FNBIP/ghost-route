"use client";

import { useEffect, useRef, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useAppStore } from "@/store/appStore";
import type { LatLng } from "@/types";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

const MODE_COLORS: Record<string, string> = {
  privacy: "#a855f7",
  safety: "#22c55e",
  tactical: "#f97316",
  evac: "#ef4444",
  uav: "#06b6d4",
};

export default function GhostMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const originMarker = useRef<mapboxgl.Marker | null>(null);
  const destMarker = useRef<mapboxgl.Marker | null>(null);

  const { route, cameras, showCameras, showHeatmap, mode, setOrigin, setDestination } =
    useAppStore();

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [0, 51.5],
      zoom: 12,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "bottom-right");
    map.current.addControl(new mapboxgl.GeolocateControl({ trackUserLocation: false }), "bottom-right");

    map.current.on("load", () => {
      const m = map.current!;

      // Route line source
      m.addSource("route", {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } },
      });
      m.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": MODE_COLORS[mode] ?? "#a855f7",
          "line-width": 4,
          "line-opacity": 0.9,
        },
      });

      // Camera circles source
      m.addSource("cameras", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addLayer({
        id: "camera-circles",
        type: "circle",
        source: "cameras",
        paint: {
          "circle-radius": 6,
          "circle-color": "#ef4444",
          "circle-opacity": 0.8,
          "circle-stroke-width": 1,
          "circle-stroke-color": "#fca5a5",
        },
      });

      // Heatmap layer
      m.addLayer({
        id: "camera-heatmap",
        type: "heatmap",
        source: "cameras",
        paint: {
          "heatmap-radius": 40,
          "heatmap-weight": 1,
          "heatmap-intensity": 1,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0, "rgba(0,0,0,0)",
            0.3, "rgba(239,68,68,0.3)",
            0.7, "rgba(239,68,68,0.7)",
            1, "rgba(239,68,68,1)",
          ],
          "heatmap-opacity": 0.6,
        },
      });

      m.setLayoutProperty("camera-heatmap", "visibility", "none");
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update route line color when mode changes
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    map.current.setPaintProperty("route-line", "line-color", MODE_COLORS[mode] ?? "#a855f7");
  }, [mode]);

  // Update route line when route changes
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    const src = map.current.getSource("route") as mapboxgl.GeoJSONSource | undefined;
    if (!src) return;

    if (!route) {
      src.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } });
      return;
    }

    const coords = route.waypoints.map((p) => [p.lng, p.lat]);
    src.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: coords },
    });

    map.current.setPaintProperty("route-line", "line-color", MODE_COLORS[route.mode] ?? "#a855f7");

    // Fit bounds
    if (coords.length > 1) {
      const bounds = coords.reduce(
        (b, c) => b.extend(c as [number, number]),
        new mapboxgl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number])
      );
      map.current.fitBounds(bounds, { padding: 60, duration: 800 });
    }
  }, [route]);

  // Update camera layer
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    const src = map.current.getSource("cameras") as mapboxgl.GeoJSONSource | undefined;
    if (!src) return;

    src.setData({
      type: "FeatureCollection",
      features: cameras.map((c) => ({
        type: "Feature",
        properties: { label: c.label },
        geometry: { type: "Point", coordinates: [c.position.lng, c.position.lat] },
      })),
    });
  }, [cameras]);

  // Toggle camera circles visibility
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    map.current.setLayoutProperty("camera-circles", "visibility", showCameras ? "visible" : "none");
  }, [showCameras]);

  // Toggle heatmap visibility
  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    map.current.setLayoutProperty("camera-heatmap", "visibility", showHeatmap ? "visible" : "none");
  }, [showHeatmap]);

  // Update origin/destination markers
  useEffect(() => {
    const { origin, destination } = useAppStore.getState();

    if (origin && map.current) {
      if (originMarker.current) originMarker.current.remove();
      originMarker.current = new mapboxgl.Marker({ color: "#22c55e" })
        .setLngLat([origin.lng, origin.lat])
        .addTo(map.current);
    }

    if (destination && map.current) {
      if (destMarker.current) destMarker.current.remove();
      destMarker.current = new mapboxgl.Marker({ color: "#ef4444" })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map.current);
    }
  });

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full" />
      {!MAPBOX_TOKEN && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/80">
          <div className="rounded border border-yellow-600 bg-yellow-900/40 px-6 py-4 text-sm text-yellow-300 max-w-sm text-center">
            <strong>Mapbox token missing.</strong>
            <br />
            Add <code className="bg-zinc-800 px-1 rounded">NEXT_PUBLIC_MAPBOX_TOKEN</code> to{" "}
            <code className="bg-zinc-800 px-1 rounded">.env.local</code>
          </div>
        </div>
      )}
    </div>
  );
}
