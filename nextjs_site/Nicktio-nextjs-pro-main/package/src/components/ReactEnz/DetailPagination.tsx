import Link from "next/link";
import { detailHref, detailValue, type DetailSearchParams } from "@/lib/detailListParams";

export function PreservedDetailFilters({ params, except }: { params: DetailSearchParams; except: string[] }) {
  return <>{Object.keys(params).filter(key => !except.includes(key) && detailValue(params, key)).map(key => <input key={key} type="hidden" name={key} value={detailValue(params, key)} />)}</>;
}

export default function DetailPagination({ path, params, pageKey, page, total, pageSize, returned, anchor, label }: {
  path: string; params: DetailSearchParams; pageKey: string; page: number; total: number; pageSize: number; returned: number; anchor: string; label: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="my-4 flex flex-wrap items-center justify-between gap-3 text-sm" data-detail-pagination={pageKey}>
    <p>Showing {returned ? ((page - 1) * pageSize + 1).toLocaleString() : "0"}–{returned ? ((page - 1) * pageSize + returned).toLocaleString() : "0"} of {total.toLocaleString()} {label}.</p>
    {pages > 1 ? <nav aria-label={`${label} pages`} className="flex flex-wrap items-center gap-4">
      {page > 1 ? <Link className="font-bold text-primary hover:underline" href={detailHref(path, params, { [pageKey]: page - 1 }, anchor)}>Previous</Link> : null}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link className="font-bold text-primary hover:underline" href={detailHref(path, params, { [pageKey]: page + 1 }, anchor)}>Next</Link> : null}
    </nav> : null}
  </div>;
}
