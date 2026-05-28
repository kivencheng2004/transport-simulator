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
 * Whether the line runs above, on, or below the surface. The numeric height
 * / depth on `Line` is informational — we do not check for vertical conflicts
 * between lines, that is left to the player's discretion.
 */
export type VerticalLevel = "elevated" | "ground" | "underground";

/**
 * Functional classification of a line. Affects rendering (high-speed and
 * ferry get distinctive styles) and shows up as a labeled tag everywhere
 * a line is displayed.
 */
export type LineClassId =
  | "highspeed" // 高速铁路
  | "intercity" // 城际铁路
  | "conventional" // 普速铁路
  | "suburban" // 市域铁路
  | "metro" // 地铁
  | "lightrail" // 轻轨
  | "monorail" // 单轨
  | "tram" // 有轨电车
  | "maglev" // 磁悬浮
  | "ferry"; // 公交船 / 渡轮

/**
 * A line is an ordered polyline of geographic points plus an ordered list of
 * stations that sit somewhere along that polyline.
 */
export interface Line {
  id: string;
  /** Company that owns this line. */
  companyId: string;
  /** Display number / code, e.g. "1", "M2", "Yamanote". */
  code: string;
  /** Human-friendly name. */
  name: string;
  /** Hex color. */
  color: string;
  /** Ordered list of vertex coordinates forming the polyline. */
  path: LatLng[];
  /** Ordered list of station IDs that belong to this line. */
  stationIds: string[];
  /** Functional class (highspeed / metro / ferry / ...). */
  classId: LineClassId;
  /** Whether the line is elevated, on the ground, or underground. */
  verticalLevel: VerticalLevel;
  /**
   * For "elevated": height above ground in meters (positive).
   * For "underground": depth below ground in meters (positive).
   * Ignored when verticalLevel === "ground".
   */
  elevationMeters?: number;
  createdAt: number;
}

// =======================
// Rolling stock
// =======================

/**
 * A real, real-world train model included in the built-in catalog. Treated as
 * a read-only seed — users can't modify these. They create custom (fictional)
 * vehicles based on them.
 */
export interface RealVehicle {
  id: string;
  /** Chinese display name, e.g. "CRH380A". */
  name: string;
  /** English / alternate name, e.g. "Hexie". */
  englishName?: string;
  origin: string; // 国家 / 地区
  manufacturer: string;
  /** Train class — uses the same vocabulary as LineClassId. */
  classId: LineClassId;
  maxSpeedKmh: number;
  carCount: number;
  /** Total length in meters for the full consist. */
  totalLengthM: number;
  /** Width in meters of a single car (informational). */
  widthM?: number;
  heightM?: number;
  /** Total passenger capacity (seated + standing). */
  capacity: number;
  seatedCapacity?: number;
  yearIntroduced?: number;
  /**
   * A well-known line / service where this vehicle is famous, e.g. "京沪高铁".
   * Displayed as a secondary badge on vehicle cards.
   */
  famousLine?: string;
  /** Short blurb describing the vehicle. */
  description?: string;
}

/**
 * A custom (fictional) vehicle the player creates, optionally based on a
 * real model. Custom vehicles can be assigned to companies and given a
 * livery image.
 */
export interface CustomVehicle {
  id: string;
  /** Original real-world model this vehicle is derived from (if any). */
  baseModelId?: string;
  name: string;
  /** Optional operator (a Company in the world). */
  companyId?: string;
  classId: LineClassId;
  maxSpeedKmh: number;
  carCount: number;
  totalLengthM: number;
  widthM?: number;
  heightM?: number;
  capacity: number;
  seatedCapacity?: number;
  /** Data URL of a livery / photo image. */
  image?: string;
  /** Free-form lore. */
  description?: string;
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
  | { kind: "station"; id: string }
  | { kind: "vehicle"; id: string };

/**
 * Snapshot persisted to localStorage and exportable as JSON.
 *
 * Version 2 added vehicles, line classes, and vertical levels. The store
 * migrates v1 snapshots forward when they are loaded so older exports still
 * work after upgrading.
 */
export interface WorldSnapshot {
  version: 2;
  exportedAt: number;
  companies: Company[];
  lines: Line[];
  stations: Station[];
  customVehicles: CustomVehicle[];
}
