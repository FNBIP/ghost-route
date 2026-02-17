import type { LatLng, RouteResult, ThreatNode, RoutingMode } from "@/types";
import { fetchOSMData } from "./overpass";
import { buildGraph, nearestNode, haversineM } from "./graph";
import { astar, computeThreatScore, countCameraExposures } from "./astar";

export async function computeRoute(
  origin: LatLng,
  destination: LatLng,
  mode: RoutingMode,
  extraThreats: ThreatNode[] = []
): Promise<RouteResult> {
  // 1. Single Overpass call — returns both road network and cameras
  const { overpassData, cameras } = await fetchOSMData(origin, destination);

  const allThreats = [...cameras, ...extraThreats];

  // 2. Extract ways
  const ways = overpassData.elements.filter((el) => el.type === "way") as Parameters<
    typeof buildGraph
  >[0];

  if (ways.length === 0) {
    throw new Error(
      "No road network data found for this area. Try a different location."
    );
  }

  // 3. Build weighted graph
  const graph = buildGraph(ways, allThreats, mode);

  // 4. Find nearest graph nodes to origin/destination
  const startNode = nearestNode(graph, origin);
  const goalNode = nearestNode(graph, destination);

  if (!startNode || !goalNode) {
    throw new Error("Could not find a road node near your start or end point.");
  }

  // 5. Run A*
  const pathIds = astar(graph, startNode.id, goalNode.id);

  if (!pathIds || pathIds.length === 0) {
    throw new Error(
      "No route found. The area may have insufficient road data, or the routing mode is too restrictive."
    );
  }

  // 6. Build waypoints array
  const waypoints: LatLng[] = pathIds.map((id) => graph.get(id)!.position);

  // 7. Compute total distance (static import, no dynamic import in loop)
  let totalDistanceM = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalDistanceM += haversineM(waypoints[i], waypoints[i + 1]);
  }

  const threatScore = computeThreatScore(waypoints, cameras);
  const cameraExposures = countCameraExposures(waypoints, cameras);

  return {
    waypoints,
    totalDistanceM,
    threatScore,
    cameraExposures,
    mode,
  };
}
