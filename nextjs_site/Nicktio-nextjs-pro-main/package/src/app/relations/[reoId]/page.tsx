import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ReoCompositeDetails from "@/components/ReactEnz/ReoCompositeDetails";
import Link from "next/link";
import DetailJumpNav from "@/components/ReactEnz/DetailJumpNav";
import { getEnzyme, getOrganism, getReaction, getReoRecordById } from "@/lib/reactenzdb";

export const revalidate = 60;
type PageProps = { params: Promise<{ reoId: string }> };

const sections = [
  { id: "overview", label: "Overview" },
  { id: "reo-reaction", label: "Reaction identity" },
  { id: "reo-reaction-participants", label: "Participants" },
  { id: "reo-reaction-pathways", label: "Pathways & mechanism" },
  { id: "reo-reaction-activity", label: "Reaction evidence" },
  { id: "reo-enzyme", label: "Enzyme identity" },
  { id: "reo-enzyme-sequence", label: "Sequence & families" },
  { id: "reo-enzyme-annotation", label: "Protein annotation" },
  { id: "reo-enzyme-mechanism", label: "Enzyme mechanism" },
  { id: "reo-enzyme-kinetics", label: "Kinetics & structure" },
  { id: "reo-enzyme-evidence", label: "Enzyme evidence" },
  { id: "reo-organism", label: "Source provenance" },
  { id: "reo-organism-expression", label: "Expression evidence" },
  { id: "reo-organism-structure", label: "Structure coverage" },
  { id: "interpretation", label: "Interpretation" },
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { reoId } = await params;
  const record = getReoRecordById(decodeURIComponent(reoId));
  if (!record) notFound();
  return { title: `${record.reo_id} association`, alternates: { canonical: `/relations/${record.reo_id}` } };
}

export default async function ReoDetailPage({ params }: PageProps) {
  const { reoId } = await params;
  const record = getReoRecordById(decodeURIComponent(reoId));
  if (!record) notFound();
  const relationId = record.reo_id;
  const reaction = getReaction(record.reaction_id);
  const enzyme = getEnzyme(record.biopart_id);
  const organism = record.reactenz_organism_id ? getOrganism(record.reactenz_organism_id) : null;

  const navSections = sections.filter(({ id }) => {
    if (id === "overview" || id === "interpretation") return true;
    if (!reaction || !enzyme) return false;
    return Boolean(organism) || !id.startsWith("reo-organism-");
  });

  return (
    <main className="reactenz-detail reactenz-container py-10">
      <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
        <DetailJumpNav backHref="/relations" backLabel="Associations" label="Association record" sections={navSections} />

        <div className="min-w-0">
          <section id="overview" className="reactenz-detail-overview scroll-mt-8 border-b border-border pb-8 dark:border-dark_border">
            <p className="reactenz-eyebrow">Reaction–enzyme association</p>
            <h1 className="reactenz-detail-title mb-3">{relationId}</h1>
            <dl className="mt-7 grid gap-x-8 gap-y-4 text-sm md:grid-cols-2">
              <IdentityField label="Reaction" id={record.reactenz_reaction_id} base="/reactions"
                value={reaction?.reaction_equation_display || record.reaction_equation_display || "Equation not reported"} />
              <IdentityField label="Enzyme" id={record.reactenz_enzyme_id} base="/enzymes"
                value={enzyme?.enzyme_name || record.enzyme_name || "Unnamed enzyme"} />
            </dl>
            <dl className="mt-6 grid gap-x-8 gap-y-4 text-sm md:grid-cols-2 xl:grid-cols-4">
              <IdentityField label="Enzyme source organism" id={record.reactenz_organism_id} base="/organisms"
                value={organism?.organism || record.organism || "Organism not reported"} />
              <Meta label="Association source" value={record.source_db ?? "Not reported"} />
              <Meta label="Pair-linked kinetic records" value={record.kinetic_count.toLocaleString()} />
              <Meta label="Reaction or enzyme PMIDs" value={record.reference_count.toLocaleString()} />
              {record.evidence_level && record.evidence_level !== record.source_db && (
                <Meta label="Evidence level" value={record.evidence_level} />
              )}
            </dl>
          </section>

          <ReoCompositeDetails biopartId={record.biopart_id} organismId={record.reactenz_organism_id} reactionId={record.reaction_id} />

          <section id="interpretation" className="reactenz-detail-section scroll-mt-8 border-b border-border py-8 last:border-b-0 dark:border-dark_border">
            <h2 className="mb-5">Interpretation</h2>
            <p>This association record identifies a database link between a reaction and an enzyme. Source-organism provenance, chassis annotations, and linked literature do not by themselves establish catalytic activity, successful heterologous expression, or compatibility with a particular engineering host.</p>
          </section>
        </div>
      </div>
    </main>
  );
}


function IdentityField({ label, id, base, value }: {
  label: string;
  id: string | null;
  base: string;
  value: string;
}) {
  return (
    <div className="min-w-0 max-md:col-span-2">
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 font-semibold text-midnight_text dark:text-white">
        {value}
        {id && <Link className="mt-1 block w-fit font-mono text-sm text-primary hover:underline" href={`${base}/${encodeURIComponent(id)}`}>{id}</Link>}
      </dd>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
    <dd className="mt-1 font-semibold text-midnight_text dark:text-white">{value}</dd></div>;
}
