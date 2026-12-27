# Validation of the 1.0 source package

The checks below ran in an isolated copy on Windows with Node.js 24.24.0 and Next.js 15.5.29. No production environment file or live database was mounted. The build used an isolated copy of the installed dependencies. A fresh network installation and a production deployment remain untested.

| Command or check | Result |
|---|---|
| `python -m unittest discover -s tests` at repository root | 59 passed in a Python environment with RDKit |
| `python -m unittest discover -s tests -p "*_test.py"` in the site package | 10 passed |
| `npm run test:unit` test command | 105 passed and 7 skipped because the runtime databases were absent |
| TypeScript with no emit | Passed |
| Next.js production build | Passed, 18 static pages generated |
| [Public data checks](../reproducibility/README.md) | All 21 S1B values, 15 S2 fields, 30 S3 model counts and S5 candidate and model sets matched. The S4 transcription checks passed. |

## Scope of the web tests

The default unit suite covers 31 files. It includes request-context fixtures for response exports, a synthetic source-annotation table and small molecular file fixtures. The build used local dependency binaries directly.

The original mixed test run exposed failures. Six test files are kept outside the default suite. They are accessible with `npm run test:release` and `npm run test:historical`. The release suite contains database-backed and earlier application checks for release integrity, search, browsing and exports. The old UI suite asserts superseded wording, page organization and legacy counts. These two suites have not passed as a group on the new package. A green unit suite alone does not validate deployment.

The code does not include the private runtime databases. The public table checks are independent of a website installation. The recorded S5 case was compared with the published tables without running live predictions. Earlier HTTP and replay check files in this directory document a different snapshot.
