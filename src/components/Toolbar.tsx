import { useRef, useState } from "react";
import { useWorldStore } from "../store/useWorldStore";
import type { WorldSnapshot } from "../types";
import { APP_CREDITS, APP_NAME, APP_VERSION } from "../constants";
import { PosterExportDialog } from "./PosterExportDialog";

/**
 * Top toolbar — tool switcher + import/export controls.
 *
 * The three tools form a small finite state machine that the map reads:
 *  - `select`       hover / click selects entities, no map drawing
 *  - `draw-line`    map clicks append vertices to the active line
 *  - `add-station`  map clicks near a line snap-insert a station
 */
export function Toolbar() {
  const tool = useWorldStore((s) => s.tool);
  const setTool = useWorldStore((s) => s.setTool);
  const activeLineId = useWorldStore((s) => s.activeLineId);
  const setActiveLine = useWorldStore((s) => s.setActiveLine);
  const lines = useWorldStore((s) => s.lines);
  const importSnapshot = useWorldStore((s) => s.importSnapshot);
  const exportSnapshot = useWorldStore((s) => s.exportSnapshot);
  const resetWorld = useWorldStore((s) => s.resetWorld);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);

  const activeLine = lines.find((l) => l.id === activeLineId) ?? null;
  const canDraw = activeLineId !== null;
  const canPlaceStation = lines.some((l) => l.path.length >= 2);

  const handleExport = () => {
    const snapshot = exportSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transport-world-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => {
        const parsed = JSON.parse(text) as Partial<WorldSnapshot>;
        // Accept any snapshot that has a recognised top-level shape; the
        // store will migrate v1 → current automatically.
        if (
          parsed?.version !== 2 &&
          (parsed as { version?: number })?.version !== 1
        ) {
          window.alert("不支持的存档版本");
          return;
        }
        importSnapshot(parsed as WorldSnapshot);
      })
      .catch((err) => {
        console.error(err);
        window.alert("导入失败：文件格式无效");
      })
      .finally(() => {
        if (fileInputRef.current) fileInputRef.current.value = "";
      });
  };

  return (
    <div className="flex h-12 items-center justify-between border-b border-border bg-panel px-4 shadow-panel">
      <div className="flex items-center gap-2">
        <div className="mr-2 flex items-baseline gap-2" title={`by ${APP_CREDITS}`}>
          <span className="inline-block h-2.5 w-2.5 translate-y-[-1px] rounded-full bg-accent" />
          <span className="text-sm font-semibold text-ink">{APP_NAME}</span>
          <span className="text-[10px] font-medium text-inkMuted">
            v{APP_VERSION}
          </span>
          <span className="text-[10px] font-medium text-inkMuted">
            · by {APP_CREDITS}
          </span>
        </div>

        <div className="ml-4 flex items-center gap-1 rounded-md border border-border bg-panelMuted p-0.5">
          <ToolButton
            label="选择"
            shortcut="V"
            active={tool === "select"}
            onClick={() => setTool("select")}
          />
          <ToolButton
            label="画线路"
            shortcut="L"
            active={tool === "draw-line"}
            disabled={!canDraw}
            title={!canDraw ? "请先在左侧选择一条线路" : undefined}
            onClick={() => setTool("draw-line")}
          />
          <ToolButton
            label="加站点"
            shortcut="S"
            active={tool === "add-station"}
            disabled={!canPlaceStation}
            title={
              !canPlaceStation ? "至少需要一条有 2 个节点的线路" : undefined
            }
            onClick={() => setTool("add-station")}
          />
        </div>

        {tool === "draw-line" && activeLine && (
          <div className="ml-3 flex items-center gap-2 text-xs text-inkMuted">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: activeLine.color }}
            />
            正在编辑 <strong className="text-ink">{activeLine.code}</strong>{" "}
            {activeLine.name}
            <span className="text-inkMuted">·</span>
            <span>{activeLine.path.length} 个节点</span>
            <button
              className="ml-2 rounded border border-border bg-panel px-2 py-0.5 text-inkMuted hover:bg-panelMuted"
              onClick={() => setActiveLine(null)}
            >
              完成
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setPosterOpen(true)}
          className="rounded-md border border-accent bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accentHover"
        >
          导出线网海报
        </button>
        <button
          onClick={handleImportClick}
          className="rounded-md border border-border bg-panel px-3 py-1.5 text-xs font-medium text-ink hover:bg-panelMuted"
        >
          导入 JSON
        </button>
        <button
          onClick={handleExport}
          className="rounded-md border border-border bg-panel px-3 py-1.5 text-xs font-medium text-ink hover:bg-panelMuted"
        >
          导出 JSON
        </button>
        <button
          onClick={() => {
            if (window.confirm("清空当前世界？此操作不可撤销。")) resetWorld();
          }}
          className="rounded-md border border-border bg-panel px-3 py-1.5 text-xs font-medium text-danger hover:bg-red-50"
        >
          清空
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImportFile}
        />
      </div>

      {posterOpen && <PosterExportDialog onClose={() => setPosterOpen(false)} />}
    </div>
  );
}

interface ToolButtonProps {
  label: string;
  shortcut?: string;
  active: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}

function ToolButton({
  label,
  shortcut,
  active,
  disabled,
  title,
  onClick,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={[
        "flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition",
        active
          ? "bg-panel text-ink shadow-sm"
          : "text-inkMuted hover:text-ink",
        disabled ? "cursor-not-allowed opacity-50 hover:text-inkMuted" : "",
      ].join(" ")}
    >
      <span>{label}</span>
      {shortcut && (
        <span
          className={[
            "rounded border px-1 text-[10px] leading-none",
            active
              ? "border-border text-inkMuted"
              : "border-transparent text-inkMuted",
          ].join(" ")}
        >
          {shortcut}
        </span>
      )}
    </button>
  );
}
