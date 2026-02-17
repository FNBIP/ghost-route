import type { LatLng, GraphNode, ThreatNode, OverpassWay } from "@/types";

/** Haversine distance in meters between two lat/lng points */
export function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const φ1 = (a.lat * Math.PI) / 180;
  const φ2 = (b.lat * Math.PI) / 180;
  const Δφ = ((b.lat - a.lat) * Math.PI) / 180;
  const Δλ = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/**
 * Compute how much a road segment midpoint is "exposed" to nearby threat nodes.
 * Returns a weight multiplier: 1.0 = no threat, higher = more penalized.
 */
function computeThreatWeight(
  midpoint: LatLng,
  threats: ThreatNode[],
  mode: "privacy" | "safety" | "tactical" | "evac" | "uav"
): number {
  let weight = 1.0;

  for (const threat of threats) {
    const dist = haversineM(midpoint, threat.position);
    if (dist > threat.radius * 3) continue; // outside influence zone

    const proximity = Math.max(0, 1 - dist / (threat.radius * 3));
    const severity = threat.severity ?? 0.5;

    switch (mode) {
      case "privacy":
        // penalize all surveillance heavily
        if (threat.type === "cctv") weight += proximity * severity * 10;
        if (threat.type === "checkpoint") weight += proximity * severity * 15;
        break;

      case "safety":
        // prefer camera-covered roads (camera = bonus, lower weight)
        if (threat.type === "cctv") weight -= proximity * severity * 5;
        if (threat.type === "incident") weight += proximity * severity * 8;
        break;

      case "tactical":
        // avoid choke points and checkpoints, ignore cameras
        if (threat.type === "chokepoint") weight += proximity * severity * 20;
        if (threat.type === "checkpoint") weight += proximity * severity * 20;
        if (threat.type === "incident") weight += proximity * severity * 10;
        break;

      case "evac":
        // avoid all threats, prioritize open roads
        weight += proximity * severity * 8;
        break;

      case "uav":
        // avoid no-fly zones and populated chokepoints
        if (threat.type === "no_fly") weight += proximity * severity * 100;
        if (threat.type === "chokepoint") weight += proximity * severity * 5;
        break;
    }
  }

  return Math.max(0.1, weight); // never zero
}

/** Build a routing graph from Overpass ways + threat nodes */
export function buildGraph(
  ways: OverpassWay[],
  threats: ThreatNode[],
  mode: "privacy" | "safety" | "tactical" | "evac" | "uav"
): Map<string, GraphNode> {
  const nodes = new Map<string, GraphNode>();

  const nodeKey = (lat: number, lng: number): string =>
    `${lat.toFixed(6)},${lng.toFixed(6)}`;

  const getOrCreate = (lat: number, lng: number): GraphNode => {
    const key = nodeKey(lat, lng);
    if (!nodes.has(key)) {
      nodes.set(key, { id: key, position: { lat, lng }, neighbors: [] });
    }
    return nodes.get(key)!;
  };

  for (const way of ways) {
    if (!way.geometry || way.geometry.length < 2) continue;

    const geom = way.geometry;
    const isOneway = way.tags?.oneway === "yes";

    for (let i = 0; i < geom.length - 1; i++) {
      const a = geom[i];
      const b = geom[i + 1];

      const nodeA = getOrCreate(a.lat, a.lon);
      const nodeB = getOrCreate(b.lat, b.lon);

      const dist = haversineM(nodeA.position, nodeB.position);
      const midpoint: LatLng = {
        lat: (a.lat + b.lat) / 2,
        lng: (a.lon + b.lon) / 2,
      };

      const threatWeight = computeThreatWeight(midpoint, threats, mode);

      // A → B
      nodeA.neighbors.push({
        to: nodeB.id,
        distanceM: dist,
        threatWeight,
      });

      // B → A (unless oneway)
      if (!isOneway) {
        nodeB.neighbors.push({
          to: nodeA.id,
          distanceM: dist,
          threatWeight,
        });
      }
    }
  }

  return nodes;
}

/** Find the graph node closest to a lat/lng */
export function nearestNode(
  graph: Map<string, GraphNode>,
  point: LatLng
): GraphNode | null {
  let best: GraphNode | null = null;
  let bestDist = Infinity;

  for (const node of graph.values()) {
    const d = haversineM(node.position, point);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }

  return best;
}
