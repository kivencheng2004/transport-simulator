import { create } from "zustand";
import { nanoid } from "nanoid";
import type {
  Company,
  LatLng,
  Line,
  Selection,
  Station,
  Tool,
  WorldSnapshot,
} from "../types";
import { arcLengthAt, closestPointOnPath } from "../utils/geo";
import { defaultLineColor } from "../constants";

const STORAGE_KEY = "transport-simulator.world.v1";

/**
 * Map appearance settings. Persisted in localStorage separately from the world
 * snapshot so they survive imports / exports cleanly (a user's preferred base
 * map shouldn't bleed into shared poster files).
 */
export interface MapSettings {
  baseLayerId: string;
  baseOpacity: number; // 0..1, lets the user dim a busy base map
  overlayIds: string[];
}

const DEFAULT_MAP_SETTINGS: MapSettings = {
  baseLayerId: "positron",
  baseOpacity: 0.85,
  overlayIds: [],
};

const SETTINGS_KEY = "transport-simulator.settings.v1";

function loadSettings(): MapSettings {
  if (typeof window === "undefined") return DEFAULT_MAP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_MAP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MapSettings>;
    return {
      baseLayerId: parsed.baseLayerId ?? DEFAULT_MAP_SETTINGS.baseLayerId,
      baseOpacity:
        typeof parsed.baseOpacity === "number"
          ? Math.min(1, Math.max(0, parsed.baseOpacity))
          : DEFAULT_MAP_SETTINGS.baseOpacity,
      overlayIds: Array.isArray(parsed.overlayIds)
        ? parsed.overlayIds.filter((x): x is string => typeof x === "string")
        : DEFAULT_MAP_SETTINGS.overlayIds,
    };
  } catch {
    return DEFAULT_MAP_SETTINGS;
  }
}

function persistSettings(s: MapSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch (err) {
    console.warn("Failed to persist map settings:", err);
  }
}

interface WorldState {
  // ---- Domain state ----
  companies: Company[];
  lines: Line[];
  stations: Station[];

  // ---- Editor state ----
  tool: Tool;
  /** The line currently being drawn / edited (when tool === "draw-line"). */
  activeLineId: string | null;
  selection: Selection;

  // ---- Map appearance ----
  mapSettings: MapSettings;
  setBaseLayer: (id: string) => void;
  setBaseOpacity: (v: number) => void;
  toggleOverlay: (id: string) => void;

  // ---- Actions: tool & selection ----
  setTool: (tool: Tool) => void;
  setActiveLine: (lineId: string | null) => void;
  select: (selection: Selection) => void;

  // ---- Actions: companies ----
  addCompany: (input?: Partial<Omit<Company, "id" | "createdAt">>) => Company;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  deleteCompany: (id: string) => void;

  // ---- Actions: lines ----
  addLine: (
    companyId: string,
    input?: Partial<Omit<Line, "id" | "createdAt" | "companyId">>,
  ) => Line;
  updateLine: (id: string, patch: Partial<Line>) => void;
  deleteLine: (id: string) => void;

  // Line path mutation primitives used by the map.
  appendLinePoint: (lineId: string, point: LatLng) => void;
  insertLinePoint: (lineId: string, index: number, point: LatLng) => void;
  moveLineVertex: (lineId: string, index: number, point: LatLng) => void;
  removeLineVertex: (lineId: string, index: number) => void;

  // ---- Actions: stations ----
  /**
   * Add a station snapped onto a specific line. The station's geographic
   * position is set to the closest point on the polyline; it is also
   * inserted into the line's stationIds in arc-length order.
   */
  addStationOnLine: (lineId: string, clickPoint: LatLng) => Station | null;
  updateStation: (id: string, patch: Partial<Station>) => void;
  deleteStation: (id: string) => void;

  // ---- Persistence / IO ----
  exportSnapshot: () => WorldSnapshot;
  importSnapshot: (snapshot: WorldSnapshot) => void;
  resetWorld: () => void;
}

