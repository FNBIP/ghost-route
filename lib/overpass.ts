import type { LatLng, OverpassResponse, ThreatNode } from "@/types";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

/** Build an Overpass QL query for CCTV cameras and road network within a bbox */
export function buildQuery(bbox: [number, number, number, number]): string {
  const [south, west, north, east] = bbox;
  const b = `${south},${west},${north},${east}`;
  return `
[out:json][timeout:25];
(
  node["surveillance"](${b});
  node["surveillance:type"="camera"](${b});
  way["highway"~"^(primary|secondary|tertiary|residential|footway|path|cycleway|unclassified)$"](${b});
);
out body geom;
`.trim();
}

/** Compute bounding box around two points with padding */
export function computeBbox(
  a: LatLng,
  b: LatLng,
  paddingDeg = 0.01
): [number, number, number, number] {
  return [
    Math.min(a.lat, b.lat) - paddingDeg,
    Math.min(a.lng, b.lng) - paddingDeg,
    Math.max(a.lat, b.lat) + paddingDeg,
    Math.max(a.lng, b.lng) + paddingDeg,
  ];
}

/** Fetch from Overpass with automatic fallback to mirror on 429/5xx */
async function overpassFetch(query: string): Promise<OverpassResponse> {
  let lastError: Error = new Error("No endpoints available");

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
      });

      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Overpass API error: ${res.status} (tried ${endpoint})`);
        // wait 1s before trying the next mirror
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }

      if (!res.ok) {
        throw new Error(`Overpass API error: ${res.status}`);
      }

      return res.json();
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
  }

  throw lastError;
}

/**
 * Single Overpass call that returns both road ways and CCTV camera nodes.
 * Avoids the double-request problem that triggers 429s.
 */
export async function fetchOSMData(
  origin: LatLng,
  destination: LatLng
): Promise<{ overpassData: OverpassResponse; cameras: ThreatNode[] }> {
  const bbox = computeBbox(origin, destination, 0.015);
  const query = buildQuery(bbox);
  const overpassData = await overpassFetch(query);

  const cameras: ThreatNode[] = overpassData.elements
    .filter((el) => el.type === "node" && "lat" in el)
    .map((el) => {
      if (el.type !== "node") throw new Error("unreachable");
      return {
        id: `cctv-${el.id}`,
        type: "cctv" as const,
        position: { lat: el.lat, lng: el.lon },
        radius: 30,
        label: el.tags?.description ?? el.tags?.operator ?? "Surveillance camera",
        severity: 0.7,
      };
    });

  return { overpassData, cameras };
}

// Keep these exports for any direct consumers
export async function fetchSurveillanceNodes(
  origin: LatLng,
  destination: LatLng
): Promise<ThreatNode[]> {
  const { cameras } = await fetchOSMData(origin, destination);
  return cameras;
}

export async function fetchRoadNetwork(
  origin: LatLng,
  destination: LatLng
): Promise<OverpassResponse> {
  const { overpassData } = await fetchOSMData(origin, destination);
  return overpassData;
}
