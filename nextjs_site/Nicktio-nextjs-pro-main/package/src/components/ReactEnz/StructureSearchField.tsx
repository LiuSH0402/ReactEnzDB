"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { chemicalFileError, chemicalFileRecords, looksLikeSingleSmiles, type ChemicalRecord } from "@/lib/chemicalFileInput";
import { loadJsme, type JsmeEditor } from "@/lib/jsmeLoader";

const inputClass = "w-full rounded-xl border border-border bg-hero-bg px-4 py-3 text-sm text-dark outline-none transition focus:border-primary dark:border-dark_border dark:bg-dark_b dark:text-white";
const labelClass = "text-xs font-black uppercase tracking-[0.16em] text-dark/60 dark:text-white/55";
const ghostButtonClass = "min-h-11 rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-black text-midnight_text transition hover:border-primary hover:text-primary dark:border-dark_border dark:bg-darkmode dark:text-white";
const entryButtonClass = "shrink-0 whitespace-nowrap rounded-lg border border-border bg-white px-2 py-1.5 font-black text-midnight_text transition hover:border-primary hover:text-primary dark:border-dark_border dark:bg-darkmode dark:text-white";
const entryButtonStyle = { fontSize: "clamp(11px, 3.1cqw, 13px)", paddingInline: "clamp(4px, 1.8cqw, 8px)" };

export function StructureSearchField({
  name,
  label,
  defaultValue = "",
  value,
  onChange,
  placeholder,
  replaceOnApply = false,
  maxLength,
  rows = 6,
  compact = false,
  allowImageRecognition = false,
}: {
  name?: string;
  label: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder: string;
  replaceOnApply?: boolean;
  maxLength?: number;
  rows?: number;
  compact?: boolean;
  allowImageRecognition?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const imageFileRef = useRef<HTMLInputElement>(null);
  const selectedImage = useRef<File | null>(null);
  const recognitionRequest = useRef<AbortController | null>(null);
  const importVersion = useRef(0);
  const [records, setRecords] = useState<ChemicalRecord[]>([]);
  const [recordIndex, setRecordIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [pendingInput, setPendingInput] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  useEffect(() => () => recognitionRequest.current?.abort(), []);
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl); }, [imageUrl]);
  const currentText = () => (value ?? textareaRef.current?.value ?? "").trim();

  function writeValue(next: string) {
    if (onChange) onChange(next);
    else if (textareaRef.current) textareaRef.current.value = next;
  }

  function closeSketcher() {
    importVersion.current++;
    setRecords([]); setRecordIndex(0);
    recognitionRequest.current?.abort();
    recognitionRequest.current = null;
    selectedImage.current = null;
    setOpen(false); setRecognizing(false); setImageUrl(null); setRecognitionError(null);
  }

  async function recognizeImage(file: File) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage("Choose a PNG, JPG or WebP image containing one molecule."); return;
    }
    if (file.size > 4 * 1024 * 1024 || !file.size) {
      setMessage("Choose a non-empty image of 4 MB or less."); return;
    }
    importVersion.current++; setRecords([]); setRecordIndex(0);
    recognitionRequest.current?.abort();
    const controller = new AbortController();
    recognitionRequest.current = controller;
    selectedImage.current = file;
    setImageUrl(URL.createObjectURL(file)); setPendingInput(""); setRecognitionError(null);
    setRecognizing(true); setMessage(null); setOpen(true);
    const timer = setTimeout(() => controller.abort(), 185_000);
    try {
      const response = await fetch("/api/structure/recognize", {
        method: "POST", headers: { "Content-Type": file.type }, body: file, signal: controller.signal,
      });
      const payload = await response.json() as { smiles?: string; molblock?: string; error?: string };
      if (recognitionRequest.current !== controller) return;
      if (!response.ok || !payload.smiles || !payload.molblock) throw new Error(payload.error || "No usable structure was recognized. Try another crop or draw it manually.");
      setPendingInput(payload.molblock);
    } catch (error) {
      if (recognitionRequest.current !== controller) return;
      setRecognitionError(controller.signal.aborted ? "Recognition took too long. Try again or draw the molecule manually." : error instanceof Error ? error.message : "Recognition failed. Try another image or draw the molecule manually.");
    } finally {
      clearTimeout(timer);
      if (recognitionRequest.current === controller) { setRecognizing(false); recognitionRequest.current = null; }
    }
  }

  return (
    <div className={compact ? "block min-w-0" : "flex h-full min-h-0 min-w-0 flex-col"} style={{ containerType: "inline-size" }}>
      <label htmlFor={inputId} className={`${labelClass} mb-1.5 block whitespace-nowrap`}>{label}</label>
      <span className="mb-2 flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto">
        <button
          className={entryButtonClass}
          style={entryButtonStyle}
          type="button"
          title="Draw a molecular structure"
          onClick={() => {
            importVersion.current++; setRecords([]); setRecordIndex(0);
            setMessage(null);
            setImageUrl(null); setRecognitionError(null);
            setPendingInput(looksLikeSingleSmiles(currentText()) ? currentText() : "");
            setOpen(true);
          }}
        >
          Draw
        </button>
        <button className={entryButtonClass} style={entryButtonStyle} type="button" title="Upload a chemical structure file (MOL/SDF)" onClick={() => fileRef.current?.click()}>
          Upload MOL/SDF
        </button>
        {allowImageRecognition ? <button className={entryButtonClass} style={entryButtonStyle} type="button" title="Upload a molecule image (PNG/JPG/WebP)" onClick={() => imageFileRef.current?.click()}>
          Upload image
        </button> : null}
      </span>
      <textarea
        id={inputId}
        ref={textareaRef}
        className={`${inputClass} ${compact ? "min-h-28" : "min-h-40 flex-1"} resize-y font-mono`}
        defaultValue={value === undefined ? defaultValue : undefined}
        maxLength={maxLength}
        name={name}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        placeholder={placeholder}
        rows={rows}
        spellCheck={false}
        value={value}
      />
      <input
        ref={fileRef}
        accept=".mol,.sdf,.sd,.rxn,.smi,.smiles,.jme,.txt,chemical/x-mdl-molfile"
        className="hidden"
        type="file"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const rejected = chemicalFileError(file);
          if (rejected) {
            setMessage(rejected);
            return;
          }
          const version = ++importVersion.current;
          try {
            const imported = chemicalFileRecords(file.name, await file.text());
            if (version !== importVersion.current) return;
            recognitionRequest.current?.abort(); recognitionRequest.current = null;
            setRecognizing(false); setImageUrl(null); setRecognitionError(null);
            setMessage(null); setRecords(imported); setRecordIndex(0);
            setPendingInput(imported[0].input); setOpen(true);
          } catch (error) {
            if (version === importVersion.current) setMessage(error instanceof Error ? error.message : "The structure file could not be read. Please try again.");
          }
        }}
      />
      {allowImageRecognition ? <input ref={imageFileRef} type="file" className="hidden" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={(event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (file) void recognizeImage(file);
      }} /> : null}
      {message ? <p className="mt-2 text-xs leading-5 text-red-600 dark:text-red-400">{message}</p> : null}
      {open ? (
        <MoleculeSketcher
          initialInput={pendingInput ?? ""}
          title={label}
          records={records}
          recordIndex={recordIndex}
          onRecordChange={index => { setRecordIndex(index); setPendingInput(records[index].input); }}
          maxSmilesLength={maxLength}
          onCancel={closeSketcher}
          referenceImage={imageUrl}
          recognitionPending={recognizing}
          recognitionError={recognitionError}
          onRetryImage={() => { if (selectedImage.current) void recognizeImage(selectedImage.current); }}
          onChooseImage={() => imageFileRef.current?.click()}
          onApply={(smiles) => {
            const current = currentText();
            writeValue(replaceOnApply || !current || current === smiles ? smiles : `${current}\n${smiles}`);
            closeSketcher();
            setMessage(null);
          }}
        />
      ) : null}
    </div>
  );
}

