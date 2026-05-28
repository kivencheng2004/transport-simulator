/**
 * Single source of truth for branding strings and shared lookup tables.
 * Keep this in sync with the version in package.json when you ship.
 */

export const APP_NAME = "轨道交通模拟器";
export const APP_VERSION = "1.1.0";

// ============================================================
// Line color palette — curated from real metro systems
// ============================================================
//
// Each entry carries a human-friendly Chinese name so the picker can show
// a tooltip like "山手线绿 #80C241". Hex must be in uppercase canonical
// form so equality checks in the picker work consistently.
//
// Curated to give roughly even coverage of the color wheel — useful for
// fictional networks of up to ~20 lines without ambiguous duplicates.

export interface NamedColor {
  hex: string;
  name: string;
}

export const LINE_PALETTE: NamedColor[] = [
  // reds / pinks
  { hex: "#F62E36", name: "丸之内红" },
  { hex: "#C23A30", name: "北京 1 号线红" },
  { hex: "#D52B1E", name: "巴黎 1 号线红" },
  { hex: "#EF4351", name: "浅草线珊瑚" },
  { hex: "#B6007A", name: "大江户洋红" },
  { hex: "#D782B6", name: "北京 14 号线粉" },

  // oranges
  { hex: "#FF9500", name: "银座线橙" },
  { hex: "#F15A22", name: "中央线橙" },
  { hex: "#E67E22", name: "暖橙" },
  { hex: "#BB641D", name: "副都心棕橙" },

  // yellows
  { hex: "#FFD400", name: "总武线黄" },
  { hex: "#FCD006", name: "北京 13 号线柠黄" },
  { hex: "#D29F13", name: "北京 6 号线金" },
  { hex: "#C1A470", name: "有乐町金" },

  // greens
  { hex: "#80C241", name: "山手线绿" },
  { hex: "#6CBB5A", name: "新宿线草绿" },
  { hex: "#00B16A", name: "翠绿" },
  { hex: "#009A44", name: "北京 4 号线绿" },
  { hex: "#00BB85", name: "千代田绿" },

  // cyans / teals
  { hex: "#00AC9B", name: "南北线青" },
  { hex: "#008C95", name: "北京 8 号线靛" },
  { hex: "#009BBF", name: "东西线青蓝" },
  { hex: "#00B2E5", name: "京浜东北蓝" },
  { hex: "#0BAEEF", name: "10 号线天蓝" },

  // blues
  { hex: "#006AB8", name: "三田线蓝" },
  { hex: "#004B87", name: "北京 2 号线蓝" },
  { hex: "#003DA5", name: "海王蓝" },
  { hex: "#1F3A93", name: "深夜蓝" },

  // purples
  { hex: "#8F76D6", name: "半藏门紫" },
  { hex: "#722257", name: "北京 5 号线紫" },
  { hex: "#631F40", name: "15 号线深紫" },

  // neutrals
  { hex: "#7A6A53", name: "石头棕" },
  { hex: "#6C7A89", name: "石板灰" },
  { hex: "#0F172A", name: "墨黑" },
];

/** Round-robin a default color for new lines. */
export function defaultLineColor(seed: number): string {
  return LINE_PALETTE[Math.abs(seed) % LINE_PALETTE.length]!.hex;
}

// ============================================================
// Base map providers
// ============================================================

export interface BaseLayerDef {
  id: string;
  label: string;
  /** Empty `url` means "no base map", just a solid background. */
  url: string;
  attribution: string;
  maxZoom: number;
  /** Up to 4 subdomains for tile sharding (`{s}` substitution). */
  subdomains?: string;
}

export const BASE_LAYERS: BaseLayerDef[] = [
  {
    id: "osm",
    label: "OSM 标准",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    subdomains: "abc",
  },
  {
    id: "positron",
    label: "Positron 浅色",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 20,
    subdomains: "abcd",
  },
  {
    id: "voyager",
    label: "Voyager 中性",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 20,
    subdomains: "abcd",
  },
  {
    id: "dark",
    label: "Dark Matter 暗色",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 20,
    subdomains: "abcd",
  },
  {
    id: "blank",
    label: "无底图（纯色）",
    url: "",
    attribution: "",
    maxZoom: 19,
  },
];

export interface OverlayDef {
  id: string;
  label: string;
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string;
}

export const OVERLAYS: OverlayDef[] = [
  {
    id: "openrailwaymap",
    label: "OpenRailwayMap 铁路图层",
    url: "https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png",
    attribution:
      '<a href="https://www.openrailwaymap.org/">OpenRailwayMap</a> · ODbL',
    maxZoom: 19,
    subdomains: "abc",
  },
];
