import { useWorldStore } from "../../store/useWorldStore";

export function CompanyPanel() {
  const companies = useWorldStore((s) => s.companies);
  const lines = useWorldStore((s) => s.lines);
  const addCompany = useWorldStore((s) => s.addCompany);
  const select = useWorldStore((s) => s.select);

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">运营公司</h2>
        <button
          onClick={() => {
            const c = addCompany();
            select({ kind: "company", id: c.id });
          }}
          className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accentHover"
        >
          + 新建
        </button>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          title="还没有运营公司"
          description="点击右上角「新建」，先建一家公司，再创建它旗下的线路。"
        />
      ) : (
        <ul className="space-y-1.5">
          {companies.map((c) => {
            const lineCount = lines.filter((l) => l.companyId === c.id).length;
            return (
              <li key={c.id}>
                <button
                  onClick={() => select({ kind: "company", id: c.id })}
                  className="flex w-full items-center gap-3 rounded-md border border-border bg-panel px-3 py-2 text-left hover:bg-panelMuted"
                >
                  <span
                    className="inline-block h-7 w-7 shrink-0 rounded-md text-center text-[11px] font-bold leading-7 text-white"
                    style={{ background: c.color }}
                  >
                    {c.shortName.slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      {c.name}
                    </span>
                    <span className="block truncate text-xs text-inkMuted">
                      {lineCount} 条线路
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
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
