"use client";

import Link from "next/link";
import CandidateComparison from "@/components/ReactEnz/CandidateComparison";
import ToolHostContext from "./ToolHostContext";
import type { ToolHostContext as HostContext } from "@/lib/toolHostContextPolicy";
import type { EnzymeCandidateRow } from "@/lib/reactenzdb";
import type { ComparableEnzymeCandidate } from "@/lib/reactionCandidateRanking";
import type { ReactionStructureMapping } from "@/lib/retrosynthesisMapping";
import { transformationSearchHref } from "@/lib/transformationSearch";

export type MappingMatch = {
  target: {
    reactenz_reaction_id: string;
    equation: string | null;
    ec_number: string | null;
    rhea_id: string | null;
    kegg_reaction_id: string | null;
    metacyc_reaction_id: string | null;
  };
  structure_match: {
    matched_left_count: number;
    matched_right_count: number;
    query_left_count: number;
    query_right_count: number;
  } & Partial<ReactionStructureMapping> | null;
  evidence_available?: boolean;
  total_candidates?: number;
  candidate_ranking?: string;
  host_context?: HostContext;
  candidates: ComparableEnzymeCandidate[];
};

export type MappingResponse = {
  classification: { level: string; label: string; note: string };
  target: MappingMatch["target"] | null;
  structure_match: MappingMatch["structure_match"];
  candidates: EnzymeCandidateRow[];
  matches?: MappingMatch[];
  alternatives: Array<{ reactenz_reaction_id: string }>;
  excluded?: Array<{ reactenz_reaction_id?: string | null; reason: string }>;
  truncated?: boolean;
  total_reference_matches?: number;
};

function crossIds(target: MappingMatch["target"]) {
  return [
    target.ec_number ? `EC ${target.ec_number}` : null,
    target.rhea_id ? `Rhea ${target.rhea_id}` : null,
    target.kegg_reaction_id ? `KEGG ${target.kegg_reaction_id}` : null,
    target.metacyc_reaction_id ? `MetaCyc ${target.metacyc_reaction_id}` : null,
  ].filter(Boolean);
}

function MatchedReactionCard({ match, index, total }: { match: MappingMatch; index: number; total: number }) {
  const ids = crossIds(match.target);
  return (
    <div className="mt-4 border-t border-border py-4 dark:border-dark_border">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-black text-midnight_text dark:text-white">
          {total > 1 ? `Reference reaction ${index + 1} of ${total}` : "Reference reaction"}
        </span>
        <Link className="rounded-full bg-primary px-3 py-1 font-mono text-xs font-black text-white hover:bg-primary/90" href={`/reactions/${match.target.reactenz_reaction_id}`}>
          {match.target.reactenz_reaction_id}
        </Link>
      </div>
      {match.target.equation ? <p className="mt-3 text-sm leading-6 text-muted dark:text-white/60">{match.target.equation}</p> : null}
      {match.structure_match ? <details className="mt-2 space-y-2 text-xs leading-5 text-muted dark:text-white/60">
        <summary className="cursor-pointer font-semibold text-primary">Match details</summary>
        {ids.length ? <p>{ids.join(" · ")}</p> : null}
        <p>{match.structure_match.match_basis === "protonation_normalized" ? "Protonation-normalized" : "Exact canonical"} query-side coverage: {match.structure_match.matched_left_count}/{match.structure_match.query_left_count} precursors and {match.structure_match.matched_right_count}/{match.structure_match.query_right_count} products. Stereochemistry is retained.</p>
        <p>Direction: {match.structure_match.direction_status === "supported_by_reference" ? "supported by the reference record" : "unspecified in the reference; requires review"}{match.structure_match.orientation === "reversed" ? " (opposite to the written equation)" : ""}. This does not establish the measured assay direction or pathway feasibility.</p>
        {match.structure_match.participants_complete === 0 ? <p>Some reference participant structures are unavailable or unspecified.</p> : null}
        {match.structure_match.additional_participants ? <details>
          <summary className="cursor-pointer font-bold text-primary">Additional reference participants</summary>
          {(["precursors", "products"] as const).map((side) => <div className="mt-2" key={side}>
            <span className="font-bold">{side === "precursors" ? "Input side" : "Output side"}: </span>
            {match.structure_match?.additional_participants?.[side].length ? match.structure_match.additional_participants[side].map((item, i) => <span key={i} title={item.smiles}>{i ? "; " : ""}{item.name?.replace(/<[^>]*>/g, "") ?? item.smiles}</span>) : "None in the indexed structures"}
          </div>)}
          <p className="mt-2">Check the full equation and stoichiometry; submitted molecules alone do not specify all cofactors or co-substrates.</p>
        </details> : null}
      </details> : null}

      {match.candidates.length ? (
        <>
          <CandidateComparison candidates={match.candidates} evidenceAvailable={match.evidence_available ?? false} totalCandidates={match.total_candidates} />
        </>
      ) : (
        <p className="mt-4 rounded-xl bg-hero-bg px-4 py-3 text-sm text-muted dark:bg-dark_b dark:text-white/60">No linked ReactEnzDB enzyme candidates were returned for this transformation.</p>
      )}
      <ToolHostContext context={match.host_context} reactionId={match.target.reactenz_reaction_id} />
    </div>
  );
}

