/**
 * Single source of truth for branding strings and shared lookup tables.
 * Keep this in sync with the version in package.json when you ship.
 */

import type { LineClassId, RealVehicle, VerticalLevel } from "./types";

export const APP_NAME = "轨道交通模拟器";
export const APP_VERSION = "1.2.0";
export const APP_CREDITS = "Kiven & Claude";

// ============================================================
// Default map view
// ============================================================
//
// Xi'an Bell Tower — visually centered on the historic walled city, which is
// a great starting canvas for laying out subway, suburban and HSR lines.

export const DEFAULT_CENTER: [number, number] = [34.2614, 108.9425];
export const DEFAULT_ZOOM = 12;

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

// ============================================================
// Line classification
// ============================================================
//
// Visual rendering keys:
//  - `widthMultiplier`  scales the default stroke width
//  - `hasHalo`          adds a soft white outline (think Shinkansen on maps)
//  - `dashPattern`      Leaflet "10,8" style dash array; undefined = solid
//
// Combinations with VerticalLevel are applied on top of these — e.g. a
// `metro` class line with `underground` level becomes a dashed metro line.

export interface LineClassDef {
  id: LineClassId;
  label: string;
  description: string;
  widthMultiplier: number;
  hasHalo: boolean;
  dashPattern?: string;
}

export const LINE_CLASSES: LineClassDef[] = [
  {
    id: "highspeed",
    label: "高速铁路",
    description: "时速 250 km/h 及以上的客运专线",
    widthMultiplier: 1.4,
    hasHalo: true,
  },
  {
    id: "intercity",
    label: "城际铁路",
    description: "城市群之间快速通勤，时速 160–250 km/h",
    widthMultiplier: 1.2,
    hasHalo: true,
  },
  {
    id: "conventional",
    label: "普速铁路",
    description: "传统国铁，客货混跑",
    widthMultiplier: 1.0,
    hasHalo: false,
  },
  {
    id: "suburban",
    label: "市域铁路",
    description: "服务都市圈通勤，站间距大",
    widthMultiplier: 1.0,
    hasHalo: false,
  },
  {
    id: "metro",
    label: "地铁",
    description: "城市轨道交通主力，大运量地下/高架",
    widthMultiplier: 1.0,
    hasHalo: false,
  },
  {
    id: "lightrail",
    label: "轻轨",
    description: "中运量轨道交通",
    widthMultiplier: 0.85,
    hasHalo: false,
  },
  {
    id: "monorail",
    label: "单轨",
    description: "跨座式或悬挂式单轨",
    widthMultiplier: 0.85,
    hasHalo: false,
  },
  {
    id: "tram",
    label: "有轨电车",
    description: "城市街面运行的低运量轨道",
    widthMultiplier: 0.75,
    hasHalo: false,
  },
  {
    id: "maglev",
    label: "磁悬浮",
    description: "高速磁浮 / 中低速磁浮",
    widthMultiplier: 1.3,
    hasHalo: true,
  },
  {
    id: "ferry",
    label: "公交船 / 渡轮",
    description: "水上巴士、跨海摆渡等",
    widthMultiplier: 0.9,
    hasHalo: false,
    dashPattern: "2,8",
  },
];

export const LINE_CLASS_BY_ID: Record<LineClassId, LineClassDef> =
  Object.fromEntries(LINE_CLASSES.map((c) => [c.id, c])) as Record<
    LineClassId,
    LineClassDef
  >;

export const VERTICAL_LEVELS: { id: VerticalLevel; label: string; hint: string }[] =
  [
    {
      id: "elevated",
      label: "高架",
      hint: "高度（米）",
    },
    {
      id: "ground",
      label: "地面",
      hint: "地面线无需高度参数",
    },
    {
      id: "underground",
      label: "地下",
      hint: "埋深（米）",
    },
  ];

// ============================================================
// Real vehicle catalog
// ============================================================
//
// Hand-picked roster of high-profile passenger rolling stock from around
// the world. Numbers come from publicly available specs (manufacturer
// brochures, operator fact sheets) and are rounded to be readable rather
// than authoritative. Players can spawn customized fictional versions
// based on any of these.

