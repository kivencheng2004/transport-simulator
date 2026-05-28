// =======================
// Core domain types
// =======================

/** Latitude, Longitude in degrees. */
export type LatLng = {
  lat: number;
  lng: number;
};

/** A fictional operating company a user creates. */
export interface Company {
  id: string;
  /** Full display name, e.g. "東洋鐵道株式会社" */
  name: string;
  /** Short label / abbreviation, e.g. "TR" */
  shortName: string;
  /**
   * Optional logo. Stored as a data URL (base64) so it travels with snapshots.
   * Keep it small — we cap uploads to 256 KB after downscaling.
   */
  logo?: string;
  /** Free-form description / lore. */
  description?: string;
  createdAt: number;
}

/** A station node on the network. */
export interface Station {
  id: string;
  name: string;
  position: LatLng;
  /**
   * If this station is shared between multiple lines, those line IDs are listed here.
   * Useful for interchange display.
   */
  lineIds: string[];
}

/**
 * A line is an ordered polyline of geographic points plus an ordered list of stations
 * that sit somewhere along that polyline.
 */
export interface Line {
  id: string;
  /** Company that owns this line. */
  companyId: string;
  /** Display number / code, e.g. "1", "M2", "Yamanote". */
  code: string;
  /** Human-friendly name. */
  name: string;
  /** Hex color, overrides company default when set. */
  color: string;
  /** Ordered list of vertex coordinates forming the polyline. */
  path: LatLng[];
  /** Ordered list of station IDs that belong to this line. */
  stationIds: string[];
  createdAt: number;
}

// =======================
// UI / Editor types
// =======================

/** Currently active editing tool. */
export type Tool = "select" | "draw-line" | "add-station";

/** What is currently selected in the inspector. */
export type Selection =
  | { kind: "none" }
  | { kind: "company"; id: string }
  | { kind: "line"; id: string }
  | { kind: "station"; id: string };

/** Snapshot persisted to localStorage and exportable as JSON. */
export interface WorldSnapshot {
  version: 1;
  exportedAt: number;
  companies: Company[];
  lines: Line[];
  stations: Station[];
}
