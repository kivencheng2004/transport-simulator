import { useState } from "react";
import { useWorldStore } from "../../store/useWorldStore";
import { CompanyBadge } from "./CompanyPanel";
import { LINE_CLASS_BY_ID } from "../../constants";

export function LinePanel() {
  const companies = useWorldStore((s) => s.companies);
  const lines = useWorldStore((s) => s.lines);
  const addLine = useWorldStore((s) => s.addLine);
  const setTool = useWorldStore((s) => s.setTool);
  const setActiveLine = useWorldStore((s) => s.setActiveLine);
  const select = useWorldStore((s) => s.select);
  const activeLineId = useWorldStore((s) => s.activeLineId);

  const [filterCompanyId, setFilterCompanyId] = useState<string>("all");

  const filteredLines = lines.filter((l) =>
    filterCompanyId === "all" ? true : l.companyId === filterCompanyId,
  );

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">线路</h2>
        <select
          value={filterCompanyId}
          onChange={(e) => setFilterCompanyId(e.target.value)}
          className="rounded-md border border-border bg-panel px-2 py-1 text-xs text-ink"
        >
          <option value="all">全部公司</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          title="先创建一家公司"
          description="线路必须归属于一家运营公司。请在「公司」标签里新建一家。"
        />
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2">
            {companies.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  const line = addLine(c.id);
                  select({ kind: "line", id: line.id });
                  setActiveLine(line.id);
                  setTool("draw-line");
                }}
                className="flex items-center gap-2 rounded-md border border-border bg-panel px-2 py-1.5 text-left text-xs hover:bg-panelMuted"
                title={`新建 ${c.name} 的一条线路`}
              >
                <CompanyBadge company={c} size={20} />
                <span className="min-w-0 truncate text-ink">+ {c.shortName}</span>
              </button>
            ))}
          </div>

          {filteredLines.length === 0 ? (
            <EmptyState
              title="还没有线路"
              description="上方按按钮即可为对应公司新建一条线路。新线路会自动进入编辑模式。"
            />
          ) : (
            <ul className="space-y-1.5">
              {filteredLines.map((l) => {
                const company = companies.find((c) => c.id === l.companyId);
                const isActive = activeLineId === l.id;
                return (
                  <li key={l.id}>
                    <div className="rounded-md border border-border bg-panel">
                      <button
                        onClick={() => select({ kind: "line", id: l.id })}
                        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-panelMuted"
                      >
                        <span
                          className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded px-1.5 text-[11px] font-bold text-white"
                          style={{ background: l.color }}
                        >
                          {l.code}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-ink">
                              {l.name}
                            </span>
                            <span className="shrink-0 rounded bg-panelMuted px-1 py-0.5 text-[9px] font-medium text-inkMuted">
                              {LINE_CLASS_BY_ID[l.classId].label}
                            </span>
                            {l.verticalLevel !== "ground" && (
                              <span className="shrink-0 rounded bg-panelMuted px-1 py-0.5 text-[9px] font-medium text-inkMuted">
                                {l.verticalLevel === "elevated" ? "高架" : "地下"}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-inkMuted">
                            {company?.name ?? "（无归属公司）"} · {l.path.length}{" "}
                            节点 · {l.stationIds.length} 站
                          </span>
                        </span>
                      </button>
                      <div className="flex gap-1 border-t border-border bg-panelMuted px-2 py-1">
                        <button
                          onClick={() => {
                            setActiveLine(l.id);
                            setTool("draw-line");
                            select({ kind: "line", id: l.id });
                          }}
                          className={[
                            "flex-1 rounded px-2 py-1 text-[11px] font-medium transition",
                            isActive
                              ? "bg-accent text-white"
                              : "text-ink hover:bg-panel",
                          ].join(" ")}
                        >
                          {isActive ? "编辑中" : "编辑路径"}
                        </button>
                        <button
                          onClick={() => {
                            setTool("add-station");
                            select({ kind: "line", id: l.id });
                          }}
                          className="flex-1 rounded px-2 py-1 text-[11px] font-medium text-ink hover:bg-panel"
                        >
                          加站点
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-panelMuted px-3 py-6 text-center">
      <div className="text-sm font-medium text-ink">{title}</div>
      <div className="mt-1 text-xs text-inkMuted">{description}</div>
    </div>
  );
}
