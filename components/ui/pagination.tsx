import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pageCount,
  basePath,
  params = {},
}: {
  page: number;
  pageCount: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (pageCount <= 1) return null;

  const href = (target: number) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const pages = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (value) => value === 1 || value === pageCount || Math.abs(value - page) <= 1,
  );

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/15 px-5 py-3" aria-label="การแบ่งหน้า">
      <p className="text-[11px] font-semibold text-muted">
        หน้า {page} จาก {pageCount}
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={href(Math.max(1, page - 1))}
          aria-disabled={page === 1}
          className={cn(
            "flex size-8 items-center justify-center rounded border border-ink/25 bg-white text-ink-soft transition hover:border-ink hover:bg-brand",
            page === 1 && "pointer-events-none opacity-40",
          )}
        >
          <ChevronLeft className="size-4" />
        </Link>
        {pages.map((value, index) => {
          const previous = pages[index - 1];
          return (
            <span key={value} className="flex items-center gap-1">
              {previous && value - previous > 1 ? <span className="px-1 text-xs text-muted">…</span> : null}
              <Link
                href={href(value)}
                className={cn(
                  "flex size-8 items-center justify-center rounded border text-[11px] font-bold transition tabular-nums",
                  value === page
                    ? "border-ink bg-brand text-ink"
                    : "border-ink/25 bg-white text-ink-soft hover:border-ink hover:bg-surface-muted",
                )}
              >
                {value}
              </Link>
            </span>
          );
        })}
        <Link
          href={href(Math.min(pageCount, page + 1))}
          aria-disabled={page === pageCount}
          className={cn(
            "flex size-8 items-center justify-center rounded border border-ink/25 bg-white text-ink-soft transition hover:border-ink hover:bg-brand",
            page === pageCount && "pointer-events-none opacity-40",
          )}
        >
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </nav>
  );
}
