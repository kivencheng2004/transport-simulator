import { useEffect, useMemo, useRef, useState } from "react";
import { useWorldStore } from "../store/useWorldStore";
import { renderPoster, type PosterOptions } from "../utils/poster";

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

  const defaultTitle = useMemo(
    () => (companies[0]?.name ? `${companies[0].name} 线网图` : "线网图"),
    [companies],
  );
  const defaultSubtitle = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState(defaultSubtitle);
  const [sizeId, setSizeId] = useState<string>(SIZE_PRESETS[0]!.id);
  const [background, setBackground] = useState<string>(BG_PRESETS[0]!.color);
  const [showLegend, setShowLegend] = useState(true);
  const [showStationLabels, setShowStationLabels] = useState(true);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [rendering, setRendering] = useState(false);

  const size = SIZE_PRESETS.find((s) => s.id === sizeId) ?? SIZE_PRESETS[0]!;
  const aspectRatio = size.width / size.height;

  // The preview canvas is sized to fit a fixed display width; we render at
  // approximately the same pixel size as the display container for speed.
  const previewDisplayW = 720;
  const previewDisplayH = Math.round(previewDisplayW / aspectRatio);

  // Build poster options. The preview uses a downscaled width for speed; the
  // download uses the preset's full resolution. The render code scales fonts
  // and stroke widths proportionally so both outputs look correct.
  const previewOpts: PosterOptions = useMemo(
    () => ({
      title,
      subtitle,
      width: previewDisplayW * 1.5, // 1.5x oversample sharpens type on HiDPI.
      height: Math.round((previewDisplayW * 1.5) / aspectRatio),
      background,
      showLegend,
      showStationLabels,
      margin: Math.round((previewDisplayW * 1.5) * 0.035),
    }),
    [title, subtitle, aspectRatio, background, showLegend, showStationLabels],
  );

  // Re-render preview whenever options or world data change.
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    let cancelled = false;
    setRendering(true);
    renderPoster(canvas, previewOpts, { companies, lines, stations })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [previewOpts, companies, lines, stations]);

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
        },
        { companies, lines, stations },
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
        <div className="thin-scroll flex w-[320px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panelMuted">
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
            <Field label="标题">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
            </div>

            <div className="rounded-md border border-border bg-panel p-2 text-[11px] leading-relaxed text-inkMuted">
              输出 {size.width} × {size.height} 像素 PNG。
              海报不包含底图瓦片，只渲染你的线网，便于做成清爽的展示图。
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
