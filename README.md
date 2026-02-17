# 👻 ghost-route

**Threat-aware, privacy-first routing engine for ground, UAV, and evacuation path planning.**

Live road graph from OpenStreetMap + real CCTV camera data + A\* with configurable threat penalties = routes that adapt to your operational context.

---

## What it does

Most routing engines optimize for time or distance. **ghost-route** adds a third axis: **threat exposure**. It fetches the real road network and mapped surveillance infrastructure from OpenStreetMap, builds a weighted graph, and computes paths that minimize (or maximize) exposure to threats depending on your chosen mode.

| Mode | Description |
|---|---|
| 👁 **Privacy** | Avoid CCTV cameras and checkpoints |
| 🛡 **Safety** | Maximize camera coverage and lit roads |
| ⚡ **Tactical** | Avoid choke points, bridges, known checkpoints |
| 🚨 **Evac** | Redundant paths, avoid all threat clusters |
| 🛸 **UAV** | Avoid no-fly zones and populated areas |

---

## Architecture

```
Overpass API (OSM) ──► Road graph builder ──► A* with threat weights ──► Route
                  └──► CCTV/surveillance  ──► Edge penalty model   ──►
                        node extractor
```

- **Road network**: queried live from Overpass API for the bounding box between origin and destination
- **Camera data**: OpenStreetMap `surveillance=camera` and `surveillance:type=camera` tags
- **Graph**: nodes are road intersections + shape points, edges carry both distance and threat weight
- **A\***: heuristic = haversine distance; edge cost = `distanceM × threatWeight`
- **Threat weight model**: per-mode penalty functions that increase or decrease edge cost based on proximity to threat nodes

---

## Getting started

### Prerequisites

- Node.js 18+
- A [Mapbox GL JS token](https://account.mapbox.com/access-tokens/) (free tier works)

### Install

```bash
git clone https://github.com/FNBIP/ghost-route
cd ghost-route
npm install
cp .env.local.example .env.local
# Edit .env.local and add your Mapbox token
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Usage

1. Select a **routing mode** in the sidebar
2. Enter origin and destination as `lat, lng` coordinates
3. Click **Compute Route**
4. Toggle layers to see camera positions and threat heatmap

---

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 15 (App Router) |
| Map | Mapbox GL JS + react-map-gl |
| State | Zustand |
| Styling | Tailwind CSS v4 |
| Language | TypeScript |
| Road data | OpenStreetMap via Overpass API |
| Routing | Custom A\* on OSM road graph |

---

## Roadmap

- [ ] Click-to-set origin/destination on map
- [ ] Manual threat node placement (checkpoints, incidents)
- [ ] ACLED / GDELT incident feed integration
- [ ] GPX / KML route export
- [ ] UAV altitude layer (3D routing)
- [ ] Multi-route comparison (privacy vs. shortest overlay)
- [ ] Offline mode with pre-downloaded OSM tiles

---

## Research basis

Inspired by [OSRM-CCTV (arXiv:2108.09369)](https://arxiv.org/abs/2108.09369) — the first academic work on CCTV-aware routing — and extended to a production-grade multi-mode threat routing system.

---

## License

MIT

---

## Contributing

Issues and PRs welcome. If you have local CCTV datasets, checkpoint databases, or incident feeds you want integrated, open an issue.
