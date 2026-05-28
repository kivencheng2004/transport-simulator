import { useEffect, useRef } from "react";
import * as L from "leaflet";
import { useWorldStore } from "../store/useWorldStore";
import type { LatLng, Line, Station } from "../types";
import { closestPointOnPath } from "../utils/geo";
import { BASE_LAYERS, OVERLAYS } from "../constants";

const DEFAULT_CENTER: [number, number] = [35.6812, 139.7671]; // Tokyo Station
const DEFAULT_ZOOM = 12;

/**
 * Interactive map editor. Renders all lines, stations, and editing handles
 * with Leaflet. Imperatively syncs Leaflet layers to the Zustand world state.
 *
 * Why imperative and not react-leaflet? Three reasons:
 *  1. Vertex dragging needs to update polylines at 60fps without re-creating
 *     marker DOM nodes (which would lose pointer capture).
 *  2. We need pixel-space hit-testing to snap stations to the nearest line.
 *  3. The set of layers per entity (line, label, vertices, station, label)
 *     is non-trivial — a manual diff keeps it explicit and debuggable.
 */
export function MapView() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Layer registries, keyed by entity ID.
  const lineLayersRef = useRef<Map<string, L.Polyline>>(new Map());
  const lineLabelsRef = useRef<Map<string, L.Marker>>(new Map());
  const stationLayersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const stationLabelsRef = useRef<Map<string, L.Marker>>(new Map());
  const vertexLayersRef = useRef<L.Marker[]>([]);
  const ghostMarkerRef = useRef<L.CircleMarker | null>(null);
  // Base + overlay tile layers are swapped in response to map-settings changes;
  // we keep references so we can remove the old layer on a switch.
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const baseLayerIdRef = useRef<string | null>(null);
  const overlayLayersRef = useRef<Map<string, L.TileLayer>>(new Map());

  // -------- Mount the Leaflet map once --------
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      preferCanvas: false,
    });

    // Initial base/overlay layers are applied through the same subscriber
    // that handles future setting changes — see below.
    syncBaseAndOverlays(
      map,
      useWorldStore.getState().mapSettings,
      baseLayerRef,
      baseLayerIdRef,
      overlayLayersRef.current,
    );

    // Click handler that dispatches based on the current tool.
    map.on("click", (e: L.LeafletMouseEvent) => {
      const state = useWorldStore.getState();
      const { tool, activeLineId } = state;

      if (tool === "draw-line" && activeLineId) {
        state.appendLinePoint(activeLineId, {
          lat: e.latlng.lat,
          lng: e.latlng.lng,
        });
        return;
      }

      if (tool === "add-station") {
        // Find nearest line within a sensible pixel threshold.
        const click: LatLng = { lat: e.latlng.lat, lng: e.latlng.lng };
        const hit = findNearestLineHit(map, click, state.lines, 16);
        if (hit) {
          const created = state.addStationOnLine(hit.lineId, click);
          if (created) state.select({ kind: "station", id: created.id });
        }
        return;
      }

      if (tool === "select") {
        // Clicking empty map clears selection.
        state.select({ kind: "none" });
      }
    });

    map.on("mousemove", (e: L.LeafletMouseEvent) => {
      const state = useWorldStore.getState();
      if (state.tool !== "add-station") {
        if (ghostMarkerRef.current) {
          ghostMarkerRef.current.remove();
          ghostMarkerRef.current = null;
        }
        return;
      }
      const click: LatLng = { lat: e.latlng.lat, lng: e.latlng.lng };
      const hit = findNearestLineHit(map, click, state.lines, 20);
      if (!hit) {
        if (ghostMarkerRef.current) {
          ghostMarkerRef.current.remove();
          ghostMarkerRef.current = null;
        }
        return;
      }
      if (!ghostMarkerRef.current) {
        ghostMarkerRef.current = L.circleMarker(
          [hit.snapPoint.lat, hit.snapPoint.lng],
          {
            radius: 6,
            color: "#0f172a",
            weight: 2,
            fillColor: "#ffffff",
            fillOpacity: 1,
            opacity: 0.9,
            interactive: false,
          },
        ).addTo(map);
      } else {
        ghostMarkerRef.current.setLatLng([hit.snapPoint.lat, hit.snapPoint.lng]);
      }
    });

    map.on("mouseout", () => {
      if (ghostMarkerRef.current) {
        ghostMarkerRef.current.remove();
        ghostMarkerRef.current = null;
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      lineLayersRef.current.clear();
      lineLabelsRef.current.clear();
      stationLayersRef.current.clear();
      stationLabelsRef.current.clear();
      vertexLayersRef.current = [];
      ghostMarkerRef.current = null;
    };
  }, []);

  // -------- Sync lines, stations, and editing handles to the store --------
  useEffect(() => {
    return useWorldStore.subscribe((state) => {
      const map = mapRef.current;
      if (!map) return;
      syncLines(map, state.lines, lineLayersRef.current, lineLabelsRef.current);
      syncStations(
        map,
        state.stations,
        state.lines,
        stationLayersRef.current,
        stationLabelsRef.current,
      );
      syncVertices(
        map,
        state.lines.find((l) => l.id === state.activeLineId) ?? null,
        vertexLayersRef.current,
        lineLayersRef.current,
      );
      syncBaseAndOverlays(
        map,
        state.mapSettings,
        baseLayerRef,
        baseLayerIdRef,
        overlayLayersRef.current,
      );

      // While we're at it, push a CSS class on the map container so the
      // crosshair / copy cursor activates per current tool.
      const container = map.getContainer();
      container.classList.toggle("cursor-draw", state.tool === "draw-line");
      container.classList.toggle("cursor-station", state.tool === "add-station");
    });
  }, []);

  // Also run sync once on mount, since `subscribe` only fires on changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const state = useWorldStore.getState();
    syncLines(map, state.lines, lineLayersRef.current, lineLabelsRef.current);
    syncStations(
      map,
      state.stations,
      state.lines,
      stationLayersRef.current,
      stationLabelsRef.current,
    );
    syncVertices(
      map,
      state.lines.find((l) => l.id === state.activeLineId) ?? null,
      vertexLayersRef.current,
      lineLayersRef.current,
    );
  }, []);

  return <div ref={containerRef} className="absolute inset-0" />;
}

