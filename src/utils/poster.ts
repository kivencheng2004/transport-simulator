import type { Company, LatLng, Line, Station } from "../types";

export interface PosterOptions {
  title: string;
  subtitle: string;
  width: number;
  height: number;
  background: string;
  /** Show the legend block (line list) at the bottom. */
  showLegend: boolean;
  /** Show each station's name next to its dot. */
  showStationLabels: boolean;
  /** Outer page margin in pixels. */
  margin: number;
}

interface World {
  companies: Company[];
  lines: Line[];
  stations: Station[];
}

/**
 * Render the whole world as a metro-map style poster onto `canvas`.
 *
 * The canvas is sized from `opts.width / opts.height` so the caller can scale
 * down for an on-screen preview and produce a print-resolution PNG for the
 * actual download with the same code path.
 *
 * The function awaits any company-logo data URLs so they can be drawn into
 * the legend. Other than that, drawing is fully synchronous.
 */
export async function renderPoster(
  canvas: HTMLCanvasElement,
  opts: PosterOptions,
  world: World,
): Promise<void> {
  canvas.width = opts.width;
  canvas.height = opts.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法创建 canvas context");

  // -------- 0. Preload company logos --------
  const logos = new Map<string, HTMLImageElement>();
  await Promise.all(
    world.companies
      .filter((c) => !!c.logo)
      .map(
        (c) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              logos.set(c.id, img);
              resolve();
            };
            // Don't reject — a broken logo shouldn't break the whole export.
            img.onerror = () => resolve();
            img.src = c.logo!;
          }),
      ),
  );

  // -------- 1. Background --------
  ctx.fillStyle = opts.background;
  ctx.fillRect(0, 0, opts.width, opts.height);

  // -------- 2. Layout regions --------
  const isDark = isDarkColor(opts.background);
  const titleColor = isDark ? "#f8fafc" : "#0f172a";
  const subtitleColor = isDark ? "#94a3b8" : "#64748b";
  const labelColor = isDark ? "#e2e8f0" : "#0f172a";
  const subtleColor = isDark ? "#475569" : "#cbd5e1";
  const cardColor = isDark ? "#1e293b" : "#ffffff";

  const M = opts.margin;
  // Title block always sits at the top. Height scales with poster width so it
  // feels balanced on small (1080) and large (4000) exports alike.
  const titleSize = Math.round(opts.width * 0.034);
  const subtitleSize = Math.round(titleSize * 0.42);
  const titleBlockH =
    titleSize + (opts.subtitle ? subtitleSize + Math.round(titleSize * 0.4) : 0);

  // Legend reserves vertical space at the bottom. Even if disabled, leave a
  // sliver of margin to feel polished.
  const legendBlockH = opts.showLegend
    ? computeLegendHeight(opts, world)
    : Math.round(opts.height * 0.025);

  const mapArea = {
    x: M,
    y: M + titleBlockH + Math.round(titleSize * 0.6),
    w: opts.width - 2 * M,
    h:
      opts.height -
      M -
      titleBlockH -
      Math.round(titleSize * 0.6) -
      M -
      legendBlockH,
  };

  // -------- 3. Title --------
  ctx.fillStyle = titleColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `700 ${titleSize}px Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(opts.title || " ", M, M);

  if (opts.subtitle) {
    ctx.fillStyle = subtitleColor;
    ctx.font = `400 ${subtitleSize}px Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(opts.subtitle, M, M + titleSize + Math.round(titleSize * 0.2));
  }

  // -------- 4. Compute geographic projection --------
  const project = makeProjector(world, mapArea);

  // Frame the map area subtly so the poster looks intentional even on a blank background.
  ctx.strokeStyle = subtleColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(mapArea.x, mapArea.y, mapArea.w, mapArea.h);

  if (!project) {
    // No geometry yet — leave a friendly hint inside the map area.
    ctx.fillStyle = subtitleColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `400 ${Math.round(mapArea.h * 0.04)}px Inter, system-ui, sans-serif`;
    ctx.fillText(
      "尚未绘制线路",
      mapArea.x + mapArea.w / 2,
      mapArea.y + mapArea.h / 2,
    );
  } else {
    // -------- 5. Lines --------
    const lineWidth = Math.max(3, Math.round(opts.width * 0.0035));
    for (const line of world.lines) {
      if (line.path.length < 2) continue;
      ctx.strokeStyle = line.color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      line.path.forEach((p, i) => {
        const xy = project(p);
        if (i === 0) ctx.moveTo(xy.x, xy.y);
        else ctx.lineTo(xy.x, xy.y);
      });
      ctx.stroke();
    }

    // -------- 6. Stations --------
    const stationR = Math.max(3, Math.round(lineWidth * 0.85));
    const stationStrokeW = Math.max(1.5, Math.round(stationR * 0.45));
    const labelSize = Math.max(10, Math.round(opts.width * 0.011));
    for (const st of world.stations) {
      const xy = project(st.position);
      const primaryLine = world.lines.find((l) => st.lineIds.includes(l.id));
      const color = primaryLine?.color ?? labelColor;
      const isInterchange = st.lineIds.length > 1;
      const r = isInterchange ? stationR * 1.45 : stationR;
      ctx.beginPath();
      ctx.arc(xy.x, xy.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#0f172a" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = stationStrokeW;
      ctx.stroke();

      if (opts.showStationLabels) {
        ctx.fillStyle = labelColor;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = `500 ${labelSize}px Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
        // Subtle white halo for readability over busy lines.
        ctx.lineWidth = Math.max(2, labelSize * 0.3);
        ctx.strokeStyle = isDark
          ? "rgba(15,23,42,0.85)"
          : "rgba(255,255,255,0.85)";
        ctx.strokeText(st.name, xy.x + r + 3, xy.y);
        ctx.fillText(st.name, xy.x + r + 3, xy.y);
      }
    }
  }

  // -------- 7. Legend --------
  if (opts.showLegend) {
    drawLegend(ctx, opts, world, logos, {
      cardColor,
      labelColor,
      subtitleColor,
      subtleColor,
    });
  }

  // -------- 8. Watermark / attribution --------
  ctx.fillStyle = subtitleColor;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.font = `400 ${Math.max(9, Math.round(opts.width * 0.008))}px Inter, system-ui, sans-serif`;
  ctx.fillText(
    "Generated by 轨道交通模拟器",
    opts.width - M,
    opts.height - Math.round(M * 0.35),
  );
}

// =============================================================
// Layout helpers
// =============================================================

function computeLegendHeight(opts: PosterOptions, world: World): number {
  const linesPerRow = Math.max(1, Math.floor(opts.width / 360));
  const rowH = Math.round(opts.width * 0.024);
  const rowCount = Math.ceil(Math.max(1, world.lines.length) / linesPerRow);
  const headerH = Math.round(opts.width * 0.018);
  return rowH * rowCount + headerH + Math.round(opts.width * 0.025);
}

function drawLegend(
  ctx: CanvasRenderingContext2D,
  opts: PosterOptions,
  world: World,
  logos: Map<string, HTMLImageElement>,
  palette: {
    cardColor: string;
    labelColor: string;
    subtitleColor: string;
    subtleColor: string;
  },
) {
  const M = opts.margin;
  const legendH = computeLegendHeight(opts, world);
  const y0 = opts.height - M - legendH;
  const x0 = M;
  const w = opts.width - 2 * M;

  // Card background
  ctx.fillStyle = palette.cardColor;
  ctx.strokeStyle = palette.subtleColor;
  ctx.lineWidth = 1;
  const radius = Math.round(opts.width * 0.01);
  roundedRect(ctx, x0, y0, w, legendH, radius);
  ctx.fill();
  ctx.stroke();

  const innerPad = Math.round(opts.width * 0.015);
  const headerSize = Math.round(opts.width * 0.014);
  ctx.fillStyle = palette.subtitleColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `600 ${headerSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillText("图例", x0 + innerPad, y0 + innerPad);

  // Sort: by company name then by line code so legend order is stable.
  const sortedLines = [...world.lines].sort((a, b) => {
    const ca = world.companies.find((c) => c.id === a.companyId)?.name ?? "";
    const cb = world.companies.find((c) => c.id === b.companyId)?.name ?? "";
    return ca === cb ? a.code.localeCompare(b.code) : ca.localeCompare(cb);
  });

  const itemFontSize = Math.round(opts.width * 0.013);
  const itemRowH = Math.round(opts.width * 0.024);
  const linesPerRow = Math.max(1, Math.floor(w / 360));
  const colW = Math.floor((w - innerPad * 2) / linesPerRow);
  const itemsStartY = y0 + innerPad + headerSize + Math.round(opts.width * 0.008);

  sortedLines.forEach((line, i) => {
    const col = i % linesPerRow;
    const row = Math.floor(i / linesPerRow);
    const x = x0 + innerPad + col * colW;
    const y = itemsStartY + row * itemRowH;

    const company = world.companies.find((c) => c.id === line.companyId);
    const chipW = Math.round(itemFontSize * 2);
    const chipH = Math.round(itemFontSize * 1.4);

    // Code chip
    ctx.fillStyle = line.color;
    roundedRect(ctx, x, y, chipW, chipH, Math.round(chipH * 0.25));
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(itemFontSize * 0.95)}px Inter, system-ui, sans-serif`;
    ctx.fillText(line.code, x + chipW / 2, y + chipH / 2 + 1);

    // Line + company name
    ctx.fillStyle = palette.labelColor;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `500 ${itemFontSize}px Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(line.name, x + chipW + 8, y + chipH / 2);

    if (company) {
      const logo = logos.get(company.id);
      const subTextX = x + chipW + 8;
      const subTextY = y + chipH + Math.round(itemFontSize * 0.1);
      const logoSize = Math.round(itemFontSize * 0.9);
      let textOffset = 0;
      if (logo) {
        ctx.drawImage(logo, subTextX, subTextY, logoSize, logoSize);
        textOffset = logoSize + 4;
      }
      ctx.fillStyle = palette.subtitleColor;
      ctx.textBaseline = "top";
      ctx.font = `400 ${Math.round(itemFontSize * 0.78)}px Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(company.name, subTextX + textOffset, subTextY);
    }
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// =============================================================
// Geographic projection (Web Mercator, fit-to-area)
// =============================================================

interface MapArea {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Build a function that projects lat/lng to canvas pixels, scaled and
 * centered to fit the world's bounding box inside `mapArea`. Returns null
 * if there are no points to project at all.
 */
function makeProjector(
  world: World,
  mapArea: MapArea,
): ((p: LatLng) => { x: number; y: number }) | null {
  const points: LatLng[] = [];
  for (const line of world.lines) points.push(...line.path);
  for (const st of world.stations) points.push(st.position);
  if (points.length === 0) return null;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  // Web-Mercator projection — accurate for the scales we care about.
  const m = (lat: number, lng: number) => {
    const x = (lng + 180) / 360;
    const sinLat = Math.sin((lat * Math.PI) / 180);
    const y = 0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI);
    return { x, y };
  };

  // Note: in Web Mercator higher latitudes produce smaller y values.
  // We project corner points and use whichever spans we get.
  const a = m(maxLat, minLng); // top-left (visually)
  const b = m(minLat, maxLng); // bottom-right
  const spanX = Math.max(1e-9, b.x - a.x);
  const spanY = Math.max(1e-9, b.y - a.y);

  // Tiny padding (3%) so geometry doesn't kiss the frame.
  const pad = 0.04;
  const innerW = mapArea.w * (1 - 2 * pad);
  const innerH = mapArea.h * (1 - 2 * pad);
  const scale = Math.min(innerW / spanX, innerH / spanY);

  const projWidth = spanX * scale;
  const projHeight = spanY * scale;
  const offsetX = mapArea.x + (mapArea.w - projWidth) / 2;
  const offsetY = mapArea.y + (mapArea.h - projHeight) / 2;

  return (p: LatLng) => {
    const proj = m(p.lat, p.lng);
    return {
      x: offsetX + (proj.x - a.x) * scale,
      y: offsetY + (proj.y - a.y) * scale,
    };
  };
}

// =============================================================
// Colors
// =============================================================

function isDarkColor(hex: string): boolean {
  // Parse #rgb / #rrggbb / rgb(...) — anything we can't read we treat as light.
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  let r = 0;
  let g = 0;
  let b = 0;
  const v = m[1]!;
  if (v.length === 3) {
    r = parseInt(v[0]! + v[0]!, 16);
    g = parseInt(v[1]! + v[1]!, 16);
    b = parseInt(v[2]! + v[2]!, 16);
  } else {
    r = parseInt(v.slice(0, 2), 16);
    g = parseInt(v.slice(2, 4), 16);
    b = parseInt(v.slice(4, 6), 16);
  }
  // Rec. 601 luma — quick & cheap, good enough for branch-on-dark.
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma < 0.5;
}
