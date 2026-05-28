import { useEffect } from "react";
import { Toolbar } from "./components/Toolbar";
import { Sidebar } from "./components/Sidebar";
import { MapView } from "./components/Map";
import { LayerControl } from "./components/LayerControl";
import { useWorldStore } from "./store/useWorldStore";

export default function App() {
  // Global keyboard shortcuts: V (select), L (draw-line), S (add-station),
  // Esc (clear active line / selection).
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Don't hijack typing inside text inputs.
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const state = useWorldStore.getState();
      switch (e.key.toLowerCase()) {
        case "v":
          state.setTool("select");
          break;
        case "l":
          if (state.activeLineId) state.setTool("draw-line");
          break;
        case "s":
          if (state.lines.some((l) => l.path.length >= 2))
            state.setTool("add-station");
          break;
        case "escape":
          state.setActiveLine(null);
          state.select({ kind: "none" });
          state.setTool("select");
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="flex h-screen flex-col">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="relative flex-1">
          <MapView />
          <LayerControl />
        </main>
      </div>
    </div>
  );
}
