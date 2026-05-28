import { useEffect, useMemo, useRef, useState } from "react";
import { useWorldStore } from "../store/useWorldStore";
import { renderPoster, type PosterOptions } from "../utils/poster";
import { BASE_LAYERS, OVERLAYS } from "../constants";

interface SizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

const SIZE_PRESETS: SizePreset[] = [
  { id: "landscape", label: "横版 1920 × 1280", width: 1920, height: 1280 },
  { id: "wide", label: "宽屏 1920 × 1080", width: 1920, height: 1080 },
  { id: "portrait", label: "竖版 1280 × 1920", width: 1280, height: 1920 },
  { id: "square", label: "方形 1800 × 1800", width: 1800, height: 1800 },
  { id: "a3", label: "印刷 A3 横版 3508 × 2480", width: 3508, height: 2480 },
];

const BG_PRESETS = [
  { id: "white", label: "纯白", color: "#ffffff" },
  { id: "cream", label: "米色", color: "#faf7f0" },
  { id: "slate", label: "石板", color: "#f1f5f9" },
  { id: "ink", label: "深墨", color: "#0f172a" },
];

type Scope =
  | { kind: "region" }
  | { kind: "company"; companyId: string };

/**
 * Modal dialog for composing and exporting a poster image of the network.
 *
 * The preview is rendered into a half-resolution offscreen canvas every time
 * the user changes a setting (debounced through React state). On download we
 * re-render at full preset resolution so the PNG is print-quality.
 */
