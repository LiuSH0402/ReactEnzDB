import Link from "next/link";
import styles from "./comparison.module.css";
import type { Metadata } from "next";
import { getRetrosynthesisToolRegistry, type RetrosynthesisToolEntry } from "@/lib/retrosynthesisToolRegistry";
import { toolHref } from "@/lib/toolPages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Biosynthesis tool guide",
  description: "Explore five biosynthesis planning tools, their inputs, outputs, and source papers.",
  alternates: { canonical: "/tools" },
};

type ToolProfile = {
  bestFor: string;
  integration: string;
  local: boolean;
};

const profiles: Record<string, ToolProfile> = {
  gsetretro: {
    bestFor: "Natural-product single-step disconnection proposals",
    integration: "Precursor and product structures can be matched to ReactEnzDB reactions",
    local: true,
  },
  readretro: {
    bestFor: "Single-step precursor prediction with READRetro’s Graph2SMILES component",
    integration: "Precursor and product structures can be matched to ReactEnzDB reactions",
    local: true,
  },
  biog2g: {
    bestFor: "Precomputed single-step precursors for supported metabolites",
    integration: "Candidate reactions can be matched against ReactEnzDB",
    local: true,
  },
  retrobiocat: {
    bestFor: "Biocatalytic reactions, enzyme classes, and cascade planning",
    integration: "Reaction rules and enzyme-type metadata are source-attributed; exact reaction links are retained",
    local: true,
  },
  metquest: {
    bestFor: "Candidate pathways between metabolites in the E. coli network only",
    integration: "Results preserve model reaction identifiers and directions",
    local: true,
  },
};

function profileFor(tool: RetrosynthesisToolEntry): ToolProfile {
  const profile = profiles[tool.tool_id] ?? {
    bestFor: tool.reactenzdb_scope,
    integration: tool.enzyme_mapping,
    local: false,
  };
  if (tool.tool_id === "retrobiocat") {
    const enabled = process.env.RETROBIOCAT_ENABLED === "true";
    return {
      ...profile,
      local: enabled,
    };
  }
  return profile;
}

function ToolAction({ tool }: { tool: RetrosynthesisToolEntry }) {
  const profile = profileFor(tool);
  const primaryAction =
    "inline-flex min-h-8 items-center rounded-md bg-primary px-3 text-[13px] font-semibold text-white hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11";
  const secondaryAction =
    "inline-flex min-h-6 items-center rounded-sm text-[13px] font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11";

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {profile.local ? (
        <Link className={primaryAction} href={toolHref(tool.tool_id)}>
          Open<span className="sr-only"> {tool.name}</span>
        </Link>
      ) : null}
      <a
        className={profile.local ? secondaryAction : primaryAction}
        href={tool.upstream_repository}
        rel="noreferrer"
        target="_blank"
      >
        Upstream source
      </a>
      <a
        className={secondaryAction}
        href={`https://doi.org/${tool.paper.doi}`}
        rel="noreferrer"
        target="_blank"
      >
        Read the paper
      </a>
    </div>
  );
}

export default function ToolsPage() {
  const registry = getRetrosynthesisToolRegistry();

  return (
    <main className="reactenz-container reactenz-page">
      <section className="reactenz-page-compact-hero overflow-hidden lg:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_12%,rgba(23,196,167,0.16),transparent_30%),linear-gradient(115deg,rgba(47,115,242,0.10),transparent_48%)]" />
        <div className="relative max-w-none">
          <p className="reactenz-eyebrow">Biosynthesis tool guide</p>
          <h1 className="reactenz-wide-title">Choose a tool for your planning task</h1>
          <p className="reactenz-page-copy">Choose a tool below to explore precursors or routes. Already have reaction IDs? <Link className="font-semibold text-primary underline" href="/tools/pathway-host-context">Check an ordered route in host models</Link>.</p>
        </div>
      </section>

      <section className="mt-8" id="comparison">
        <h2 id="tools-comparison-heading" className="reactenz-tools-section-title mb-5">Five tools</h2>

        <div className={`${styles.ruled} focus-visible:outline-2 focus-visible:outline-primary`} role="region" aria-labelledby="tools-comparison-heading" tabIndex={0}>
          <table className="w-full min-w-[1080px] table-fixed text-left text-sm [&_td]:px-4 [&_td]:py-4 [&_th]:px-4 [&_th]:py-3">
            <colgroup>
              <col className="w-[14%]" />
              <col className="w-[17%]" />
              <col className="w-[16%]" />
              <col className="w-[19%]" />
              <col className="w-[18%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead className="bg-midnight_text text-xs uppercase tracking-[0.12em] text-white">
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Best suited for</th>
                <th scope="col">Input</th>
                <th scope="col">Output</th>
                <th scope="col">ReactEnzDB connection</th>
                <th scope="col">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border dark:divide-dark_border">
              {registry.tools.map((tool) => {
                const profile = profileFor(tool);
                return (
                  <tr className="align-top transition hover:bg-primary/[0.035]" key={tool.tool_id}>
                    <td>
                      <Link className="inline-flex min-h-6 max-w-full items-center break-words rounded-sm text-sm font-semibold leading-6 text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11" href={profile.local ? toolHref(tool.tool_id) : tool.upstream_repository}>{tool.name}</Link>
                    </td>
                    <td className="font-semibold leading-6 text-midnight_text dark:text-white">{profile.bestFor}</td>
                    <td className="leading-6 text-muted dark:text-white/60">{tool.input}</td>
                    <td className="leading-6 text-muted dark:text-white/60">{tool.output}</td>
                    <td className="leading-6 text-muted dark:text-white/60">{profile.integration}</td>
                    <td><ToolAction tool={tool} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10" id="references">
        <p className="reactenz-eyebrow">References</p>
        <h2 className="reactenz-tools-section-title mt-2">Source papers for the five tools</h2>
        <ol className="mt-6 list-decimal space-y-4 pl-6 text-sm leading-7 text-midnight_text dark:text-white">
          {registry.tools.map((tool) => (
            <li key={tool.tool_id}>
              <span className="font-black">{tool.name}.</span>{" "}
              {tool.paper.citation}{" "}
              <a
                className="inline font-semibold text-primary underline-offset-4 hover:underline"
                href={`https://doi.org/${tool.paper.doi}`}
                rel="noreferrer"
                target="_blank"
              >
                doi:{tool.paper.doi}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10" aria-labelledby="tool-result-notes">
        <h2 className="reactenz-tools-section-title" id="tool-result-notes">Interpreting tool results</h2>
        <p className="mt-3 text-sm leading-7 text-muted dark:text-white/60">
          ReactEnzDB does not benchmark these tools or claim that one is universally better.
          {" "}Choose a tool by its supported inputs, outputs, and planning scope.
        </p>
      </section>
    </main>
  );
}
