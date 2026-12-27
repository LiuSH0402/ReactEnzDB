import type { RetrosynthesisToolEntry } from "@/lib/retrosynthesisToolRegistry";

export default function ToolLicenses({ tool }: { tool: RetrosynthesisToolEntry }) {
  const entries = [
    { label: "Code", license: tool.code_license },
    { label: "Model weights", license: tool.model_weights_license },
    { label: tool.tool_id === "metquest" ? "E. coli network" : "Rule data", license: tool.data_license },
  ];
  return <dl aria-label="Licenses" className="text-sm leading-6">
    {entries.map(({ label, license }) => license && (
      <div key={label} className="flex flex-wrap items-baseline gap-x-2">
        <dt>{label}</dt>
        <dd>{license.status === "verified" && license.spdx ? (
          <a className="text-primary underline underline-offset-2" href={license.url ?? tool.upstream_repository}>
            {license.spdx}
          </a>
        ) : "Terms unconfirmed"}</dd>
      </div>
    ))}
  </dl>;
}
