# Tools in ReactEnzDB 1.0

The [tool registry](../web_release/RETROSYNTHESIS_TOOL_REGISTRY.json) records upstream projects, references, implementation scope and licensing metadata. The website exposes five entries.

| Website entry | Operation in this release | Dependencies |
|---|---|---|
| GSETRetro | GSETransformer single-step predictions | External model and inference environment |
| READRetro | Graph2SMILES single-step component | External model and inference environment |
| BioG2G | Lookup of precomputed proposals for supported inputs | Bundled lookup and `biog2g_lookup.py` |
| RetroBioCat | Rule-based route proposals | External reaction rules and configured adapter |
| MetQuest | Indexed paths in the E. coli network | Index derived from e.coli.net 1.2 with MetQuest 0.1.34 |

The two lookup files reside under `nextjs_site/Nicktio-nextjs-pro-main/package/scripts/data/`. The MetQuest index builder records the expected checksums of the upstream model and algorithm archives. BioG2G results are supplied as a fixed lookup. Its model training and regeneration environment are separate. The BioNavi-NP and SubNetX compatibility components retained in the source tree are outside the five-entry count.

The [paper example](../reproducibility/acetate_case/route.json) came from RetroBioCat. The offline audit checks saved results without contacting an inference service. The optional [structure-recognition service](../image_recognition_runtime/NOTICE.md) has its own model, attribution and storage requirements.