// =======================
// Sync helpers
// =======================

function syncLines(
  map: L.Map,
  lines: Line[],
  lineLayers: Map<string, L.Polyline>,
  lineLabels: Map<string, L.Marker>,
) {
  const present = new Set(lines.map((l) => l.id));

  // Remove deleted.
  for (const [id, layer] of lineLayers) {
    if (!present.has(id)) {
      layer.remove();
      lineLayers.delete(id);
    }
  }
  for (const [id, label] of lineLabels) {
    if (!present.has(id)) {
      label.remove();
      lineLabels.delete(id);
    }
  }

  // Add / update.
  for (const line of lines) {
    const latlngs = line.path.map((p) => [p.lat, p.lng] as [number, number]);
    let layer = lineLayers.get(line.id);
    if (!layer) {
      layer = L.polyline(latlngs, {
        color: line.color,
        weight: 5,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
        // We dispatch behavior ourselves based on current tool — never let the
        // map click handler also fire, otherwise selecting a line in `select`
        // mode immediately clears the selection again via the empty-map click.
        bubblingMouseEvents: false,
      });
      layer.addTo(map);
      layer.on("click", (e) => {
        const state = useWorldStore.getState();
        const point: LatLng = { lat: e.latlng.lat, lng: e.latlng.lng };
        if (state.tool === "select") {
          state.select({ kind: "line", id: line.id });
        } else if (state.tool === "draw-line" && state.activeLineId) {
          // Clicking on an existing line while drawing still extends the
          // currently-edited line — this allows two lines to share a junction.
          state.appendLinePoint(state.activeLineId, point);
        } else if (state.tool === "add-station") {
          const created = state.addStationOnLine(line.id, point);
          if (created) state.select({ kind: "station", id: created.id });
        }
      });
      lineLayers.set(line.id, layer);
    } else {
      layer.setLatLngs(latlngs);
      layer.setStyle({ color: line.color });
    }

    // Label at midpoint of polyline (only if we have at least 2 vertices).
    if (line.path.length >= 2) {
      const mid = line.path[Math.floor(line.path.length / 2)];
      let label = lineLabels.get(line.id);
      const html = `<div class="line-label" style="background:${line.color}">${escapeHtml(line.code)} · ${escapeHtml(line.name)}</div>`;
      if (!label) {
        label = L.marker([mid.lat, mid.lng], {
          icon: L.divIcon({
            className: "",
            html,
            iconSize: undefined as unknown as L.PointTuple,
            iconAnchor: [0, 0],
          }),
          interactive: false,
        });
        label.addTo(map);
        lineLabels.set(line.id, label);
      } else {
        label.setLatLng([mid.lat, mid.lng]);
        label.setIcon(
          L.divIcon({
            className: "",
            html,
            iconSize: undefined as unknown as L.PointTuple,
            iconAnchor: [0, 0],
          }),
        );
      }
    } else {
      const label = lineLabels.get(line.id);
      if (label) {
        label.remove();
        lineLabels.delete(line.id);
      }
    }
  }
}

