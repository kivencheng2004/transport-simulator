import { useWorldStore } from "../../store/useWorldStore";
import type { Company } from "../../types";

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
                  <CompanyBadge company={c} size={32} />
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

/**
 * Compact company avatar — shows the logo when present, otherwise falls back
 * to the short-name letters on a neutral chip. Shared across the sidebar, the
 * inspector header, and the poster export.
 */
export function CompanyBadge({
  company,
  size = 28,
}: {
  company: Company;
  size?: number;
}) {
  const dim = `${size}px`;
  if (company.logo) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-panelMuted"
        style={{ width: dim, height: dim }}
      >
        <img
          src={company.logo}
          alt={company.name}
          className="h-full w-full object-contain"
          draggable={false}
        />
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md bg-slate-200 text-center font-bold text-slate-700"
      style={{
        width: dim,
        height: dim,
        fontSize: `${Math.max(10, size * 0.36)}px`,
      }}
    >
      {company.shortName.slice(0, 3) || "CO"}
    </span>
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
