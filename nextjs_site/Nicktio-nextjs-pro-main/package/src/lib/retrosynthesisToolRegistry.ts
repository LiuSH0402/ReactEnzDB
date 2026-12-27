import fs from "node:fs";
import path from "node:path";

type ToolLicense = { status: string; spdx?: string | null; url?: string; deployment_action?: string };

export type RetrosynthesisToolEntry = {
  tool_id: string;
  name: string;
  capability_class: "indexed_single_step_predictor" | "live_single_step_predictor" | "live_rule_based_planner" | "indexed_pathway_search" | "rule_and_activity_resource" | "case_study_subnetwork_resource";
  reactenzdb_status: string;
  reactenzdb_scope: string;
  input: string;
  output: string;
  upstream_repository: string;
  paper: { citation: string; doi: string };
  code_license: ToolLicense;
  model_weights_license?: ToolLicense;
  data_license?: ToolLicense & { doi?: string };
  checkpoint?: { file: string; size_bytes?: number; sha256?: string; redistributed_by_reactenzdb?: boolean };
  supported_targets?: { name: string; smiles: string }[];
  enzyme_mapping: string;
};

export type RetrosynthesisToolRegistry = {
  registry_version: string;
  release_version: string;
  policy: {
    prediction_is_not_evidence: boolean;
    score_policy: string;
    mapping_policy: string;
    redistribution_policy: string;
  };
  tools: RetrosynthesisToolEntry[];
};

const REGISTRY_PATH = path.resolve(process.cwd(), "../../../web_release/RETROSYNTHESIS_TOOL_REGISTRY.json");

export function getRetrosynthesisToolRegistry(): RetrosynthesisToolRegistry {
  return JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8")) as RetrosynthesisToolRegistry;
}