function emptySnapshot(): Pick<WorldState, "companies" | "lines" | "stations"> {
  return { companies: [], lines: [], stations: [] };
}

function loadFromStorage(): Pick<WorldState, "companies" | "lines" | "stations"> {
  if (typeof window === "undefined") return emptySnapshot();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptySnapshot();
    const parsed = JSON.parse(raw) as WorldSnapshot;
    if (parsed?.version !== 1) return emptySnapshot();
    return {
      companies: parsed.companies ?? [],
      lines: parsed.lines ?? [],
      stations: parsed.stations ?? [],
    };
  } catch (err) {
    console.warn("Failed to load world from storage:", err);
    return emptySnapshot();
  }
}

function persist(state: Pick<WorldState, "companies" | "lines" | "stations">) {
  if (typeof window === "undefined") return;
  const snapshot: WorldSnapshot = {
    version: 1,
    exportedAt: Date.now(),
    companies: state.companies,
    lines: state.lines,
    stations: state.stations,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch (err) {
    console.warn("Failed to persist world:", err);
  }
}

export const useWorldStore = create<WorldState>((set, get) => {
  const initial = loadFromStorage();

  /** Re-insert `stationId` into `line.stationIds` so the list is ordered
   *  by arc length along the polyline. Pure helper, returns a new array. */
  const orderedStationIdsFor = (line: Line, stations: Station[]): string[] => {
    const ids = Array.from(new Set(line.stationIds));
    const withMeta = ids
      .map((sid) => {
        const st = stations.find((s) => s.id === sid);
        if (!st) return null;
        const proj = closestPointOnPath(st.position, line.path);
        if (!proj) return { id: sid, dist: Number.POSITIVE_INFINITY };
        return {
          id: sid,
          dist: arcLengthAt(line.path, proj.segmentIndex, proj.t),
        };
      })
      .filter((x): x is { id: string; dist: number } => x !== null);
    withMeta.sort((a, b) => a.dist - b.dist);
    return withMeta.map((x) => x.id);
  };

  return {
    ...initial,

    tool: "select",
    activeLineId: null,
    selection: { kind: "none" },

    mapSettings: loadSettings(),
    setBaseLayer: (id) => {
      set((s) => {
        const ms: MapSettings = { ...s.mapSettings, baseLayerId: id };
        persistSettings(ms);
        return { mapSettings: ms };
      });
    },
    setBaseOpacity: (v) => {
      set((s) => {
        const ms: MapSettings = {
          ...s.mapSettings,
          baseOpacity: Math.min(1, Math.max(0, v)),
        };
        persistSettings(ms);
        return { mapSettings: ms };
      });
    },
    toggleOverlay: (id) => {
      set((s) => {
        const has = s.mapSettings.overlayIds.includes(id);
        const overlayIds = has
          ? s.mapSettings.overlayIds.filter((x) => x !== id)
          : [...s.mapSettings.overlayIds, id];
        const ms: MapSettings = { ...s.mapSettings, overlayIds };
        persistSettings(ms);
        return { mapSettings: ms };
      });
    },

    // ---- tool & selection ----
    setTool: (tool) => set({ tool }),
    setActiveLine: (lineId) => set({ activeLineId: lineId }),
    select: (selection) => set({ selection }),

    // ---- companies ----
    addCompany: (input) => {
      const company: Company = {
        id: nanoid(8),
        name: input?.name ?? "新公司",
        shortName: input?.shortName ?? "CO",
        logo: input?.logo,
        description: input?.description,
        createdAt: Date.now(),
      };
      set((s) => {
        const next = { ...s, companies: [...s.companies, company] };
        persist(next);
        return { companies: next.companies };
      });
      return company;
    },

    updateCompany: (id, patch) => {
      set((s) => {
        const companies = s.companies.map((c) =>
          c.id === id ? { ...c, ...patch } : c,
        );
        const next = { ...s, companies };
        persist(next);
        return { companies };
      });
    },

    deleteCompany: (id) => {
      set((s) => {
        // Remove company, its lines, and stations only used by those lines.
        const linesToRemove = s.lines.filter((l) => l.companyId === id);
        const remainingLines = s.lines.filter((l) => l.companyId !== id);
        const stationIdsStillUsed = new Set<string>(
          remainingLines.flatMap((l) => l.stationIds),
        );
        const stations = s.stations.filter((st) => stationIdsStillUsed.has(st.id));
        const lineIdsRemoved = new Set(linesToRemove.map((l) => l.id));
        const activeLineId =
          s.activeLineId && lineIdsRemoved.has(s.activeLineId)
            ? null
            : s.activeLineId;
        const sel = s.selection;
        const stationGone =
          sel.kind === "station" && !stations.find((st) => st.id === sel.id);
        const companyGone = sel.kind === "company" && sel.id === id;
        const lineGone = sel.kind === "line" && lineIdsRemoved.has(sel.id);
        const selection: Selection =
          companyGone || lineGone || stationGone ? { kind: "none" } : sel;

        const next = {
          ...s,
          companies: s.companies.filter((c) => c.id !== id),
          lines: remainingLines,
          stations,
          activeLineId,
          selection,
        };
        persist(next);
        return {
          companies: next.companies,
          lines: next.lines,
          stations: next.stations,
          activeLineId,
          selection,
        };
      });
    },

    // ---- lines ----
    addLine: (companyId, input) => {
      // Default color cycles through the curated palette so new lines stay
      // visually distinct without forcing the user to pick a color upfront.
      const lineSeed = get().lines.length;
      const line: Line = {
        id: nanoid(8),
        companyId,
        code: input?.code ?? String(lineSeed + 1),
        name: input?.name ?? "新线路",
        color: input?.color ?? defaultLineColor(lineSeed),
        path: input?.path ?? [],
        stationIds: input?.stationIds ?? [],
        createdAt: Date.now(),
      };
      set((s) => {
        const next = { ...s, lines: [...s.lines, line] };
        persist(next);
        return { lines: next.lines };
      });
      return line;
    },

    updateLine: (id, patch) => {
      set((s) => {
        const lines = s.lines.map((l) => (l.id === id ? { ...l, ...patch } : l));
        const next = { ...s, lines };
        persist(next);
        return { lines };
      });
    },

    deleteLine: (id) => {
      set((s) => {
        const remainingLines = s.lines.filter((l) => l.id !== id);
        const stationIdsStillUsed = new Set<string>(
          remainingLines.flatMap((l) => l.stationIds),
        );
        const stations = s.stations.filter((st) => stationIdsStillUsed.has(st.id));
        const activeLineId = s.activeLineId === id ? null : s.activeLineId;
        const selection: Selection =
          s.selection.kind === "line" && s.selection.id === id
            ? { kind: "none" }
            : s.selection;
        const next = {
          ...s,
          lines: remainingLines,
          stations,
          activeLineId,
          selection,
        };
        persist(next);
        return {
          lines: next.lines,
          stations: next.stations,
          activeLineId,
          selection,
        };
      });
    },

    appendLinePoint: (lineId, point) => {
      set((s) => {
        const lines = s.lines.map((l) =>
          l.id === lineId ? { ...l, path: [...l.path, point] } : l,
        );
        const next = { ...s, lines };
        persist(next);
        return { lines };
      });
      // After path changes, station ordering may shift.
      reorderStationsForLine(lineId);
    },

    insertLinePoint: (lineId, index, point) => {
      set((s) => {
        const lines = s.lines.map((l) => {
          if (l.id !== lineId) return l;
          const path = [...l.path];
          path.splice(index, 0, point);
          return { ...l, path };
        });
        const next = { ...s, lines };
        persist(next);
        return { lines };
      });
      reorderStationsForLine(lineId);
    },

    moveLineVertex: (lineId, index, point) => {
      set((s) => {
        const lines = s.lines.map((l) => {
          if (l.id !== lineId) return l;
          const path = [...l.path];
          if (index < 0 || index >= path.length) return l;
          path[index] = point;
          return { ...l, path };
        });
        const next = { ...s, lines };
        persist(next);
        return { lines };
      });
      reorderStationsForLine(lineId);
    },

    removeLineVertex: (lineId, index) => {
      set((s) => {
        const lines = s.lines.map((l) => {
          if (l.id !== lineId) return l;
          if (l.path.length <= 0) return l;
          const path = l.path.filter((_, i) => i !== index);
          return { ...l, path };
        });
        const next = { ...s, lines };
        persist(next);
        return { lines };
      });
      reorderStationsForLine(lineId);
    },

    // ---- stations ----
    addStationOnLine: (lineId, clickPoint) => {
      const line = get().lines.find((l) => l.id === lineId);
      if (!line) return null;
      if (line.path.length < 2) return null;
      const proj = closestPointOnPath(clickPoint, line.path);
      if (!proj) return null;
      const station: Station = {
        id: nanoid(8),
        name: `站点 ${get().stations.length + 1}`,
        position: proj.point,
        lineIds: [lineId],
      };
      set((s) => {
        const stations = [...s.stations, station];
        const lines = s.lines.map((l) =>
          l.id === lineId
            ? {
                ...l,
                stationIds: orderedStationIdsFor(
                  { ...l, stationIds: [...l.stationIds, station.id] },
                  stations,
                ),
              }
            : l,
        );
        const next = { ...s, stations, lines };
        persist(next);
        return { stations: next.stations, lines: next.lines };
      });
      return station;
    },

    updateStation: (id, patch) => {
      set((s) => {
        const stations = s.stations.map((st) =>
          st.id === id ? { ...st, ...patch } : st,
        );
        const next = { ...s, stations };
        persist(next);
        return { stations };
      });
    },

    deleteStation: (id) => {
      set((s) => {
        const stations = s.stations.filter((st) => st.id !== id);
        const lines = s.lines.map((l) =>
          l.stationIds.includes(id)
            ? { ...l, stationIds: l.stationIds.filter((sid) => sid !== id) }
            : l,
        );
        const selection: Selection =
          s.selection.kind === "station" && s.selection.id === id
            ? { kind: "none" }
            : s.selection;
        const next = { ...s, stations, lines, selection };
        persist(next);
        return { stations, lines, selection };
      });
    },

    // ---- persistence / IO ----
    exportSnapshot: () => {
      const { companies, lines, stations } = get();
      return {
        version: 1,
        exportedAt: Date.now(),
        companies,
        lines,
        stations,
      };
    },

    importSnapshot: (snapshot) => {
      if (snapshot.version !== 1) {
        console.warn("Unsupported snapshot version:", snapshot.version);
        return;
      }
      set(() => {
        const next = {
          companies: snapshot.companies ?? [],
          lines: snapshot.lines ?? [],
          stations: snapshot.stations ?? [],
        };
        persist(next);
        return {
          ...next,
          tool: "select" as Tool,
          activeLineId: null,
          selection: { kind: "none" } as Selection,
        };
      });
    },

    resetWorld: () => {
      set(() => {
        const next = emptySnapshot();
        persist(next);
        return {
          ...next,
          tool: "select" as Tool,
          activeLineId: null,
          selection: { kind: "none" } as Selection,
        };
      });
    },
  };

  /**
   * After mutating a line's path, station insertion order may no longer
   * match arc length. Recompute and persist.
   */
  function reorderStationsForLine(lineId: string) {
    const state = get();
    const line = state.lines.find((l) => l.id === lineId);
    if (!line) return;
    const ordered = orderedStationIdsFor(line, state.stations);
    const sameOrder =
      ordered.length === line.stationIds.length &&
      ordered.every((id, i) => id === line.stationIds[i]);
    if (sameOrder) return;
    set((s) => {
      const lines = s.lines.map((l) =>
        l.id === lineId ? { ...l, stationIds: ordered } : l,
      );
      const next = { ...s, lines };
      persist(next);
      return { lines };
    });
  }
});
