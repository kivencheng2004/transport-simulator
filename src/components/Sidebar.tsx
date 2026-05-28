import { useState } from "react";
import { useWorldStore } from "../store/useWorldStore";
import { CompanyPanel } from "./panels/CompanyPanel";
import { LinePanel } from "./panels/LinePanel";
import { VehiclePanel } from "./panels/VehiclePanel";
import { Inspector } from "./panels/Inspector";

type Tab = "companies" | "lines" | "vehicles" | "inspector";

/**
 * Three-tab side panel. Companies and Lines are list-views you build the
 * network from; the Inspector zooms in on whatever is currently selected
 * (a company, line, or station) and lets you tweak its properties inline.
 */
export function Sidebar() {
  const [tab, setTab] = useState<Tab>("companies");
  const selection = useWorldStore((s) => s.selection);

  // When something is selected, jump to the Inspector automatically — feels
  // more direct than making the user click another tab.
  const effectiveTab: Tab = selection.kind === "none" ? tab : "inspector";

  return (
    <aside className="flex h-full w-[340px] shrink-0 flex-col border-r border-border bg-panel">
      <div className="flex border-b border-border">
        <TabButton
          label="公司"
          active={effectiveTab === "companies"}
          onClick={() => {
            setTab("companies");
            useWorldStore.getState().select({ kind: "none" });
          }}
        />
        <TabButton
          label="线路"
          active={effectiveTab === "lines"}
          onClick={() => {
            setTab("lines");
            useWorldStore.getState().select({ kind: "none" });
          }}
        />
        <TabButton
          label="车辆"
          active={effectiveTab === "vehicles"}
          onClick={() => {
            setTab("vehicles");
            useWorldStore.getState().select({ kind: "none" });
          }}
        />
        <TabButton
          label="详情"
          active={effectiveTab === "inspector"}
          disabled={selection.kind === "none"}
          onClick={() => setTab("inspector")}
        />
      </div>

      <div className="thin-scroll flex-1 overflow-y-auto">
        {effectiveTab === "companies" && <CompanyPanel />}
        {effectiveTab === "lines" && <LinePanel />}
        {effectiveTab === "vehicles" && <VehiclePanel />}
        {effectiveTab === "inspector" && <Inspector />}
      </div>

      <footer className="border-t border-border bg-panelMuted px-3 py-2 text-[11px] leading-relaxed text-inkMuted">
        提示：在线路面板点击「编辑路径」后，左键点地图加节点，
        拖动可调整，右键节点可删除。
      </footer>
    </aside>
  );
}

function TabButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex-1 border-b-2 px-3 py-2.5 text-sm font-medium transition",
        active
          ? "border-accent text-ink"
          : "border-transparent text-inkMuted hover:text-ink",
        disabled ? "cursor-not-allowed opacity-50 hover:text-inkMuted" : "",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
