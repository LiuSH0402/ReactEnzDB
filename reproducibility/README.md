# Reproduce the ReactEnzDB 1.0 manuscript checks

Run from the repository root with Python 3.10 or later. The audit uses only the standard library. Results are written to the chosen output directory. Input tables are opened read-only.

## 1. Check the bundled summaries

```bash
python reproducibility/reproduce.py --out reproduction-output
```

This mode counts the documented categories in the 19-resource comparison, verifies the 10 selected resources for Figure 1D and checks the 60 model-direction cells from the stored two-step case. It does not rerun the planner or recalculate database totals.

## 2. Recalculate the public counts

Use [Downloads](http://reactenzdb.lin-group.cn/downloads) to obtain the data archive for snapshot `1.0-20261130-public-ids.6`. Extract the files listed in [inputs.json](inputs.json) without decompressing individual TSV.GZ files. Alternatively, retrieve only the ten pinned files with the optional helper. It checks each compressed file against the hashes recorded with this package and refuses to replace an existing mismatched file. The original public endpoint was HTTP.

```bash
python reproducibility/get_tables.py --out reproducibility/downloads
python reproducibility/reproduce.py --tables reproducibility/downloads --out reproduction-output
```

For a separate archive, substitute the path to its `download_bundle/tables` directory. A changed byte sequence will stop the run. Compare any new snapshot separately. To verify the original receipts when available, add `--receipts /path/to/Table_S5_acetate_public_ids_3_receipts.zip` to the second command. The ZIP is a separate review artifact. Its response hashes are listed in [receipts.json](acetate_case/receipts.json).

## 3. Interpret the outputs

| Output | Counting rule or source |
|---|---|
| S1B.tsv, Figure_1A.tsv | Distinct public records, unique compound–reaction and enzyme–reaction pairs. UniProt uses the exact lowercase namespace in web_xrefs. AlphaFold counts status found. |
| Figure_1B.tsv | Unique enzyme IDs per reference reaction. Reactions without an association remain in the first bin. |
| S2.tsv, Figure_1C.tsv | Count each candidate once. Empty strings and not_reported are missing. Negative results and partial solubility count as reported. |
| S3.tsv, Figure_1C.tsv | Count distinct reference reactions for each model in the S3 roster, retaining models with zero matches. The roster and original model sizes are curated inputs. |
| Figure_1D.tsv | Select the ten resources shown in the main figure from S4A. S4B concerns functions and is audited separately. |
| S5B.tsv | Intersect supported forward directions in both steps and compare the seven names with S5B. Public-table mode checks exact enzyme and directional model sets against the later download. |
| results.json | Machine-readable values and checks performed. Compare against the manuscript values in [expected_results](expected_results/manuscript.json). |

The [S4 source register](supplementary_tables/S4_sources.tsv) and [criteria](supplementary_tables/S4_criteria.tsv) preserve the evidence reviewed in December. A dash means the source review did not establish the feature. The script validates transcription and counts. It does not reassess third-party databases. The 13 categories describe breadth of documentation, not record completeness.

The [case summary](acetate_case/route.json) records the fourth proposal among five returned on 5 December 2026, using public revision .3. S5 uses the candidate reaction identifiers chosen for the paper. These are separate from reaction-class suggestions made by the planner. The 1.0 download revision .6 is checked independently against the saved candidate sets. Figure 1E–G show website interactions. The scripts provide values for the figure without recreating its artwork.

The full literature corpus, review decisions, runtime databases and external predictor weights are separate inputs. This audit does not reproduce upstream curation, validate substrate specificity or establish in vivo feasibility.
