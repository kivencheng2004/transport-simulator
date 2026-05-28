import { useMemo, useState } from "react";
import { useWorldStore } from "../../store/useWorldStore";
import {
  LINE_CLASSES,
  LINE_CLASS_BY_ID,
  REAL_VEHICLES,
  REAL_VEHICLE_BY_ID,
} from "../../constants";
import type { LineClassId, RealVehicle } from "../../types";
import { CompanyBadge } from "./CompanyPanel";

type Tab = "real" | "custom";

/**
 * Vehicle library — two-tabbed view of the built-in real-world catalog and
 * the player's own fictional vehicle collection.
 *
 * The real catalog is read-only; the user creates fictional vehicles either
 * "from scratch" or "based on" a real model. Each fictional vehicle shows up
 * in the Custom tab and is editable through the right-side inspector.
 */
export function VehiclePanel() {
  const [tab, setTab] = useState<Tab>("real");
  const [filterClass, setFilterClass] = useState<LineClassId | "all">("all");
  const [search, setSearch] = useState("");

  const customVehicles = useWorldStore((s) => s.customVehicles);
  const addCustomVehicle = useWorldStore((s) => s.addCustomVehicle);
  const select = useWorldStore((s) => s.select);

  const filteredReal = useMemo(() => {
    return REAL_VEHICLES.filter((v) => {
      if (filterClass !== "all" && v.classId !== filterClass) return false;
      if (search) {
        const t = search.toLowerCase();
        if (
          !v.name.toLowerCase().includes(t) &&
          !(v.englishName ?? "").toLowerCase().includes(t) &&
          !v.manufacturer.toLowerCase().includes(t) &&
          !v.origin.toLowerCase().includes(t) &&
          !(v.famousLine ?? "").toLowerCase().includes(t)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [filterClass, search]);

  const filteredCustom = useMemo(() => {
    return customVehicles.filter((v) => {
      if (filterClass !== "all" && v.classId !== filterClass) return false;
      if (search) {
        const t = search.toLowerCase();
        if (!v.name.toLowerCase().includes(t)) return false;
      }
      return true;
    });
  }, [customVehicles, filterClass, search]);

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">车辆库</h2>
        <button
          onClick={() => {
            const v = addCustomVehicle();
            select({ kind: "vehicle", id: v.id });
          }}
          className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accentHover"
        >
          + 从零创建
        </button>
      </div>

      <div className="mb-2 flex gap-1 rounded-md border border-border bg-panelMuted p-0.5">
        <SubTabButton active={tab === "real"} onClick={() => setTab("real")}>
          现实车辆库 ({REAL_VEHICLES.length})
        </SubTabButton>
        <SubTabButton active={tab === "custom"} onClick={() => setTab("custom")}>
          我的车库 ({customVehicles.length})
        </SubTabButton>
      </div>

      <div className="mb-2 flex gap-2">
        <input
          type="text"
          placeholder="搜索名称 / 厂商 / 国家"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-md border border-border bg-panel px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
        />
        <select
          value={filterClass}
          onChange={(e) =>
            setFilterClass(e.target.value as LineClassId | "all")
          }
          className="rounded-md border border-border bg-panel px-2 py-1 text-xs text-ink"
        >
          <option value="all">全部类型</option>
          {LINE_CLASSES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {tab === "real" ? (
        filteredReal.length === 0 ? (
          <EmptyState
            title="没有匹配的车型"
            description="试试清除搜索或换个类型筛选。"
          />
        ) : (
          <ul className="space-y-1.5">
            {filteredReal.map((v) => (
              <li key={v.id}>
                <RealVehicleCard vehicle={v} />
              </li>
            ))}
          </ul>
        )
      ) : filteredCustom.length === 0 ? (
        <EmptyState
          title="还没有架空车辆"
          description="从现实车辆库挑一款做改造，或直接「从零创建」一辆。"
        />
      ) : (
        <ul className="space-y-1.5">
          {filteredCustom.map((v) => {
            const baseModel = v.baseModelId
              ? REAL_VEHICLE_BY_ID[v.baseModelId]
              : undefined;
            return (
              <li key={v.id}>
                <button
                  onClick={() => select({ kind: "vehicle", id: v.id })}
                  className="flex w-full items-center gap-3 rounded-md border border-border bg-panel px-3 py-2 text-left hover:bg-panelMuted"
                >
                  {v.image ? (
                    <img
                      src={v.image}
                      alt={v.name}
                      className="h-10 w-14 shrink-0 rounded object-cover"
                      style={{ background: "#f6f7f9" }}
                    />
                  ) : (
                    <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-panelMuted text-[10px] text-inkMuted">
                      无图
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-ink">
                        {v.name}
                      </span>
                      <ClassChip classId={v.classId} />
                    </div>
                    <div className="truncate text-[11px] text-inkMuted">
                      {baseModel ? `基于 ${baseModel.name} · ` : ""}
                      {v.maxSpeedKmh} km/h · {v.carCount} 节 · {v.capacity} 人
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function RealVehicleCard({ vehicle }: { vehicle: RealVehicle }) {
  const addCustomVehicle = useWorldStore((s) => s.addCustomVehicle);
  const select = useWorldStore((s) => s.select);

  return (
    <div className="rounded-md border border-border bg-panel">
      <div className="px-3 py-2">
        {/* Title row: 型号名 · 知名运用线路 */}
        <div className="flex min-w-0 items-start gap-1.5">
          <div className="min-w-0 flex-1">
            <span className="break-words text-sm font-semibold text-ink">
              {vehicle.name}
            </span>
            {vehicle.famousLine && (
              <span className="text-sm font-normal text-inkMuted">
                {" · "}
                <span className="text-accent">{vehicle.famousLine}</span>
              </span>
            )}
          </div>
          <ClassChip classId={vehicle.classId} />
        </div>

        {/* Origin / manufacturer / year */}
        <div className="mt-0.5 truncate text-[11px] text-inkMuted">
          {vehicle.origin} · {vehicle.manufacturer}
          {vehicle.yearIntroduced ? ` · ${vehicle.yearIntroduced} 年` : ""}
        </div>

        {/* Key specs grid */}
        <div className="mt-1.5 grid grid-cols-4 gap-x-1 gap-y-0.5 text-[11px]">
          <div className="flex flex-col">
            <span className="text-inkMuted">最高速</span>
            <span className="font-semibold text-ink">{vehicle.maxSpeedKmh} km/h</span>
          </div>
          <div className="flex flex-col">
            <span className="text-inkMuted">编组</span>
            <span className="font-semibold text-ink">{vehicle.carCount} 节</span>
          </div>
          <div className="flex flex-col">
            <span className="text-inkMuted">全长</span>
            <span className="font-semibold text-ink">{vehicle.totalLengthM} m</span>
          </div>
          <div className="flex flex-col">
            <span className="text-inkMuted">载客</span>
            <span className="font-semibold text-ink">{vehicle.capacity} 人</span>
          </div>
        </div>

        {vehicle.description && (
          <p className="mt-1 text-[11px] leading-snug text-inkMuted">
            {vehicle.description}
          </p>
        )}
      </div>
      <div className="border-t border-border bg-panelMuted px-2 py-1">
        <button
          onClick={() => {
            const v = addCustomVehicle({ baseModelId: vehicle.id });
            select({ kind: "vehicle", id: v.id });
          }}
          className="w-full rounded px-2 py-1 text-[11px] font-medium text-ink hover:bg-panel"
        >
          + 基于此车型创建架空版本
        </button>
      </div>
    </div>
  );
}

function ClassChip({ classId }: { classId: LineClassId }) {
  const def = LINE_CLASS_BY_ID[classId];
  return (
    <span className="rounded bg-panelMuted px-1.5 py-0.5 text-[10px] font-medium text-inkMuted">
      {def.label}
    </span>
  );
}

function SubTabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex-1 rounded px-2 py-1 text-xs font-medium transition",
        active
          ? "bg-panel text-ink shadow-sm"
          : "text-inkMuted hover:text-ink",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-panelMuted px-3 py-6 text-center">
      <div className="text-sm font-medium text-ink">{title}</div>
      <div className="mt-1 text-xs text-inkMuted">{description}</div>
    </div>
  );
}

// Re-export the badge so other panels can reach it.
export { CompanyBadge };
