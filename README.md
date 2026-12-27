# ReactEnzDB 1.0

ReactEnzDB is a database for bioretrosynthesis. Users can start with an enzyme, a substrate–product pair or a route proposed by a planning tool to find reference reactions and candidate enzymes. ReactEnzDB integrates five planning and search tools and provides 89,840 kinetic parameter records and expression data from 2,987 publications.

[Website](http://reactenzdb.lin-group.cn/) · [Downloads](http://reactenzdb.lin-group.cn/downloads) · [API](http://reactenzdb.lin-group.cn/documentation/api) · [Help](http://reactenzdb.lin-group.cn/help)

[![Figure 1. ReactEnzDB links 23,598 reactions and 159,987 enzyme records through 249,032 associations. The panels show data coverage, a comparison of 10 resources, and a search from substrates and products to enzyme evidence and host model matches.](docs/figures/Figure_1.png)](docs/figures/Figure_1.png)

**Figure 1. Overview of ReactEnzDB 1.0.** Database content, data types across ten resources and web tools for bioretrosynthesis. [View full resolution](docs/figures/Figure_1.png)

The web interface, API and downloads share the same public identifiers. Substrate assays and expression studies provide distinct evidence about a candidate enzyme. Model direction checks alone cannot establish pathway feasibility.

## Reproduce the paper

Run the following command from the repository root with Python 3.10 or later. It checks the supplied comparison matrices and recorded case without any database server.

```bash
python reproducibility/reproduce.py --out reproduction-output
```

To recalculate the public database counts, supply the ten compressed tables listed in [inputs.json](reproducibility/inputs.json). The program checks file hashes before reading records.

```bash
python reproducibility/reproduce.py --tables /path/to/download_bundle/tables --out reproduction-output
```

[Reproduction guide](reproducibility/README.md) · [Version manifest](data/RELEASE_IDENTITY.json) · [Data sources](docs/DATA_SOURCES.md) · [Validation](docs/VALIDATION.md)

## Build the web application

Use Node.js 24, npm and Python with RDKit. The web client lives under the original template directory. The application build and the database-backed service have different requirements.

```bash
python -m pip install -r requirements-web.txt
cd nextjs_site/Nicktio-nextjs-pro-main/package
npm ci
npm run typecheck
npm run test:unit
npm run build
```

For local development, configure the [runtime inputs](docs/DATA_LAYOUT.md) and copy the site’s `.env.example` to `.env.local` before running `npm run dev`. The public tables support analysis. A full instance also needs runtime databases, model assets and configured services.

## Repository guide

| Path | Contents |
|---|---|
| `nextjs_site/` | Search, record pages, API, statistics, tool interfaces and downloads |
| `processing/`, `scripts/` | [Offline processing](docs/PROCESSING.md), normalization and validation |
| `reproducibility/` | Paper inputs, expected counts, model list, comparison sources and case audit |
| `predictor_runtime/`, `retrobiocat_runtime/` | [Tool adapters](docs/TOOLS.md) |
| `image_recognition_runtime/` | Optional image recognition adapter and notices |
| `deploy/` | [Deployment templates](docs/DEPLOYMENT.md) |
| `tests/`, `schemas/` | Python tests and reference SQL schemas |
| `experiments/matching/` | Historical development queries, separate from the paper case |

## Citation and licensing

See [software citation](CITATION.cff) and [dataset citation](data/CITATION_DATA_SNAPSHOT.cff). ReactEnzDB-authored code is distributed under the [MIT license](LICENSE). Third-party software, models and scientific records retain their respective terms. Consult [third-party notices](THIRD_PARTY_NOTICES.md) before redistribution.
