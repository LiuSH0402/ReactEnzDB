"use client";

import { useRef, useState } from "react";

const examples = [
  { type: "reaction ID", value: "R00001" },
  { type: "EC number", value: "EC:1.1.1.1" },
  { type: "enzyme name", value: "alcohol dehydrogenase" },
  { type: "UniProt accession", value: "O49482" },
  { type: "host model", value: "iML1515" },
];

export function HomeSearch() {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  return (
    <form action="/search" method="get" className="reactenz-hero-search" role="search">
      <input type="hidden" name="mode" value="records" />
      <label htmlFor="home-search">Search reactions, enzymes, and hosts</label>
      <div>
        <input
          id="home-search"
          name="q"
          ref={input}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="R00001, EC:1.1.1.1, alcohol dehydrogenase, iML1515…"
          aria-describedby="home-search-help"
        />
        <button type="submit">Search database</button>
      </div>
      <p className="reactenz-home-search-help" id="home-search-help">
        Search by reaction ID, EC number, enzyme name, UniProt accession, or host-model name.
      </p>
      <ul className="reactenz-home-search-examples" id="home-search-examples" aria-label="Search examples">
        <li className="reactenz-home-search-example-label" aria-hidden="true">Examples:</li>
        {examples.map((example) => (
          <li key={example.value}>
            <button
              className="reactenz-home-search-example"
              type="button"
              aria-label={`Use ${example.type} example: ${example.value}`}
              aria-controls="home-search"
              onClick={() => {
                setQuery(example.value);
                input.current?.focus();
              }}
            >
              {example.value}
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}
