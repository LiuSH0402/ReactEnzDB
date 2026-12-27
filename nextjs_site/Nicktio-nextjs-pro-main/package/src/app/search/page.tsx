import { chemicalText } from "@/lib/chemicalText";
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SearchWorkspace } from "@/components/ReactEnz/SearchWorkspace";
import { SearchResultsJump } from "@/components/ReactEnz/SearchResultsJump";
import { getHostRegistryPreview } from "@/lib/hostRegistryPreview";
import { browseDefaultSort, findEnzymeCandidates, getReoRecordById, parseSearchQuery, searchEnzymesPage, searchReactionsPage, searchReactionsByStructureInput, type StructureLookupResult } from "@/lib/reactenzdb";
import { resolveSearchMode, structureResultsHref } from "@/lib/transformationSearch";
import { boundedStructurePage, looksLikeSmilesRecordInput, preferredRecordCategory, recordMatchNouns, searchHostRecords, type RecordCategory } from "@/lib/searchExperience";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Search",
  description: "Search ReactEnzDB reactions, enzymes, and host models by identifier or name, or match substrate and product structures.",
  alternates: { canonical: "/search" },
};
type SearchPageProps = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const single = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = (await searchParams) ?? {};
  const rawQuery = (single(params.q) || single(params.reaction) || single(params.enzyme) || single(params.host)).trim();
  const rawSubstrates = single(params.substrates).trim(), rawProducts = single(params.products).trim();
  const mode = resolveSearchMode({ mode: single(params.mode), q: rawQuery, substrates: rawSubstrates, products: rawProducts });
  const q = mode === "records" ? rawQuery : "";
  const substrates = mode === "structure" ? rawSubstrates : "", products = mode === "structure" ? rawProducts : "";
  const parsed = parseSearchQuery(q);
  const submitted = "submitted" in params || (mode === "records" ? ['q', 'reaction', 'enzyme', 'host'].some(key => key in params) : 'substrates' in params || 'products' in params);
  let inputError: string | null = null;
  if (submitted && (mode === "records" ? !q : !substrates && !products)) inputError = mode === "records"
    ? "Enter an association ID, reaction ID, EC number, enzyme name, UniProt accession, or host-model name."
    : "Enter at least one substrate or product, or use a structure example.";
  if (q && parsed.kind === "invalid_reaction_identifier") inputError = "Enter a complete reaction ID with its database prefix, for example KEGG:R02938.";
  const requestedPage = Number(single(params.page)), pageSize = 8;
  let page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 125000) : 1;
  const matchMode = single(params.structureMatch) === "related" ? "related" : "complete";
  let structure: StructureLookupResult | null = null;
  if (mode === "structure" && (substrates || products) && !inputError) {
    structure = searchReactionsByStructureInput({ substrates, products, limit: pageSize, offset: (page - 1) * pageSize, matchMode });
    if (structure.status === "unavailable") inputError = structure.error ?? "Structure search could not be completed. Please retry.";
    else if (structure.invalid_terms?.length) inputError = structure.invalid_terms.map(item => {
      const side = item.side === "left" ? "Substrate" : "Product";
      return item.reason === "invalid_smiles" ? `${side} “${item.term.slice(0, 120)}” is not valid SMILES. Check the structure or use Draw.` : `${side} “${item.term.slice(0, 120)}” was not recognized in this release. Check the name or identifier, or use SMILES.`;
    }).join(" ");
    if (!inputError) {
      const validPage = boundedStructurePage(page, structure.total, pageSize);
      if (validPage !== page && structure.total) structure = searchReactionsByStructureInput({ substrates, products, limit: pageSize, offset: (validPage - 1) * pageSize, matchMode });
      page = validPage;
      if (structure.status === "unavailable") inputError = structure.error ?? "Structure search could not be completed. Please retry.";
    }
  }
  const hasQuery = Boolean(q || substrates || products), hasResults = hasQuery && !inputError;
  const recordQuery = mode === "records" && !inputError ? q : "";
  const association = recordQuery && parsed.kind === "association_id" ? getReoRecordById(parsed.value) : null;
  const enzymeHits = recordQuery ? searchEnzymesPage({ q: recordQuery, uniprot: parsed.kind === "uniprot" ? parsed.value : undefined, sort: browseDefaultSort.enzymes, dir: "desc", limit: 8 }) : null;
  const reactionHits = recordQuery ? searchReactionsPage({ q: recordQuery, sort: browseDefaultSort.reactions, dir: "desc", limit: 8 }) : null;
  const registry = getHostRegistryPreview();
  const hostQuery = recordQuery && !['reactenz_reaction_id', 'rhea', 'kegg', 'metacyc', 'mnx', 'invalid_reaction_identifier'].includes(parsed.kind) ? q : "";
  const hosts = searchHostRecords(registry ?? [], hostQuery);
  const counts = { reactions: reactionHits?.total ?? 0, enzymes: enzymeHits?.total ?? 0, hosts: hosts.rows.length };
  const preferred = preferredRecordCategory(parsed.kind, counts), nouns = recordMatchNouns(parsed.kind);
  const categories: RecordCategory[] = [preferred, ...(['reactions', 'enzymes', 'hosts'] as const).filter(key => key !== preferred)];
  categories.sort((a, b) => Number(counts[b] > 0) - Number(counts[a] > 0));
  const titles = { reactions: "Reactions", enzymes: "Enzymes", hosts: "Hosts" };
  const categoryHref = { reactions: `/reactions?q=${encodeURIComponent(q)}`, enzymes: `/enzymes?q=${encodeURIComponent(q)}`, hosts: `/hosts?q=${encodeURIComponent(hostQuery)}` };
  const resultsHref = (targetPage: number, targetMode: "complete" | "related" = matchMode, selectedReaction?: string) => structureResultsHref({ substrates, products, matchMode: targetMode, page: targetPage, selectedReaction });
  const selectedId = matchMode === "complete" && structure?.rows.length
    ? structure.rows.find(row => row.reactenz_reaction_id === single(params.selectedReaction))?.reactenz_reaction_id ?? structure.rows[0].reactenz_reaction_id : null;
  const selected = selectedId && !inputError ? findEnzymeCandidates({ target: selectedId, limit: 24 }) : null;
  const target = selected?.target, candidates = selected?.candidates ?? [];
  const key = `${mode}|${q}|${substrates}|${products}|${page}|${matchMode}|${selectedId}|${inputError}`;
  const jumpId = inputError ? "search-validation" : single(params.selectedReaction) && selectedId ? "reaction-enzyme-results" : "search-results";

  return (
    <main className="reactenz-container reactenz-page reactenz-search-page">
      {hasQuery ? <h1 className="sr-only">Search results</h1> : (
        <section className="reactenz-page-compact-hero overflow-hidden lg:p-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_18%,rgba(23,196,167,0.15),transparent_29%),linear-gradient(110deg,rgba(47,115,242,0.09),transparent_48%)]" />
          <div className="relative">
            <p className="reactenz-eyebrow">ReactEnzDB search</p>
            <h1 className="reactenz-search-hero-title"><span>Search reactions, enzymes, and hosts</span></h1>
            <p className="reactenz-page-copy reactenz-search-hero-lede">Choose Records to search reactions, enzymes, and host models by identifier or name. Choose Substrate / product for a structure search.</p>
          </div>
        </section>
      )}
      <section className="mt-9 scroll-mt-28" id="transformation-search">
        <div className={`grid items-start gap-7 ${hasQuery ? "" : "lg:grid-cols-[0.7fr_1.3fr]"}`}>
          {!hasQuery ? <details className="reactenz-search-help order-2 lg:order-1" open>
            <summary className="min-h-11 cursor-pointer py-3 font-bold text-primary">Search examples and structure input help</summary>
            <p className="mt-3 text-sm leading-7 text-muted">In Records, use an association ID such as REO010273, a reaction ID, an EC number, an enzyme name, a UniProt accession, or a host-model name.</p>
            <p className="mt-3 text-sm leading-7 text-muted">Use a database prefix for an exact reaction identifier: <code>ReactEnzDB:R19624</code>, <code>KEGG:R02938</code>, <code>Rhea:10000</code>, <code>MetaCyc:PENTANAMIDASE-RXN</code>, or <code>MNXref:MNXR194308</code>.</p>
            <p className="mt-3 text-sm leading-7 text-muted">In Substrate / product, enter one compound per line using names, ChEBI, PubChem or SMILES. Draw and file upload are available; review image recognition before searching.</p>
            <p className="mt-3 text-sm leading-7 text-muted">For ordered reaction IDs, open <Link className="font-bold text-primary underline" href="/tools/pathway-host-context">Pathway Host Context</Link>.</p>
          </details> : null}
          <SearchWorkspace key={`${mode}|${rawQuery}|${rawSubstrates}|${rawProducts}|${inputError}`} initialMode={mode} query={rawQuery} substrates={rawSubstrates} products={rawProducts} initialError={inputError} />
        </div>
      </section>
      {inputError || hasResults ? <SearchResultsJump targetId={jumpId} queryKey={key} /> : null}
      {hasResults ? <div className="scroll-mt-28" id="search-results">
        {mode === "records" ? <section className="mt-9 border-t border-border pt-8 dark:border-dark_border" id="record-results">
          <p className="reactenz-eyebrow">Look up “{q}”</p><h2 className="mt-2 text-[28px]">Matching records</h2>
          {association ? <div className="mt-4 border-l-2 border-primary py-1 pl-4">
            <Link className="font-bold text-primary hover:underline" href={`/relations/${association.reo_id}`}>{association.reo_id} · Reaction–enzyme association</Link>
            <p className="mt-1 text-sm text-muted">{association.reactenz_reaction_id} · {association.reactenz_enzyme_id}{association.enzyme_name ? ` · ${association.enzyme_name}` : ""}</p>
          </div> : null}
          {looksLikeSmilesRecordInput(q) ? <p className="mt-3 text-sm leading-6 text-muted" role="status" data-record-structure-hint="">
            These are text matches. This input looks like SMILES.
            {" "}<Link className="font-bold text-primary underline" href={`/search?${new URLSearchParams({ mode: "structure", substrates: q })}#search-results`}>Search as structure</Link>
          </p> : null}
          <nav className="mt-4 flex flex-wrap gap-2" aria-label="Result categories">{categories.map(category => <a key={category} href={`#record-${category}`} className="min-h-11 rounded-lg border border-border px-3 py-2 text-sm font-bold text-primary">{titles[category]} ({counts[category].toLocaleString()})</a>)}</nav>
          {hosts.recognizedName ? <p className="mt-3 text-sm text-muted">Host abbreviation recognized as {hosts.recognizedName}.</p> : null}
          {!association && !Object.values(counts).some(Boolean) ? <p className="mt-5 text-sm leading-6 text-muted" role="status">No matching records. Check the identifier, try a shorter enzyme or host name, or switch to Substrate / product for a molecular structure.</p> : null}
          <div className="mt-5 grid items-start gap-4 lg:grid-cols-3">
            {categories.map(category => !counts[category] ? <details key={category} id={`record-${category}`} className="scroll-mt-28 rounded-2xl border border-border bg-white p-4 dark:border-dark_border dark:bg-darkmode">
              <summary className="min-h-8 cursor-pointer text-sm font-bold text-muted">{titles[category]} (0)</summary>
              <p className="mt-3 text-sm leading-6 text-muted">No {titles[category].toLocaleLowerCase()} matched this query.</p>
              <Link className="mt-3 inline-block text-sm font-bold text-primary" href={categoryHref[category]}>Open {titles[category].toLocaleLowerCase()} list</Link>
            </details> : <div key={category} id={`record-${category}`} className="scroll-mt-28" data-result-category={category}>
              <ResultCard eyebrow={titles[category]} title={category === "hosts" ? `${counts.hosts} host-model ${counts.hosts === 1 ? "match" : "matches"}` : `${counts[category].toLocaleString()} ${nouns[category][counts[category] === 1 ? 0 : 1]}`}
                extra={counts[category] > 8 ? `Showing 8 of ${counts[category].toLocaleString()}` : null}
                href={categoryHref[category]} hrefLabel={category === "hosts" ? "Open host registry" : `Open ${category === "reactions" ? "reaction" : "enzyme"} list`}>
                <ul className="divide-y divide-border text-sm dark:divide-dark_border">
                  {category === "reactions" ? reactionHits?.rows.map(row => <li className="py-3" key={row.reactenz_reaction_id}>
                    <Link className="font-mono font-black text-primary hover:underline" href={`/reactions/${row.reactenz_reaction_id}`}>{row.reactenz_reaction_id}</Link><p className="mt-1 text-xs leading-5 text-muted">{row.reaction_equation_display ?? "Equation not available"}</p>
                  </li>) : category === "enzymes" ? enzymeHits?.rows.map(row => <li className="py-3" key={row.reactenz_enzyme_id}>
                    <Link className="font-black text-primary hover:underline" href={`/enzymes/${row.reactenz_enzyme_id}`}>{row.reactenz_enzyme_id}</Link><p className="mt-1 text-midnight_text dark:text-white">{row.enzyme_name ?? "Unnamed enzyme"}</p><p className="mt-1 text-xs text-muted">{row.gene_name_primary ?? "Gene not reported"}</p>
                  </li>) : hosts.rows.slice(0, 8).map(host => <li className="py-3" key={host.host_id}><Link className="font-black text-primary hover:underline" href={`/hosts/${host.host_id}`}><i>{host.scientific_name}</i> · {host.strain}</Link><p className="mt-1 font-mono text-xs text-muted">{host.model_name}</p></li>)}
                </ul>
              </ResultCard>
            </div>)}
          </div>
        </section> : structure ? <section className="mt-9 border-t border-border pt-8 dark:border-dark_border" id="transformation-results">
          <p className="reactenz-eyebrow">Look up substrate / product</p><h2 className="mt-2 text-[28px]">Matching records</h2>
          <nav className="mt-4 flex flex-wrap gap-3" aria-label="Structure match mode">
            <Link className="min-h-11 rounded-lg border border-border px-4 py-2 font-bold" aria-current={matchMode === "complete" ? "page" : undefined} href={resultsHref(1, "complete")}>All query compounds matched</Link>
            <Link className="min-h-11 rounded-lg border border-border px-4 py-2 font-bold" aria-current={matchMode === "related" ? "page" : undefined} href={resultsHref(1, "related")}>Partial or similar candidates</Link>
          </nav>
          <p className="mt-3 text-sm leading-6 text-muted">{matchMode === "complete" ? "All submitted compounds must match. Two-sided SMILES use the same stereo-preserving, protonation-normalized and direction-aware lookup as Tools. Check the full equation, additional participants and direction before choosing an enzyme." : "These candidates match some compounds, partial names or similar structures. No enzyme assignment is made for a similar candidate."}</p>
          {Number.isSafeInteger(requestedPage) && requestedPage > page ? <p className="mt-3 text-sm text-muted" role="status">The requested page is outside this result set. Showing page {page}.</p> : null}
          <div className={`mt-5 grid items-start gap-4 ${target ? "lg:grid-cols-2" : ""}`}>
            <ResultCard eyebrow="Reactions" title={structure.total ? `${structure.total.toLocaleString()} ${matchMode === "complete" ? "reaction records matching all query compounds" : "related reactions"}` : "No reaction match"}
              extra={structure.total ? `Showing ${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + structure.rows.length} of ${structure.total.toLocaleString()}` : null}>
              {structure.rows.length ? <ul className="divide-y divide-border text-sm dark:divide-dark_border">{structure.rows.map(row => <li key={row.reactenz_reaction_id} className={`rounded-lg px-2 py-3 ${selectedId === row.reactenz_reaction_id ? "bg-primary/[0.05] ring-1 ring-primary/30" : ""}`} data-reaction-id={row.reactenz_reaction_id} data-selected={selectedId === row.reactenz_reaction_id}>
                <Link className="font-mono font-black text-primary hover:underline" href={`/reactions/${row.reactenz_reaction_id}`}>{row.reactenz_reaction_id}</Link>
                <p className="mt-1 text-xs leading-5 text-muted">{row.reaction_equation_display}</p>
                <p className="mt-1 text-xs text-muted">{row.matched_query_count}/{row.query_count} submitted compounds · {row.match_methods}</p>{row.structure_match ? <div className="mt-2 space-y-1 text-xs leading-5 text-muted">
                  <p>{row.structure_match.match_basis === "protonation_normalized" ? "Protonation-normalized structure match" : "Exact query structures"} · {row.structure_match.orientation === "reversed" ? "reversed reference orientation" : "as written"} · {row.structure_match.direction_status === "unspecified" ? "reference direction unspecified" : "reference direction supported"}</p>
                  {Object.entries(row.structure_match.additional_participants).map(([side, items]) => items.length ? <p className="break-words" key={side}>Additional {side === "precursors" ? "substrates" : "products"}: {items.map(item => chemicalText(item.name ?? item.smiles)).join("; ")}</p> : null)}
                </div> : null}
                {matchMode === "complete" ? <Link className="mt-2 inline-flex min-h-9 items-center text-xs font-bold text-primary underline-offset-4 hover:underline" aria-current={selectedId === row.reactenz_reaction_id ? "true" : undefined} href={resultsHref(page, matchMode, row.reactenz_reaction_id)}>{selectedId === row.reactenz_reaction_id ? "Showing" : "Show"} enzymes ({Number(row.enzyme_count).toLocaleString()})</Link> : null}
              </li>)}</ul> : <p className="text-sm leading-6 text-muted">No {matchMode === "complete" ? "exact" : "partial or similar"} reaction matches for these recognized inputs. Try the other match mode or check the substrate/product direction.</p>}
              <nav className="mt-4 flex justify-between gap-3 text-sm font-bold" aria-label="Structure result pages">{page > 1 ? <Link href={resultsHref(page - 1)}>Previous matches</Link> : <span />}{page * pageSize < structure.total ? <Link href={resultsHref(page + 1)}>Next matches</Link> : null}</nav>
            </ResultCard>
            {target ? <div id="reaction-enzyme-results" className="scroll-mt-28" data-selected-reaction={target.reactenz_reaction_id}>
              <ResultCard eyebrow={`Selected reaction · ${target.reactenz_reaction_id}`} title={`${Number(target.enzyme_count).toLocaleString()} reaction-linked ${Number(target.enzyme_count) === 1 ? "enzyme" : "enzymes"}`}
                extra={`Only for ${target.reactenz_reaction_id}${Number(target.enzyme_count) > 8 ? ` · Showing 8 of ${Number(target.enzyme_count).toLocaleString()}` : ""}`}
                href={`/enzymes?reactionId=${encodeURIComponent(target.reactenz_reaction_id)}&sequence=false`} hrefLabel={`All enzymes for ${target.reactenz_reaction_id}`}>
                <p className="mb-3 text-xs leading-5 text-muted">Choose a reaction from the list to view its linked enzymes.</p>
                {candidates.length ? <ul className="divide-y divide-border text-sm dark:divide-dark_border">{candidates.slice(0, 8).map(enzyme => <li className="py-3" key={enzyme.reactenz_enzyme_id}><Link className="font-black text-primary hover:underline" href={`/enzymes/${enzyme.reactenz_enzyme_id}`}>{enzyme.reactenz_enzyme_id}</Link><p className="mt-1 text-midnight_text dark:text-white">{enzyme.enzyme_name ?? "Unnamed enzyme"}</p><p className="mt-1 text-xs text-muted">{enzyme.gene_name_primary ?? "Gene not reported"}</p></li>)}</ul> : <p className="text-sm text-muted">No enzymes are linked to this reaction.</p>}
              </ResultCard>
            </div> : null}
          </div>
        </section> : null}
      </div> : null}
    </main>
  );
}

function ResultCard({ eyebrow, title, extra, href, hrefLabel, children }: { eyebrow: string; title: string; extra?: string | null; href?: string; hrefLabel?: string; children: ReactNode }) {
  return <div className="rounded-[24px] border border-border bg-white p-5 dark:border-dark_border dark:bg-darkmode">
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><p className="reactenz-eyebrow">{eyebrow}</p><h3 className="mt-1 text-[21px]">{title}</h3>{extra ? <p className="mt-1 text-xs text-muted">{extra}</p> : null}</div>{href ? <Link className="text-sm font-black text-primary hover:underline" href={href}>{hrefLabel}</Link> : null}</div>
    {children}
  </div>;
}
