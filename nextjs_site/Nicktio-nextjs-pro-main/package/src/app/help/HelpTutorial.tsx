"use client";

import type { ReactNode, ToggleEvent } from "react";
import styles from "./help.module.css";

function keepOpeningInView(event: ToggleEvent<HTMLDetailsElement>) {
  const tutorial = event.currentTarget;
  if (event.target !== tutorial || !tutorial.open) return;

  const summary = tutorial.querySelector(":scope > summary");
  if (!summary) return;

  const { top, bottom } = summary.getBoundingClientRect();
  const topInset = Number.parseFloat(getComputedStyle(tutorial).scrollMarginTop);
  // A preceding section may have collapsed above the old scroll position.
  const roomForIntro = 96;
  if (top < topInset || bottom + roomForIntro > window.innerHeight) {
    tutorial.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

type Props = {
  id: string;
  number: number;
  title: string;
  description: string;
  children: ReactNode;
};

export default function HelpTutorial({ id, number, title, description, children }: Props) {
  return <details id={id} name="help-tutorials" className={styles.tutorial} onToggle={keepOpeningInView}>
    <summary className={styles.summary}>
      <span className={styles.number} aria-hidden="true">{number.toString().padStart(2, "0")}</span>
      <div><h2>{title}</h2><p>{description}</p></div>
      <svg className={styles.chevron} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 9 6 6 6-6" /></svg>
    </summary>
    <div className={styles.body}>{children}</div>
  </details>;
}
