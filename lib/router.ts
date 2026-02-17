import type { LatLng, RouteResult, ThreatNode, RoutingMode } from "@/types";
import { fetchRoadNetwork, fetchSurveillanceNodes } from "./overpass";
import { buildGraph, nearestNode } from "./graph";
import { astar, computeThreatScore, countCameraExposures } from "./astar";

export async function computeRoute(
  origin: LatLng,
  destination: LatLng,
  mode: RoutingMode,
  extraThreats: ThreatNode[] = []
): Promise<RouteResult> {
  // 1. Fetch OSM data in parallel
  const [overpassData, cameras] = await Promise.all([
    fetchRoadNetwork(origin, destination),
    fetchSurveillanceNodes(origin, destination),
  ]);

  const allThreats = [...cameras, ...extraThreats];

  // 2. Extract ways from Overpass response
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
  const waypoints: LatLng[] = pathIds.map((id) => {
    const node = graph.get(id)!;
    return node.position;
  });

  // 7. Compute metrics
  let totalDistanceM = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const { haversineM } = await import("./graph");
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
