"use client";

import { useEffect, useState } from "react";
import { ParentBackLink } from "@/components/ReactEnz/ParentBackLink";

export default function DetailJumpNav({
  backHref,
  backLabel,
  label,
  sections,
}: {
  backHref: string;
  backLabel: string;
  label: string;
  sections: Array<{ id: string; label: string }>;
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id);

  useEffect(() => {
    const targets = sections.flatMap(({ id }) => {
      const target = document.getElementById(id);
      return target ? [target] : [];
    });
    if (!targets.length) return;

    const header = document.querySelector(".reactenz-site-header");
    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
      const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const readingLine = atBottom ? window.innerHeight : headerBottom + 52;
      let current = targets[0];
      let currentTop = -Infinity;

      for (const target of targets) {
        const top = target.getBoundingClientRect().top;
        if (top <= readingLine && top >= currentTop) {
          current = target;
          currentTop = top;
        }
      }

      setActiveId(current.id);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    schedule();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      resize.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [sections]);

  return (
    <aside className="h-fit self-start border-border text-sm dark:border-dark_border lg:sticky lg:top-[88px] lg:z-30">
      <ParentBackLink href={backHref} label={backLabel} />
      <div className="mb-4 hidden text-xs font-semibold uppercase tracking-[0.16em] text-muted lg:block">{label}</div>
      <details className="lg:hidden">
        <summary className="cursor-pointer list-none rounded-xl border border-border bg-white px-4 py-3 font-black text-midnight_text dark:border-dark_border dark:bg-darkmode dark:text-white">
          Jump to section
        </summary>
        <nav aria-label="On this page" className="mt-3 grid grid-cols-2 gap-1">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`} aria-current={activeId === section.id ? "location" : undefined} className="rounded-lg px-3 py-2 font-semibold text-muted transition hover:bg-primary/5 hover:text-primary">
              {section.label}
            </a>
          ))}
        </nav>
      </details>
      <nav aria-label="On this page" className="hidden space-y-1 lg:block">
        {sections.map((section) => (
          <a key={section.id} href={`#${section.id}`} aria-current={activeId === section.id ? "location" : undefined} className="block border-l-2 border-transparent px-3 py-2 font-semibold text-muted transition hover:border-primary hover:text-primary">
            {section.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
