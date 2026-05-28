import { useRef } from "react";
import { useWorldStore } from "../../store/useWorldStore";
import type { Company, Line, Station } from "../../types";
import { LINE_PALETTE } from "../../constants";
import { fileToDownscaledDataURL } from "../../utils/image";
import { CompanyBadge } from "./CompanyPanel";

/**
 * Inspector — shows the editing form for the currently selected entity.
 *
 * Selection drives this view; we dispatch on `selection.kind` to render
 * a CompanyForm / LineForm / StationForm. Each form edits directly into
 * the store via `updateXxx` — there's no local form state, which keeps
 * undo/persistence behavior consistent.
 */
export function Inspector() {
  const selection = useWorldStore((s) => s.selection);
  const companies = useWorldStore((s) => s.companies);
  const lines = useWorldStore((s) => s.lines);
  const stations = useWorldStore((s) => s.stations);

  if (selection.kind === "none") {
    return (
      <div className="p-4 text-sm text-inkMuted">
        从左侧列表或地图上选择一个对象来编辑。
      </div>
    );
  }

  if (selection.kind === "company") {
    const company = companies.find((c) => c.id === selection.id);
    if (!company) return <NotFound />;
    return <CompanyForm company={company} />;
  }

  if (selection.kind === "line") {
    const line = lines.find((l) => l.id === selection.id);
    if (!line) return <NotFound />;
    return <LineForm line={line} />;
  }

  if (selection.kind === "station") {
    const station = stations.find((st) => st.id === selection.id);
    if (!station) return <NotFound />;
    return <StationForm station={station} />;
  }

  return null;
}

function NotFound() {
  return <div className="p-4 text-sm text-inkMuted">对象不存在。</div>;
}

// =======================
// Company form
// =======================

function CompanyForm({ company }: { company: Company }) {
  const updateCompany = useWorldStore((s) => s.updateCompany);
  const deleteCompany = useWorldStore((s) => s.deleteCompany);
  const lineCount = useWorldStore(
    (s) => s.lines.filter((l) => l.companyId === company.id).length,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDownscaledDataURL(file, 256, "image/png");
      updateCompany(company.id, { logo: dataUrl });
    } catch (err) {
      console.error(err);
      window.alert("上传失败：" + (err as Error).message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3 p-3">
      <SectionTitle>公司信息</SectionTitle>

      <Field label="Logo">
        <div className="flex items-center gap-3">
          <CompanyBadge company={company} size={56} />
          <div className="flex flex-1 flex-col gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md border border-border bg-panel px-2.5 py-1 text-xs font-medium text-ink hover:bg-panelMuted"
            >
              {company.logo ? "替换 Logo" : "上传 Logo"}
            </button>
            {company.logo && (
              <button
                type="button"
                onClick={() => updateCompany(company.id, { logo: undefined })}
                className="rounded-md border border-border bg-panel px-2.5 py-1 text-xs font-medium text-inkMuted hover:bg-panelMuted"
              >
                移除 Logo
              </button>
            )}
            <span className="text-[10px] leading-tight text-inkMuted">
              推荐方形 PNG，自动等比缩到 256px。
            </span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoFile}
          />
        </div>
      </Field>

      <Field label="公司名称">
        <input
          type="text"
          value={company.name}
          onChange={(e) => updateCompany(company.id, { name: e.target.value })}
          className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </Field>

      <Field label="简称（2–4 字符）">
        <input
          type="text"
          value={company.shortName}
          maxLength={4}
          onChange={(e) =>
            updateCompany(company.id, { shortName: e.target.value })
          }
          className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </Field>

      <Field label="简介">
        <textarea
          value={company.description ?? ""}
          rows={3}
          onChange={(e) =>
            updateCompany(company.id, { description: e.target.value })
          }
          className="w-full resize-none rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          placeholder="可写一段公司背景设定..."
        />
      </Field>

      <div className="pt-2 text-xs text-inkMuted">
        旗下 <strong className="text-ink">{lineCount}</strong> 条线路
      </div>

      <div className="border-t border-border pt-3">
        <button
          onClick={() => {
            if (
              window.confirm(
                `删除「${company.name}」？该公司旗下的所有线路、以及仅属于这些线路的站点都会一并删除。`,
              )
            ) {
              deleteCompany(company.id);
            }
          }}
          className="w-full rounded-md border border-danger px-3 py-1.5 text-xs font-medium text-danger hover:bg-red-50"
        >
          删除公司
        </button>
      </div>
    </div>
  );
}

