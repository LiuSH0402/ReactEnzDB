import { getEnzymeAnnotationPage } from "@/lib/enzymeAnnotations";
import {
  apiError,
  apiJson,
  detailLimit,
  hasInclude,
  includeSet,
  requestUrl,
} from "@/lib/reactenzdb-api";
import {
  getAlphaFoldMappings,
  getRejectedAlphaFoldMappings,
  getEnzyme,
  getEnzymeAttributeEvidences,
  getEnzymeAttributeExternalChecks,
  getEnzymeChassis,
  getEnzymeKineticExternalChecks,
  getEnzymeKinetics,
  getKineticCounts,
  getKineticSourceAnnotations,
  getEnzymeMcsaCompounds,
  getEnzymeMcsaEntries,
  getEnzymeMcsaMechanisms,
  getEnzymeMcsaMechanismSteps,
  getEnzymeMcsaReferences,
  getEnzymeMcsaResidues,
  getEnzymeProteinAnnotation,
  getEnzymeProteinDomains,
  getEnzymeProteinFeatures,
  getEnzymeReactions,
  getEnzymeReactionPage,
  getEnzymeReferences,
  getEnzymeStructureConfidence,
  getEnzymeXrefs,
  getPdbMappings,
  getReportedExperimentalObservations,
} from "@/lib/reactenzdb";
import { getEnzymeEvidenceBundle } from "@/lib/evidence-release";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ enzymeId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { enzymeId } = await context.params;
    const url = requestUrl(request);
    const limit = detailLimit(url.searchParams);
    const rawOffset = Number(url.searchParams.get("offset") ?? 0);
    const offset = Number.isSafeInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
    const includes = includeSet(url.searchParams, ["reactions", "kinetics", "structures", "protein", "xrefs", "reported_experiments", "annotations"]);
    const enzyme = getEnzyme(decodeURIComponent(enzymeId));
    if (!enzyme) return apiError("Enzyme not found.", 404, { id: enzymeId });

    const data: Record<string, unknown> = { enzyme };
    if (hasInclude(includes, "annotations")) data.annotations = getEnzymeAnnotationPage(enzyme.biopart_id, { limit, offset });
    if (hasInclude(includes, "reported_experiments")) data.reported_experiments = getReportedExperimentalObservations(enzyme.biopart_id);
    if (hasInclude(includes, "reactions")) {
      const requestedReactionPage = Number(url.searchParams.get("reactionPage"));
      const reactionQ = url.searchParams.get("reactionQ")?.trim() ?? "";
      const usePage = Number.isSafeInteger(requestedReactionPage) && requestedReactionPage > 0;
      const result = getEnzymeReactionPage(enzyme.biopart_id, { limit, q: reactionQ, ...(usePage ? { page: requestedReactionPage } : { offset }) });
      const reactionOffset = usePage ? (result.page - 1) * limit : offset;
      data.reactions = result.rows;
      data.reactions_paging = { total: result.total, returned: result.rows.length, limit, offset: reactionOffset, has_more: reactionOffset + result.rows.length < result.total, query: reactionQ };
    }
    const kineticCounts = getKineticCounts("enzyme", enzyme.biopart_id);
    if (hasInclude(includes, "kinetics")) {
      const rows = getEnzymeKinetics(enzyme.biopart_id, limit, offset);
      data.kinetics = rows;
      data.kinetics_paging = { ...kineticCounts, offset, limit, returned: rows.length, has_more: offset + rows.length < kineticCounts.parameter_records };
    }
    if (hasInclude(includes, "kinetic_sources")) {
      const rows = getKineticSourceAnnotations("enzyme", enzyme.biopart_id, limit, offset);
      data.kinetic_source_annotations = rows;
      data.kinetic_source_paging = { offset, limit, total: kineticCounts.source_annotations, returned: rows.length, has_more: offset + rows.length < kineticCounts.source_annotations };
    }
    if (hasInclude(includes, "kinetic_checks")) data.kinetic_external_checks = getEnzymeKineticExternalChecks(enzyme.biopart_id, limit);
    if (hasInclude(includes, "attribute_evidence")) data.attribute_evidence = getEnzymeAttributeEvidences(enzyme.biopart_id, limit);
    if (hasInclude(includes, "attribute_checks")) data.attribute_external_checks = getEnzymeAttributeExternalChecks(enzyme.biopart_id, limit);
    if (hasInclude(includes, "structures")) {
      const pdb = getPdbMappings(enzyme.biopart_id);
      const alphafold = getAlphaFoldMappings(enzyme.biopart_id);
      const mappingLimit = url.searchParams.get("limit")?.trim() ? limit : undefined;
      data.structure_counts = {
        pdb_mapping_rows: pdb.length,
        distinct_pdb_entries: new Set(pdb.map(row => row.pdb_id)).size,
        alphafold_mapping_rows: alphafold.length,
      };
      data.pdb_mappings = pdb.slice(0, mappingLimit);
      data.alphafold_mappings = alphafold.slice(0, mappingLimit);
      data.rejected_alphafold_mappings = getRejectedAlphaFoldMappings(enzyme.biopart_id);
      data.structure_confidence = getEnzymeStructureConfidence(enzyme.biopart_id);
    }
    if (hasInclude(includes, "protein")) {
      data.protein_annotation = getEnzymeProteinAnnotation(enzyme.biopart_id);
      data.protein_domains = getEnzymeProteinDomains(enzyme.biopart_id, limit);
      data.protein_features = getEnzymeProteinFeatures(enzyme.biopart_id, limit);
    }
    if (hasInclude(includes, "chassis")) data.chassis = getEnzymeChassis(enzyme.biopart_id);
    if (hasInclude(includes, "references")) data.references = getEnzymeReferences(enzyme.biopart_id, limit);
    if (hasInclude(includes, "evidence_rc")) data.evidence_rc = getEnzymeEvidenceBundle(enzyme.reactenz_enzyme_id, { limit, offset, pairLimit: limit });
    if (hasInclude(includes, "xrefs")) data.xrefs = getEnzymeXrefs(enzyme.biopart_id);
    if (hasInclude(includes, "mcsa")) {
      data.mcsa_entries = getEnzymeMcsaEntries(enzyme.biopart_id, limit);
      data.mcsa_residues = getEnzymeMcsaResidues(enzyme.biopart_id, limit);
      data.mcsa_mechanisms = getEnzymeMcsaMechanisms(enzyme.biopart_id, limit);
      data.mcsa_mechanism_steps = getEnzymeMcsaMechanismSteps(enzyme.biopart_id, limit);
      data.mcsa_compounds = getEnzymeMcsaCompounds(enzyme.biopart_id, limit);
      data.mcsa_references = getEnzymeMcsaReferences(enzyme.biopart_id, limit);
    }

    return apiJson(data, {
      endpoint: "/api/reactenzdb/enzymes/{id}",
      id: enzyme.reactenz_enzyme_id,
      include: Array.from(includes),
      limit,
      export_xls: `/api/reactenzdb/export?type=enzyme-detail&id=${encodeURIComponent(enzyme.reactenz_enzyme_id)}`,
    });
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Enzyme retrieval failed.", 400);
  }
}
