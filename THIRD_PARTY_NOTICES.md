# Third-party notices

## Website template

The website is based on `Nicktio-nextjs-pro-main/package`. Existing review records an MIT statement on the official product page; the licensing provenance of the exact local template package remains to be confirmed. This repository does not grant a new license to third-party template material.

## JSME molecular editor

The original notice is retained at `nextjs_site/Nicktio-nextjs-pro-main/package/public/jsme/NOTICE.txt`. It identifies Peter Ertl and Bruno Bienfait, version 2024.04.29, the BSD-3-Clause license, the project homepage and the required citation.

## Dependencies

`package-lock.json` records npm versions and integrity metadata. Dependencies retain their own licenses and notices, including when distributed in bundles or containers.

## Prediction and pathway tools

GSETRetro, READRetro, BioNavi-NP, RetroBioCat and SubNetX are upstream projects. This repository includes ReactEnzDB adapters. Their upstream source code, weights, rules and graph datasets are supplied separately and remain subject to their respective terms. See [Tool integration](docs/TOOLS.md).

## Scientific resources

Data sources and attribution are listed in [Data sources](docs/DATA_SOURCES.md). Scientific data and model resources have terms separate from the application code. ReactEnzDB-authored code is licensed under the [MIT License](LICENSE). This grant does not relicense third-party components, scientific datasets or upstream model resources.

## Additional components in 1.0

- BioG2G code and weights are recorded as MIT in the upstream registry. The [notice](nextjs_site/Nicktio-nextjs-pro-main/package/public/licenses/biog2g-MIT.txt) accompanies the lookup. Model source DOI 10.5281/zenodo.18946761.
- MetQuest 0.1.34 is recorded as GPL-2.0 and the e.coli.net 1.2 model as CC0-1.0. Only the derived index and the ReactEnzDB builder are bundled. See the [registry](web_release/RETROSYNTHESIS_TOOL_REGISTRY.json) for attribution.
- [DECIMER notices](image_recognition_runtime/NOTICE.md) describe the software and model used by the optional recognition service. Weights are external.
- The compatible model inputs, rules and database records have separate licensing terms. The release catalogue does not verify redistribution permission for all sources. The publication checks use named external files without including their bulk contents in this source tree.
