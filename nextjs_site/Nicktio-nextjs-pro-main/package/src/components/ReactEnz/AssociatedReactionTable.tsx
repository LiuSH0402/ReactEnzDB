import Link from "next/link";
import type { ReactionRow } from "@/lib/reactenzdb";
import DataStatus from "./DataStatus";
import { ExternalDbLinks } from "./ExternalDbLink";

export default function AssociatedReactionTable({ reactions }: { reactions: ReactionRow[] }) {
  return (
    <div data-table="enzyme-reactions-table" role="region" aria-label="Associated reactions table" tabIndex={0}
      className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-primary dark:border-dark_border">
      <table className="w-full min-w-[660px] table-fixed text-left [&_td]:px-2.5 [&_td]:py-2 [&_th]:px-2.5 [&_th]:py-2">
        <colgroup>
          <col className="w-[17%]" />
          <col className="w-[57%]" />
          <col className="w-[13%]" />
          <col className="w-[13%]" />
        </colgroup>
        <thead className="bg-hero-bg text-muted dark:bg-dark_b">
          <tr>
            <th scope="col">Reaction ID</th>
            <th scope="col">Equation</th>
            <th scope="col">Enzymes</th>
            <th scope="col">Kinetics</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border dark:divide-dark_border">
          {reactions.map((reaction) => (
            <tr key={reaction.reactenz_reaction_id} className="align-top">
              <td>
                <Link className="font-bold text-primary hover:underline" href={`/reactions/${reaction.reactenz_reaction_id}`}>
                  {reaction.reactenz_reaction_id}
                </Link>
              </td>
              <td className="break-words">
                {reaction.reaction_equation_display ?? <DataStatus status="not_reported" />}
                <details className="mt-1 text-xs leading-5">
                  <summary className="cursor-pointer font-semibold text-primary">Record details</summary>
                  <dl className="mt-2 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                    <div><dt>Direction</dt><dd>{reaction.reaction_direction ?? <DataStatus status="not_curated" />}</dd></div>
                    <div><dt>EC</dt><dd><ExternalDbLinks db="ec" value={reaction.ec_number} /></dd></div>
                    <div><dt>Dataset level</dt><dd>{reaction.dataset_level ?? <DataStatus status="not_reported" />}</dd></div>
                  </dl>
                </details>
              </td>
              <td>
                <Link className="font-semibold text-primary hover:underline" href={`/enzymes?reactionId=${encodeURIComponent(reaction.reactenz_reaction_id)}&sequence=false`}>
                  {reaction.enzyme_count?.toLocaleString()}
                </Link>
              </td>
              <td>{reaction.kinetics_count?.toLocaleString() ?? <DataStatus status="not_reported" />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
