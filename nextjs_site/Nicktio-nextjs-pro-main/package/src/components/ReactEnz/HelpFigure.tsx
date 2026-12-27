"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import styles from "./HelpFigure.module.css";

export type HelpFigureData = {
  id: string;
  title: string;
  alt: string;
  src: string;
  width: number;
  height: number;
  callouts: Array<{ number: number; x: number; y: number; width: number; height: number; note: string }>;
};

export function HelpSectionLink({ id, children }: { id: string; children: ReactNode }) {
  return <a href={`#${id}`} onClick={() => {
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) target.open = true;
  }}>{children}</a>;
}

function Screenshot({ figure, fullSize = false }: { figure: HelpFigureData; fullSize?: boolean }) {
  return <span className={styles.canvas} data-figure={figure.id} style={fullSize ? { width: figure.width } : undefined}>
    {/* These are unmodified screenshots; the numbered boxes are responsive UI overlays. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={figure.src} alt={figure.alt} width={figure.width} height={figure.height} loading={fullSize ? "eager" : "lazy"} decoding="async" />
    {figure.callouts.map(box => <span key={box.number} aria-hidden="true" className={styles.callout} style={{ left: `${box.x / figure.width * 100}%`, top: `${box.y / figure.height * 100}%`, width: `${box.width / figure.width * 100}%`, height: `${box.height / figure.height * 100}%` }}><span>{box.number}</span></span>)}
  </span>;
}

function Notes({ figure }: { figure: HelpFigureData }) {
  return <ol className={styles.notes}>{figure.callouts.map(box => <li key={box.number}><span className={styles.noteNumber} aria-hidden="true">{box.number}</span><span>{box.note}</span></li>)}</ol>;
}

export default function HelpFigure({ figure }: { figure: HelpFigureData }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomBody = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      const body = zoomBody.current;
      if (body && body.clientWidth < figure.width * 0.75) {
        const left = Math.min(...figure.callouts.map(box => box.x));
        const right = Math.max(...figure.callouts.map(box => box.x + box.width));
        const top = Math.min(...figure.callouts.map(box => box.y));
        body.scrollTo({ left: Math.max(0, (left + right - body.clientWidth) / 2), top: Math.max(0, top - 40) });
      }
    }
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open, figure]);

  return <figure className={styles.figure} style={{ maxWidth: Math.min(1120, figure.width) }}>
    <figcaption><h3>{figure.title}</h3></figcaption>
    <button type="button" className={styles.preview} aria-label={`Enlarge screenshot: ${figure.title}`} onClick={() => setOpen(true)}>
      <Screenshot figure={figure} />
      <span className={styles.zoomHint}>View full size ↗</span>
    </button>
    <Notes figure={figure} />
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div className={styles.dialogHeader}><div><p id={titleId}>{figure.title}</p><p className={styles.dialogHint}>Scroll to inspect the image and numbered notes.</p></div><button type="button" autoFocus onClick={() => setOpen(false)}>Close</button></div>
      {open ? <div ref={zoomBody} className={styles.zoomBody}><Screenshot figure={figure} fullSize /><Notes figure={figure} /></div> : null}
    </dialog>
  </figure>;
}
