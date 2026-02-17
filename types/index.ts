export type RoutingMode = "privacy" | "safety" | "tactical" | "evac" | "uav";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ThreatNode {
  id: string;
  type: "cctv" | "checkpoint" | "chokepoint" | "incident" | "no_fly";
  position: LatLng;
  /** radius in meters this node affects */
  radius: number;
  label?: string;
  timestamp?: string;
  severity?: number; // 0-1
}

export interface GraphNode {
  id: string;
  position: LatLng;
  neighbors: GraphEdge[];
}

export interface GraphEdge {
  to: string;
  distanceM: number;
  /** penalty multiplier applied by routing mode */
  threatWeight: number;
}

export interface RouteResult {
  waypoints: LatLng[];
  totalDistanceM: number;
  threatScore: number; // 0-1, lower = safer for privacy mode
  cameraExposures: number;
  mode: RoutingMode;
}

export interface OverpassCamera {
  type: "node";
  id: number;
  lat: number;
  lon: number;
  tags?: {
    surveillance?: string;
    "surveillance:type"?: string;
    operator?: string;
    description?: string;
  };
}

export interface OverpassWay {
  type: "way";
  id: number;
  nodes: number[];
  geometry: Array<{ lat: number; lon: number }>;
  tags?: {
    highway?: string;
    name?: string;
    oneway?: string;
    access?: string;
  };
}

export type OverpassElement = OverpassCamera | OverpassWay;

export interface OverpassResponse {
  elements: OverpassElement[];
}

export interface AppState {
  mode: RoutingMode;
  origin: LatLng | null;
  destination: LatLng | null;
  route: RouteResult | null;
  cameras: ThreatNode[];
  isLoading: boolean;
  error: string | null;
  showCameras: boolean;
  showHeatmap: boolean;
  setMode: (mode: RoutingMode) => void;
  setOrigin: (pt: LatLng | null) => void;
  setDestination: (pt: LatLng | null) => void;
  setRoute: (route: RouteResult | null) => void;
  setCameras: (cameras: ThreatNode[]) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  toggleCameras: () => void;
  toggleHeatmap: () => void;
}
