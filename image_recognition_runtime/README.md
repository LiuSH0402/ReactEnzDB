# ReactEnzDB image recognition runtime

Optional Search and Tools assistance: PNG, JPEG or WebP → proposed molecule → editable JSME
review → explicit confirmation → existing structure input. Predictions never
modify scientific records or downloads. The API is private to the web service;
only the web route `/api/structure/recognize` is public.

The runtime uses the DECIMER 2.8.1 printed-structure model with TensorFlow CPU
2.15.1. See `NOTICE.md` for attribution and the verified model archive checksum.
The model cache must contain `/models/README.md` (PyStow checks for this file)
and `/models/DECIMER-V2/DECIMER_model/`. Mount the complete cache read-only.
Verified installation and deployment scripts are in the workspace directory
`_image_search_20261105`; installed dependency versions are recorded there in
`runtime-packages.lock.txt`.

Run one Uvicorn worker, on the private Docker network only, with read-only root,
writable `/tmp` tmpfs, 2 CPU cores, and a 2500 MiB memory cap. Inference is handled
by one private subprocess; an admission lock rejects overlapping requests. The
web route also joins ReactEnzDB's existing model queue. The subprocess is killed
after 120 seconds of inactivity, on prediction timeout or cancellation.

Input limits: 4 MiB, 32–4096 pixels per side, 12 million pixels, one molecule.
Images are decoded and flattened onto white, sanitized to a temporary PNG, and
deleted in a `finally` scope. No upload names or images are logged. Blank/corrupt
images, wildcard structures and disconnected predictions are rejected. SMILES
are parsed by RDKit, with 1–200 atoms, and returned with a 2D MOL block and
`needs_review: true`. Syntactic validity does not establish image fidelity;
users must compare and correct atoms, bonds and stereochemistry. Whole reaction
schemes, hand-drawn images, PDFs and SVGs are outside this first release.

`GET /health` checks local model availability without loading TensorFlow.
`POST /recognize` accepts raw image bytes and returns JSON; it is not a public
endpoint. Run validation with `python -m unittest test_app` inside the image.

Observed on the deployment's CPU: six generated test structures (ethanol,
acetate, glycine, aspirin, caffeine, chiral lactate) matched expected canonical
SMILES. First cold request took 65.740 s; warm requests took approximately 2–5 s.
The startup budget is 90 s and prediction budget is 60 s; the web API allows
180 s in total. The user sees a 1–2 minute cold-start notice and can cancel.
This small smoke test is not a general accuracy estimate. Memory after warm
recognition was approximately 2.4 GiB, and approximately 119 MiB after idle release.