function MoleculeSketcher({
  initialInput,
  title,
  onApply,
  onCancel,
  referenceImage,
  recognitionPending = false,
  recognitionError,
  onRetryImage,
  onChooseImage,
  records,
  recordIndex,
  onRecordChange,
  maxSmilesLength,
}: {
  initialInput: string;
  title: string;
  onApply: (smiles: string) => void;
  onCancel: () => void;
  referenceImage?: string | null;
  recognitionPending?: boolean;
  recognitionError?: string | null;
  onRetryImage: () => void;
  onChooseImage?: () => void;
  records: ChemicalRecord[];
  recordIndex: number;
  onRecordChange: (index: number) => void;
  maxSmilesLength?: number;
}) {
  const hostId = `jsme${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const editorRef = useRef<JsmeEditor | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  const [status, setStatus] = useState("Loading the structure editor…");
  const [waitSeconds, setWaitSeconds] = useState(0);

  useEffect(() => {
    setWaitSeconds(0);
    if (!recognitionPending) return;
    const started = Date.now();
    const timer = window.setInterval(() => setWaitSeconds(Math.floor((Date.now() - started) / 1_000)), 1_000);
    return () => window.clearInterval(timer);
  }, [recognitionPending]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  useEffect(() => {
    setEditorReady(false);
    if (recognitionPending) { setStatus("Waiting for image recognition. First use after inactivity may take 1–2 minutes. You can cancel at any time."); return; }
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    setStatus("Loading the structure editor…");
    const host = document.getElementById(hostId);
    if (host) host.replaceChildren();
    loadJsme()
      .then(() => {
        if (cancelled || !window.JSApplet?.JSME) return;
        const editor = new window.JSApplet.JSME(hostId, "100%", `${host?.clientHeight || 380}px`, {
          options: "newlook,useopenchemlib,paste,star",
        });
        editorRef.current = editor;
        if (host && typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(() => editor.setSize("100%", `${host.clientHeight}px`, false));
          observer.observe(host);
        }
        setEditorReady(true);
        if (initialInput) {
          try {
            editor.readGenericMolecularInput(initialInput);
          } catch {
            setStatus("The file opened, but JSME could not parse it. Draw the structure instead.");
            return;
          }
        }
        setStatus("");
      })
      .catch(() => {
        if (!cancelled) setStatus("The structure editor failed to load. Paste SMILES or try again.");
      });
    return () => {
      cancelled = true;
      observer?.disconnect();
      editorRef.current = null;
    };
  }, [hostId, initialInput, recognitionPending]);

  return createPortal(
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/40 p-4" onClick={onCancel} role="presentation">
      <div
        className={`flex max-h-[95dvh] w-full flex-col ${referenceImage ? "max-w-5xl" : "max-w-3xl"} overflow-hidden rounded-[24px] border border-border bg-white p-5 shadow-xl dark:border-dark_border dark:bg-darkmode`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${referenceImage ? "Review" : "Draw"} ${title}`}
      >
        <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-dark/60 dark:text-white/55">{referenceImage ? "Review recognized structure" : "Draw or upload a structure"}</p>
            <h3 className="mt-1 text-lg font-black text-midnight_text dark:text-white">{title}</h3>
          </div>
          <button className={ghostButtonClass} type="button" onClick={onCancel}>Close</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-1">
        <p className="mb-3 text-xs leading-5 text-muted">
          {referenceImage ? "Compare the suggestion with your image. Check atoms, bonds and stereochemistry, and correct the drawing before using it. One molecule per image; whole reaction schemes are not supported." : "Draw the molecule, or upload a MOL/SDF file. Use this structure writes SMILES into the input."}
        </p>
        {records.length > 1 ? <label className="mb-4 block text-sm font-bold">Molecule record ({recordIndex + 1} of {records.length})
          <select aria-label="Molecule record" className="mt-2 block min-h-11 w-full rounded-lg border border-border bg-white p-2 text-base dark:bg-dark_b" value={recordIndex} onChange={event => onRecordChange(Number(event.target.value))}>
            {records.map((record, index) => <option value={index} key={index}>{record.label}</option>)}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">Review one record at a time. Only the selected record is added when you confirm.</span>
        </label> : null}
        <div className={referenceImage ? "grid gap-4 md:grid-cols-[.8fr_1.2fr]" : ""}>
          {referenceImage ? <figure className="min-w-0 rounded-xl border border-border bg-white p-3 dark:border-dark_border">
            <figcaption className="mb-2 text-xs font-bold text-muted">Your image</figcaption>
            <img src={referenceImage} alt="Uploaded molecule for comparison" className="h-40 max-h-[350px] w-full object-contain sm:h-auto" />
          </figure> : null}
          <div className="min-w-0"><div id={hostId} className={`${recognitionPending ? "h-24" : "h-[300px] sm:h-[380px]"} overflow-hidden rounded-xl bg-white`} /></div>
        </div>
        {status ? <p className="mt-3 text-xs leading-5 text-muted" role="status">
          {status}{recognitionPending && waitSeconds > 0 ? <span aria-hidden="true"> {waitSeconds}s elapsed.</span> : null}
        </p> : null}
        {recognitionError ? <p className="mt-3 text-xs leading-5 text-red-600" role="alert">{recognitionError}</p> : null}
        </div>
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-[11px] leading-5 text-muted">
            Editor: JSME (BSD). Bienfait and Ertl, J. Cheminformatics 2013.
            {referenceImage ? <> Recognition: <a href="https://decimer.ai" target="_blank" rel="noopener noreferrer" className="underline">DECIMER</a>. Images are not retained after processing.</> : null}
          </p>
          <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
            {referenceImage && recognitionError ? <button className={ghostButtonClass} type="button" onClick={onRetryImage}>Retry recognition</button> : null}
            {referenceImage ? <button className={ghostButtonClass} type="button" onClick={onChooseImage}>Choose another image</button> : null}
            <button className={ghostButtonClass} type="button" onClick={onCancel}>Cancel</button>
            <button
              className="min-h-11 rounded-lg bg-primary px-4 py-1.5 text-xs font-black text-white transition hover:bg-primary/90 disabled:opacity-50"
              disabled={recognitionPending || !editorReady}
              type="button"
              onClick={() => {
                const smiles = editorRef.current?.smiles()?.trim() ?? "";
                if (!smiles) {
                  setStatus("Draw a structure first.");
                  return;
                }
                if (maxSmilesLength && smiles.length > maxSmilesLength) { setStatus(`This input supports at most ${maxSmilesLength} SMILES characters. Choose a smaller structure.`); return; }
                onApply(smiles);
              }}
            >
              {referenceImage ? "Confirm and use structure" : "Use this structure"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