export default function ReactionMatchPanel({ mapping }: { mapping: MappingResponse }) {
  const matches: MappingMatch[] = mapping.matches?.length
    ? mapping.matches
    : mapping.target
      ? [{ target: mapping.target, structure_match: mapping.structure_match, candidates: mapping.candidates }]
      : [];
  const stateClass = mapping.classification.level === "exact_query_structures"
    ? "border-green/25 bg-green/5"
    : mapping.classification.level === "no_match"
      ? "border-amber-200 bg-amber-50"
      : "border-primary/20 bg-primary/5";

  return (
    <div className="mt-4 min-w-0 bg-white dark:bg-darkmode">
      <div className={matches.length ? "text-sm" : `rounded-xl border px-4 py-3 ${stateClass}`}>
        <p className="text-sm font-bold text-midnight_text dark:text-white">{matches.length ? `Reference reaction candidates · ${mapping.truncated && mapping.total_reference_matches != null ? `showing ${matches.length} of ${mapping.total_reference_matches}` : matches.length}` : mapping.classification.label}</p>
        <p className="mt-1 text-xs leading-5 text-muted dark:text-white/60">{matches.length ? "Structure matches are candidates; review enzyme evidence and host context." : "No enzymes or hosts assigned. Check the structures, stereochemistry and reaction direction."}</p>
        {!matches.length ? <details className="mt-2 text-xs leading-5 text-muted"><summary className="cursor-pointer font-semibold text-primary">Why no match?</summary><p className="mt-1">{mapping.classification.note}</p></details> : null}
      </div>

      {mapping.truncated ? <p className="mt-2 text-xs text-muted">Narrow the input to resolve additional alternatives.</p> : null}
      {mapping.excluded?.length ? <details className="mt-3 text-xs text-muted"><summary className="cursor-pointer">Excluded reference records ({mapping.excluded.length})</summary><ul className="mt-2 space-y-1">{mapping.excluded.map((item, i) => <li key={i}>{item.reactenz_reaction_id ? `${item.reactenz_reaction_id}: ` : ""}{item.reason.replaceAll("_", " ")}</li>)}</ul></details> : null}

      {matches.map((match, index) => (
        <MatchedReactionCard index={index} key={`${match.target.reactenz_reaction_id}:${match.structure_match?.orientation ?? "as_written"}`} match={match} total={matches.length} />
      ))}

      {!matches.length && mapping.alternatives.length ? (
        <div className="mt-4">
          <p className="text-sm font-black text-midnight_text dark:text-white">Possible reference reactions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {mapping.alternatives.map((alternative) => (
              <Link className="rounded-full bg-primary px-3 py-1 font-mono text-xs font-black text-white hover:bg-primary/90" href={transformationSearchHref({ reaction: alternative.reactenz_reaction_id })} key={alternative.reactenz_reaction_id}>
                {alternative.reactenz_reaction_id}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

    </div>
  );
}
