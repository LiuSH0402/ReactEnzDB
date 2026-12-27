import Link from "next/link";
import { activeBrowseFilters, removeBrowseFilters, type BrowseEntity } from "@/lib/activeBrowseFilters";
export default function ActiveBrowseFilters({entity,params}: {entity:BrowseEntity;params:Record<string,string|string[]|undefined>}) {
  const filters=activeBrowseFilters(entity,params);if(!filters.length)return null;
  const pathname='/'+entity;
  return <section aria-label="Active filters" data-active-filter-count={filters.length} className="mb-4 border-b border-border pb-4 text-sm">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-midnight_text dark:text-white">Active filters ({filters.length})</span><Link prefetch={false} className="inline-flex items-center text-primary underline pointer-coarse:min-h-11" href={removeBrowseFilters(pathname,params)}>Clear all filters</Link></div>
    <ul className="flex flex-wrap gap-2">{filters.map(filter=><li key={filter.keys.join(',')} className="min-w-0 max-w-full"><Link prefetch={false} href={removeBrowseFilters(pathname,params,filter.keys)} aria-label={`Remove filter: ${filter.label}: ${filter.value}`} className="inline-flex max-w-full items-center gap-2 rounded-md border border-border bg-hero-bg px-3 py-2 text-primary dark:bg-dark_b pointer-coarse:min-h-11"><span className="min-w-0 break-words [overflow-wrap:anywhere]">{filter.label}: {filter.value}</span><span aria-hidden="true">×</span></Link></li>)}</ul>
  </section>;
}
