import type { GraphNode, LatLng } from "@/types";
import { haversineM } from "./graph";

interface AStarNode {
  id: string;
  g: number; // cost from start
  h: number; // heuristic to goal
  f: number; // g + h
  parent: string | null;
}

/**
 * A* pathfinding on a weighted graph.
 * Edge cost = distanceM * threatWeight
 * Heuristic = haversine distance to goal (admissible)
 */
export function astar(
  graph: Map<string, GraphNode>,
  startId: string,
  goalId: string
): string[] | null {
  const goal = graph.get(goalId);
  if (!goal || !graph.has(startId)) return null;

  const open = new Map<string, AStarNode>();
  const closed = new Set<string>();
  const cameFrom = new Map<string, string | null>();

  const h = (nodeId: string): number => {
    const n = graph.get(nodeId);
    if (!n) return Infinity;
    return haversineM(n.position, goal.position);
  };

  open.set(startId, {
    id: startId,
    g: 0,
    h: h(startId),
    f: h(startId),
    parent: null,
  });

  cameFrom.set(startId, null);

  while (open.size > 0) {
    // pick node with lowest f
    let current: AStarNode | null = null;
    for (const node of open.values()) {
      if (!current || node.f < current.f) current = node;
    }

    if (!current) break;

    if (current.id === goalId) {
      return reconstructPath(cameFrom, goalId);
    }

    open.delete(current.id);
    closed.add(current.id);

    const node = graph.get(current.id);
    if (!node) continue;

    for (const edge of node.neighbors) {
      if (closed.has(edge.to)) continue;

      const tentativeG = current.g + edge.distanceM * edge.threatWeight;
      const existing = open.get(edge.to);

      if (!existing || tentativeG < existing.g) {
        cameFrom.set(edge.to, current.id);
        const hVal = h(edge.to);
        open.set(edge.to, {
          id: edge.to,
          g: tentativeG,
          h: hVal,
          f: tentativeG + hVal,
          parent: current.id,
        });
      }
    }
  }

  return null; // no path found
}

function reconstructPath(
  cameFrom: Map<string, string | null>,
  goalId: string
): string[] {
  const path: string[] = [];
  let current: string | null = goalId;

  while (current !== null) {
    path.unshift(current);
    current = cameFrom.get(current) ?? null;
  }

  return path;
}

/** Compute how many cameras a path passes near */
export function countCameraExposures(
  path: LatLng[],
  cameras: { position: LatLng; radius: number }[],
  exposureRadiusM = 40
): number {
  let count = 0;
  for (const camera of cameras) {
    for (const point of path) {
      if (haversineM(point, camera.position) <= exposureRadiusM) {
        count++;
        break; // count each camera once
      }
    }
  }
  return count;
}

/** Compute a 0-1 threat score for the path */
export function computeThreatScore(
  path: LatLng[],
  cameras: { position: LatLng; radius: number }[]
): number {
  if (cameras.length === 0 || path.length === 0) return 0;
  const exposures = countCameraExposures(path, cameras);
  return Math.min(1, exposures / cameras.length);
}
