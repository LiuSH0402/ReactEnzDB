import type { HelpFigureData } from "@/components/ReactEnz/HelpFigure";

export const helpFigures: Record<string, HelpFigureData> = {
  "search-records": {
    "id": "search-records",
    "title": "Search by identifier or name",
    "alt": "Current Records tab, prefixed query, and Search records button.",
    "src": "/images/help-search-tools-20261202/search-records.png",
    "width": 1443,
    "height": 324,
    "callouts": [
      {
        "number": 1,
        "x": 552.1875,
        "y": 9.625,
        "width": 90.5625,
        "height": 50,
        "note": "Use Records for reaction IDs, EC numbers, enzyme names, UniProt accessions, and host-model names."
      },
      {
        "number": 2,
        "x": 552.1875,
        "y": 99.21875,
        "width": 881.8125,
        "height": 54,
        "note": "Enter a name or identifier, or pick an example. A prefix such as ReactEnzDB: or KEGG: selects the database for an exact reaction ID lookup."
      },
      {
        "number": 3,
        "x": 1286.125,
        "y": 265.8125,
        "width": 147.875,
        "height": 48.5625,
        "note": "Select Search records. Switch to Substrate / product for a molecular structure query."
      }
    ]
  },
  "structure-input": {
    "id": "structure-input",
    "title": "Search by substrate and product",
    "alt": "Current Substrate / product tab with both inputs, the three structure controls, and the search button.",
    "src": "/images/help-search-tools-20261202/structure-input.png",
    "width": 900,
    "height": 462,
    "callouts": [
      {
        "number": 1,
        "x": 101.75,
        "y": 9.625,
        "width": 165.671875,
        "height": 50,
        "note": "Select Substrate / product. Enter one compound per line by name, ChEBI, PubChem, or SMILES. Either side can be used on its own."
      },
      {
        "number": 2,
        "x": 9.1875,
        "y": 182.8125,
        "width": 56.890625,
        "height": 40.140625,
        "note": "Draw opens the molecular editor."
      },
      {
        "number": 3,
        "x": 66.078125,
        "y": 182.8125,
        "width": 133.96875,
        "height": 40.140625,
        "note": "Upload a MOL, SDF, or SMILES file up to 1 MB. For a multi-record file, choose the molecule to use."
      },
      {
        "number": 4,
        "x": 200.046875,
        "y": 182.8125,
        "width": 112.65625,
        "height": 40.140625,
        "note": "Upload a PNG, JPG, or WebP crop of a single molecule, up to 4 MB."
      },
      {
        "number": 5,
        "x": 666.53125,
        "y": 403.953125,
        "width": 224.46875,
        "height": 48.5625,
        "note": "Submit the completed form to find reactions."
      }
    ]
  },
  "structure-editor": {
    "id": "structure-editor",
    "title": "Review an image-recognized structure",
    "alt": "The original ethanol image and the recognized structure in the review dialog.",
    "src": "/images/help-search-tools-20261202/structure-editor.png",
    "width": 1048,
    "height": 672,
    "callouts": [
      {
        "number": 1,
        "x": 47,
        "y": 195.6875,
        "width": 363.1875,
        "height": 229.234375,
        "note": "Compare the original crop with the recognized structure."
      },
      {
        "number": 2,
        "x": 458.1875,
        "y": 202.09375,
        "width": 555,
        "height": 313,
        "note": "Check atom identities, bonds, and stereochemistry. Edit the drawing if needed."
      },
      {
        "number": 3,
        "x": 267.296875,
        "y": 591.6875,
        "width": 197.1875,
        "height": 50,
        "note": "Confirm and use structure fills the input. Select the search or run button afterward."
      }
    ]
  },
  "search-results": {
    "id": "search-results",
    "title": "Open a record or its full list",
    "alt": "Matching records for ReactEnzDB:R12409 with category counts and reaction links.",
    "src": "/images/help-search-tools-20261202/search-results.png",
    "width": 1464,
    "height": 288,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 52.84375,
        "width": 1446,
        "height": 50,
        "note": "Check the counts for reactions, enzymes, and host models. Choose a category to jump to its results."
      },
      {
        "number": 2,
        "x": 30,
        "y": 215.734375,
        "width": 52.1875,
        "height": 23,
        "note": "Open the reaction ID to inspect its equation, participants, and evidence."
      },
      {
        "number": 3,
        "x": 340.890625,
        "y": 169.734375,
        "width": 122.4375,
        "height": 26,
        "note": "Open reaction list continues with this query in the full table."
      }
    ]
  },
  "reaction-record": {
    "id": "reaction-record",
    "title": "Read a reaction detail page",
    "alt": "Reaction R06521 overview with the section navigation and export button.",
    "src": "/images/help-detail-records-20261202/reaction-record.png",
    "width": 1449,
    "height": 607,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 113.59375,
        "width": 206,
        "height": 42.140625,
        "note": "Use the left navigation. The current section turns blue as you scroll."
      },
      {
        "number": 2,
        "x": 256,
        "y": 120.59375,
        "width": 1184,
        "height": 38.390625,
        "note": "Check the reaction ID and displayed equation. Read the direction and structure labels above it."
      },
      {
        "number": 3,
        "x": 1232.828125,
        "y": 33,
        "width": 207.171875,
        "height": 50,
        "note": "Export record (Excel XML) downloads the current record with separate worksheets."
      }
    ]
  },
  "reaction-evidence": {
    "id": "reaction-evidence",
    "title": "Follow reaction-specific evidence",
    "alt": "The ranked reaction–enzyme evidence table showing an enzyme ID, evidence class, and source counts.",
    "src": "/images/help-detail-records-20261202/reaction-evidence.png",
    "width": 1201,
    "height": 191,
    "callouts": [
      {
        "number": 1,
        "x": 133.921875,
        "y": 119.40625,
        "width": 351.203125,
        "height": 62.59375,
        "note": "Read the evidence class with the source records and assay qualifications below the ranked table."
      },
      {
        "number": 2,
        "x": 852.671875,
        "y": 119.40625,
        "width": 339.328125,
        "height": 62.59375,
        "note": "Measurements and citations describe the evidence collected for this specific reaction–enzyme pair."
      },
      {
        "number": 3,
        "x": 26,
        "y": 132.90625,
        "width": 57.796875,
        "height": 23,
        "note": "Open the enzyme ID for the protein record. Use View pair evidence from the candidate table when available."
      }
    ]
  },
  "enzyme-structure": {
    "id": "enzyme-structure",
    "title": "Distinguish structure coverage from confidence",
    "alt": "The Structure section for enzyme E033226 with its PDB coverage and AlphaFold confidence.",
    "src": "/images/help-detail-records-20261202/enzyme-structure.png",
    "width": 1449,
    "height": 627,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 254.15625,
        "width": 206,
        "height": 42.140625,
        "note": "Open Structure from the detail navigation to inspect experimental and predicted structure mappings."
      },
      {
        "number": 2,
        "x": 851,
        "y": 301.765625,
        "width": 279,
        "height": 91.28125,
        "note": "Best PDB coverage describes how much of the sequence is mapped by the PDB structure. Open the PDB entry for the structure and its reported resolution."
      },
      {
        "number": 3,
        "x": 566,
        "y": 301.765625,
        "width": 279,
        "height": 91.28125,
        "note": "AlphaFold pLDDT reports confidence in the predicted structure."
      }
    ]
  },
  "host-model": {
    "id": "host-model",
    "title": "Check the host identity and selected model release",
    "alt": "E. coli K-12 MG1655 host record showing identity fields and the selected model release.",
    "src": "/images/help-tutorials-hd-20261119/host-model.png",
    "width": 1470,
    "height": 401,
    "callouts": [
      {
        "number": 1,
        "x": 12,
        "y": 71.21875,
        "width": 423.59375,
        "height": 33.5,
        "note": "Host identity identifies the model organism or strain; it is distinct from an enzyme’s source organism and source-retained chassis annotations."
      },
      {
        "number": 2,
        "x": 477.59375,
        "y": 43.625,
        "width": 980.40625,
        "height": 219,
        "note": "Check the scientific name, strain, and model context before interpreting a reaction match."
      },
      {
        "number": 3,
        "x": 12,
        "y": 355.21875,
        "width": 423.59375,
        "height": 33.5,
        "note": "Use the selected fixed model release and its published reaction matches. Model membership does not establish experimental production, flux, or yield."
      }
    ]
  },
  "tools-guide": {
    "id": "tools-guide",
    "title": "Choose a tool for the task",
    "alt": "Current five-tool comparison with the Access links and rebalanced columns.",
    "src": "/images/help-tools-20261209/tools-guide.png",
    "width": 1464,
    "height": 691,
    "callouts": [
      {
        "number": 1,
        "x": 455.390625,
        "y": 9.125,
        "width": 236.390625,
        "height": 52.09375,
        "note": "Check whether the tool takes a target structure or a source and target metabolite."
      },
      {
        "number": 2,
        "x": 685.78125,
        "y": 9.125,
        "width": 279.59375,
        "height": 52.09375,
        "note": "Compare the type of result each tool returns."
      },
      {
        "number": 3,
        "x": 1234.5625,
        "y": 281.71875,
        "width": 64.125,
        "height": 38,
        "note": "Choose Open for the tool page. Code and data licenses are under Paper and licenses on that page."
      }
    ]
  },
  "single-step-input": {
    "id": "single-step-input",
    "title": "Submit a target in GSETRetro",
    "alt": "GSETRetro form filled with pyruvate and set to return up to three proposals.",
    "src": "/images/help-tools-20261209/single-step-input.png",
    "width": 1124,
    "height": 435,
    "callouts": [
      {
        "number": 1,
        "x": 33,
        "y": 160.015625,
        "width": 1058,
        "height": 132,
        "note": "Enter the target as SMILES, or use Draw, Upload MOL/SDF, or Upload image to supply the structure."
      },
      {
        "number": 2,
        "x": 179.453125,
        "y": 306.015625,
        "width": 68,
        "height": 54,
        "note": "Maximum proposals limits how many precursor sets are returned."
      },
      {
        "number": 3,
        "x": 948.453125,
        "y": 311.453125,
        "width": 142.546875,
        "height": 48.5625,
        "note": "Select Run GSETRetro. Live predictions may wait in the shared queue."
      }
    ]
  },
  "single-step-result": {
    "id": "single-step-result",
    "title": "Read a GSETRetro proposal",
    "alt": "One ranked proposal with precursor and target diagrams, score, and a Match in ReactEnzDB button.",
    "src": "/images/help-search-tools-20261202/single-step-result.png",
    "width": 1074,
    "height": 353,
    "callouts": [
      {
        "number": 1,
        "x": 69,
        "y": 37.125,
        "width": 980,
        "height": 178.5,
        "note": "Read the proposed precursor-to-target transformation."
      },
      {
        "number": 2,
        "x": 69,
        "y": 252.21875,
        "width": 980,
        "height": 27.59375,
        "note": "Relative model scores compare proposals within this run."
      },
      {
        "number": 3,
        "x": 69,
        "y": 285.8125,
        "width": 173.84375,
        "height": 40.5625,
        "note": "Choose Match in ReactEnzDB to look up reference reactions separately."
      }
    ]
  },
  "reaction-match": {
    "id": "reaction-match",
    "title": "Review reaction, enzyme, and host matches",
    "alt": "A pyruvate reference reaction with associated enzyme comparison and host information.",
    "src": "/images/help-search-tools-20261202/reaction-match.png",
    "width": 1042,
    "height": 1026,
    "callouts": [
      {
        "number": 1,
        "x": 181.234375,
        "y": 9.15625,
        "width": 74.84375,
        "height": 35.59375,
        "note": "Open the reference reaction. Use Match details to check correspondence and direction."
      },
      {
        "number": 2,
        "x": 10,
        "y": 199.734375,
        "width": 1022,
        "height": 50.796875,
        "note": "Compare the linked enzyme candidates and read the supporting evidence for the selected reaction."
      },
      {
        "number": 3,
        "x": 9,
        "y": 711.640625,
        "width": 1024,
        "height": 120.78125,
        "note": "Open a host model to inspect the model association for this reaction."
      }
    ]
  },
  "retrobiocat": {
    "id": "retrobiocat",
    "title": "Limit a RetroBioCat route search",
    "alt": "RetroBioCat route settings and the heading of the ranked results.",
    "src": "/images/help-search-tools-20261202/retrobiocat.png",
    "width": 1414,
    "height": 216,
    "callouts": [
      {
        "number": 1,
        "x": 125.59375,
        "y": 9.84375,
        "width": 61,
        "height": 54,
        "note": "Choose a maximum of one to five steps. Shorter routes may be returned."
      },
      {
        "number": 2,
        "x": 320.3125,
        "y": 9.84375,
        "width": 70,
        "height": 54,
        "note": "Choose how many ranked routes to return and select Plan with RetroBioCat."
      },
      {
        "number": 3,
        "x": 9,
        "y": 176.03125,
        "width": 160.296875,
        "height": 30.296875,
        "note": "Open the results below to inspect the steps and the suggested enzyme classes and end materials."
      }
    ]
  },
  "download-packages": {
    "id": "download-packages",
    "title": "Choose a download package",
    "alt": "Current download page with the complete ZIP, core SQLite database and model-ready dataset.",
    "src": "/images/help-downloads-20261202/download-packages.png",
    "width": 1468,
    "height": 334,
    "callouts": [
      {
        "number": 1,
        "x": 344.1875,
        "y": 240.984375,
        "width": 121.8125,
        "height": 38.5625,
        "note": "Complete download bundle contains the full published release and accompanying documents."
      },
      {
        "number": 2,
        "x": 801.78125,
        "y": 240.984375,
        "width": 158.21875,
        "height": 38.5625,
        "note": "ReactEnzDB SQLite provides the core data for offline queries and joins."
      },
      {
        "number": 3,
        "x": 1305.96875,
        "y": 240.984375,
        "width": 148.03125,
        "height": 38.5625,
        "note": "The model-ready dataset uses its own recorded snapshot. Check the live Downloads page for current file sizes."
      }
    ]
  },
  "browse-filters": {
    "id": "browse-filters",
    "title": "Filter records by a numeric range",
    "alt": "Enzyme list filters showing sequence length from 200 to 500 amino acids, other Min and Max fields, and Apply and Reset.",
    "callouts": [
      {
        "number": 1,
        "x": 12,
        "y": 12.625,
        "width": 348.484375,
        "height": 93.25,
        "note": "Enter a Min, a Max, or both. Here, sequence length is limited to 200–500 amino acids. Leave either field blank for an open-ended range."
      },
      {
        "number": 2,
        "x": 1284.3125,
        "y": 137.46875,
        "width": 67.578125,
        "height": 46,
        "note": "Select Apply to update the table. Reset clears the filters. In the reaction list, Linked enzyme records counts the enzymes linked to each reaction."
      }
    ],
    "src": "/images/help-tutorials-hd-browse-20261119/browse-filters.png",
    "width": 1436,
    "height": 196
  },
  "table-export": {
    "id": "table-export",
    "title": "Export a filtered table or selected records",
    "alt": "Enzyme list in default order with a PDB-linked row selected, column selection, export format, and the export button.",
    "callouts": [
      {
        "number": 1,
        "x": 33,
        "y": 218.34375,
        "width": 22,
        "height": 22,
        "note": "Select rows using their checkboxes. If you leave all rows unchecked, export uses the current filtered table."
      },
      {
        "number": 2,
        "x": 1179.078125,
        "y": 42.625,
        "width": 184.921875,
        "height": 42,
        "note": "Use Select columns to choose the fields included in the table export."
      },
      {
        "number": 3,
        "x": 854,
        "y": 42.625,
        "width": 150,
        "height": 42,
        "note": "Choose TSV (.gz) or Excel XML (.xml) under Export format."
      },
      {
        "number": 4,
        "x": 1006,
        "y": 42.625,
        "width": 171.078125,
        "height": 42,
        "note": "Choose Export. The button states whether selected rows or filtered rows will be exported."
      }
    ],
    "src": "/images/help-tutorials-hd-browse-20261119/table-export.png",
    "width": 1470,
    "height": 324
  },
  "api-quickstart": {
    "id": "api-quickstart",
    "title": "Retrieve data through the REST API",
    "alt": "API documentation with OpenAPI JSON and a curl quick-start request.",
    "src": "/images/help-tutorials-hd-20261119/api-quickstart.png",
    "width": 1470,
    "height": 576,
    "callouts": [
      {
        "number": 1,
        "x": 1119.203125,
        "y": 159.625,
        "width": 146.515625,
        "height": 48,
        "note": "OpenAPI JSON lists machine-readable routes, parameters, and response schemas."
      },
      {
        "number": 2,
        "x": 12,
        "y": 399.125,
        "width": 1446,
        "height": 62,
        "note": "Run the quick-start request in a terminal or use the Python and R examples further down the API page."
      },
      {
        "number": 3,
        "x": 12,
        "y": 330.625,
        "width": 1446,
        "height": 33.5,
        "note": "Read responses as { meta, data }. Use page and pageSize for pagination, with a maximum of 100 rows per page. For bulk data, use Downloads."
      }
    ]
  },
  "metquest-result": {
    "id": "metquest-result",
    "title": "Search a MetQuest model pathway",
    "alt": "MetQuest metabolite and compartment inputs above the two-reaction example and its JSON link.",
    "src": "/images/help-search-tools-20261202/metquest-result.png",
    "width": 1464,
    "height": 541,
    "callouts": [
      {
        "number": 1,
        "x": 30,
        "y": 130.125,
        "width": 1404,
        "height": 85.25,
        "note": "Enter the source and target metabolite IDs or names with compartments, then set the maximum number of reactions."
      },
      {
        "number": 2,
        "x": 30,
        "y": 398.265625,
        "width": 1404,
        "height": 30.296875,
        "note": "The default example returns a two-reaction candidate pathway. The results list each model reaction and its direction."
      },
      {
        "number": 3,
        "x": 30,
        "y": 482.0625,
        "width": 193.984375,
        "height": 26,
        "note": "Open the JSON link to retrieve the same search results programmatically."
      }
    ]
  },
  "structure-results": {
    "id": "structure-results",
    "title": "Review structure matches and linked enzymes",
    "alt": "Complete and partial-match controls above a selected reaction and its linked enzyme results.",
    "src": "/images/help-search-tools-20261202/structure-results.png",
    "width": 1464,
    "height": 482,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 9.984375,
        "width": 1446,
        "height": 50,
        "note": "Complete matches cover every submitted compound. Use Partial or similar candidates to explore related reactions separately."
      },
      {
        "number": 2,
        "x": 38,
        "y": 417.4375,
        "width": 136.109375,
        "height": 42,
        "note": "The first complete match is selected automatically. Select Show enzymes on another reaction to switch the enzyme list."
      },
      {
        "number": 3,
        "x": 758,
        "y": 290.0625,
        "width": 61.78125,
        "height": 25,
        "note": "Open an enzyme ID to review its record. Check the matched direction and any additional participants in the reaction."
      }
    ]
  },
  "readretro-result": {
    "id": "readretro-result",
    "title": "Read a READRetro result",
    "alt": "READRetro result heading and the first ranked single-step precursor proposal.",
    "src": "/images/help-search-tools-20261202/readretro-result.png",
    "width": 1075,
    "height": 455,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 9.640625,
        "width": 264.71875,
        "height": 30.296875,
        "note": "On READRetro, fill the target and select Run READRetro to get ranked single-step precursor proposals."
      },
      {
        "number": 2,
        "x": 70,
        "y": 387.8125,
        "width": 173.84375,
        "height": 40.5625,
        "note": "Use Match in ReactEnzDB to look up reference records for an individual proposal."
      }
    ]
  },
  "biog2g-lookup": {
    "id": "biog2g-lookup",
    "title": "Look up precursors in BioG2G",
    "alt": "BioG2G supported-target control, lactic acid input, Find precursors button, and result heading.",
    "src": "/images/help-search-tools-20261202/biog2g-lookup.png",
    "width": 1124,
    "height": 555,
    "callouts": [
      {
        "number": 1,
        "x": 33,
        "y": 89.71875,
        "width": 1058,
        "height": 30,
        "note": "Open Supported target molecules to see the covered structures. This example uses lactic acid."
      },
      {
        "number": 2,
        "x": 945.953125,
        "y": 354.890625,
        "width": 145.046875,
        "height": 48.5625,
        "note": "Select Find precursors to look up proposals calculated in advance for the supported target."
      },
      {
        "number": 3,
        "x": 33,
        "y": 515.640625,
        "width": 235.484375,
        "height": 30.296875,
        "note": "Results follow the recorded model order. Equivalent encodings and common acid/base forms are accepted when supported."
      }
    ]
  },
  "reaction-candidates": {
    "id": "reaction-candidates",
    "title": "Browse the enzyme candidate comparison",
    "alt": "The ten-per-page reaction candidate table with pagination and the full enzyme list link.",
    "src": "/images/help-detail-records-20261202/reaction-candidates.png",
    "width": 1202,
    "height": 303,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 81.359375,
        "width": 1184,
        "height": 26.140625,
        "note": "Use Previous or Next to browse up to ten candidates per page in this comparison."
      },
      {
        "number": 2,
        "x": 153.265625,
        "y": 46.21875,
        "width": 132,
        "height": 23,
        "note": "Open the full enzyme list to see all enzymes associated with this reaction."
      },
      {
        "number": 3,
        "x": 10,
        "y": 118.5,
        "width": 1182,
        "height": 61.5,
        "note": "Compare annotation, kinetic records, experimental conditions, structure evidence, and sequence length across candidates."
      }
    ]
  },
  "reaction-kinetics": {
    "id": "reaction-kinetics",
    "title": "Read reaction-linked kinetics",
    "alt": "The compact reaction kinetics table with the first measurement, linked enzyme, PMID, and Record details.",
    "src": "/images/help-detail-records-20261202/reaction-kinetics.png",
    "width": 1202,
    "height": 223,
    "callouts": [
      {
        "number": 1,
        "x": 186.390625,
        "y": 114.15625,
        "width": 205.90625,
        "height": 52.59375,
        "note": "Read the reported value and unit together with the subject and experimental conditions."
      },
      {
        "number": 2,
        "x": 737.328125,
        "y": 123.65625,
        "width": 57.796875,
        "height": 23,
        "note": "Open the enzyme ID to see the record linked to this measurement."
      },
      {
        "number": 3,
        "x": 1075.84375,
        "y": 126.65625,
        "width": 106.15625,
        "height": 27.59375,
        "note": "Record details expands the assignment, source annotations, and external checks when available. The PMID link opens the cited paper."
      }
    ]
  },
  "reaction-field-evidence": {
    "id": "reaction-field-evidence",
    "title": "Open field-level evidence on a reaction",
    "alt": "The normally collapsed Field-level evidence row opened to show four columns and one record’s external check.",
    "src": "/images/help-detail-records-20261202/reaction-field-evidence.png",
    "width": 1202,
    "height": 529,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 9.234375,
        "width": 1184,
        "height": 51.59375,
        "note": "Field-level evidence is collapsed by default. Expand it to see attributes, values, linked enzymes, and PMID evidence."
      },
      {
        "number": 2,
        "x": 796.140625,
        "y": 286.703125,
        "width": 127.703125,
        "height": 35.59375,
        "note": "Open a PMID to trace an individual value or annotation to its cited paper."
      },
      {
        "number": 3,
        "x": 796.140625,
        "y": 320.296875,
        "width": 385.859375,
        "height": 27.59375,
        "note": "Select External details on a row to see additional source records or external checks when available."
      }
    ]
  },
  "enzyme-associated-reactions": {
    "id": "enzyme-associated-reactions",
    "title": "Find an enzyme’s associated reactions",
    "alt": "The enzyme’s reaction search and four-column associated reactions table.",
    "src": "/images/help-detail-records-20261202/enzyme-associated-reactions.png",
    "width": 1202,
    "height": 314,
    "callouts": [
      {
        "number": 1,
        "x": 9,
        "y": 37.484375,
        "width": 1035.03125,
        "height": 54,
        "note": "Filter associated reactions by reaction ID, part of the equation, or EC number."
      },
      {
        "number": 2,
        "x": 20,
        "y": 184.125,
        "width": 51.875,
        "height": 23,
        "note": "Open a reaction ID to read the full record. Enzymes and Kinetics are counts for that reaction."
      },
      {
        "number": 3,
        "x": 219.90625,
        "y": 206.625,
        "width": 656.328125,
        "height": 27.59375,
        "note": "Record details shows the internal identifier, direction, EC, and dataset level. Use Next or Previous when more pages are available."
      }
    ]
  },
  "enzyme-kinetics": {
    "id": "enzyme-kinetics",
    "title": "Read kinetic parameters on an enzyme record",
    "alt": "Four-column kinetics table with ATP conditions and the first row’s enzyme-level assignment expanded.",
    "src": "/images/help-detail-records-20261202/enzyme-kinetics.png",
    "width": 1202,
    "height": 512,
    "callouts": [
      {
        "number": 1,
        "x": 386.3125,
        "y": 170.375,
        "width": 429.359375,
        "height": 218.15625,
        "note": "Read the substrate and experimental conditions beside the parameter and value."
      },
      {
        "number": 2,
        "x": 819.671875,
        "y": 178.875,
        "width": 127.703125,
        "height": 35.59375,
        "note": "Use the PMID link to inspect the cited paper."
      },
      {
        "number": 3,
        "x": 1075.84375,
        "y": 212.46875,
        "width": 106.15625,
        "height": 27.59375,
        "note": "Record details shows reaction assignment and source annotations. This example is an enzyme-level measurement with no explicit reaction assignment."
      }
    ]
  }
};
