import type { ExpressionCandidateRow } from "@/lib/expressionEvidence";

export default function ExpressionScopeNotice({ candidate }: { candidate?: ExpressionCandidateRow }) {
  const pending = !candidate || candidate.curation_status === "auto_extracted_pending_review";
  return <div data-expression-scope className="my-5 border-l-2 border-primary bg-hero-bg px-4 py-3 text-sm leading-6 text-muted dark:bg-dark_b">
    <p className="font-semibold text-midnight_text dark:text-white">{pending ? "Automatically extracted candidate · review pending" : `Recorded review state: ${candidate.curation_status.replaceAll("_", " ")}`}</p>
    {candidate ? <p className="mt-1">Identity basis: {candidate.enzyme_identity_status.replaceAll("_", " ")}. E1–E4 describes reported expression fields, not verified catalytic activity.</p> : null}
    <p className="mt-1">Source-field checks apply only to the stated passages and fields; they do not establish a fully reviewed enzyme–construct–host experiment. One candidate can link to multiple reactions. Reaction links are not additional experiments or proof of activity on every linked substrate.</p>
  </div>;
}
