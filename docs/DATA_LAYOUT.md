# Data layout

## Public analysis inputs

Use [inputs.json](../reproducibility/inputs.json) for the exact compressed table names, byte lengths and hashes. These ten tables are sufficient for the public count checks together with the model roster in S3. The release metadata are in [RELEASE_IDENTITY.json](../data/RELEASE_IDENTITY.json).

## Runtime inputs

A full website deployment needs separate databases for evidence, expression, host records and lookup operations. The public download omits the standalone evidence database. The runtime SQL files and [schema comparison](../data/DOWNLOAD_VS_RUNTIME_SCHEMA.json) are historical interface references. Their column and table counts are not a certification of compatibility with version 1.0.

## Expected layout

```text
web_release/
  reactenzdb_web.db
  retrosynthesis_reaction_lookup.sqlite
  reaction_standardization.sqlite
  evidence/
    reactenzdb_evidence_rc.sqlite
    reactenzdb_evidence_rc.summary.json
  expression/
    expression_evidence.sqlite
  RETROSYNTHESIS_TOOL_REGISTRY.json
  PUBLIC_RELEASE_GOVERNANCE.json
  DATA_LAYER_REGISTRY.json
  ...                                   # Additional analysis layers and summaries

data/downloads/
  catalog_public.json
  download_bundle/...
```

Keep this relative layout. Some loaders resolve paths under `../../../web_release` from the web package even if a release directory override is supplied. Evidence, expression and download locations have separate environment variables; see the website `.env.example` and [Deployment](DEPLOYMENT.md). Optional host-context functions use `HOST_CONTEXT_STAGING_DB_PATH` and `REACTENZDB_PATHWAY_COEFFICIENT_EVIDENCE_PATH`.

`schemas/runtime_core.sql` and `schemas/runtime_evidence.sql` describe the runtime schemas without data rows.

## Check the inputs

```bash
python scripts/check_runtime_inputs.py --core /path/to/reactenzdb_web.db --evidence /path/to/reactenzdb_evidence_rc.sqlite
```

The command checks minimum schema requirements and exits with code 2 when inputs are insufficient. It does not download or modify databases. Optional layers must be configured separately.

The reaction lookup records its RDKit version and rejects an incompatible interpreter. To rebuild a derived lookup from a compatible core database:

```bash
python scripts/build_retrosynthesis_reaction_lookup.py --source /path/to/core.db --output /path/to/new_lookup.sqlite
```

Point `REACTENZDB_RETROSYNTHESIS_LOOKUP_DB` to the new file and retain the original snapshot separately.