export const REAL_VEHICLES: RealVehicle[] = [
  // ---------- China — high-speed ----------
  {
    id: "crh380a",
    name: "CRH380A",
    englishName: "Hexie",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "highspeed",
    maxSpeedKmh: 380,
    carCount: 8,
    totalLengthM: 203,
    widthM: 3.38,
    heightM: 3.7,
    capacity: 494,
    seatedCapacity: 494,
    yearIntroduced: 2010,
    description: "中国第一代具备完全自主知识产权的高速动车组之一。",
  },
  {
    id: "cr400af",
    name: "CR400AF 复兴号",
    englishName: "Fuxing",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "highspeed",
    maxSpeedKmh: 400,
    carCount: 8,
    totalLengthM: 209,
    widthM: 3.36,
    heightM: 4.05,
    capacity: 576,
    yearIntroduced: 2017,
    description: "复兴号系列代表车型，新一代标准动车组。",
  },
  {
    id: "cr400bf",
    name: "CR400BF 复兴号",
    origin: "中国",
    manufacturer: "中车长春客车",
    classId: "highspeed",
    maxSpeedKmh: 400,
    carCount: 8,
    totalLengthM: 209,
    widthM: 3.36,
    capacity: 564,
    yearIntroduced: 2017,
    description: "复兴号系列长客版本。",
  },

  // ---------- Japan — Shinkansen ----------
  {
    id: "shinkansen-n700s",
    name: "新干线 N700S 系",
    englishName: "Shinkansen N700S",
    origin: "日本",
    manufacturer: "日立 / 川崎重工",
    classId: "highspeed",
    maxSpeedKmh: 300,
    carCount: 16,
    totalLengthM: 405,
    widthM: 3.36,
    capacity: 1323,
    yearIntroduced: 2020,
    description: "东海道新干线最新一代主力车型。",
  },
  {
    id: "shinkansen-e5",
    name: "新干线 E5 系",
    englishName: "Hayabusa",
    origin: "日本",
    manufacturer: "川崎重工 / 日立",
    classId: "highspeed",
    maxSpeedKmh: 320,
    carCount: 10,
    totalLengthM: 253,
    widthM: 3.35,
    capacity: 731,
    yearIntroduced: 2011,
    description: "东北新干线 Hayabusa 用车，长鼻车头是标志。",
  },

  // ---------- Europe — high-speed ----------
  {
    id: "tgv-duplex",
    name: "TGV Duplex",
    englishName: "TGV 2N2",
    origin: "法国",
    manufacturer: "Alstom",
    classId: "highspeed",
    maxSpeedKmh: 320,
    carCount: 10,
    totalLengthM: 200,
    widthM: 2.9,
    capacity: 510,
    yearIntroduced: 1996,
    description: "法国国铁双层高速列车的代表。",
  },
  {
    id: "ice3",
    name: "ICE 3",
    englishName: "Velaro D",
    origin: "德国",
    manufacturer: "Siemens",
    classId: "highspeed",
    maxSpeedKmh: 330,
    carCount: 8,
    totalLengthM: 200,
    widthM: 2.95,
    capacity: 460,
    yearIntroduced: 2000,
    description: "西门子 Velaro 平台首款，DB 旗舰高速列车。",
  },

  // ---------- China — metro ----------
  {
    id: "bj-typea",
    name: "北京地铁 6 号线列车",
    origin: "中国",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 8,
    totalLengthM: 186,
    widthM: 3.0,
    capacity: 2480,
    yearIntroduced: 2012,
    description: "A 型车 8 节大编组，北京地铁主力之一。",
  },
  {
    id: "sh-typea",
    name: "上海地铁 11 号线列车",
    origin: "中国",
    manufacturer: "中车南京浦镇",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 6,
    totalLengthM: 140,
    widthM: 3.0,
    capacity: 1860,
    yearIntroduced: 2009,
    description: "上海地铁 A 型车，6 节编组。",
  },
  {
    id: "xa-metro6",
    name: "西安地铁 6 号线列车",
    origin: "中国",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 6,
    totalLengthM: 118,
    widthM: 2.8,
    capacity: 1860,
    yearIntroduced: 2020,
    description: "西安地铁 B 型车 6 节编组。",
  },

  // ---------- International metros ----------
  {
    id: "london-2009",
    name: "London Underground 2009 Stock",
    englishName: "Victoria Line",
    origin: "英国",
    manufacturer: "Bombardier",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 8,
    totalLengthM: 133,
    widthM: 2.62,
    capacity: 996,
    yearIntroduced: 2009,
    description: "伦敦地铁维多利亚线现役车型。",
  },
  {
    id: "nyc-r211",
    name: "NYC Subway R211",
    origin: "美国",
    manufacturer: "Kawasaki",
    classId: "metro",
    maxSpeedKmh: 88,
    carCount: 10,
    totalLengthM: 184,
    widthM: 3.05,
    capacity: 1750,
    yearIntroduced: 2023,
    description: "纽约地铁最新一代电动客车。",
  },
  {
    id: "mtr-mtrain",
    name: "MTR M-Train",
    englishName: "South Island Line",
    origin: "中国香港",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 3,
    totalLengthM: 67,
    widthM: 3.12,
    capacity: 700,
    yearIntroduced: 2016,
    description: "港铁南港岛线短编组无人驾驶列车。",
  },

  // ---------- Light rail / monorail / others ----------
  {
    id: "cq-monorail",
    name: "重庆单轨 2 号线列车",
    origin: "中国",
    manufacturer: "中车长春客车 / 日立",
    classId: "monorail",
    maxSpeedKmh: 75,
    carCount: 8,
    totalLengthM: 116,
    widthM: 2.98,
    capacity: 1244,
    yearIntroduced: 2005,
    description: "国内首条跨座式单轨，技术源自日立。",
  },
  {
    id: "hk-lrt",
    name: "香港轻铁车辆",
    origin: "中国香港",
    manufacturer: "Comeng / 川崎重工",
    classId: "lightrail",
    maxSpeedKmh: 70,
    carCount: 1,
    totalLengthM: 20,
    widthM: 2.65,
    capacity: 295,
    yearIntroduced: 1988,
    description: "新界西北部混合道路轻轨。",
  },
  {
    id: "shanghai-maglev",
    name: "上海磁浮 TR-08",
    englishName: "Transrapid",
    origin: "德国 / 中国",
    manufacturer: "Transrapid Konsortium",
    classId: "maglev",
    maxSpeedKmh: 430,
    carCount: 5,
    totalLengthM: 128,
    widthM: 3.7,
    capacity: 574,
    yearIntroduced: 2002,
    description: "上海浦东机场磁浮线，世界首条商用高速磁浮。",
  },
  {
    id: "ferry-pearl",
    name: "维港天星小轮",
    englishName: "Star Ferry",
    origin: "中国香港",
    manufacturer: "Hong Kong & Yaumati Ferry",
    classId: "ferry",
    maxSpeedKmh: 25,
    carCount: 1,
    totalLengthM: 36,
    widthM: 8.5,
    capacity: 762,
    yearIntroduced: 1958,
    description: "穿梭维多利亚港的标志性渡轮。",
  },
];

export const REAL_VEHICLE_BY_ID: Record<string, RealVehicle> = Object.fromEntries(
  REAL_VEHICLES.map((v) => [v.id, v]),
);