export function PosterExportDialog({ onClose }: { onClose: () => void }) {
  const companies = useWorldStore((s) => s.companies);
  const lines = useWorldStore((s) => s.lines);
  const stations = useWorldStore((s) => s.stations);
  const mapSettings = useWorldStore((s) => s.mapSettings);

  // ---- Scope ----
  const [scope, setScope] = useState<Scope>({ kind: "region" });

  const scopedLines = useMemo(() => {
    if (scope.kind === "company") {
      return lines.filter((l) => l.companyId === scope.companyId);
    }
    return lines;
  }, [scope, lines]);

  const scopedStations = useMemo(() => {
    if (scope.kind === "region") return stations;
    const lineIds = new Set(scopedLines.map((l) => l.id));
    return stations.filter((st) => st.lineIds.some((id) => lineIds.has(id)));
  }, [scope, scopedLines, stations]);

  const scopedCompanies = useMemo(() => {
    if (scope.kind === "company") {
      return companies.filter((c) => c.id === scope.companyId);
    }
    // Only include companies that have at least one line so the legend
    // doesn't carry dead weight.
    const usedCompanyIds = new Set(scopedLines.map((l) => l.companyId));
    return companies.filter((c) => usedCompanyIds.has(c.id));
  }, [scope, scopedLines, companies]);

  // ---- Defaults ----
  const defaultTitle = useMemo(() => {
    if (scope.kind === "company") {
      const c = companies.find((x) => x.id === scope.companyId);
      return c ? `${c.name} 线网图` : "线网图";
    }
    return "线网图";
  }, [scope, companies]);

  const defaultSubtitle = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState(defaultSubtitle);
  // Keep title in sync with scope when the user hasn't manually edited it.
  const [titleManual, setTitleManual] = useState(false);
  useEffect(() => {
    if (!titleManual) setTitle(defaultTitle);
  }, [defaultTitle, titleManual]);

  const [sizeId, setSizeId] = useState<string>(SIZE_PRESETS[0]!.id);
  const [background, setBackground] = useState<string>(BG_PRESETS[0]!.color);
  const [showLegend, setShowLegend] = useState(true);
  const [showStationLabels, setShowStationLabels] = useState(true);

  // ---- Base map ----
  const [includeBaseMap, setIncludeBaseMap] = useState(false);
  const [baseLayerId, setBaseLayerId] = useState(() => {
    // If the saved map setting is "blank" (no tiles), fall back to the first
    // visual base map so the dropdown reflects an actual choice.
    const saved = BASE_LAYERS.find((b) => b.id === mapSettings.baseLayerId);
    if (saved && saved.url) return saved.id;
    return BASE_LAYERS.find((b) => !!b.url)?.id ?? "positron";
  });
  const [baseLayerOpacity, setBaseLayerOpacity] = useState(
    mapSettings.baseOpacity,
  );
  const [overlayIds, setOverlayIds] = useState<string[]>(mapSettings.overlayIds);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [rendering, setRendering] = useState(false);

  const size = SIZE_PRESETS.find((s) => s.id === sizeId) ?? SIZE_PRESETS[0]!;
  const aspectRatio = size.width / size.height;

  const previewDisplayW = 720;
  const previewDisplayH = Math.round(previewDisplayW / aspectRatio);

  const previewOpts: PosterOptions = useMemo(
    () => ({
      title,
      subtitle,
      width: previewDisplayW * 1.5,
      height: Math.round((previewDisplayW * 1.5) / aspectRatio),
      background,
      showLegend,
      showStationLabels,
      margin: Math.round(previewDisplayW * 1.5 * 0.035),
      includeBaseMap,
      baseLayerId,
      baseLayerOpacity,
      overlayIds,
    }),
    [
      title,
      subtitle,
      aspectRatio,
      background,
      showLegend,
      showStationLabels,
      includeBaseMap,
      baseLayerId,
      baseLayerOpacity,
      overlayIds,
    ],
  );

  const world = useMemo(
    () => ({
      companies: scopedCompanies,
      lines: scopedLines,
      stations: scopedStations,
    }),
    [scopedCompanies, scopedLines, scopedStations],
  );

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    let cancelled = false;
    setRendering(true);
    renderPoster(canvas, previewOpts, world)
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [previewOpts, world]);

  const handleDownload = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      await renderPoster(
        canvas,
        {
          title,
          subtitle,
          width: size.width,
          height: size.height,
          background,
          showLegend,
          showStationLabels,
          margin: Math.round(size.width * 0.035),
          includeBaseMap,
          baseLayerId,
          baseLayerOpacity,
          overlayIds,
        },
        world,
      );
      canvas.toBlob((blob) => {
        if (!blob) {
          window.alert("生成图片失败");
          return;
        }
        const a = document.createElement("a");
        const safeTitle = title.replace(/[\\/:*?"<>|]+/g, "_") || "线网图";
        a.href = URL.createObjectURL(blob);
        a.download = `${safeTitle}.png`;
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(a.href);
        document.body.removeChild(a);
      }, "image/png");
    } catch (err) {
      console.error(err);
      window.alert("导出失败：" + (err as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const toggleOverlayId = (id: string) => {
    setOverlayIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/40 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-[1100px] max-w-full overflow-hidden rounded-lg border border-border bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ----- Left: controls ----- */}
        <div className="thin-scroll flex w-[340px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panelMuted">
          <header className="flex items-center justify-between border-b border-border bg-panel px-4 py-3">
            <h2 className="text-base font-semibold text-ink">导出线网海报</h2>
            <button
              onClick={onClose}
              className="rounded p-1 text-inkMuted hover:bg-panelMuted hover:text-ink"
              aria-label="关闭"
            >
              ✕
            </button>
          </header>

          <div className="space-y-4 p-4">
            <Field label="范围">
              <div className="mb-2 flex gap-1 rounded-md border border-border bg-panel p-0.5">
                <ScopeButton
                  active={scope.kind === "region"}
                  onClick={() => setScope({ kind: "region" })}
                >
                  地区线路图
                </ScopeButton>
                <ScopeButton
                  active={scope.kind === "company"}
                  disabled={companies.length === 0}
                  onClick={() =>
                    setScope({
                      kind: "company",
                      companyId: companies[0]?.id ?? "",
                    })
                  }
                >
                  公司线路图
                </ScopeButton>
              </div>
              {scope.kind === "company" && (
                <select
                  value={scope.companyId}
                  onChange={(e) =>
                    setScope({ kind: "company", companyId: e.target.value })
                  }
                  className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <span className="mt-1 block text-[10px] leading-snug text-inkMuted">
                {scope.kind === "region"
                  ? "渲染所有公司、所有线路。"
                  : "只渲染所选公司的线路与站点。"}
              </span>
            </Field>

            <Field label="标题">
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleManual(true);
                }}
                className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </Field>

            <Field label="副标题">
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="如：2024 年 6 月修订版"
                className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </Field>

            <Field label="尺寸">
              <select
                value={sizeId}
                onChange={(e) => setSizeId(e.target.value)}
                className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink"
              >
                {SIZE_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="背景">
              <div className="flex flex-wrap gap-2">
                {BG_PRESETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBackground(b.color)}
                    title={b.label}
                    className={[
                      "h-8 w-8 rounded-md border-2 transition",
                      background.toLowerCase() === b.color.toLowerCase()
                        ? "border-ink"
                        : "border-border hover:border-inkMuted",
                    ].join(" ")}
                    style={{ background: b.color }}
                  />
                ))}
                <input
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent"
                  aria-label="自定义背景"
                />
              </div>
            </Field>

            <div className="space-y-2">
              <Checkbox
                checked={showStationLabels}
                onChange={setShowStationLabels}
                label="显示站点名"
              />
              <Checkbox
                checked={showLegend}
                onChange={setShowLegend}
                label="底部显示图例"
              />
              <Checkbox
                checked={includeBaseMap}
                onChange={setIncludeBaseMap}
                label="包含底图（与主界面同步样式）"
              />
            </div>

            {includeBaseMap && (
              <div className="space-y-3 rounded-md border border-border bg-panel p-3">
                <Field label="底图风格">
                  <select
                    value={baseLayerId}
                    onChange={(e) => setBaseLayerId(e.target.value)}
                    className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink"
                  >
                    {BASE_LAYERS.filter((b) => !!b.url).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={`底图透明度 ${Math.round(baseLayerOpacity * 100)}%`}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(baseLayerOpacity * 100)}
                    onChange={(e) =>
                      setBaseLayerOpacity(Number(e.target.value) / 100)
                    }
                    className="w-full accent-accent"
                  />
                </Field>

                <Field label="叠加图层">
                  <div className="space-y-1">
                    {OVERLAYS.map((o) => (
                      <label
                        key={o.id}
                        className="flex cursor-pointer items-center gap-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={overlayIds.includes(o.id)}
                          onChange={() => toggleOverlayId(o.id)}
                          className="accent-accent"
                        />
                        <span className="text-ink">{o.label}</span>
                      </label>
                    ))}
                  </div>
                </Field>

                <p className="text-[10px] leading-snug text-inkMuted">
                  底图瓦片直接从 OSM / CARTO / OpenRailwayMap
                  抓取并合成进图片，可能需要数秒。
                  部分瓦片服务可能因 CORS 失败而留出空白。
                </p>
              </div>
            )}

            <div className="rounded-md border border-border bg-panel p-2 text-[11px] leading-relaxed text-inkMuted">
              共 {scopedLines.length} 条线路 · {scopedStations.length} 个站点
              <br />
              输出 {size.width} × {size.height} 像素 PNG
            </div>
          </div>

          <footer className="mt-auto flex gap-2 border-t border-border bg-panel p-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-md border border-border bg-panel px-3 py-2 text-xs font-medium text-ink hover:bg-panelMuted"
            >
              取消
            </button>
            <button
              onClick={handleDownload}
              disabled={exporting}
              className="flex-1 rounded-md bg-accent px-3 py-2 text-xs font-medium text-white hover:bg-accentHover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exporting ? "生成中…" : "下载 PNG"}
            </button>
          </footer>
        </div>

        {/* ----- Right: preview ----- */}
        <div className="flex flex-1 flex-col bg-slate-100">
          <div className="border-b border-border bg-panel px-4 py-2 text-xs text-inkMuted">
            预览（{rendering ? "渲染中…" : "实时"}）
          </div>
          <div className="flex flex-1 items-center justify-center overflow-auto p-6">
            <canvas
              ref={previewRef}
              style={{
                width: `${previewDisplayW}px`,
                height: `${previewDisplayH}px`,
                boxShadow: "0 8px 24px rgba(15,23,42,0.18)",
                borderRadius: 4,
                background: background,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-inkMuted">
        {label}
      </span>
      {children}
    </label>
  );
}

function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-accent"
      />
      <span>{label}</span>
    </label>
  );
}

function ScopeButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex-1 rounded px-2 py-1 text-xs font-medium transition",
        active
          ? "bg-accent text-white"
          : "text-inkMuted hover:bg-panelMuted hover:text-ink",
        disabled ? "cursor-not-allowed opacity-50 hover:bg-transparent" : "",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
