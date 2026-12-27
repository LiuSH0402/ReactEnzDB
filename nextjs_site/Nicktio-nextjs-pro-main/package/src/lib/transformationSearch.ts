export type SearchMode = "records" | "structure";

export function resolveSearchMode(input: { mode?: string; q?: string; substrates?: string; products?: string }): SearchMode {
  if (input.mode === "records" || input.mode === "structure") return input.mode;
  // Preserve existing shared links while keeping explicit modes independent.
  if (input.substrates?.trim() || input.products?.trim()) return "structure";
  return input.mode === "transformation" && !input.q?.trim() ? "structure" : "records";
}

export function transformationSearchHref(input: {
  substrates?: string | null;
  products?: string | null;
  reaction?: string | null;
}): string {
  const params = new URLSearchParams({ mode: input.substrates?.trim() || input.products?.trim() ? "structure" : "records" });
  const reaction = input.reaction?.trim();
  const substrates = input.substrates?.trim();
  const products = input.products?.trim();
  if (reaction) params.set("reaction", reaction);
  if (substrates) params.set("substrates", substrates);
  if (products) params.set("products", products);
  return `/search?${params.toString()}#search-results`;
}

export function structureResultsHref(input: {
  substrates: string;
  products: string;
  q?: string;
  matchMode: "complete" | "related";
  page: number;
  selectedReaction?: string;
}): string {
  const params = new URLSearchParams({ mode: "structure", substrates: input.substrates, products: input.products,
    structureMatch: input.matchMode, page: String(input.page) });
  if (input.selectedReaction && input.matchMode === "complete") params.set("selectedReaction", input.selectedReaction);
  return `/search?${params.toString()}#${input.selectedReaction ? "reaction-enzyme-results" : "search-results"}`;
}