function syncStations(
  map: L.Map,
  stations: Station[],
  lines: Line[],
  stationLayers: Map<string, L.CircleMarker>,
  stationLabels: Map<string, L.Marker>,
) {
  const present = new Set(stations.map((s) => s.id));
  for (const [id, layer] of stationLayers) {
    if (!present.has(id)) {
      layer.remove();
      stationLayers.delete(id);
    }
  }
  for (const [id, label] of stationLabels) {
    if (!present.has(id)) {
      label.remove();
      stationLabels.delete(id);
    }
  }

  for (const station of stations) {
    // Color of the station marker = color of the first line it belongs to.
    const primaryLine = lines.find((l) => station.lineIds.includes(l.id));
    const color = primaryLine?.color ?? "#0f172a";
    const isInterchange = station.lineIds.length > 1;

    let layer = stationLayers.get(station.id);
    if (!layer) {
      layer = L.circleMarker([station.position.lat, station.position.lng], {
        radius: isInterchange ? 7 : 5,
        weight: 2,
        color,
        fillColor: "#ffffff",
        fillOpacity: 1,
        opacity: 1,
        bubblingMouseEvents: false,
      });
      layer.addTo(map);
      layer.on("click", () => {
        const state = useWorldStore.getState();
        if (state.tool === "select") {
          state.select({ kind: "station", id: station.id });
        } else if (state.tool === "draw-line" && state.activeLineId) {
          // Snap the new vertex exactly to the station — convenient when you
          // want two lines to physically meet at an interchange.
          state.appendLinePoint(state.activeLineId, station.position);
        }
      });
      stationLayers.set(station.id, layer);
    } else {
      layer.setLatLng([station.position.lat, station.position.lng]);
      layer.setStyle({ color, radius: isInterchange ? 7 : 5 });
    }

    let label = stationLabels.get(station.id);
    const html = `<div class="station-label">${escapeHtml(station.name)}</div>`;
    if (!label) {
      label = L.marker([station.position.lat, station.position.lng], {
        icon: L.divIcon({
          className: "",
          html,
          iconSize: undefined as unknown as L.PointTuple,
          iconAnchor: [-10, 6],
        }),
        interactive: false,
      });
      label.addTo(map);
      stationLabels.set(station.id, label);
    } else {
      label.setLatLng([station.position.lat, station.position.lng]);
      label.setIcon(
        L.divIcon({
          className: "",
          html,
          iconSize: undefined as unknown as L.PointTuple,
          iconAnchor: [-10, 6],
        }),
      );
    }
  }
}

function syncVertices(
  map: L.Map,
  activeLine: Line | null,
  vertexLayers: L.Marker[],
  lineLayers: Map<string, L.Polyline>,
) {
  // Always clear and rebuild — vertices are cheap (a few dozen at most per line).
  for (const m of vertexLayers) m.remove();
  vertexLayers.length = 0;

  if (!activeLine) return;

  activeLine.path.forEach((point, index) => {
    const marker = L.marker([point.lat, point.lng], {
      draggable: true,
      icon: L.divIcon({
        className: "",
        html: `<div style="
          width:12px;height:12px;border-radius:9999px;
          background:#ffffff;border:2px solid ${activeLine.color};
          box-shadow:0 1px 2px rgba(15,23,42,.25);
          transform:translate(-6px,-6px);
        "></div>`,
        iconSize: [0, 0],
      }),
      keyboard: false,
      bubblingMouseEvents: false,
    });
    marker.addTo(map);

    // During drag, update polyline latlngs imperatively for smoothness — we
    // only commit to the Zustand store on dragend to avoid a per-frame React render.
    marker.on("drag", (e) => {
      const ll = (e.target as L.Marker).getLatLng();
      const layer = lineLayers.get(activeLine.id);
      if (!layer) return;
      const latlngs = (layer.getLatLngs() as L.LatLng[]).slice();
      latlngs[index] = ll;
      layer.setLatLngs(latlngs);
    });

    marker.on("dragend", (e) => {
      const ll = (e.target as L.Marker).getLatLng();
      useWorldStore
        .getState()
        .moveLineVertex(activeLine.id, index, { lat: ll.lat, lng: ll.lng });
    });

    marker.on("contextmenu", (e) => {
      L.DomEvent.preventDefault(e.originalEvent);
      L.DomEvent.stopPropagation(e.originalEvent);
      useWorldStore.getState().removeLineVertex(activeLine.id, index);
    });

    vertexLayers.push(marker);
  });
}

