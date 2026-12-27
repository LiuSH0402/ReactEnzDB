import type { ReactNode } from "react";
import { ParentBackLink } from "@/components/ReactEnz/ParentBackLink";
import ToolLicenses from "./ToolLicenses";
import type { RetrosynthesisToolEntry } from "@/lib/retrosynthesisToolRegistry";
import { toolCapabilityLabel } from "@/lib/toolPages";

export default function ToolRunPage({
  tool,
  children,
}: {
  tool: RetrosynthesisToolEntry;
  children: ReactNode;
}) {
  return (
    <main className="reactenz-container reactenz-page">
      <ParentBackLink href="/tools" label="Tools" />
      <section className="reactenz-page-compact-hero overflow-hidden lg:p-8">
        <p className="reactenz-eyebrow">{toolCapabilityLabel(tool.capability_class)}</p>
        <h1>{tool.name}</h1>
        <p className="reactenz-page-copy">{tool.reactenzdb_scope}</p>
      </section>
      <div className="mt-8">{children}</div>
      <section id="licenses" className="mt-8 scroll-mt-24 space-y-3 border-t border-border pt-6 text-sm leading-6">
        <h2 className="reactenz-tools-section-title">Paper and licenses</h2>
        <p>{tool.paper.citation} <a className="text-primary underline" href={`https://doi.org/${tool.paper.doi}`}>Read the paper</a></p>
        <ToolLicenses tool={tool} />
        {tool.tool_id === "biog2g" && <p>BioG2G software © 2026 LinaDongXMU · <a className="text-primary underline" href="/licenses/biog2g-MIT.txt">Bundled MIT license</a></p>}
      </section>
    </main>
  );
}