// =======================
// Line form
// =======================

function LineForm({ line }: { line: Line }) {
  const companies = useWorldStore((s) => s.companies);
  const stations = useWorldStore((s) => s.stations);
  const updateLine = useWorldStore((s) => s.updateLine);
  const deleteLine = useWorldStore((s) => s.deleteLine);
  const setTool = useWorldStore((s) => s.setTool);
  const setActiveLine = useWorldStore((s) => s.setActiveLine);
  const activeLineId = useWorldStore((s) => s.activeLineId);
  const select = useWorldStore((s) => s.select);
  const isEditing = activeLineId === line.id;

  return (
    <div className="space-y-3 p-3">
      <SectionTitle>线路信息</SectionTitle>

      <div className="grid grid-cols-3 gap-2">
        <Field label="编号">
          <input
            type="text"
            value={line.code}
            maxLength={6}
            onChange={(e) => updateLine(line.id, { code: e.target.value })}
            className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </Field>
        <Field label="线路名" className="col-span-2">
          <input
            type="text"
            value={line.name}
            onChange={(e) => updateLine(line.id, { name: e.target.value })}
            className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </Field>
      </div>

      <Field label="归属公司">
        <select
          value={line.companyId}
          onChange={(e) => updateLine(line.id, { companyId: e.target.value })}
          className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="线路颜色">
        <ColorPicker
          value={line.color}
          onChange={(c) => updateLine(line.id, { color: c })}
        />
      </Field>

      <div className="rounded-md border border-border bg-panelMuted p-2 text-xs text-inkMuted">
        <div className="mb-0.5">
          <strong className="text-ink">{line.path.length}</strong> 个路径节点 ·{" "}
          <strong className="text-ink">{line.stationIds.length}</strong> 个站点
        </div>
        <div>
          {line.path.length < 2
            ? "至少需要 2 个节点才能放置站点。"
            : "右键节点可以删除，拖动节点可以调整。"}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => {
            setActiveLine(isEditing ? null : line.id);
            setTool(isEditing ? "select" : "draw-line");
          }}
          className={[
            "flex-1 rounded-md px-3 py-1.5 text-xs font-medium",
            isEditing
              ? "border border-border bg-panelMuted text-ink hover:bg-panel"
              : "bg-accent text-white hover:bg-accentHover",
          ].join(" ")}
        >
          {isEditing ? "结束编辑路径" : "编辑路径"}
        </button>
        <button
          onClick={() => {
            setTool("add-station");
          }}
          className="flex-1 rounded-md border border-border bg-panel px-3 py-1.5 text-xs font-medium text-ink hover:bg-panelMuted"
        >
          进入加站点
        </button>
      </div>

      {line.stationIds.length > 0 && (
        <div>
          <SectionTitle>站点序列</SectionTitle>
          <ol className="mt-2 space-y-1">
            {line.stationIds.map((sid, i) => {
              const st = stations.find((s) => s.id === sid);
              if (!st) return null;
              return (
                <li key={sid}>
                  <button
                    onClick={() => select({ kind: "station", id: sid })}
                    className="flex w-full items-center gap-2 rounded-md border border-border bg-panel px-2 py-1.5 text-left text-xs hover:bg-panelMuted"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-panelMuted text-[10px] font-semibold text-inkMuted">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ink">
                      {st.name}
                    </span>
                    {st.lineIds.length > 1 && (
                      <span className="rounded bg-panelMuted px-1.5 py-0.5 text-[10px] text-inkMuted">
                        换乘
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="border-t border-border pt-3">
        <button
          onClick={() => {
            if (
              window.confirm(
                `删除线路「${line.code} ${line.name}」？它的站点如果不再被其他线路使用也会被一并删除。`,
              )
            ) {
              deleteLine(line.id);
            }
          }}
          className="w-full rounded-md border border-danger px-3 py-1.5 text-xs font-medium text-danger hover:bg-red-50"
        >
          删除线路
        </button>
      </div>
    </div>
  );
}

// =======================
// Station form
// =======================

function StationForm({ station }: { station: Station }) {
  const lines = useWorldStore((s) => s.lines);
  const updateStation = useWorldStore((s) => s.updateStation);
  const deleteStation = useWorldStore((s) => s.deleteStation);

  const stationLines = lines.filter((l) => station.lineIds.includes(l.id));

  return (
    <div className="space-y-3 p-3">
      <SectionTitle>站点信息</SectionTitle>

      <Field label="站点名">
        <input
          type="text"
          value={station.name}
          onChange={(e) => updateStation(station.id, { name: e.target.value })}
          className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label="纬度">
          <input
            type="number"
            step="0.0001"
            value={station.position.lat}
            onChange={(e) =>
              updateStation(station.id, {
                position: {
                  ...station.position,
                  lat: Number(e.target.value) || 0,
                },
              })
            }
            className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </Field>
        <Field label="经度">
          <input
            type="number"
            step="0.0001"
            value={station.position.lng}
            onChange={(e) =>
              updateStation(station.id, {
                position: {
                  ...station.position,
                  lng: Number(e.target.value) || 0,
                },
              })
            }
            className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </Field>
      </div>

      <Field label="所属线路">
        {stationLines.length === 0 ? (
          <div className="text-xs text-inkMuted">未连接任何线路</div>
        ) : (
          <ul className="space-y-1">
            {stationLines.map((l) => (
              <li key={l.id} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] font-bold text-white"
                  style={{ background: l.color }}
                >
                  {l.code}
                </span>
                <span className="text-ink">{l.name}</span>
              </li>
            ))}
          </ul>
        )}
      </Field>

      <div className="border-t border-border pt-3">
        <button
          onClick={() => {
            if (window.confirm(`删除站点「${station.name}」？`)) {
              deleteStation(station.id);
            }
          }}
          className="w-full rounded-md border border-danger px-3 py-1.5 text-xs font-medium text-danger hover:bg-red-50"
        >
          删除站点
        </button>
      </div>
    </div>
  );
}

// =======================
// Small UI primitives
// =======================

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
      {children}
    </h3>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={["block", className ?? ""].join(" ")}>
      <span className="mb-1 block text-[11px] font-medium text-inkMuted">
        {label}
      </span>
      {children}
    </label>
  );
}

/**
 * Color picker tuned for metro / rail line design.
 *
 * The custom picker (the native input[type=color]) sits at the end so you can
 * still dial any hex you want, but the curated palette covers most real-world
 * use cases without forcing the user into a slow RGB picker.
 */
function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const normalized = value.toLowerCase();
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-9 gap-1">
        {LINE_PALETTE.map((c) => {
          const selected = normalized === c.hex.toLowerCase();
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onChange(c.hex)}
              title={`${c.name} ${c.hex}`}
              className={[
                "relative h-6 w-6 rounded-md transition",
                selected
                  ? "ring-2 ring-ink ring-offset-1"
                  : "ring-0 hover:scale-110",
              ].join(" ")}
              style={{ background: c.hex }}
              aria-label={`${c.name} ${c.hex}`}
            />
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
          aria-label="自定义颜色"
        />
        <span className="font-mono text-[11px] text-inkMuted">
          {value.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
