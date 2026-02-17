import type { LatLng, OverpassResponse, ThreatNode } from "@/types";

const OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";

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

/** Fetch Overpass data and extract CCTV threat nodes */
export async function fetchSurveillanceNodes(
  origin: LatLng,
  destination: LatLng
): Promise<ThreatNode[]> {
  const bbox = computeBbox(origin, destination, 0.015);
  const query = buildQuery(bbox);

  const res = await fetch(OVERPASS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) throw new Error(`Overpass API error: ${res.status}`);

  const data: OverpassResponse = await res.json();

  return data.elements
    .filter((el) => el.type === "node" && "lat" in el)
    .map((el) => {
      if (el.type !== "node") throw new Error("unreachable");
      return {
        id: `cctv-${el.id}`,
        type: "cctv" as const,
        position: { lat: el.lat, lng: el.lon },
        radius: 30, // 30m default camera coverage radius
        label: el.tags?.description ?? el.tags?.operator ?? "Surveillance camera",
        severity: 0.7,
      };
    });
}

/** Fetch road network ways from Overpass */
export async function fetchRoadNetwork(
  origin: LatLng,
  destination: LatLng
): Promise<OverpassResponse> {
  const bbox = computeBbox(origin, destination, 0.015);
  const query = buildQuery(bbox);

  const res = await fetch(OVERPASS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) throw new Error(`Overpass API error: ${res.status}`);

  return res.json();
}
