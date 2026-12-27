export const alphaFoldAcceptedSql = "status = 'found' AND NULLIF(TRIM(model_entity_id), '') IS NOT NULL AND (NULLIF(TRIM(cif_url), '') IS NOT NULL OR NULLIF(TRIM(pdb_url), '') IS NOT NULL)";

export function installStructureValidityProjection(db) {
  if (!db.prepare("SELECT 1 FROM main.sqlite_master WHERE type='table' AND name='web_alphafold_mappings'").get()) return;
  // Rejected attempts remain auditable, but cannot enter model joins or counts.
  db.exec(`CREATE TEMP VIEW web_alphafold_mapping_attempts AS SELECT * FROM main.web_alphafold_mappings;
    CREATE TEMP VIEW web_alphafold_mappings AS SELECT * FROM web_alphafold_mapping_attempts WHERE ${alphaFoldAcceptedSql}`);
}