// =======================
// Base map + overlays
// =======================

/**
 * Reconcile the current Leaflet tile layers with the user's `MapSettings`.
 *
 * Strategy:
 *  - Base layer: swap out wholesale when `baseLayerId` changes; update opacity
 *    in place otherwise.
 *  - Overlays: add any IDs that aren't on the map yet, remove any that the
 *    user has just toggled off.
 *
 * Refs are passed in (not closed over) so this helper can be reused from
 * both the mount path and the subscriber.
 */
function syncBaseAndOverlays(
  map: L.Map,
  settings: { baseLayerId: string; baseOpacity: number; overlayIds: string[] },
  baseLayerRef: React.MutableRefObject<L.TileLayer | null>,
  baseLayerIdRef: React.MutableRefObject<string | null>,
  overlayLayers: Map<string, L.TileLayer>,
) {
  // ----- base layer -----
  if (baseLayerIdRef.current !== settings.baseLayerId) {
    if (baseLayerRef.current) {
      baseLayerRef.current.remove();
      baseLayerRef.current = null;
    }
    const def = BASE_LAYERS.find((b) => b.id === settings.baseLayerId);
    if (def && def.url) {
      const layer = L.tileLayer(def.url, {
        attribution: def.attribution,
        maxZoom: def.maxZoom,
        subdomains: def.subdomains ?? "abc",
        opacity: settings.baseOpacity,
      });
      layer.addTo(map);
      // Keep base layer below everything else.
      layer.setZIndex(1);
      baseLayerRef.current = layer;
    }
    baseLayerIdRef.current = settings.baseLayerId;
  } else if (baseLayerRef.current) {
    baseLayerRef.current.setOpacity(settings.baseOpacity);
  }

  // ----- overlays -----
  const want = new Set(settings.overlayIds);
  // Remove overlays no longer wanted.
  for (const [id, layer] of overlayLayers) {
    if (!want.has(id)) {
      layer.remove();
      overlayLayers.delete(id);
    }
  }
  // Add freshly enabled overlays.
  for (const id of settings.overlayIds) {
    if (overlayLayers.has(id)) continue;
    const def = OVERLAYS.find((o) => o.id === id);
    if (!def) continue;
    const layer = L.tileLayer(def.url, {
      attribution: def.attribution,
      maxZoom: def.maxZoom,
      subdomains: def.subdomains ?? "abc",
      opacity: 1,
    });
    layer.addTo(map);
    // Overlays sit between the base map and vector layers.
    layer.setZIndex(2);
    overlayLayers.set(id, layer);
  }
}

// =======================
// Hit-testing
// =======================

interface LineHit {
  lineId: string;
  snapPoint: LatLng;
  segmentIndex: number;
  t: number;
  pxDistance: number;
}

/**
 * Find the nearest line to the given geographic point within `maxPx` screen pixels.
 * Returns null if no line is close enough.
 */
function findNearestLineHit(
  map: L.Map,
  point: LatLng,
  lines: Line[],
  maxPx: number,
): LineHit | null {
  let best: LineHit | null = null;
  const clickPx = map.latLngToContainerPoint([point.lat, point.lng]);
  for (const line of lines) {
    if (line.path.length < 2) continue;
    const snap = closestPointOnPath(point, line.path);
    if (!snap) continue;
    const snapPx = map.latLngToContainerPoint([snap.point.lat, snap.point.lng]);
    const dpx = Math.hypot(snapPx.x - clickPx.x, snapPx.y - clickPx.y);
    if (dpx <= maxPx && (best === null || dpx < best.pxDistance)) {
      best = {
        lineId: line.id,
        snapPoint: snap.point,
        segmentIndex: snap.segmentIndex,
        t: snap.t,
        pxDistance: dpx,
      };
    }
  }
  return best;
}

// =======================
// Misc helpers
// =======================

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

