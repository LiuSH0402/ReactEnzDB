import { metaboliteOptions, searchMetquest } from "@/lib/metquest";

export default function MetQuestSearch({ query }: { query: Record<string, string | string[] | undefined> }) {
  const value = (key: string, fallback: string) => typeof query[key] === "string" ? query[key] as string : fallback;
  const submitted = ["source", "target", "steps"].some(k => k in query);
  const source = value("source", submitted ? "" : "M_3pg_c");
  const target = value("target", submitted ? "" : "M_pep_c");
  const steps = value("steps", "3");
  const result = submitted ? searchMetquest(source, target, steps) : null;
  const field = "mt-2 block w-full rounded-lg border border-border bg-white px-3 py-2 text-midnight_text";
  const link = "font-semibold text-primary underline";
  const jsonUrl = "/api/metquest/search?" + new URLSearchParams({ source, target, steps });
  return <>
    <form action="/tools/metquest" method="get" className="rounded-2xl border border-border p-5">
      <h2 className="text-xl font-bold">Search the E. coli metabolic network</h2>
      <p className="my-3 text-sm leading-6">Search e.coli.net 1.2 only. Type a metabolite name or model ID and select its compartment. Cytoplasmic water and protons are available alongside the source. Other required substrates must be produced within the selected reaction limit.</p>
      <div className="grid gap-4 md:grid-cols-3">
        <label>Source metabolite<input className={field} name="source" list="ecoli-metabolites" defaultValue={source} required maxLength={300} /></label>
        <label>Target metabolite<input className={field} name="target" list="ecoli-metabolites" defaultValue={target} required maxLength={300} /></label>
        <label>Maximum reactions<select className={field} name="steps" defaultValue={steps}>{[1, 2, 3].map(n => <option key={n}>{n}</option>)}</select></label>
      </div>
      <datalist id="ecoli-metabolites">{metaboliteOptions().map(option => <option value={option} key={option} />)}</datalist>
      <button className="mt-4 rounded-lg bg-primary px-4 py-2 font-bold text-white" type="submit">Search pathways</button>
    </form>
    {result && <section aria-label="Search results" className="mt-6 rounded-2xl border border-border p-5">
      {"error" in result ? <p role="alert">{result.error}</p> : <>
        <h2 className="text-xl font-bold">{result.count} candidate {result.count === 1 ? "pathway" : "pathways"}</h2>
        <p className="my-2">{result.source} → {result.target} · maximum {result.maxSteps} reactions</p>
        {result.count === 0 && <p>No candidate pathway was found in this E. coli network with the selected seeds and reaction limit.</p>}
        {result.routes.map((route, i) => <div key={i} className="my-3">
          <h3 className="font-semibold">Pathway {i + 1} · {route.length} {route.length === 1 ? "reaction" : "reactions"}</h3>
          {route.length === 0 ? <p>The selected source is already the target.</p> :
            <ol className="ml-6 list-decimal">{route.map(step => <li key={step.id}>{step.name} · {step.id} ({step.direction})</li>)}</ol>}
        </div>)}
        <a className={link} href={jsonUrl}>View these results as JSON</a>
      </>}
    </section>}
    <p className="mt-5 text-sm leading-6">ReactEnzDB searches an index computed with MetQuest 0.1.34 for acyclic routes of up to three reactions. Compartments and allowed reaction directions follow the model. Exchange, sink, demand and biomass reactions are excluded. Results describe network connectivity and require experimental validation.</p>
  </>;
}
