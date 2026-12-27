"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import styles from "./MoleculeDiagram.module.css";

const drawings = new Map<string, Promise<string>>();
let active = 0;
const waiting: Array<() => void> = [];
async function fetchDrawing(smiles: string) {
  await new Promise<void>((resolve) => {
    const start = () => { active++; resolve(); };
    if (active < 4) start(); else waiting.push(start);
  });
  try {
    const response = await fetch("/api/structure/depict", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ smiles }), signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("Diagram unavailable");
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await response.text())}`;
  } finally { active--; waiting.shift()?.(); }
}

function loadDiagram(smiles: string) {
  let drawing = drawings.get(smiles);
  if (!drawing) {
    drawing = fetchDrawing(smiles).catch((error) => { drawings.delete(smiles); throw error; });
    if (drawings.size >= 128) drawings.delete(drawings.keys().next().value!);
    drawings.set(smiles, drawing);
  }
  return drawing;
}

export function MoleculeDiagram({ smiles, name }: { smiles: string; name?: string }) {
  const element = useRef<HTMLElement>(null);
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setImage(""); setFailed(false);
    const load = () => void loadDiagram(smiles).then((url) => { if (!cancelled) setImage(url); }).catch(() => { if (!cancelled) setFailed(true); });
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); load(); }
    }, { rootMargin: "200px" });
    if (element.current) observer.observe(element.current);
    return () => { cancelled = true; observer.disconnect(); };
  }, [smiles]);
  return <figure className={styles.molecule} ref={element}>
    <div className={styles.image}>
      {/* Dynamic chemistry SVGs are generated locally; Next image optimization is unnecessary. */}
      {image ? <img alt={name ? `Molecular structure of ${name}` : `Molecular structure: ${smiles}`} height={180} src={image} width={320} />
        : <span role="status">{failed ? "Diagram unavailable — see SMILES below" : "Drawing structure…"}</span>}
    </div>
    {name ? <figcaption className={styles.caption}>{name}</figcaption> : null}
  </figure>;
}

export function MoleculeGallery({ smiles }: { smiles: string[] }) {
  return <div className={styles.gallery}>{smiles.filter(Boolean).map((value, index) => <Fragment key={`${index}-${value}`}>
    {index ? <span aria-label="plus" className={styles.plus}>+</span> : null}<MoleculeDiagram smiles={value} />
  </Fragment>)}</div>;
}

export function SmilesDetails({ children }: { children: string }) {
  return <details className={styles.details}><summary>SMILES</summary><code className={styles.code}>{children}</code></details>;
}

export function ReactionDiagram({ substrates, product }: { substrates: string[]; product: string }) {
  return <div className={styles.reaction}>
    <div aria-label="Proposed substrate to product transformation" className={styles.scheme}>
      <div className={styles.side}><div className={styles.label}>Substrate{substrates.length > 1 ? "s" : ""}</div><MoleculeGallery smiles={substrates} /></div>
      <span aria-label="to product" className={styles.arrow}><span className={styles.right}>→</span><span className={styles.down}>↓</span></span>
      <div className={styles.side}><div className={styles.label}>Product</div>{product ? <MoleculeGallery smiles={[product]} /> : <p>Structure not provided</p>}</div>
    </div>
    <SmilesDetails>{`${substrates.join(" + ")} → ${product}`}</SmilesDetails>
  </div>;
}

export function EndMaterialDiagrams({ smiles }: { smiles: string[] }) {
  return <details className={styles.materials}><summary>Starting materials ({smiles.length})</summary><MoleculeGallery smiles={smiles} /><SmilesDetails>{smiles.join(" + ")}</SmilesDetails></details>;
}

export function CompoundPathDiagrams({ compounds }: { compounds: Array<{ name: string; smiles?: string }> }) {
  return <div className={styles.materials}>
    <div className={styles.gallery}>{compounds.map((compound, index) => <Fragment key={index}>
      {index ? <span aria-label="next compound" className={styles.arrow}>→</span> : null}
      {compound.smiles ? <MoleculeDiagram smiles={compound.smiles} name={compound.name} /> : <span>{compound.name}</span>}
    </Fragment>)}</div>
    <SmilesDetails>{compounds.map((compound) => compound.smiles || `${compound.name}: structure not provided`).join(" → ")}</SmilesDetails>
  </div>;
}
