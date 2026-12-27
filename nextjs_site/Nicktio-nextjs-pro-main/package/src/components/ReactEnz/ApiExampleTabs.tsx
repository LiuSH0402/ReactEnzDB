"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

type Example = { id: string; label: string; code: string };

export default function ApiExampleTabs({ examples }: { examples: Example[] }) {
  const prefix = useId();
  const [active, setActive] = useState(examples[0]?.id ?? "");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % examples.length;
    else if (event.key === "ArrowLeft") next = (index + examples.length - 1) % examples.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = examples.length - 1;
    else return;
    event.preventDefault();
    setActive(examples[next].id);
    buttons.current[next]?.focus();
  }
  return <div className="overflow-hidden rounded-xl bg-[#0b1526]">
    <div role="tablist" aria-label="Example language" className="flex gap-1 border-b border-white/15 px-3 pt-2">
      {examples.map((example, index) => <button key={example.id} ref={(button) => { buttons.current[index] = button; }} type="button" role="tab" id={`${prefix}-${example.id}-tab`} aria-controls={`${prefix}-${example.id}-panel`} aria-selected={active === example.id} tabIndex={active === example.id ? 0 : -1} onClick={() => setActive(example.id)} onKeyDown={(event) => move(event, index)} className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${active === example.id ? "border-primary text-white" : "border-transparent text-white/55 hover:text-white"}`}>{example.label}</button>)}
    </div>
    {examples.map((example) => <div key={example.id} role="tabpanel" id={`${prefix}-${example.id}-panel`} aria-labelledby={`${prefix}-${example.id}-tab`} hidden={active !== example.id} tabIndex={0} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><pre className="overflow-x-auto p-4 text-[13px] leading-6 text-white"><code>{example.code}</code></pre></div>)}
  </div>;
}
