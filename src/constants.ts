/**
 * Single source of truth for branding strings and shared lookup tables.
 * Keep this in sync with the version in package.json when you ship.
 */

import type { LineClassId, RealVehicle, VerticalLevel } from "./types";

export const APP_NAME = "轨道交通模拟器";
export const APP_VERSION = "1.2.1";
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

  // ================================================================
  // 中国高速铁路
  // ================================================================
  {
    id: "crh2a",
    name: "CRH2A",
    englishName: "Hexie",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "highspeed",
    maxSpeedKmh: 250,
    carCount: 8,
    totalLengthM: 201,
    widthM: 3.38,
    heightM: 3.7,
    capacity: 610,
    seatedCapacity: 610,
    yearIntroduced: 2007,
    famousLine: "合武铁路",
    description: "中国首批高速动车组之一，引进日本新干线 E2 系技术。",
  },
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
    famousLine: "沪宁城际铁路",
    description: "中国第一代具备完全自主知识产权的高速动车组之一。",
  },
  {
    id: "crh380b",
    name: "CRH380B",
    origin: "中国",
    manufacturer: "中车长春客车 / 中车唐山",
    classId: "highspeed",
    maxSpeedKmh: 380,
    carCount: 8,
    totalLengthM: 203,
    widthM: 3.26,
    capacity: 494,
    seatedCapacity: 494,
    yearIntroduced: 2011,
    famousLine: "武广高铁",
    description: "引进西门子 ICE3 技术，与 380A 并驾成为第一代高速主力。",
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
    seatedCapacity: 576,
    yearIntroduced: 2017,
    famousLine: "京沪高铁",
    description: "复兴号代表车型，中国标准动车组，2017年首跑京沪。",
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
    seatedCapacity: 564,
    yearIntroduced: 2017,
    famousLine: "京广高铁",
    description: "复兴号长客版，主跑南北大通道。",
  },
  {
    id: "cr400af-g",
    name: "CR400AF-G 复兴号（17节）",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "highspeed",
    maxSpeedKmh: 350,
    carCount: 17,
    totalLengthM: 440,
    widthM: 3.36,
    capacity: 1283,
    seatedCapacity: 1283,
    yearIntroduced: 2018,
    famousLine: "京沪高铁",
    description: "世界最长动车组，运营时速350，单列可承载逾千人。",
  },
  {
    id: "crh6a",
    name: "CRH6A 城际动车",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "intercity",
    maxSpeedKmh: 200,
    carCount: 4,
    totalLengthM: 105,
    widthM: 3.38,
    capacity: 557,
    yearIntroduced: 2015,
    famousLine: "广深城际铁路",
    description: "专为城际通勤设计，大座位密度，快速上下客。",
  },

  // ================================================================
  // 日本新干线
  // ================================================================
  {
    id: "shinkansen-500",
    name: "新干线 500 系",
    origin: "日本",
    manufacturer: "日立 / 川崎重工",
    classId: "highspeed",
    maxSpeedKmh: 300,
    carCount: 16,
    totalLengthM: 401,
    widthM: 3.38,
    capacity: 1324,
    seatedCapacity: 1324,
    yearIntroduced: 1997,
    famousLine: "山阳新干线",
    description: "最高营业时速300km/h，标志性圆筒头型设计。",
  },
  {
    id: "shinkansen-700",
    name: "新干线 700 系",
    origin: "日本",
    manufacturer: "日立 / 川崎重工 / 日车",
    classId: "highspeed",
    maxSpeedKmh: 285,
    carCount: 16,
    totalLengthM: 404,
    widthM: 3.38,
    capacity: 1323,
    seatedCapacity: 1323,
    yearIntroduced: 1999,
    famousLine: "东海道新干线",
    description: "\"鸭嘴兽\"鼻形，东海道/山阳主力曾达二十年之久。",
  },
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
    seatedCapacity: 1323,
    yearIntroduced: 2020,
    famousLine: "东海道新干线",
    description: "东海道新干线现役最新主力，每节车厢均可独立供电。",
  },
  {
    id: "shinkansen-e2",
    name: "新干线 E2 系",
    englishName: "Hayate / Asama",
    origin: "日本",
    manufacturer: "日立 / 川崎重工",
    classId: "highspeed",
    maxSpeedKmh: 275,
    carCount: 10,
    totalLengthM: 250,
    widthM: 3.38,
    capacity: 814,
    seatedCapacity: 814,
    yearIntroduced: 1997,
    famousLine: "东北新干线",
    description: "东北/上越新干线主力，CRH2 系列原型车。",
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
    seatedCapacity: 731,
    yearIntroduced: 2011,
    famousLine: "东北新干线",
    description: "隼号主力车，15m 超长尖鼻，营业时速320km/h。",
  },
  {
    id: "shinkansen-e7",
    name: "新干线 E7/W7 系",
    englishName: "Kagayaki",
    origin: "日本",
    manufacturer: "川崎重工 / 日立",
    classId: "highspeed",
    maxSpeedKmh: 260,
    carCount: 12,
    totalLengthM: 302,
    widthM: 3.35,
    capacity: 924,
    seatedCapacity: 924,
    yearIntroduced: 2015,
    famousLine: "北陆新干线",
    description: "JR 东日本 E7 / JR 西日本 W7 同型，金泽延长标志性用车。",
  },
  {
    id: "shinkansen-e6",
    name: "新干线 E6 系",
    englishName: "Komachi",
    origin: "日本",
    manufacturer: "川崎重工",
    classId: "highspeed",
    maxSpeedKmh: 320,
    carCount: 7,
    totalLengthM: 135,
    widthM: 2.95,
    capacity: 432,
    seatedCapacity: 432,
    yearIntroduced: 2013,
    famousLine: "秋田新干线",
    description: "红色涂装，与 E5 系联结运行，迷你新干线代表。",
  },

  // ================================================================
  // 日本在来线（JR 通勤/近郊）
  // ================================================================
  {
    id: "jr-e235",
    name: "JR E235 系",
    origin: "日本",
    manufacturer: "总合车辆制作所",
    classId: "suburban",
    maxSpeedKmh: 120,
    carCount: 11,
    totalLengthM: 233,
    widthM: 2.95,
    capacity: 1452,
    seatedCapacity: 620,
    yearIntroduced: 2015,
    famousLine: "JR 山手线",
    description: "山手线现役主力，绿色涂装，全自动驾驶准备规格。",
  },
  {
    id: "jr-e233-0",
    name: "JR E233 系 0 番台",
    origin: "日本",
    manufacturer: "总合车辆制作所 / 日立",
    classId: "suburban",
    maxSpeedKmh: 120,
    carCount: 10,
    totalLengthM: 204,
    widthM: 2.95,
    capacity: 1370,
    seatedCapacity: 580,
    yearIntroduced: 2006,
    famousLine: "JR 中央线快速",
    description: "橙色中央线快速，E233 系首个番台。",
  },
  {
    id: "jr-e231-500",
    name: "JR E231 系 500 番台",
    origin: "日本",
    manufacturer: "东急车辆 / 川崎重工",
    classId: "suburban",
    maxSpeedKmh: 120,
    carCount: 11,
    totalLengthM: 233,
    widthM: 2.95,
    capacity: 1380,
    seatedCapacity: 594,
    yearIntroduced: 2002,
    famousLine: "JR 山手线（旧）",
    description: "2002 年起服务山手线，2020 年被 E235 完全替代。",
  },
  {
    id: "jr-323",
    name: "JR 323 系",
    origin: "日本",
    manufacturer: "川崎重工",
    classId: "suburban",
    maxSpeedKmh: 120,
    carCount: 8,
    totalLengthM: 161,
    widthM: 2.95,
    capacity: 1128,
    seatedCapacity: 480,
    yearIntroduced: 2016,
    famousLine: "JR 大阪环状线",
    description: "大阪环状线专属新型，全面取代103/201系。",
  },

  // ================================================================
  // 日本地铁
  // ================================================================
  {
    id: "tokyo-metro-1000",
    name: "东京地下铁 1000 系",
    origin: "日本",
    manufacturer: "日立",
    classId: "metro",
    maxSpeedKmh: 65,
    carCount: 6,
    totalLengthM: 102,
    widthM: 2.74,
    capacity: 768,
    seatedCapacity: 312,
    yearIntroduced: 2012,
    famousLine: "银座线",
    description: "复古圆角造型，向1927年开业当时车型致敬。",
  },
  {
    id: "tokyo-metro-02",
    name: "东京地下铁 02 系",
    origin: "日本",
    manufacturer: "帝都高速度交通营团",
    classId: "metro",
    maxSpeedKmh: 75,
    carCount: 6,
    totalLengthM: 108,
    widthM: 2.60,
    capacity: 858,
    seatedCapacity: 366,
    yearIntroduced: 1988,
    famousLine: "丸之内线",
    description: "圆线主力，红色波浪涂装为其标志。",
  },
  {
    id: "tokyo-metro-15000",
    name: "东京地下铁 15000 系",
    origin: "日本",
    manufacturer: "日立 / 东急",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 10,
    totalLengthM: 200,
    widthM: 2.80,
    capacity: 1600,
    seatedCapacity: 630,
    yearIntroduced: 2010,
    famousLine: "东西线",
    description: "东西线主力大编组，承担日本最高密度通勤之一。",
  },
  {
    id: "toei-10-300",
    name: "都营 10-300 形",
    origin: "日本",
    manufacturer: "东急车辆",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 10,
    totalLengthM: 201,
    widthM: 2.83,
    capacity: 1440,
    seatedCapacity: 560,
    yearIntroduced: 2005,
    famousLine: "都营新宿线",
    description: "新宿线主力，可直通运行至京王线。",
  },

  // ================================================================
  // 中国地铁
  // ================================================================
  {
    id: "bj-typea",
    name: "北京 A 型地铁列车",
    origin: "中国",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 8,
    totalLengthM: 186,
    widthM: 3.0,
    capacity: 2480,
    seatedCapacity: 448,
    yearIntroduced: 2012,
    famousLine: "北京地铁 6 号线",
    description: "A 型宽车体8节编组，北京地铁大运量主力。",
  },
  {
    id: "sh-typea",
    name: "上海 A 型地铁列车",
    origin: "中国",
    manufacturer: "中车南京浦镇",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 6,
    totalLengthM: 140,
    widthM: 3.0,
    capacity: 1860,
    seatedCapacity: 310,
    yearIntroduced: 2009,
    famousLine: "上海地铁 11 号线",
    description: "上海地铁 A 型宽车体，以载客量大著称。",
  },
  {
    id: "xa-metro6",
    name: "西安 B 型地铁列车",
    origin: "中国",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 6,
    totalLengthM: 118,
    widthM: 2.8,
    capacity: 1860,
    seatedCapacity: 336,
    yearIntroduced: 2020,
    famousLine: "西安地铁 6 号线",
    description: "西安地铁主力B型车，6节标准编组。",
  },
  {
    id: "gz-metro-l",
    name: "广州 L 型地铁列车",
    origin: "中国",
    manufacturer: "中车株洲 / 庞巴迪",
    classId: "metro",
    maxSpeedKmh: 120,
    carCount: 8,
    totalLengthM: 188,
    widthM: 3.0,
    capacity: 2400,
    seatedCapacity: 408,
    yearIntroduced: 2010,
    famousLine: "广州地铁 3 号线",
    description: "广州地铁大规格L型8节编组，3号线北延段主力。",
  },
  {
    id: "sz-typea",
    name: "深圳 A 型地铁列车",
    origin: "中国",
    manufacturer: "中车南京浦镇",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 6,
    totalLengthM: 139,
    widthM: 3.0,
    capacity: 1860,
    seatedCapacity: 310,
    yearIntroduced: 2011,
    famousLine: "深圳地铁 1 号线",
    description: "深圳地铁 A 型车，中心城区骨干线用车。",
  },
  {
    id: "cd-typea",
    name: "成都 A 型地铁列车",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "metro",
    maxSpeedKmh: 100,
    carCount: 6,
    totalLengthM: 140,
    widthM: 3.0,
    capacity: 1878,
    seatedCapacity: 310,
    yearIntroduced: 2010,
    famousLine: "成都地铁 1 号线",
    description: "成都地铁首批A型车，连接主城南北。",
  },
  {
    id: "wh-typeb",
    name: "武汉 B 型地铁列车",
    origin: "中国",
    manufacturer: "中车青岛四方",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 6,
    totalLengthM: 118,
    widthM: 2.8,
    capacity: 1460,
    seatedCapacity: 292,
    yearIntroduced: 2012,
    famousLine: "武汉地铁 2 号线",
    description: "武汉首条地铁穿江隧道用车，过江线路主力。",
  },
  {
    id: "nj-typeb",
    name: "南京 B 型地铁列车",
    origin: "中国",
    manufacturer: "庞巴迪南京",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 6,
    totalLengthM: 118,
    widthM: 2.8,
    capacity: 1460,
    seatedCapacity: 282,
    yearIntroduced: 2005,
    famousLine: "南京地铁 1 号线",
    description: "南京地铁首批用车，采用庞巴迪 MOVIA 平台。",
  },

  // ================================================================
  // 国际地铁
  // ================================================================
  {
    id: "london-2009",
    name: "London Underground 2009 Stock",
    origin: "英国",
    manufacturer: "Bombardier",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 8,
    totalLengthM: 133,
    widthM: 2.62,
    capacity: 996,
    seatedCapacity: 314,
    yearIntroduced: 2009,
    famousLine: "维多利亚线",
    description: "伦敦地铁全自动无人驾驶现役主力。",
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
    seatedCapacity: 400,
    yearIntroduced: 2023,
    famousLine: "纽约地铁 B/D/F/M 线",
    description: "纽约地铁最新一代，宽车门设计方便快速上下客。",
  },
  {
    id: "paris-mp14",
    name: "巴黎地铁 MP14 型",
    englishName: "Paris Métro MP14",
    origin: "法国",
    manufacturer: "Alstom / Bombardier",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 5,
    totalLengthM: 108,
    widthM: 2.45,
    capacity: 1000,
    seatedCapacity: 200,
    yearIntroduced: 2021,
    famousLine: "巴黎地铁 14 号线",
    description: "全自动无人驾驶，支持未来大巴黎快线扩展。",
  },
  {
    id: "mtr-mtrain",
    name: "港铁 M-Train",
    origin: "中国香港",
    manufacturer: "中车长春客车",
    classId: "metro",
    maxSpeedKmh: 80,
    carCount: 3,
    totalLengthM: 67,
    widthM: 3.12,
    capacity: 700,
    seatedCapacity: 156,
    yearIntroduced: 2016,
    famousLine: "港铁南港岛线",
    description: "短编组无人驾驶，翻山越岭的港南线专用车。",
  },
  {
    id: "sg-c151a",
    name: "新加坡地铁 C151A",
    origin: "新加坡",
    manufacturer: "Alstom",
    classId: "metro",
    maxSpeedKmh: 90,
    carCount: 6,
    totalLengthM: 131,
    widthM: 3.0,
    capacity: 1920,
    seatedCapacity: 336,
    yearIntroduced: 2011,
    famousLine: "东西线 / 南北线",
    description: "新加坡铁路最大车队，空调全封闭无人驾驶。",
  },
  {
    id: "seoul-2000",
    name: "首尔地铁 2000 系列",
    origin: "韩国",
    manufacturer: "现代 Rotem / 大宇",
    classId: "metro",
    maxSpeedKmh: 90,
    carCount: 10,
    totalLengthM: 198,
    widthM: 3.12,
    capacity: 2400,
    seatedCapacity: 480,
    yearIntroduced: 2000,
    famousLine: "首尔地铁 2 号线",
    description: "世界最繁忙地铁线之一的环线主力。",
  },

  // ================================================================
  // 欧洲高速
  // ================================================================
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
    capacity: 508,
    seatedCapacity: 508,
    yearIntroduced: 1996,
    famousLine: "巴黎-里昂高铁",
    description: "法国国铁双层高速列车，单列运力超500席。",
  },
  {
    id: "tgv-inouiv",
    name: "TGV Inouï (Euroduplex)",
    origin: "法国",
    manufacturer: "Alstom",
    classId: "highspeed",
    maxSpeedKmh: 320,
    carCount: 10,
    totalLengthM: 200,
    widthM: 2.9,
    capacity: 556,
    seatedCapacity: 556,
    yearIntroduced: 2011,
    famousLine: "巴黎-斯特拉斯堡高铁",
    description: "最新一代 TGV 双层车，覆盖欧洲跨境运营。",
  },
  {
    id: "ice3",
    name: "ICE 3 (Velaro)",
    englishName: "Velaro D",
    origin: "德国",
    manufacturer: "Siemens",
    classId: "highspeed",
    maxSpeedKmh: 330,
    carCount: 8,
    totalLengthM: 200,
    widthM: 2.95,
    capacity: 460,
    seatedCapacity: 460,
    yearIntroduced: 2000,
    famousLine: "法兰克福-科隆高速线",
    description: "西门子 Velaro 平台首款，DB 旗舰高速列车。",
  },
  {
    id: "avelia-horizon",
    name: "Avelia Horizon (TGV M)",
    origin: "法国",
    manufacturer: "Alstom",
    classId: "highspeed",
    maxSpeedKmh: 320,
    carCount: 9,
    totalLengthM: 215,
    widthM: 2.9,
    capacity: 740,
    seatedCapacity: 740,
    yearIntroduced: 2024,
    famousLine: "大西洋高速线",
    description: "法国新一代 TGV，可拆分成两列运营。",
  },

  // ================================================================
  // 轻轨 / 单轨
  // ================================================================
  {
    id: "cq-monorail",
    name: "重庆单轨跨座式列车",
    origin: "中国",
    manufacturer: "中车长春客车 / 日立",
    classId: "monorail",
    maxSpeedKmh: 75,
    carCount: 8,
    totalLengthM: 116,
    widthM: 2.98,
    capacity: 1244,
    seatedCapacity: 384,
    yearIntroduced: 2005,
    famousLine: "重庆 2/3 号线",
    description: "国内最早跨座式单轨，技术源自日立，穿楼过山地形。",
  },
  {
    id: "hk-lrt",
    name: "香港轻铁 1200 型",
    origin: "中国香港",
    manufacturer: "Comeng",
    classId: "lightrail",
    maxSpeedKmh: 70,
    carCount: 1,
    totalLengthM: 20,
    widthM: 2.65,
    capacity: 239,
    seatedCapacity: 60,
    yearIntroduced: 1988,
    famousLine: "港铁轻铁",
    description: "新界西北混行道路轻轨，三十余年老将。",
  },
  {
    id: "tram-melbourne",
    name: "墨尔本 D 型有轨电车",
    englishName: "Tram D class",
    origin: "澳大利亚",
    manufacturer: "Bombardier",
    classId: "tram",
    maxSpeedKmh: 70,
    carCount: 3,
    totalLengthM: 33,
    widthM: 2.65,
    capacity: 210,
    seatedCapacity: 70,
    yearIntroduced: 2002,
    famousLine: "墨尔本 86 路",
    description: "世界最大有轨电车网络之一的主力车型。",
  },

  // ================================================================
  // 磁悬浮
  // ================================================================
  {
    id: "shanghai-maglev",
    name: "上海磁浮 TR-08",
    englishName: "Transrapid 08",
    origin: "德国 / 中国",
    manufacturer: "ThyssenKrupp / Siemens",
    classId: "maglev",
    maxSpeedKmh: 430,
    carCount: 5,
    totalLengthM: 153,
    widthM: 3.7,
    capacity: 574,
    seatedCapacity: 574,
    yearIntroduced: 2002,
    famousLine: "上海浦东机场线",
    description: "世界首条商用高速磁浮，最高营业时速430km/h。",
  },
  {
    id: "linimo",
    name: "东部丘陵线 LINIMO",
    origin: "日本",
    manufacturer: "爱知高速交通",
    classId: "maglev",
    maxSpeedKmh: 100,
    carCount: 3,
    totalLengthM: 53,
    widthM: 2.64,
    capacity: 240,
    seatedCapacity: 66,
    yearIntroduced: 2005,
    famousLine: "东部丘陵线",
    description: "世界首条商业运营的中低速磁浮，2005年世博会服务线。",
  },

  // ================================================================
  // 渡轮 / 公交船
  // ================================================================
  {
    id: "ferry-pearl",
    name: "维港天星小轮",
    englishName: "Star Ferry",
    origin: "中国香港",
    manufacturer: "Ailsa Shipbuilding",
    classId: "ferry",
    maxSpeedKmh: 25,
    carCount: 1,
    totalLengthM: 42,
    widthM: 10,
    capacity: 563,
    yearIntroduced: 1958,
    famousLine: "维港中环-尖沙咀航线",
    description: "香港地标，穿梭维多利亚港逾百年的经典绿白渡轮。",
  },
  {
    id: "ferry-tokyo",
    name: "东京都市区高速水上巴士",
    origin: "日本",
    manufacturer: "石川岛播磨重工",
    classId: "ferry",
    maxSpeedKmh: 40,
    carCount: 1,
    totalLengthM: 30,
    widthM: 7,
    capacity: 260,
    yearIntroduced: 1990,
    famousLine: "隅田川航线",
    description: "东京都水上公共交通，沿隅田川连接浅草至台场。",
  },
];

export const REAL_VEHICLE_BY_ID: Record<string, RealVehicle> = Object.fromEntries(
  REAL_VEHICLES.map((v) => [v.id, v]),
);
