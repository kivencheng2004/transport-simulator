import { useEffect, useRef, useState } from "react";
import { useWorldStore } from "../store/useWorldStore";
import { BASE_LAYERS, OVERLAYS } from "../constants";

/**
 * Floating layer-settings control overlaid on the map.
 *
 * Sits as an absolutely-positioned widget in the map area (not inside
 * Leaflet's own controls) so we can style it with Tailwind and animate the
 * popover. The interactions on the popover are kept off the map by stopping
 * propagation — otherwise dragging the opacity slider would also pan the map.
 */
export function LayerControl() {
  const settings = useWorldStore((s) => s.mapSettings);
  const setBaseLayer = useWorldStore((s) => s.setBaseLayer);
  const setBaseOpacity = useWorldStore((s) => s.setBaseOpacity);
  const toggleOverlay = useWorldStore((s) => s.toggleOverlay);

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Click outside the popover to close it.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="absolute right-3 top-3 z-[400]"
      // The map sits at default z-index; pop our control above it. Stop event
      // propagation so map gestures don't fire when interacting with the panel.
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md border border-border bg-panel px-2.5 py-1.5 text-xs font-medium text-ink shadow-panel hover:bg-panelMuted"
        title="底图与图层设置"
      >
        <span
          aria-hidden
          className="inline-block h-3.5 w-3.5 rounded-sm border-2 border-ink"
          style={{ boxShadow: "1.5px 1.5px 0 #fff, 3px 3px 0 #0f172a" }}
        />
        图层
      </button>

      {open && (
        <div className="mt-2 w-72 rounded-md border border-border bg-panel p-3 shadow-lg">
          <SectionLabel>底图</SectionLabel>
          <div className="mb-3 grid grid-cols-1 gap-1">
            {BASE_LAYERS.map((b) => (
              <label
                key={b.id}
                className={[
                  "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs transition",
                  settings.baseLayerId === b.id
                    ? "bg-panelMuted text-ink"
                    : "text-inkMuted hover:bg-panelMuted hover:text-ink",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name="base-layer"
                  className="accent-accent"
                  checked={settings.baseLayerId === b.id}
                  onChange={() => setBaseLayer(b.id)}
                />
                <span>{b.label}</span>
              </label>
            ))}
          </div>

          <SectionLabel>底图透明度</SectionLabel>
          <div className="mb-3 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.baseOpacity * 100)}
              onChange={(e) => setBaseOpacity(Number(e.target.value) / 100)}
              className="flex-1 accent-accent"
            />
            <span className="w-9 text-right font-mono text-[11px] text-inkMuted">
              {Math.round(settings.baseOpacity * 100)}%
            </span>
          </div>

          <SectionLabel>叠加图层</SectionLabel>
          <div className="space-y-1">
            {OVERLAYS.map((o) => {
              const enabled = settings.overlayIds.includes(o.id);
              return (
                <label
                  key={o.id}
                  className="flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-xs hover:bg-panelMuted"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-accent"
                    checked={enabled}
                    onChange={() => toggleOverlay(o.id)}
                  />
                  <span className="flex-1">
                    <span className="block text-ink">{o.label}</span>
                    <span className="block text-[10px] text-inkMuted">
                      用作真实铁路位置参考
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <p className="mt-3 border-t border-border pt-2 text-[10px] leading-snug text-inkMuted">
            底图与叠加图层版权归 OpenStreetMap / CARTO / OpenRailwayMap
            贡献者。
          </p>
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-inkMuted">
      {children}
    </div>
  );
}
